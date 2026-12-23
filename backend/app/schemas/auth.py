from typing import Optional
from pydantic import BaseModel, Field, field_validator, model_validator

class RegisterRequest(BaseModel):
    phone: str = Field(..., pattern=r"^\+?[0-9]{10,13}$")
    password: str = Field(..., min_length=6)
    full_name: str
    role: str = Field(default="FARMER", description="FARMER, CUSTOMER, BUSINESS_BUYER, RETAILER, WHOLESALER, DELIVERY_PARTNER")
    preferred_language: str = Field(default="te", description="te or en")
    tenant_id: Optional[str] = None
    district: Optional[str] = "Guntur"
    mandal: Optional[str] = None
    village: Optional[str] = None

    username: Optional[str] = Field(default=None, pattern=r"^[a-z][a-z0-9_.-]{2,31}$")

    @field_validator("username", mode="before")
    @classmethod
    def normalize_username(cls, value):
        return value.strip().lower() if isinstance(value, str) else value


class LoginRequest(BaseModel):
    phone: Optional[str] = None
    username: Optional[str] = Field(default=None, max_length=64)
    password: str
    tenant_id: Optional[str] = None

    @model_validator(mode="after")
    def require_login_identifier(self):
        if not (self.username or self.phone):
            raise ValueError("A username or mobile number is required.")
        return self

class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user_id: str
    role: str
    tenant_id: str
    phone: str
    full_name: str
    preferred_language: str
    district: Optional[str] = None
    demo_account: bool = False

class RefreshRequest(BaseModel):
    refresh_token: str

