from typing import Optional
from pydantic import BaseModel

class PriceComparisonRequest(BaseModel):
    commodity: str
    quantity: float = 100.0
    farmer_asking_price: float
    district: Optional[str] = "Guntur"

class PriceComparisonResponse(BaseModel):
    commodity: str
    farmer_asking_price: float
    local_amc_min: float
    local_amc_max: float
    local_amc_modal: float
    nearby_buyer_average: float
    estimated_gross: float
    estimated_platform_fee: float
    estimated_net_farmer_earning: float
    price_recommendation: str
    price_recommendation_te: str
    data_source: str
    updated_at: str

