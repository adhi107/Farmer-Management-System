from typing import List, Literal, Optional
from pydantic import BaseModel, ConfigDict, Field

class OrderItemInput(BaseModel):
    product_id: str
    quantity: float = Field(..., gt=0)

class CheckoutRequest(BaseModel):
    items: List[OrderItemInput]
    delivery_type: Literal["DELIVERY", "PICKUP"] = "DELIVERY"
    delivery_address: Optional[str] = "Main Road, Guntur"
    delivery_contact_phone: Optional[str] = None
    payment_method: str = Field(default="UPI", description="UPI, GATEWAY, CASH_ON_DELIVERY")
    buyer_notes: Optional[str] = None

class ReserveStockRequest(BaseModel):
    product_id: str
    quantity: float = Field(..., gt=0)

class SupportTicketRequest(BaseModel):
    order_id: str
    issue_type: str
    description: str
    expected_resolution: Optional[str] = "REPLACEMENT"

class AddressUpdateRequest(BaseModel):
    delivery_address: str
    delivery_contact_phone: Optional[str] = None

class DeliveryVehicle(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    registration: str = Field(min_length=3, max_length=30)
    model: str = Field(min_length=1, max_length=100)


class DeliveryHandoverRequest(BaseModel):
    otp: str = Field(pattern=r"^[0-9]{4,6}$")


class OrderResponse(BaseModel):
    id: str
    order_number: str
    tenant_id: str
    buyer_id: str
    buyer_name: str
    buyer_phone: str
    items: List[dict]
    gross_amount: float
    delivery_fee: float
    platform_fee: float
    net_payable_amount: float
    status: str
    payment_status: str
    payment_method: str
    delivery_type: str
    delivery_address: Optional[str] = None
    delivery_contact_phone: Optional[str] = None
    delivery_otp: Optional[str] = None
    delivery_vehicle: Optional[DeliveryVehicle] = None
    status_before_hold: Optional[str] = None
    hold_reason: Optional[str] = None
    created_at: str
    timeline: List[dict] = Field(default_factory=list)
    tickets: List[dict] = Field(default_factory=list)


class DispatchPage(BaseModel):
    items: List[OrderResponse]
    total: int
    counts: dict[str, int]
