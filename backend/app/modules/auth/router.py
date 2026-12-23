import re
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from pymongo.errors import DuplicateKeyError
from app.core.config import settings
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    get_password_hash,
    verify_password,
)
from app.database.mongodb import db_manager, id_filter
from app.dependencies.auth import AuthenticatedUser, get_current_user
from app.schemas.auth import (
    LoginRequest,
    RefreshRequest,
    RegisterRequest,
    TokenResponse,
)

router = APIRouter(prefix="/auth", tags=["Authentication & Identity"])

@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def register_user(payload: RegisterRequest):
    users_col = db_manager.get_collection("users")
    tenants_col = db_manager.get_collection("tenants")

    role = payload.role.upper()
    if role not in {"FARMER", "CUSTOMER", "BUSINESS_BUYER", "RETAILER", "WHOLESALER", "DELIVERY_PARTNER"}:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="This role cannot self-register.")

    # Check if user already exists
    existing = await users_col.find_one({"phone": payload.phone})
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A user with this mobile number already exists."
        )

    if payload.username and await users_col.find_one({"username": payload.username}):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A user with this username already exists."
        )

    # Determine tenant
    tenant_id = payload.tenant_id
    if not tenant_id:
        # Auto-assign district tenant if selected, else default state tenant
        if payload.district:
            district_tenant = await tenants_col.find_one({"district": payload.district})
            tenant_id = district_tenant["tenant_id"] if district_tenant else settings.DEFAULT_TENANT_ID
        else:
            tenant_id = settings.DEFAULT_TENANT_ID

    now_iso = datetime.now(timezone.utc).isoformat()
    new_user = {
        "phone": payload.phone,
        "full_name": payload.full_name,
        "role": role,
        "tenant_id": tenant_id,
        "password_hash": get_password_hash(payload.password),
        "preferred_language": payload.preferred_language,
        "district": payload.district,
        "mandal": payload.mandal,
        "village": payload.village,
        "verification_status": "PENDING" if role == "FARMER" else "VERIFIED",
        "status": "ACTIVE",
        "created_at": now_iso
    }

    if payload.username:
        new_user["username"] = payload.username

    try:
        insert_res = await users_col.insert_one(new_user)
    except DuplicateKeyError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A user with these account details already exists."
        ) from exc
    user_id = str(insert_res.inserted_id)

    access_token = create_access_token(
        subject=user_id,
        role=new_user["role"],
        tenant_id=tenant_id,
        phone=new_user["phone"]
    )
    refresh_token = create_refresh_token(subject=user_id, tenant_id=tenant_id)

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user_id=user_id,
        role=new_user["role"],
        tenant_id=tenant_id,
        phone=new_user["phone"],
        full_name=new_user["full_name"],
        preferred_language=new_user["preferred_language"], district=new_user.get("district")
    )

@router.post("/login", response_model=TokenResponse)
async def login_user(payload: LoginRequest):
    users_col = db_manager.get_collection("users")
    if payload.username is None:
        user = await users_col.find_one({"phone": payload.phone})
    else:
        identifier = payload.username.strip()
        if re.fullmatch(r"\+?[0-9]{10,13}", identifier):
            user = await users_col.find_one({"phone": identifier})
        else:
            user = await users_col.find_one({"username": identifier.lower()})

    if not user or (user.get("demo_account") and not settings.demo_profiles_enabled) or not verify_password(payload.password, user.get("password_hash", "")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password."
        )

    if user.get("status") == "SUSPENDED":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is suspended. Please contact administrator."
        )

    user_id = str(user["_id"])
    tenant_id = user.get("tenant_id") or settings.DEFAULT_TENANT_ID

    access_token = create_access_token(
        subject=user_id,
        role=user["role"],
        tenant_id=tenant_id,
        phone=user["phone"],
        extra_claims={"demo_account": True} if user.get("demo_account") else None
    )
    refresh_token = create_refresh_token(subject=user_id, tenant_id=tenant_id)

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user_id=user_id,
        role=user["role"],
        tenant_id=tenant_id,
        phone=user["phone"],
        full_name=user.get("full_name", "Rythu User"),
        preferred_language=user.get("preferred_language", "te"), district=user.get("district"),
        demo_account=bool(user.get("demo_account"))
    )

@router.post("/refresh", response_model=dict)
async def refresh_access_token(payload: RefreshRequest):
    try:
        decoded = decode_token(payload.refresh_token)
        if decoded.get("type") != "refresh":
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token type.")
        user_id = decoded.get("sub")
        users_col = db_manager.get_collection("users")
        user = await users_col.find_one(id_filter(user_id))
        if not user or user.get("status") == "SUSPENDED" or (user.get("demo_account") and not settings.demo_profiles_enabled):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found.")

        new_access = create_access_token(
            subject=user_id,
            role=user["role"],
            tenant_id=user.get("tenant_id", settings.DEFAULT_TENANT_ID),
            phone=user["phone"],
            extra_claims={"demo_account": True} if user.get("demo_account") else None
        )
        return {"access_token": new_access, "token_type": "bearer"}
    except Exception:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token expired or invalid.")

@router.get("/me")
async def get_my_profile(current_user: AuthenticatedUser = Depends(get_current_user)):
    users_col = db_manager.get_collection("users")
    user = await users_col.find_one({"phone": current_user.phone})
    if not user:
        # Fallback to token claims
        return {
            "id": current_user.user_id,
            "phone": current_user.phone,
            "role": current_user.role,
            "tenant_id": current_user.tenant_id
        }
    user["id"] = str(user.pop("_id"))
    user.pop("password_hash", None)
    return user

