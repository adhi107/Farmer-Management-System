import re
from fastapi import APIRouter
from app.schemas.voice import VoiceIntentResponse, VoicePromptRequest

router = APIRouter(prefix="/voice", tags=["Telugu & English Voice Intelligence"])

COMMODITY_MAPPINGS = {
    "టమాటా": ("Tomato", "టమాటాలు"),
    "టమాటాలు": ("Tomato", "టమాటాలు"),
    "ఉల్లి": ("Onion", "ఉల్లిపాయలు"),
    "ఉల్లిపాయలు": ("Onion", "ఉల్లిపాయలు"),
    "మిర్చి": ("Chilli", "మిర్చి"),
    "మిరప": ("Chilli", "మిర్చి"),
    "బియ్యం": ("Rice", "బియ్యం"),
    "వరి": ("Paddy", "వరి"),
    "మామిడి": ("Mango", "మామిడికాయలు"),
    "tomato": ("Tomato", "టమాటాలు"),
    "tomatoes": ("Tomato", "టమాటాలు"),
    "onion": ("Onion", "ఉల్లిపాయలు"),
    "onions": ("Onion", "ఉల్లిపాయలు"),
    "chilli": ("Chilli", "మిర్చి"),
    "rice": ("Rice", "బియ్యం")
}

@router.post("/parse", response_model=VoiceIntentResponse)
async def parse_voice_command(payload: VoicePromptRequest):
    text = payload.transcript.lower().strip()

    # 1. Check for Orders intent
    if any(k in text for k in ["ఆర్డర్", "ఆర్డర్లు", "orders", "my orders"]):
        return VoiceIntentResponse(
            intent="VIEW_ORDERS",
            intent_description="View incoming and past orders",
            intent_description_te="మీ ఆర్డర్లను తెరవండి",
            confirmation_message_en="Opening your orders dashboard now.",
            confirmation_message_te="మీ ఆర్డర్ల వివరాలు తెరుస్తున్నాము.",
            suggested_action_url="/orders"
        )

    # 2. Check for Earnings intent
    if any(k in text for k in ["డబ్బులు", "ఆదాయం", "సంపాదన", "earnings", "balance", "payout"]):
        return VoiceIntentResponse(
            intent="CHECK_EARNINGS",
            intent_description="Check farmer wallet balance and settlement ledger",
            intent_description_te="మీ ఆదాయం మరియు బ్యాంకు చెల్లింపుల వివరాలు",
            confirmation_message_en="Showing your total net earnings and settlement statements.",
            confirmation_message_te="మీ నికర ఆదాయం మరియు చెల్లింపుల వివరాలు ఇక్కడ ఉన్నాయి.",
            suggested_action_url="/farmer/ledger"
        )

    # 3. Check for Market Price enquiry
    if any(k in text for k in ["ధర", "రేటు", "ధర ఎంత", "price", "rate", "cost"]):
        commodity_en, commodity_te = None, None
        for word, pair in COMMODITY_MAPPINGS.items():
            if word in text:
                commodity_en, commodity_te = pair
                break

        return VoiceIntentResponse(
            intent="CHECK_PRICE",
            intent_description=f"Check real-time market price for {commodity_en or 'produce'}",
            intent_description_te=f"{commodity_te or 'పంట'} తాజా మార్కెట్ యార్డ్ ధరలు చూడండి",
            extracted_commodity=commodity_en,
            extracted_commodity_te=commodity_te,
            confirmation_message_en=f"Comparing live AMC rates for {commodity_en or 'crops'}.",
            confirmation_message_te=f"{commodity_te or 'పంటలకు'} మార్కెట్ యార్డ్ ధరలు చూపిస్తున్నాము.",
            suggested_action_url="/prices"
        )

    # 4. Check for Selling / Listing produce
    if any(k in text for k in ["అమ్మాలి", "అమ్ముతాను", "sell", "listing", "ఉన్నాయి"]):
        commodity_en, commodity_te = None, None
        for word, pair in COMMODITY_MAPPINGS.items():
            if word in text:
                commodity_en, commodity_te = pair
                break

        # Extract number for quantity or price
        numbers = re.findall(r"\d+", text)
        qty = float(numbers[0]) if numbers else 100.0

        return VoiceIntentResponse(
            intent="SELL_PRODUCE",
            intent_description=f"Add produce listing for {commodity_en or 'harvest'}",
            intent_description_te=f"{commodity_te or 'పంటను'} విక్రయించడానికి నమోదు చేయండి",
            extracted_commodity=commodity_en,
            extracted_commodity_te=commodity_te,
            extracted_quantity=qty,
            confirmation_message_en=f"Ready to list {qty} kg of {commodity_en or 'produce'}. Please review details.",
            confirmation_message_te=f"{qty} కేజీల {commodity_te or 'పంట'} అమ్మకానికి నమోదు చేయడానికి సిద్ధంగా ఉంది.",
            suggested_action_url="/farmer/add-product"
        )

    # Fallback / General
    return VoiceIntentResponse(
        intent="GENERAL_ASSIST",
        intent_description="Voice assistant listening",
        intent_description_te="రైతు మిత్ర వాయిస్ అసిస్టెంట్ సహాయం",
        confirmation_message_en="How may I help you today? You can say 'Sell 100 kg Tomatoes' or 'Show my orders'.",
        confirmation_message_te="నమస్కారం! 'టమాటాలు అమ్మాలి' లేదా 'నా ఆర్డర్లు చూపించు' అని పలకండి.",
        suggested_action_url="/marketplace"
    )

