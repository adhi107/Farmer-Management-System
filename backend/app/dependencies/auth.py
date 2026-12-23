from typing import List, Optional
from fastapi import Depends, HTTPException, Security, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError
from app.core.config import settings
from app.core.security import decode_token
from app.database.mongodb import db_manager

security_scheme = HTTPBearer(auto_error=False)

class AuthenticatedUser:
    def __init__(self, data: dict):
        self.user_id = str(data.get("sub") or data.get("_id"))
        self.phone = data.get("phone")
        self.role = data.get("role")
        self.tenant_id = data.get("tenant_id")
        self.full_name = data.get("full_name")
        self.demo_account = data.get("demo_account") is True
        self.raw_data = data

    def is_super_admin(self) -> bool:
        return self.role == "SUPER_ADMIN"

    def is_farmer(self) -> bool:
        return self.role in ["FARMER", "FPO_ADMIN", "FPO_MEMBER"]

    def is_buyer(self) -> bool:
        return self.role in ["CUSTOMER", "RETAILER", "WHOLESALER", "BUSINESS_BUYER"]

async def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Security(security_scheme)
) -> AuthenticatedUser:
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication credentials were not provided.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    token = credentials.credentials
    try:
        payload = decode_token(token)
        user_id = payload.get("sub")
        role = payload.get("role")
        tenant_id = payload.get("tenant_id")
        phone = payload.get("phone")

        if not user_id or not role or (payload.get("demo_account") and not settings.demo_profiles_enabled):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token claims."
            )
        
        return AuthenticatedUser({
            "sub": user_id,
            "role": role,
            "tenant_id": tenant_id,
            "phone": phone,
            "demo_account": payload.get("demo_account")
        })
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials or token expired."
        )

def require_roles(allowed_roles: List[str]):
    def role_checker(user: AuthenticatedUser = Depends(get_current_user)):
        if user.is_super_admin():
            return user
        if user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Role '{user.role}' is not authorized to access this resource."
            )
        return user
    return role_checker

