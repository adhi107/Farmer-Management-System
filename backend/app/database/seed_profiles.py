import logging
from datetime import datetime, timezone

from pymongo.errors import DuplicateKeyError

from app.core.config import settings
from app.core.security import get_password_hash
from app.database.mongodb import db_manager

logger = logging.getLogger("rythuconnect.seed_profiles")

DEMO_PASSWORD = "12345"
DEMO_PROFILES = (
    ("farmer", "+910000000101", "Venkateswarlu", "FARMER", "tenant_guntur", "Guntur"),
    ("wholeseller", "+910000000102", "Vijay Supermarket", "WHOLESALER", "tenant_guntur", "Guntur"),
    ("superadmin", "+910000000103", "RythuConnect Super Admin", "SUPER_ADMIN", "tenant_ap_root", None),
    ("customer", "+910000000104", "Lakshmi Devi", "CUSTOMER", "tenant_guntur", "Guntur"),
    ("collector", "+910000000105", "Guntur District Collector", "DISTRICT_ADMIN", "tenant_guntur", "Guntur"),
    ("deliveryagent", "+910000000106", "Siva Kumar", "DELIVERY_PARTNER", "tenant_guntur", "Guntur"),
)

DEMO_PRODUCE = (
    ("prod_tomato_guntur", "Fresh Country Tomatoes", "తాజా నాటు టమాటాలు", "vegetables", "Tenali Mandi, Guntur", "Guntur", 22, 450, "kg", 0),
    ("prod_chilli_guntur", "Guntur Teja Dry Red Chilli", "గుంటూరు తేజ ఎండు మిర్చి", "spices", "Mirchi Yard, Guntur", "Guntur", 165, 320, "kg", 0),
    ("prod_onion_kurnool", "Kurnool Red Onions", "కర్నూలు ఎర్ర ఉల్లిపాయలు", "vegetables", "Nandyal Mandi, Kurnool", "Kurnool", 28, 280, "kg", 0),
    ("prod_mango_banganapalli", "Banganapalli GI Mangoes", "బంగినపల్లి మామిడి పండ్లు", "fruits", "Banganapalle Orchards", "Kurnool", 75, 600, "kg", 0),
    ("prod_paddy_sona_masoori", "Sona Masoori Raw Paddy Rice", "సోనా మసూరి వరి బియ్యం", "grains", "Tenali Krishna Canal Basin", "Guntur", 48, 1200, "kg", 0),
    ("prod_gongura_tenali", "Fresh Country Red Gongura", "గుంటూరు నాటు ఎర్ర గోంగూర", "vegetables", "Kollipara, Guntur", "Guntur", 18, 180, "bunch", 20),
    ("prod_papaya_red_lady", "Red Lady Sweet Papaya", "తీపి బొప్పాయి పండ్లు", "fruits", "Panyam Fruit Orchards", "Kurnool", 25, 300, "kg", 25),
    ("prod_turmeric_duggirala", "Duggirala Pure Turmeric Fingers", "దుగ్గిరాల పసుపు కొమ్ములు", "spices", "Duggirala Farm Gate, Guntur", "Guntur", 130, 250, "kg", 0),
)


async def seed_demo_profiles() -> None:
    if not settings.demo_profiles_enabled:
        return

    users = db_manager.get_collection("users")
    for username, phone, full_name, role, tenant_id, district in DEMO_PROFILES:
        existing = await users.find_one({"$or": [{"username": username}, {"phone": phone}]})
        if existing:
            if not existing.get("demo_account"):
                logger.warning("Skipped demo profile %s because its identifier is already in use.", username)
            continue

        try:
            await users.insert_one({
                "username": username,
                "phone": phone,
                "full_name": full_name,
                "role": role,
                "tenant_id": tenant_id,
                "district": district,
                "state": settings.DEFAULT_STATE,
                "preferred_language": "te",
                "verification_status": "VERIFIED",
                "status": "ACTIVE",
                "demo_account": True,
                "password_hash": get_password_hash(DEMO_PASSWORD),
                "created_at": datetime.now(timezone.utc).isoformat(),
            })
        except DuplicateKeyError:
            logger.info("Demo profile %s was seeded by another worker.", username)

    farmer = await users.find_one({"username": "farmer", "demo_account": True})
    if not farmer:
        return

    user_id = str(farmer["_id"])
    products = db_manager.get_collection("products")
    for product_id, name_en, name_te, category, location, district, price, stock, unit, discount in DEMO_PRODUCE:
        if await products.find_one({"_id": product_id}):
            continue
        try:
            await products.insert_one({
                "_id": product_id, "demo_product": True, "status": "ACTIVE",
                "farmer_id": user_id, "farmer_name": farmer["full_name"], "farmer_phone": farmer["phone"],
                "tenant_id": farmer["tenant_id"], "district": district, "farm_location_name": location,
                "name_en": name_en, "name_te": name_te, "category_slug": category,
                "price_per_unit": price, "total_quantity": stock, "available_quantity": stock, "unit": unit,
                "is_clearance_deal": bool(discount), "discount_percentage": discount,
            })
        except DuplicateKeyError:
            continue

    profiles = db_manager.get_collection("farmer_profiles")
    if await profiles.find_one({"user_id": user_id}):
        return

    await profiles.update_one(
        {"_id": f"demo_farmer_{user_id}"},
        {"$set": {
            "user_id": user_id,
            "tenant_id": farmer["tenant_id"],
            "full_name": farmer["full_name"],
            "phone": farmer["phone"],
            "state": settings.DEFAULT_STATE,
            "district": farmer["district"],
            "mandal": "Tenali",
            "village": "Kollipara",
            "farm_size_acres": 4.5,
            "farming_category": "ORGANIC",
            "main_crops": ["Tomato", "Chilli", "Paddy"],
            "pattadar_passbook_number": "DEMO-GNT-0101",
            "verification_status": "VERIFIED",
            "trust_score": 98.0,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }},
        upsert=True,
    )
