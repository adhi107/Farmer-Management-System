from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from app.database.mongodb import db_manager, id_filter, to_object_id
from app.dependencies.auth import AuthenticatedUser, get_current_user, require_roles
from app.dependencies.tenant import TenantContext, get_tenant_context
from app.schemas.product import ProductCreate, ProductResponse, ProductUpdate
from app.websockets.hub import hub

router = APIRouter(prefix="/products", tags=["Agricultural Produce Listings"])

@router.get("/", response_model=List[ProductResponse])
async def list_products(
    category: Optional[str] = None,
    search: Optional[str] = None,
    district: Optional[str] = None,
    limit: int = Query(50, ge=1, le=100),
    skip: int = Query(0, ge=0)
):
    col = db_manager.get_collection("products")
    q: dict = {"status": "ACTIVE"}
    if category:
        q["category_slug"] = category
    if district:
        q["district"] = district
    
    actual_limit = int(limit.default if hasattr(limit, "default") else limit)
    actual_skip = int(skip.default if hasattr(skip, "default") else skip)
    docs = await col.find(q).skip(actual_skip).limit(actual_limit).to_list(actual_limit)
    res = []
    for d in docs:
        d["id"] = str(d["_id"])
        if "variety" not in d: d["variety"] = "Standard"
        if "images" not in d: d["images"] = []
        if "delivery_available" not in d: d["delivery_available"] = True
        if "pickup_available" not in d: d["pickup_available"] = True
        if "description" not in d: d["description"] = ""
        if "created_at" not in d: d["created_at"] = datetime.now(timezone.utc).isoformat()
        if "reserved_quantity" not in d: d["reserved_quantity"] = 0.0
        if "sold_quantity" not in d: d["sold_quantity"] = 0.0
        if "farmer_name" not in d: d["farmer_name"] = "Verified Farmer"
        if "farmer_phone" not in d: d["farmer_phone"] = "+919876543201"
        if "tenant_id" not in d: d["tenant_id"] = "tenant_guntur"
        try:
            res.append(ProductResponse(**d))
        except Exception:
            pass
    return res

@router.get("/categories")
async def get_categories():
    col = db_manager.get_collection("product_categories")
    docs = await col.find({}).to_list(50)
    for d in docs:
        d["_id"] = str(d["_id"])
    return docs

@router.post("/categories", status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_roles(["STATE_ADMIN"]))])
async def create_category(payload: dict):
    """Futuristic dynamic category creation allowing endless agricultural expansion"""
    col = db_manager.get_collection("product_categories")
    now_iso = datetime.now(timezone.utc).isoformat()
    new_cat = {
        "slug": payload.get("slug", "new-category"),
        "name_en": payload.get("name_en", "New Category"),
        "name_te": payload.get("name_te", "కొత్త విభాగం"),
        "icon": payload.get("icon", "Leaf"),
        "created_at": now_iso
    }
    await col.update_one({"slug": new_cat["slug"]}, {"$set": new_cat}, upsert=True)
    return {"success": True, "category": new_cat}

@router.post("/crops/custom", status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_roles(["FARMER", "FPO_ADMIN", "FPO_MEMBER", "STATE_ADMIN"]))])
async def add_custom_crop_preset(payload: dict):
    """Allows adding any new crop in the future (Dragon fruit, Hydroponics, Chia, Moringa, etc.)"""
    crops_col = db_manager.get_collection("crop_master")
    now_iso = datetime.now(timezone.utc).isoformat()
    crop_doc = {
        "slug": payload.get("slug", "custom-crop"),
        "category_slug": payload.get("category_slug", "vegetables"),
        "name_en": payload.get("name_en"),
        "name_te": payload.get("name_te"),
        "modal_price": payload.get("modal_price", 30.0),
        "shelf_life_days": payload.get("shelf_life_days", 7),
        "icon": payload.get("icon", "🌱"),
        "storage_advice_en": payload.get("storage_advice_en", "Keep in cool ventilated shade"),
        "storage_advice_te": payload.get("storage_advice_te", "చల్లని నీడ ప్రదేశంలో భద్రపరచండి"),
        "created_at": now_iso
    }
    await crops_col.update_one({"name_en": crop_doc["name_en"]}, {"$set": crop_doc}, upsert=True)
    return {"success": True, "crop": crop_doc}

@router.get("/crops/custom")
async def list_custom_crops():
    col = db_manager.get_collection("crop_master")
    docs = await col.find({}).to_list(100)
    for d in docs:
        d["_id"] = str(d["_id"])
    return docs

@router.get("/{product_id}", response_model=ProductResponse)
async def get_product(product_id: str):
    col = db_manager.get_collection("products")
    doc = await col.find_one(id_filter(product_id))
    if not doc:
        raise HTTPException(status_code=404, detail="Produce listing not found.")
    doc["id"] = str(doc["_id"])
    return ProductResponse(**doc)

@router.post("/", response_model=ProductResponse, status_code=status.HTTP_201_CREATED)
async def create_product(
    payload: ProductCreate,
    user: AuthenticatedUser = Depends(require_roles(["FARMER", "FPO_ADMIN", "FPO_MEMBER"])),
    tenant_ctx: TenantContext = Depends(get_tenant_context)
):
    col = db_manager.get_collection("products")
    audit_col = db_manager.get_collection("audit_logs")
    movements_col = db_manager.get_collection("inventory_movements")

    from datetime import timedelta
    now = datetime.now(timezone.utc)
    now_iso = now.isoformat()
    shelf_days = payload.shelf_life_days or 7
    expiry_iso = payload.estimated_expiry_date or (now + timedelta(days=shelf_days)).isoformat()

    new_doc = payload.model_dump()
    new_doc.update({
        "tenant_id": tenant_ctx.tenant_id,
        "farmer_id": user.user_id,
        "farmer_name": user.full_name or "Farmer",
        "farmer_phone": user.phone,
        "available_quantity": payload.total_quantity,
        "reserved_quantity": 0.0,
        "sold_quantity": 0.0,
        "status": "ACTIVE",
        "harvest_date": payload.harvest_date or now_iso,
        "shelf_life_days": shelf_days,
        "estimated_expiry_date": expiry_iso,
        "created_at": now_iso
    })

    insert_res = await col.insert_one(new_doc)
    new_doc["id"] = str(insert_res.inserted_id)

    # Initial inventory ledger record
    await movements_col.insert_one({
        "movement_id": f"mov_{new_doc['id']}_init",
        "tenant_id": tenant_ctx.tenant_id,
        "product_id": new_doc["id"],
        "type": "INITIAL_STOCK",
        "quantity_change": payload.total_quantity,
        "resulting_available": payload.total_quantity,
        "actor_id": user.user_id,
        "created_at": now_iso
    })

    # Broadcast real-time produce listing event
    await hub.broadcast_to_tenant(tenant_ctx.tenant_id, {
        "event": "product.created",
        "data": {"product_id": new_doc["id"], "name_en": payload.name_en, "name_te": payload.name_te, "quantity": payload.total_quantity}
    })

    return ProductResponse(**new_doc)

@router.patch("/{product_id}", response_model=ProductResponse)
async def update_product(
    product_id: str,
    payload: ProductUpdate,
    user: AuthenticatedUser = Depends(get_current_user),
    tenant_ctx: TenantContext = Depends(get_tenant_context)
):
    col = db_manager.get_collection("products")
    existing = await col.find_one(id_filter(product_id))
    if not existing:
        raise HTTPException(status_code=404, detail="Produce listing not found.")
    
    # Ownership guard
    if not user.is_super_admin() and existing.get("farmer_id") != user.user_id:
        raise HTTPException(status_code=403, detail="You do not have permission to modify this product.")

    target_id = existing["_id"]
    update_fields = {k: v for k, v in payload.model_dump().items() if v is not None}
    if update_fields:
        update_fields["updated_at"] = datetime.now(timezone.utc).isoformat()
        await col.update_one({"_id": target_id}, {"$set": update_fields})

    updated = await col.find_one({"_id": target_id})
    updated["id"] = str(updated["_id"])

    # Broadcast update
    await hub.broadcast_to_tenant(tenant_ctx.tenant_id, {
        "event": "product.updated",
        "data": {"product_id": product_id, "fields": update_fields}
    })

    return ProductResponse(**updated)
