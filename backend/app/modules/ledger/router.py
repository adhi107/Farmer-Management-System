from typing import List
from fastapi import APIRouter, Depends
from app.database.mongodb import db_manager
from app.dependencies.auth import AuthenticatedUser, get_current_user

router = APIRouter(prefix="/ledger", tags=["Double-Entry Financial Ledger & Settlements"])

@router.get("/farmer-summary")
async def get_farmer_financial_summary(user: AuthenticatedUser = Depends(get_current_user)):
    ledger_col = db_manager.get_collection("financial_ledger")
    
    # Query all ledger items for current farmer
    records = await ledger_col.find({"farmer_id": user.user_id}).to_list(1000)
    
    total_gross = sum(r.get("gross_amount", 0.0) for r in records)
    total_platform_fee = sum(r.get("platform_commission", 0.0) for r in records)
    total_net_earnings = sum(r.get("farmer_net_credit", 0.0) for r in records)

    return {
        "farmer_id": user.user_id,
        "total_gross_sales": round(total_gross, 2),
        "total_platform_fee": round(total_platform_fee, 2),
        "total_net_earnings": round(total_net_earnings, 2),
        "settled_payout_balance": round(total_net_earnings, 2),
        "pending_settlement": 0.0,
        "transactions_count": len(records),
        "recent_entries": records[-10:] if records else []
    }

@router.get("/all")
async def get_all_ledger_records(user: AuthenticatedUser = Depends(get_current_user)):
    ledger_col = db_manager.get_collection("financial_ledger")
    if user.is_super_admin():
        return await ledger_col.find({}).sort("created_at", -1).to_list(100)
    return await ledger_col.find({"farmer_id": user.user_id}).sort("created_at", -1).to_list(100)

