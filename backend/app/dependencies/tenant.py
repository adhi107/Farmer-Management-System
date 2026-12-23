from typing import Optional
from fastapi import Depends, Header, HTTPException, status
from app.dependencies.auth import AuthenticatedUser, get_current_user

class TenantContext:
    def __init__(self, tenant_id: str, is_super_admin: bool = False):
        self.tenant_id = tenant_id
        self.is_super_admin = is_super_admin

    def scope_query(self, query: dict) -> dict:
        """Enforces tenant boundary on query unless explicitly super admin global query"""
        if self.is_super_admin and query.get("tenant_id") == "*":
            # Super admin explicitly requesting all tenants
            clean = query.copy()
            clean.pop("tenant_id", None)
            return clean
        scoped = query.copy()
        scoped["tenant_id"] = self.tenant_id
        return scoped

async def get_tenant_context(
    user: AuthenticatedUser = Depends(get_current_user),
    x_switch_tenant: Optional[str] = Header(None, alias="X-Tenant-Switch")
) -> TenantContext:
    # If Super Admin wants to operate in a specific tenant scope:
    if user.is_super_admin() and x_switch_tenant:
        return TenantContext(tenant_id=x_switch_tenant, is_super_admin=True)
    
    # Otherwise, resolve strictly from authenticated token claims - NEVER trust frontend tenant_id
    if not user.tenant_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Authenticated user does not belong to any valid tenant."
        )
    return TenantContext(tenant_id=user.tenant_id, is_super_admin=user.is_super_admin())

