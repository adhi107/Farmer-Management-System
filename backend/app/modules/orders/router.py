import asyncio
import uuid
from datetime import datetime, timezone
from re import escape
from secrets import compare_digest, randbelow
from typing import List, Literal, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from app.core.config import settings
from app.database.mongodb import db_manager, id_filter
from app.dependencies.auth import AuthenticatedUser, get_current_user
from app.dependencies.tenant import TenantContext, get_tenant_context
from app.schemas.order import CheckoutRequest, OrderResponse, AddressUpdateRequest, SupportTicketRequest, DeliveryVehicle, DeliveryHandoverRequest, DispatchPage
from app.websockets.hub import hub

router = APIRouter(prefix="/orders", tags=["Order Lifecycle Management"])

async def eligible_delivery_partner(tenant_id: str, demo_order: bool):
    users = db_manager.get_collection("users")
    eligible = await users.find({
        "tenant_id": tenant_id,
        "role": "DELIVERY_PARTNER",
        "status": "ACTIVE",
        "demo_account": True if demo_order else {"$ne": True},
    }).sort("_id", 1).limit(1).to_list(1)
    return eligible[0] if eligible else None


def assigned_partner(partner: dict) -> dict:
    return {"delivery_partner_id": str(partner["_id"]), "delivery_partner_phone": partner.get("phone")}


def order_access(user: AuthenticatedUser, tenant_ctx: TenantContext) -> dict:
    if user.is_super_admin() or user.role == "STATE_ADMIN":
        return {}
    if user.role == "DISTRICT_ADMIN":
        return {"tenant_id": tenant_ctx.tenant_id}

    if user.is_farmer():
        owner = {"items.farmer_id": user.user_id}
        phone_field = "items.farmer_phone"
    elif user.role == "DELIVERY_PARTNER":
        owner = {"delivery_partner_id": user.user_id}
        phone_field = "delivery_partner_phone"
    elif user.is_buyer():
        owner = {"buyer_id": user.user_id}
        phone_field = "buyer_phone"
    else:
        raise HTTPException(status_code=403, detail="This account cannot access orders.")

    access = {"$or": [owner, {phone_field: user.phone}]} if user.phone else owner
    if user.role == "DELIVERY_PARTNER":
        access.update({"delivery_type": "DELIVERY", "tenant_id": tenant_ctx.tenant_id})
    return access


async def find_accessible_order(orders_col, order_id: str, user: AuthenticatedUser, tenant_ctx: TenantContext):
    order = await orders_col.find_one(id_filter(order_id))
    if order:
        order = await orders_col.find_one({"_id": order["_id"], **order_access(user, tenant_ctx)})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")
    return order


@router.post("/checkout", response_model=OrderResponse, status_code=status.HTTP_201_CREATED)
async def checkout(
    payload: CheckoutRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    tenant_ctx: TenantContext = Depends(get_tenant_context)
):
    if not user.is_buyer():
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="This account cannot place purchases.")

    products_col = db_manager.get_collection("products")
    orders_col = db_manager.get_collection("orders")
    ledger_col = db_manager.get_collection("financial_ledger")

    if not payload.items:
        raise HTTPException(status_code=400, detail="Checkout cart cannot be empty.")

    processed_items = []
    stock_changes = {}
    gross_amount = 0.0

    # Validate each item, ensure atomic stock reduction
    for item_input in payload.items:
        p = await products_col.find_one(id_filter(item_input.product_id))
        if not p or (p.get("demo_product") and not user.demo_account):
            raise HTTPException(status_code=404, detail=f"Produce ID {item_input.product_id} not found.")

        target_prod_id = p["_id"]
        # Check stock availability
        avail = p.get("available_quantity", 0.0)
        quantity = stock_changes.get(target_prod_id, 0) + item_input.quantity
        if avail < quantity:
            raise HTTPException(
                status_code=400,
                detail=f"Produce '{p.get('name_en')}' only has {avail} {p.get('unit', 'kg')} available."
            )

        stock_changes[target_prod_id] = quantity

        unit_price = p["price_per_unit"]
        if p.get("is_clearance_deal") and p.get("discount_percentage"):
            unit_price = int(unit_price * (1 - p["discount_percentage"] / 100) + 0.5)
        line_total = item_input.quantity * unit_price
        gross_amount += line_total

        processed_items.append({
            "product_id": item_input.product_id,
            "farmer_id": p["farmer_id"],
            "farmer_name": p.get("farmer_name", "Farmer"),
            "farmer_phone": p.get("farmer_phone", ""),
            "farm_location_name": p.get("farm_location_name"),
            "name_en": p["name_en"],
            "name_te": p["name_te"],
            "quantity": item_input.quantity,
            "unit": p.get("unit", "kg"),
            "unit_price": unit_price,
            "total_price": line_total
        })

    # Calculations: 2% transparent platform fee, 40 delivery fee if delivery type selected
    platform_fee = round((gross_amount * settings.PLATFORM_COMMISSION_PERCENTAGE) / 100.0, 2)
    delivery_fee = 40.0 if payload.delivery_type == "DELIVERY" else 0.0
    net_payable = round(gross_amount + delivery_fee, 2)

    now_iso = datetime.now(timezone.utc).isoformat()
    order_number = f"RC-{datetime.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"
    buyer = await db_manager.get_collection("users").find_one(id_filter(user.user_id))
    partner = await eligible_delivery_partner(tenant_ctx.tenant_id, user.demo_account) if payload.delivery_type == "DELIVERY" else None

    order_doc = {
        "order_number": order_number,
        "tenant_id": tenant_ctx.tenant_id,
        "buyer_id": user.user_id,
        "buyer_name": (buyer or {}).get("full_name") or user.full_name or "Buyer",
        "buyer_phone": user.phone,
        "items": processed_items,
        "gross_amount": gross_amount,
        "delivery_fee": delivery_fee,
        "platform_fee": platform_fee,
        "net_payable_amount": net_payable,
        "status": "CONFIRMED",
        "payment_status": "PAID" if payload.payment_method == "UPI" else "PENDING_COD",
        "payment_method": payload.payment_method,
        "delivery_type": payload.delivery_type,
        "delivery_address": payload.delivery_address,
        "delivery_contact_phone": payload.delivery_contact_phone or user.phone,
        "delivery_otp": f"{randbelow(1_000_000):06d}" if payload.delivery_type == "DELIVERY" else None,
        "demo_order": user.demo_account,
        "hold_reason": None,
        "tickets": [],
        "created_at": now_iso,
        "timeline": [
            {"status": "CONFIRMED", "timestamp": now_iso, "message_en": "Order confirmed by buyer", "message_te": "ఆర్డర్ విజయవంతంగా నమోదైంది"}
        ]
    }
    if partner:
        order_doc.update(assigned_partner(partner))

    deducted = {}
    try:
        for product_id, quantity in stock_changes.items():
            result = await products_col.update_one(
                {"_id": product_id, "available_quantity": {"$gte": quantity}},
                {"$inc": {"available_quantity": -quantity, "sold_quantity": quantity}},
            )
            if not result.modified_count:
                raise HTTPException(status_code=400, detail="Stock unavailable due to concurrent checkout. Please re-try.")
            deducted[product_id] = quantity
        insert_order = await orders_col.insert_one(order_doc)
    except Exception:
        for product_id, quantity in deducted.items():
            await products_col.update_one({"_id": product_id}, {"$inc": {"available_quantity": quantity, "sold_quantity": -quantity}})
        raise
    order_id = str(insert_order.inserted_id)
    order_doc["id"] = order_id

    # Record double-entry financial ledger for farmer payout transparency
    for item in processed_items:
        farmer_item_gross = item["total_price"]
        item_platform_cut = round((farmer_item_gross * settings.PLATFORM_COMMISSION_PERCENTAGE) / 100.0, 2)
        net_farmer_credit = farmer_item_gross - item_platform_cut

        await ledger_col.insert_one({
            "entry_id": f"led_{uuid.uuid4().hex[:12]}",
            "order_number": order_number,
            "order_id": order_id,
            "tenant_id": tenant_ctx.tenant_id,
            "farmer_id": item["farmer_id"],
            "buyer_id": user.user_id,
            "gross_amount": farmer_item_gross,
            "platform_commission": item_platform_cut,
            "farmer_net_credit": net_farmer_credit,
            "status": "SETTLED",
            "created_at": now_iso
        })

    # Broadcast new order event to farmer & tenant
    await hub.broadcast_to_tenant(tenant_ctx.tenant_id, {
        "event": "order.created",
        "data": {"order_number": order_number, "order_id": order_id, "amount": net_payable}
    })

    return OrderResponse(**order_doc)


@router.post("/dispatch/sync")
async def sync_dispatch_queue(
    user: AuthenticatedUser = Depends(get_current_user),
    tenant_ctx: TenantContext = Depends(get_tenant_context)
):
    if user.role != "DELIVERY_PARTNER":
        raise HTTPException(status_code=403, detail="Only delivery agents can sync dispatch jobs.")
    partner = await eligible_delivery_partner(tenant_ctx.tenant_id, user.demo_account)
    if not partner or str(partner["_id"]) != user.user_id:
        return {"assigned": 0}

    orders = db_manager.get_collection("orders")
    users = db_manager.get_collection("users")
    scope = {
        "tenant_id": tenant_ctx.tenant_id, "delivery_type": "DELIVERY",
        "delivery_partner_id": None, "delivery_partner_phone": None,
        "status": {"$in": ["CONFIRMED", "ACCEPTED", "READY_FOR_PICKUP", "IN_TRANSIT", "OUT_FOR_DELIVERY", "ON_HOLD"]},
        "$or": [{"demo_order": user.demo_account}, {"demo_order": None}],
    }
    assigned = 0
    candidates = await orders.find(scope).sort("created_at", -1).limit(100).to_list(100)
    for order in candidates:
        if order.get("demo_order") is None:
            buyer_id = order.get("buyer_id")
            buyer = await users.find_one(id_filter(buyer_id)) if buyer_id else None
            if bool((buyer or {}).get("demo_account")) != user.demo_account:
                continue
        result = await orders.update_one(
            {"_id": order["_id"], **scope},
            {"$set": {**assigned_partner(partner), "demo_order": user.demo_account}},
        )
        assigned += result.modified_count
    return {"assigned": assigned}


@router.put("/{order_id}/vehicle", response_model=DeliveryVehicle)
async def assign_vehicle(
    order_id: str,
    vehicle: DeliveryVehicle,
    user: AuthenticatedUser = Depends(get_current_user),
    tenant_ctx: TenantContext = Depends(get_tenant_context)
):
    if user.role != "DELIVERY_PARTNER":
        raise HTTPException(status_code=403, detail="Only the assigned delivery agent can choose a vehicle.")
    orders = db_manager.get_collection("orders")
    order = await find_accessible_order(orders, order_id, user, tenant_ctx)
    state = order.get("status")
    if state not in {"CONFIRMED", "ACCEPTED", "READY_FOR_PICKUP"}:
        raise HTTPException(status_code=409, detail="Choose or change the vehicle before departure.")
    vehicle.registration = vehicle.registration.upper()
    result = await orders.update_one(
        {"_id": order["_id"], "status": state, **order_access(user, tenant_ctx)},
        {"$set": {"delivery_vehicle": vehicle.model_dump()}},
    )
    if not result.matched_count:
        raise HTTPException(status_code=409, detail="The dispatch job changed. Refresh and try again.")
    return vehicle

@router.get("/", response_model=List[OrderResponse])
async def list_orders(
    user: AuthenticatedUser = Depends(get_current_user),
    tenant_ctx: TenantContext = Depends(get_tenant_context)
):
    orders_col = db_manager.get_collection("orders")
    docs = await orders_col.find(order_access(user, tenant_ctx)).sort("created_at", -1).to_list(100)
    return order_rows(docs, include_codes=user.is_buyer())


def order_rows(docs, *, include_codes: bool = False) -> list[OrderResponse]:
    res = []
    for d in docs:
        d["id"] = str(d["_id"])
        fin = d.get("financial_summary") or {}
        if "gross_amount" not in d:
            d["gross_amount"] = float(fin.get("gross_produce_value", 0.0))
        if "delivery_fee" not in d:
            d["delivery_fee"] = float(fin.get("delivery_fee", 0.0))
        if "platform_fee" not in d:
            d["platform_fee"] = float(fin.get("platform_fee_2_percent", 0.0))
        if "net_payable_amount" not in d:
            d["net_payable_amount"] = float(fin.get("total_buyer_paid", d["gross_amount"] + d["delivery_fee"]))
        if "payment_method" not in d:
            d["payment_method"] = "UPI" if "UPI" in d.get("payment_status", "UPI") else "COD"
        if "timeline" not in d or not d["timeline"]:
            d["timeline"] = [{"status": d.get("status", "CONFIRMED"), "timestamp": d.get("created_at", "")}]
        if "delivery_address" not in d:
            d["delivery_address"] = "Main Road, Guntur"

        # Ensure items have standard fields
        normalized_items = []
        for it in d.get("items", []):
            item_copy = dict(it)
            if "name_en" not in item_copy and "product_name_en" in item_copy:
                item_copy["name_en"] = item_copy["product_name_en"]
            if "name_te" not in item_copy and "product_name_te" in item_copy:
                item_copy["name_te"] = item_copy["product_name_te"]
            if "unit_price" not in item_copy and "price_per_unit" in item_copy:
                item_copy["unit_price"] = item_copy["price_per_unit"]
            normalized_items.append(item_copy)
        d["items"] = normalized_items
        if not include_codes:
            d["delivery_otp"] = None

        try:
            res.append(OrderResponse(**d))
        except Exception:
            pass
    return res


DISPATCH_STAGES = {
    "pending": ["CONFIRMED", "ACCEPTED", "READY_FOR_PICKUP", "ON_HOLD"],
    "transit": ["IN_TRANSIT", "OUT_FOR_DELIVERY"],
    "delivered": ["DELIVERED"],
}


@router.get("/dispatch", response_model=DispatchPage)
async def dispatch_jobs(
    stage: Literal["pending", "transit", "delivered"] = "pending",
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=50),
    search: str = Query("", max_length=100),
    user: AuthenticatedUser = Depends(get_current_user),
    tenant_ctx: TenantContext = Depends(get_tenant_context),
):
    if user.role != "DELIVERY_PARTNER":
        raise HTTPException(status_code=403, detail="Only delivery agents can view dispatch jobs.")

    orders = db_manager.get_collection("orders")
    scope = order_access(user, tenant_ctx)
    counts = dict(zip(DISPATCH_STAGES, await asyncio.gather(*[
        orders.count_documents({**scope, "status": {"$in": states}})
        for states in DISPATCH_STAGES.values()
    ])))
    filters = {**scope, "status": {"$in": DISPATCH_STAGES[stage]}}
    if search.strip():
        match = {"$regex": escape(search.strip()), "$options": "i"}
        filters["$and"] = [{"$or": [
            {field: match}
            for field in ("order_number", "buyer_name", "delivery_address", "items.name_en", "items.name_te", "items.farm_location_name", "delivery_vehicle.registration")
        ]}]
    total = await orders.count_documents(filters) if search.strip() else counts[stage]
    rows = await orders.find(filters).sort([("created_at", -1), ("_id", -1)]).skip((page - 1) * page_size).limit(page_size).to_list(page_size)
    return {"items": order_rows(rows), "total": total, "counts": counts}


@router.patch("/{order_id}/status")
async def update_order_status(
    order_id: str,
    new_status: str,
    hold_reason: Optional[str] = None,
    user: AuthenticatedUser = Depends(get_current_user),
    tenant_ctx: TenantContext = Depends(get_tenant_context)
):
    orders_col = db_manager.get_collection("orders")
    order = await find_accessible_order(orders_col, order_id, user, tenant_ctx)
    is_admin = user.role in {"SUPER_ADMIN", "STATE_ADMIN", "DISTRICT_ADMIN"}
    farmer_states = {"ACCEPTED", "READY_FOR_PICKUP", "ON_HOLD"}
    current = order.get("status")
    if user.role == "DELIVERY_PARTNER":
        transitions = {
            "READY_FOR_PICKUP": {"IN_TRANSIT", "ON_HOLD"},
            "IN_TRANSIT": {"OUT_FOR_DELIVERY", "ON_HOLD"},
            "OUT_FOR_DELIVERY": {"ON_HOLD"},
            "ON_HOLD": {order.get("status_before_hold") or "READY_FOR_PICKUP"},
        }
        if new_status not in transitions.get(current, set()):
            raise HTTPException(status_code=409, detail="That change is unavailable at the current dispatch stage.")
        if new_status in {"IN_TRANSIT", "OUT_FOR_DELIVERY"} and not order.get("delivery_vehicle"):
            raise HTTPException(status_code=409, detail="Assign a vehicle before starting transit.")
    elif not is_admin and not (user.is_farmer() and new_status in farmer_states):
        raise HTTPException(status_code=403, detail="This account cannot set that order status.")

    target_order_id = order["_id"]
    now_iso = datetime.now(timezone.utc).isoformat()
    status_msg = {
        "ACCEPTED": ("Accepted by farmer", "రైతు ఆర్డర్‌ను అంగీకరించారు"),
        "READY_FOR_PICKUP": ("Packed & ready for dispatch", "రైతు సరుకును ప్యాక్ చేశారు"),
        "IN_TRANSIT": ("Dispatched with delivery partner", "రవాణాకు బయలుదేరింది"),
        "OUT_FOR_DELIVERY": ("Out for delivery to doorstep", "డోర్‌స్టెప్ డెలివరీకి బయలుదేరింది"),
        "DELIVERED": ("Delivered to customer", "కస్టమర్‌కు చేరింది"),
        "ON_HOLD": (f"Order on hold: {hold_reason or 'Harvest/Weather delay'}", f"ఆర్డర్ నిలిపివేయబడింది: {hold_reason or 'వర్షం/కోత ఆలస్యం'}"),
        "CANCELLED": ("Cancelled", "రద్దు చేయబడింది")
    }

    en_msg, te_msg = status_msg.get(new_status, (f"Status updated to {new_status}", f"స్థితి మారింది: {new_status}"))

    update_fields = {"status": new_status, "updated_at": now_iso}
    if hold_reason is not None:
        update_fields["hold_reason"] = hold_reason
    if new_status == "ON_HOLD" and current != "ON_HOLD":
        update_fields["status_before_hold"] = current
    elif current == "ON_HOLD" and new_status != "ON_HOLD":
        update_fields.update({"status_before_hold": None, "hold_reason": None})

    result = await orders_col.update_one(
        {"_id": target_order_id, "status": current, **order_access(user, tenant_ctx)},
        {
            "$set": update_fields,
            "$push": {"timeline": {"status": new_status, "timestamp": now_iso, "message_en": en_msg, "message_te": te_msg}}
        }
    )
    if not result.matched_count:
        raise HTTPException(status_code=409, detail="The order changed. Refresh and try again.")

    # Broadcast event
    await hub.broadcast_to_tenant(tenant_ctx.tenant_id, {
        "event": "order.updated",
        "data": {"order_id": order_id, "new_status": new_status, "hold_reason": hold_reason}
    })

    return {"success": True, "order_id": order_id, "status": new_status, "hold_reason": update_fields.get("hold_reason")}


@router.post("/{order_id}/handover")
async def confirm_handover(
    order_id: str,
    payload: DeliveryHandoverRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    tenant_ctx: TenantContext = Depends(get_tenant_context),
):
    if user.role != "DELIVERY_PARTNER":
        raise HTTPException(status_code=403, detail="Only the assigned delivery agent can record handover.")
    orders = db_manager.get_collection("orders")
    order = await find_accessible_order(orders, order_id, user, tenant_ctx)
    if order.get("status") not in {"IN_TRANSIT", "OUT_FOR_DELIVERY"}:
        raise HTTPException(status_code=409, detail="This order is not in transit.")
    attempts = order.get("handover_attempts")
    if (attempts or 0) >= 5:
        raise HTTPException(status_code=429, detail="Too many incorrect codes. Contact dispatch support.")

    scope = {"_id": order["_id"], "status": order["status"], "handover_attempts": attempts, **order_access(user, tenant_ctx)}
    correct_code = order.get("delivery_otp") or ""
    if not compare_digest(payload.otp, correct_code):
        await orders.update_one(scope, {"$inc": {"handover_attempts": 1}})
        raise HTTPException(status_code=400, detail="The delivery code is incorrect.")

    now_iso = datetime.now(timezone.utc).isoformat()
    result = await orders.update_one(scope, {
        "$set": {"status": "DELIVERED", "updated_at": now_iso, "hold_reason": None, "status_before_hold": None},
        "$push": {"timeline": {"status": "DELIVERED", "timestamp": now_iso, "message_en": "Delivery handover verified"}},
    })
    if not result.matched_count:
        raise HTTPException(status_code=409, detail="The dispatch job changed. Refresh and try again.")
    return {"status": "DELIVERED"}

@router.patch("/{order_id}/address")
async def update_order_address(
    order_id: str,
    payload: AddressUpdateRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    tenant_ctx: TenantContext = Depends(get_tenant_context)
):
    orders_col = db_manager.get_collection("orders")
    if not user.is_buyer():
        raise HTTPException(status_code=403, detail="Only the buyer can change the delivery address.")
    order = await find_accessible_order(orders_col, order_id, user, tenant_ctx)
    if order.get("status") not in {"CONFIRMED", "ACCEPTED", "READY_FOR_PICKUP"}:
        raise HTTPException(status_code=409, detail="The address cannot be changed after dispatch.")

    now_iso = datetime.now(timezone.utc).isoformat()
    update_data = {
        "delivery_address": payload.delivery_address,
        "updated_at": now_iso
    }
    if payload.delivery_contact_phone:
        update_data["delivery_contact_phone"] = payload.delivery_contact_phone

    await orders_col.update_one(
        {"_id": order["_id"]},
        {
            "$set": update_data,
            "$push": {"timeline": {"status": "ADDRESS_UPDATED", "timestamp": now_iso, "message_en": "Delivery address updated by buyer", "message_te": "డెలివరీ చిరునామా నవీకరించబడింది"}}
        }
    )

    return {"success": True, "order_id": order_id, "delivery_address": payload.delivery_address}

@router.post("/{order_id}/tickets")
async def create_support_ticket(
    order_id: str,
    payload: SupportTicketRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    tenant_ctx: TenantContext = Depends(get_tenant_context)
):
    orders_col = db_manager.get_collection("orders")
    tickets_col = db_manager.get_collection("support_tickets")
    if not (user.is_buyer() or user.is_farmer()):
        raise HTTPException(status_code=403, detail="Only order participants can raise support tickets.")
    order = await find_accessible_order(orders_col, order_id, user, tenant_ctx)

    ticket_num = f"TK-{uuid.uuid4().hex[:6].upper()}"
    now_iso = datetime.now(timezone.utc).isoformat()
    ticket_doc = {
        "ticket_id": ticket_num,
        "tenant_id": tenant_ctx.tenant_id,
        "order_id": str(order["_id"]),
        "order_number": order.get("order_number", order_id),
        "raised_by_id": user.user_id,
        "raised_by_name": user.full_name or "User",
        "raised_by_role": user.role,
        "issue_type": payload.issue_type,
        "description": payload.description,
        "expected_resolution": payload.expected_resolution,
        "status": "OPEN",
        "created_at": now_iso
    }

    await tickets_col.insert_one(ticket_doc)
    await orders_col.update_one(
        {"_id": order["_id"]},
        {"$push": {"tickets": ticket_doc}}
    )

    return {"success": True, "ticket": ticket_doc}

@router.get("/tickets")
async def list_tickets(
    user: AuthenticatedUser = Depends(get_current_user),
    tenant_ctx: TenantContext = Depends(get_tenant_context)
):
    tickets_col = db_manager.get_collection("support_tickets")
    if user.role in {"SUPER_ADMIN", "STATE_ADMIN"}:
        scope = {}
    elif user.role == "DISTRICT_ADMIN":
        scope = {"tenant_id": tenant_ctx.tenant_id}
    else:
        scope = {"tenant_id": tenant_ctx.tenant_id, "raised_by_id": user.user_id}
    cursor = tickets_col.find(scope).sort("created_at", -1)
    tickets = await cursor.to_list(length=100)
    for t in tickets:
        t["id"] = str(t["_id"])
        del t["_id"]
    return tickets

@router.patch("/tickets/{ticket_id}/resolve")
async def resolve_ticket(
    ticket_id: str,
    resolution_notes: str = "Issue resolved amicably with party.",
    user: AuthenticatedUser = Depends(get_current_user),
    tenant_ctx: TenantContext = Depends(get_tenant_context)
):
    if user.role not in {"SUPER_ADMIN", "STATE_ADMIN", "DISTRICT_ADMIN"}:
        raise HTTPException(status_code=403, detail="Only administrators can resolve support tickets.")
    tickets_col = db_manager.get_collection("support_tickets")
    orders_col = db_manager.get_collection("orders")
    now_iso = datetime.now(timezone.utc).isoformat()

    scope = {"tenant_id": tenant_ctx.tenant_id} if user.role == "DISTRICT_ADMIN" else {}
    res = await tickets_col.update_one(
        {**scope, "ticket_id": ticket_id},
        {"$set": {"status": "RESOLVED", "resolution_notes": resolution_notes, "resolved_at": now_iso}}
    )
    if not res.matched_count:
        raise HTTPException(status_code=404, detail="Support ticket not found.")

    return {"success": True, "ticket_id": ticket_id, "status": "RESOLVED"}
