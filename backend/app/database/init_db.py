import logging
from datetime import datetime, timezone
from app.database.mongodb import db_manager
from app.core.security import get_password_hash
from app.core.config import settings
from app.database.seed_profiles import seed_demo_profiles

logger = logging.getLogger("rythuconnect.init_db")

async def init_database():
    logger.info("Initializing database collections, indexes, and default records...")
    
    tenants_col = db_manager.get_collection("tenants")
    users_col = db_manager.get_collection("users")
    categories_col = db_manager.get_collection("product_categories")
    markets_col = db_manager.get_collection("markets")
    
    await users_col.create_index("username", unique=True, sparse=True)
    await db_manager.get_collection("farmer_profiles").create_index([("tenant_id", 1), ("verification_status", 1), ("full_name", 1)])
    await db_manager.get_collection("freight_routes").create_index([("tenant_id", 1), ("owner_id", 1), ("updated_at", -1), ("route_id", 1)])
    await db_manager.get_collection("orders").create_index([("delivery_partner_id", 1), ("created_at", -1)])

    # 1. Root Geographic Tenant (Andhra Pradesh)
    ap_root = await tenants_col.find_one({"tenant_id": "tenant_ap_root"})
    if not ap_root:
        await tenants_col.insert_one({
            "tenant_id": "tenant_ap_root",
            "name": "Andhra Pradesh State Agriculture Dept",
            "name_te": "ఆంధ్రప్రదేశ్ వ్యవసాయ మార్కెటింగ్ శాఖ",
            "code": "AP-STATE",
            "type": "STATE",
            "state": "Andhra Pradesh",
            "status": "ACTIVE",
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        logger.info("Seeded Andhra Pradesh Root Tenant.")

    # 2. Key Agricultural District Tenants (Guntur, Krishna, Kurnool)
    districts = [
        {"tenant_id": "tenant_guntur", "name": "Guntur District Hub", "name_te": "గుంటూరు జిల్లా", "code": "AP-GNT", "district": "Guntur"},
        {"tenant_id": "tenant_krishna", "name": "Krishna District Hub", "name_te": "కృష్ణా జిల్లా", "code": "AP-KRI", "district": "Krishna"},
        {"tenant_id": "tenant_kurnool", "name": "Kurnool District Hub", "name_te": "కర్నూలు జిల్లా", "code": "AP-KRN", "district": "Kurnool"}
    ]
    for dist in districts:
        existing = await tenants_col.find_one({"tenant_id": dist["tenant_id"]})
        if not existing:
            await tenants_col.insert_one({
                "tenant_id": dist["tenant_id"],
                "parent_tenant_id": "tenant_ap_root",
                "name": dist["name"],
                "name_te": dist["name_te"],
                "code": dist["code"],
                "type": "DISTRICT",
                "state": "Andhra Pradesh",
                "district": dist["district"],
                "status": "ACTIVE",
                "created_at": datetime.now(timezone.utc).isoformat()
            })

    # 3. Super Admin User
    admin_phone = "+919876543210"
    admin = await users_col.find_one({"phone": admin_phone})
    if settings.demo_profiles_enabled and not admin:
        await users_col.insert_one({
            "phone": admin_phone,
            "full_name": "RythuConnect SuperAdmin",
            "full_name_te": "రైతు కనెక్ట్ అడ్మిన్",
            "role": "SUPER_ADMIN",
            "tenant_id": "tenant_ap_root",
            "password_hash": get_password_hash("Admin@123"),
            "preferred_language": "te",
            "status": "ACTIVE",
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        logger.info("Seeded SuperAdmin user (+919876543210 / Admin@123).")

    await seed_demo_profiles()

    # 4. Standard Categories with bilingual names
    categories = [
        {"slug": "vegetables", "name_en": "Vegetables", "name_te": "కూరగాయలు", "icon": "Carrot"},
        {"slug": "fruits", "name_en": "Fruits", "name_te": "పండ్లు", "icon": "Apple"},
        {"slug": "grains", "name_en": "Grains & Rice", "name_te": "ధాన్యాలు & బియ్యం", "icon": "Wheat"},
        {"slug": "pulses", "name_en": "Pulses & Dal", "name_te": "పప్పు దినుసులు", "icon": "Bean"},
        {"slug": "spices", "name_en": "Spices & Chillies", "name_te": "మసాలాలు & మిరప", "icon": "Flame"},
        {"slug": "oilseeds", "name_en": "Oil Seeds", "name_te": "నూనె గింజలు", "icon": "Droplet"}
    ]
    for cat in categories:
        existing = await categories_col.find_one({"slug": cat["slug"]})
        if not existing:
            cat["created_at"] = datetime.now(timezone.utc).isoformat()
            await categories_col.insert_one(cat)

    # 5. Seed Market Yards (Guntur Mirchi Yard, Vijayawada Rythu Bazar)
    yards = [
        {"yard_id": "yard_guntur_amc", "name": "Guntur Mirchi Yard (AMC)", "name_te": "గుంటూరు మిర్చి యార్డ్", "district": "Guntur"},
        {"yard_id": "yard_swaraj_maidan", "name": "Vijayawada Swaraj Maidan Rythu Bazar", "name_te": "విజయవాడ స్వరాజ్ మైదాన్ రైతు బజార్", "district": "Krishna"}
    ]
    for y in yards:
        existing = await markets_col.find_one({"yard_id": y["yard_id"]})
        if not existing:
            y["created_at"] = datetime.now(timezone.utc).isoformat()
            await markets_col.insert_one(y)
    
    logger.info("Database initialization completed successfully.")

