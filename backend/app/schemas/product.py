from typing import List, Optional
from pydantic import BaseModel, Field

class ProductCreate(BaseModel):
    category_slug: str
    name_en: str
    name_te: str
    description: Optional[str] = ""
    variety: Optional[str] = "Standard"
    total_quantity: float = Field(..., gt=0, description="In unit specified, e.g. kg or quintal")
    unit: str = Field(default="kg", description="kg, quintal, bag, box")
    price_per_unit: float = Field(..., gt=0, description="Price per unit in INR (₹)")
    min_order_quantity: float = Field(default=1.0, gt=0)
    harvest_date: Optional[str] = None
    shelf_life_days: int = Field(default=7, ge=1)
    estimated_expiry_date: Optional[str] = None
    freshness_score: float = Field(default=95.0, ge=0, le=100)
    is_clearance_deal: bool = False
    discount_percentage: float = Field(default=0.0, ge=0, le=90)
    storage_advice_en: Optional[str] = "Keep in a cool ventilated place"
    storage_advice_te: Optional[str] = "చల్లని మరియు గాలి వెలుతురు ఉన్న ప్రదేశంలో ఉంచండి"
    images: List[str] = Field(default_factory=list)
    quality_grade: str = Field(default="Grade A")
    organic_certified: bool = False
    delivery_available: bool = True
    pickup_available: bool = True
    district: Optional[str] = "Guntur"
    mandal: Optional[str] = None
    village: Optional[str] = None
    farm_location_name: Optional[str] = "Guntur Rythu Field"
    pesticide_disclosure: Optional[str] = "Zero chemical residue / Organic bio-neem spray"

class ProductUpdate(BaseModel):
    name_en: Optional[str] = None
    name_te: Optional[str] = None
    variety: Optional[str] = None
    price_per_unit: Optional[float] = None
    available_quantity: Optional[float] = None
    shelf_life_days: Optional[int] = None
    quality_grade: Optional[str] = None
    storage_advice_en: Optional[str] = None
    storage_advice_te: Optional[str] = None
    images: Optional[List[str]] = None
    status: Optional[str] = None
    description: Optional[str] = None
    is_clearance_deal: Optional[bool] = None
    discount_percentage: Optional[float] = None

class ProductResponse(BaseModel):
    id: str
    tenant_id: Optional[str] = "tenant_guntur"
    farmer_id: Optional[str] = "farmer_1"
    farmer_name: Optional[str] = "Verified Farmer"
    farmer_phone: Optional[str] = "+919876543201"
    category_slug: str
    name_en: str
    name_te: str
    description: Optional[str] = ""
    variety: Optional[str] = "Standard"
    total_quantity: float
    available_quantity: float
    reserved_quantity: Optional[float] = 0.0
    sold_quantity: Optional[float] = 0.0
    unit: str
    price_per_unit: float
    min_order_quantity: Optional[float] = 1.0
    quality_grade: Optional[str] = "Grade A"
    organic_certified: Optional[bool] = False
    status: Optional[str] = "ACTIVE"
    images: List[str] = Field(default_factory=list)
    delivery_available: Optional[bool] = True
    pickup_available: Optional[bool] = True
    district: Optional[str] = "Guntur"
    harvest_date: Optional[str] = None
    shelf_life_days: Optional[int] = 7
    estimated_expiry_date: Optional[str] = None
    freshness_score: Optional[float] = 95.0
    is_clearance_deal: Optional[bool] = False
    discount_percentage: Optional[float] = 0.0
    storage_advice_en: Optional[str] = None
    storage_advice_te: Optional[str] = None
    farm_location_name: Optional[str] = None
    pesticide_disclosure: Optional[str] = None
    created_at: Optional[str] = None
