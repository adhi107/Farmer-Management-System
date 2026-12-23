import uuid
from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from app.database.mongodb import db_manager, id_filter
from app.dependencies.auth import AuthenticatedUser, get_current_user
from app.dependencies.tenant import TenantContext, get_tenant_context

router = APIRouter(prefix="/offers", tags=["Buyer Bidding & Farmer Price Negotiations"])

class OfferCreate(BaseModel):
    product_id: str
    offered_price_per_unit: float = Field(..., gt=0)
    requested_quantity: float = Field(..., gt=0)
    buyer_notes: Optional[str] = "Ready for direct farm pickup today"

@router.post("/", status_code=status.HTTP_201_CREATED)
async def create_buyer_offer(
    payload: OfferCreate,
    user: AuthenticatedUser = Depends(get_current_user),
    tenant_ctx: TenantContext = Depends(get_tenant_context)
):
    products_col = db_manager.get_collection("products")
    offers_col = db_manager.get_collection("buyer_offers")

    product = await products_col.find_one(id_filter(payload.product_id))
    if not product:
        raise HTTPException(status_code=404, detail="Product not found.")

    offer_id = f"OFFER-{uuid.uuid4().hex[:8].upper()}"
    now_iso = datetime.now(timezone.utc).isoformat()

    doc = {
        "offer_id": offer_id,
        "tenant_id": tenant_ctx.tenant_id,
        "product_id": payload.product_id,
        "product_name_en": product.get("name_en"),
        "product_name_te": product.get("name_te"),
        "farmer_id": product.get("farmer_id"),
        "farmer_asking_price": product.get("price_per_unit"),
        "buyer_id": user.user_id,
        "buyer_name": user.full_name or "Buyer",
        "buyer_phone": user.phone,
        "offered_price_per_unit": payload.offered_price_per_unit,
        "requested_quantity": payload.requested_quantity,
        "total_offer_value": round(payload.offered_price_per_unit * payload.requested_quantity, 2),
        "buyer_notes": payload.buyer_notes,
        "status": "PENDING_FARMER_REVIEW",
        "created_at": now_iso
    }

    result = await offers_col.insert_one(doc)
    doc["_id"] = str(result.inserted_id)
    return {"success": True, "offer_id": offer_id, "offer": doc}

@router.get("/")
async def list_offers(user: AuthenticatedUser = Depends(get_current_user)):
    offers_col = db_manager.get_collection("buyer_offers")
    if user.is_farmer():
        return await offers_col.find({"farmer_id": user.user_id}).sort("created_at", -1).to_list(50)
    return await offers_col.find({"buyer_id": user.user_id}).sort("created_at", -1).to_list(50)

@router.patch("/{offer_id}/respond")
async def respond_to_offer(
    offer_id: str,
    action: str = Query(..., description="ACCEPT, REJECT, COUNTER"),
    counter_price: Optional[float] = Query(None),
    user: AuthenticatedUser = Depends(get_current_user)
):
    offers_col = db_manager.get_collection("buyer_offers")
    offer = await offers_col.find_one({"offer_id": offer_id})
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found.")

    new_status = "ACCEPTED_BY_FARMER" if action == "ACCEPT" else "REJECTED" if action == "REJECT" else "COUNTERED"
    update_data = {
        "status": new_status,
        "counter_price": counter_price,
        "responded_at": datetime.now(timezone.utc).isoformat()
    }

    await offers_col.update_one({"offer_id": offer_id}, {"$set": update_data})
    return {"success": True, "offer_id": offer_id, "status": new_status}
