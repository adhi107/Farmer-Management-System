from fastapi import APIRouter, Depends
from app.database.mongodb import db_manager
from app.dependencies.auth import AuthenticatedUser, require_roles
from app.dependencies.tenant import TenantContext, get_tenant_context

router = APIRouter(prefix="/admin", tags=["Administrative Control Plane"])

@router.get("/metrics")
async def get_admin_metrics(
    user: AuthenticatedUser = Depends(require_roles(["SUPER_ADMIN", "STATE_ADMIN", "DISTRICT_ADMIN"])),
    tenant_ctx: TenantContext = Depends(get_tenant_context)
):
    users_col = db_manager.get_collection("users")
    products_col = db_manager.get_collection("products")
    orders_col = db_manager.get_collection("orders")
    tenants_col = db_manager.get_collection("tenants")

    scope = {"tenant_id": tenant_ctx.tenant_id} if user.role == "DISTRICT_ADMIN" else {}
    districts = {"tenant_id": tenant_ctx.tenant_id} if scope else {"type": "DISTRICT"}

    total_farmers = await users_col.count_documents({**scope, "role": "FARMER"})
    total_customers = await users_col.count_documents({**scope, "role": {"$in": ["CUSTOMER", "RETAILER", "WHOLESALER"]}})
    total_products = await products_col.count_documents({**scope, "status": "ACTIVE"})
    total_orders = await orders_col.count_documents(scope)
    total_tenants = await tenants_col.count_documents(districts)

    all_orders = await orders_col.find(scope).to_list(1000)
    total_gmv = sum(o.get("net_payable_amount", 0.0) for o in all_orders)
    total_platform_revenue = sum(o.get("platform_fee", 0.0) for o in all_orders)

    return {
        "tenant_id": tenant_ctx.tenant_id,
        "total_farmers": total_farmers,
        "total_customers": total_customers,
        "total_active_listings": total_products,
        "total_orders": total_orders,
        "total_tenants": total_tenants,
        "gross_merchandise_value_inr": round(total_gmv, 2),
        "platform_commission_earned_inr": round(total_platform_revenue, 2),
        "active_districts": [record["district"] for record in await tenants_col.find(districts).to_list(100) if record.get("district")]
    }

@router.get("/audit-logs")
async def get_audit_logs(
    user: AuthenticatedUser = Depends(require_roles(["SUPER_ADMIN", "STATE_ADMIN"])),
    tenant_ctx: TenantContext = Depends(get_tenant_context)
):
    audit_col = db_manager.get_collection("audit_logs")
    logs = await audit_col.find({}).sort("created_at", -1).to_list(100)
    for log in logs:
        log["id"] = str(log.pop("_id"))
    return logs

