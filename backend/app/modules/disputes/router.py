import uuid
from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from app.database.mongodb import db_manager, id_filter
from app.dependencies.auth import AuthenticatedUser, get_current_user, require_roles
from app.dependencies.tenant import TenantContext, get_tenant_context

router = APIRouter(prefix="/disputes", tags=["Quality Inspection & Dispute Resolution"])

class DisputeCreate(BaseModel):
    order_id: str
    product_id: Optional[str] = None
    reason: str = Field(..., description="POOR_QUALITY, WRONG_QUANTITY, DAMAGED_GOODS, DELAYED_DELIVERY")
    description: str
    evidence_image_urls: List[str] = Field(default_factory=list)
    requested_refund_amount: float = Field(..., gt=0)

@router.post("/", status_code=status.HTTP_201_CREATED)
async def file_dispute(
    payload: DisputeCreate,
    user: AuthenticatedUser = Depends(get_current_user),
    tenant_ctx: TenantContext = Depends(get_tenant_context)
):
    disputes_col = db_manager.get_collection("disputes")
    orders_col = db_manager.get_collection("orders")

    order = await orders_col.find_one(id_filter(payload.order_id))
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")

    dispute_id = f"DISP-{uuid.uuid4().hex[:8].upper()}"
    now_iso = datetime.now(timezone.utc).isoformat()

    doc = payload.model_dump()
    doc.update({
        "dispute_id": dispute_id,
        "tenant_id": tenant_ctx.tenant_id,
        "buyer_id": user.user_id,
        "buyer_name": user.full_name or "Buyer",
        "buyer_phone": user.phone,
        "order_number": order.get("order_number", "RC-ORDER"),
        "status": "UNDER_INVESTIGATION",
        "created_at": now_iso
    })

    await disputes_col.insert_one(doc)
    return {"success": True, "dispute_id": dispute_id, "message": "Dispute filed for quality inspection."}

@router.get("/")
async def list_disputes(
    user: AuthenticatedUser = Depends(get_current_user),
    tenant_ctx: TenantContext = Depends(get_tenant_context)
):
    col = db_manager.get_collection("disputes")
    if user.is_super_admin():
        return await col.find({}).sort("created_at", -1).to_list(50)
    return await col.find({"buyer_id": user.user_id}).sort("created_at", -1).to_list(50)

