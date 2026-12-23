import uuid
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from app.core.exceptions import InsufficientStockException
from app.database.mongodb import db_manager, id_filter
from app.dependencies.auth import AuthenticatedUser, get_current_user
from app.dependencies.tenant import TenantContext, get_tenant_context
from app.schemas.order import ReserveStockRequest
from app.websockets.hub import hub

router = APIRouter(prefix="/inventory", tags=["Atomic Real-Time Inventory"])

@router.post("/reserve")
async def reserve_stock(
    payload: ReserveStockRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    tenant_ctx: TenantContext = Depends(get_tenant_context)
):
    products_col = db_manager.get_collection("products")
    reservations_col = db_manager.get_collection("inventory_reservations")

    product = await products_col.find_one(id_filter(payload.product_id))
    if not product:
        raise HTTPException(status_code=404, detail="Produce item not found.")

    target_prod_id = product["_id"]
    available = product.get("available_quantity", 0.0)
    if available < payload.quantity:
        raise InsufficientStockException(available=available, requested=payload.quantity)

    # Atomic conditional update: Decrement available, increment reserved
    # Query must verify available_quantity >= requested
    res = await products_col.update_one(
        {"_id": target_prod_id, "available_quantity": {"$gte": payload.quantity}},
        {"$inc": {"available_quantity": -payload.quantity, "reserved_quantity": payload.quantity}}
    )

    if res.modified_count == 0:
        # Race condition caught: another buyer reserved stock in parallel!
        fresh = await products_col.find_one({"_id": target_prod_id})
        raise InsufficientStockException(
            available=fresh.get("available_quantity", 0.0) if fresh else 0.0,
            requested=payload.quantity
        )

    # 15 minutes TTL reservation
    reservation_id = f"res_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(minutes=15)

    await reservations_col.insert_one({
        "reservation_id": reservation_id,
        "tenant_id": tenant_ctx.tenant_id,
        "product_id": payload.product_id,
        "buyer_id": user.user_id,
        "quantity": payload.quantity,
        "status": "HELD",
        "created_at": now.isoformat(),
        "expires_at": expires_at.isoformat()
    })

    # Broadcast updated stock to all buyers viewing this product
    updated_prod = await products_col.find_one({"_id": payload.product_id})
    await hub.broadcast_to_tenant(tenant_ctx.tenant_id, {
        "event": "inventory.updated",
        "data": {
            "product_id": payload.product_id,
            "available_quantity": updated_prod.get("available_quantity"),
            "reserved_quantity": updated_prod.get("reserved_quantity")
        }
    })

    return {
        "success": True,
        "reservation_id": reservation_id,
        "product_id": payload.product_id,
        "reserved_quantity": payload.quantity,
        "expires_at": expires_at.isoformat()
    }

@router.post("/release/{reservation_id}")
async def release_reservation(
    reservation_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
    tenant_ctx: TenantContext = Depends(get_tenant_context)
):
    reservations_col = db_manager.get_collection("inventory_reservations")
    products_col = db_manager.get_collection("products")

    res_doc = await reservations_col.find_one({"reservation_id": reservation_id, "status": "HELD"})
    if not res_doc:
        return {"success": False, "message": "Reservation not found or already consumed."}

    qty = res_doc["quantity"]
    prod_id = res_doc["product_id"]

    # Revert reserved quantity atomically
    await products_col.update_one(
        {"_id": prod_id},
        {"$inc": {"available_quantity": qty, "reserved_quantity": -qty}}
    )
    await reservations_col.update_one(
        {"reservation_id": reservation_id},
        {"$set": {"status": "RELEASED", "released_at": datetime.now(timezone.utc).isoformat()}}
    )

    # Broadcast stock restore
    updated = await products_col.find_one({"_id": prod_id})
    await hub.broadcast_to_tenant(tenant_ctx.tenant_id, {
        "event": "inventory.updated",
        "data": {
            "product_id": prod_id,
            "available_quantity": updated.get("available_quantity"),
            "reserved_quantity": updated.get("reserved_quantity")
        }
    })

    return {"success": True, "message": "Stock reservation released."}

@router.get("/ledger/{product_id}")
async def get_inventory_ledger(
    product_id: str,
    user: AuthenticatedUser = Depends(get_current_user)
):
    col = db_manager.get_collection("inventory_movements")
    return await col.find({"product_id": product_id}).sort("created_at", -1).to_list(100)
