from typing import Optional
from pydantic import BaseModel

class VoicePromptRequest(BaseModel):
    transcript: str
    language: str = "te"  # te or en

class VoiceIntentResponse(BaseModel):
    intent: str  # SELL_PRODUCE, CHECK_PRICE, VIEW_ORDERS, CHECK_EARNINGS, UNKNOWN
    intent_description: str
    intent_description_te: str
    extracted_commodity: Optional[str] = None
    extracted_commodity_te: Optional[str] = None
    extracted_quantity: Optional[float] = None
    extracted_price: Optional[float] = None
    confirmation_message_en: str
    confirmation_message_te: str
    suggested_action_url: Optional[str] = None

