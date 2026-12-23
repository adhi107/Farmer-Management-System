from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from app.database.mongodb import db_manager
from app.dependencies.auth import AuthenticatedUser, require_roles
from app.dependencies.tenant import TenantContext, get_tenant_context

router = APIRouter(prefix="/tenants", tags=["Multi-Tenant Governance"])

class TenantCreate(BaseModel):
    tenant_id: str
    name: str
    name_te: str
    code: str
    type: str  # STATE, DISTRICT, MANDAL, VILLAGE, FPO, COOPERATIVE, BUSINESS
    parent_tenant_id: Optional[str] = None
    district: Optional[str] = None
    mandal: Optional[str] = None

@router.get("/")
async def list_tenants(
    tenant_ctx: TenantContext = Depends(get_tenant_context)
):
    col = db_manager.get_collection("tenants")
    q = {} if tenant_ctx.is_super_admin else {"$or": [{"tenant_id": tenant_ctx.tenant_id}, {"parent_tenant_id": tenant_ctx.tenant_id}]}
    docs = await col.find(q).to_list(100)
    for d in docs:
        d["_id"] = str(d["_id"])
    return docs

@router.post("/", status_code=status.HTTP_201_CREATED)
async def create_tenant(
    payload: TenantCreate,
    user: AuthenticatedUser = Depends(require_roles(["SUPER_ADMIN", "STATE_ADMIN"]))
):
    col = db_manager.get_collection("tenants")
    audit_col = db_manager.get_collection("audit_logs")

    existing = await col.find_one({"tenant_id": payload.tenant_id})
    if existing:
        raise HTTPException(status_code=400, detail="Tenant ID already exists.")

    new_tenant = payload.model_dump()
    new_tenant["status"] = "ACTIVE"
    new_tenant["created_at"] = datetime.now(timezone.utc).isoformat()
    await col.insert_one(new_tenant)

    # Immutable Audit Log
    await audit_col.insert_one({
        "actor_id": user.user_id,
        "actor_role": user.role,
        "action": "CREATE_TENANT",
        "resource_type": "tenant",
        "resource_id": payload.tenant_id,
        "tenant_id": payload.tenant_id,
        "created_at": datetime.now(timezone.utc).isoformat()
    })

    return new_tenant

