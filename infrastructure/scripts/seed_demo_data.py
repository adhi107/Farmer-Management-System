"""
RythuConnect Complete Digital Agricultural Marketplace Ecosystem
Master Data Seeding Script
Populates high-volume, realistic agricultural data for ALL modules:
1. Multi-Tenant Hierarchy (Platform, State, Districts, FPOs)
2. Users across all roles (Farmers, Customers, B2B Wholesalers, Delivery Fleet, Admins)
3. Farmer Profiles with Land KYC, Acreage, Pattadar Passbooks & Soil Types
4. Product Categories (Vegetables, Fruits, Grains, Pulses, Spices, Dairy, Clearance)
5. Dynamic Crop Master Registry (Futuristic crops: Dragon Fruit, Chia, Moringa, etc.)
6. Comprehensive Agricultural Produce Listings with shelf-life expiry & clearance discounts
7. Market Yard Prices & AP Agmarknet AMC Benchmarks
8. Order Management Lifecycles with Dual-OTPs (Pickup & Delivery)
9. Double-Entry Accounting Financial Ledger (2% transparent fee, 98% farmer credit)
10. B2B Wholesale Buyer Bids & RFQ Negotiations
11. Quality Inspection Disputes & Resolutions
12. Immutable Tenancy Security Audit Logs
"""
import asyncio
import os
import sys
import io
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '../../backend')))
if sys.platform == "win32":
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

from app.database.mongodb import db_manager
from app.database.init_db import init_database
from app.core.security import get_password_hash

async def seed_data():
    print("🌱 Connecting to MongoDB...")
    await db_manager.connect()
    await init_database()

    tenants_col = db_manager.get_collection("tenants")
    users_col = db_manager.get_collection("users")
    farmers_col = db_manager.get_collection("farmer_profiles")
    categories_col = db_manager.get_collection("product_categories")
    crops_col = db_manager.get_collection("crop_master")
    products_col = db_manager.get_collection("products")
    prices_col = db_manager.get_collection("market_prices")
    orders_col = db_manager.get_collection("orders")
    ledger_col = db_manager.get_collection("financial_ledger")
    offers_col = db_manager.get_collection("buyer_offers")
    disputes_col = db_manager.get_collection("disputes")
    audit_col = db_manager.get_collection("audit_logs")

    now = datetime.now(timezone.utc)
    now_iso = now.isoformat()

    # 1. SEED MULTI-TENANT HIERARCHY
    print("🏛️ [1/12] Seeding Multi-Tenant Hierarchy (Platform, Districts, FPOs)...")
    tenants_data = [
        {
            "tenant_id": "tenant_ap_root",
            "name": "Andhra Pradesh State Agricultural Command Platform",
            "name_te": "ఆంధ్రప్రదేశ్ రాష్ట్ర వ్యవసాయ కమాండ్ ప్లాట్‌ఫారమ్",
            "code": "AP-ROOT",
            "type": "STATE",
            "parent_tenant_id": None,
            "district": "All AP",
            "status": "ACTIVE"
        },
        {
            "tenant_id": "tenant_guntur",
            "name": "Guntur District Agricultural Hub",
            "name_te": "గుంటూరు జిల్లా వ్యవసాయ హబ్",
            "code": "AP-GNT",
            "type": "DISTRICT",
            "parent_tenant_id": "tenant_ap_root",
            "district": "Guntur",
            "status": "ACTIVE"
        },
        {
            "tenant_id": "tenant_krishna",
            "name": "Krishna District Agricultural Hub",
            "name_te": "కృష్ణా జిల్లా వ్యవసాయ హబ్",
            "code": "AP-KRI",
            "type": "DISTRICT",
            "parent_tenant_id": "tenant_ap_root",
            "district": "Krishna",
            "status": "ACTIVE"
        },
        {
            "tenant_id": "tenant_kurnool",
            "name": "Kurnool District Agricultural Hub",
            "name_te": "కర్నూలు జిల్లా వ్యవసాయ హబ్",
            "code": "AP-KNL",
            "type": "DISTRICT",
            "parent_tenant_id": "tenant_ap_root",
            "district": "Kurnool",
            "status": "ACTIVE"
        },
        {
            "tenant_id": "tenant_godavari",
            "name": "Godavari Regional Agricultural Hub",
            "name_te": "గోదావరి ప్రాంతీయ వ్యవసాయ హబ్",
            "code": "AP-GDV",
            "type": "DISTRICT",
            "parent_tenant_id": "tenant_ap_root",
            "district": "East Godavari",
            "status": "ACTIVE"
        },
        {
            "tenant_id": "tenant_fpo_tenali",
            "name": "Tenali Organic Farmers Producer Organization (FPO)",
            "name_te": "తెనాలి సేంద్రీయ రైతుల ఉత్పత్తిదారుల సంస్థ (FPO)",
            "code": "FPO-TNL",
            "type": "FPO",
            "parent_tenant_id": "tenant_guntur",
            "district": "Guntur",
            "status": "ACTIVE"
        }
    ]
    for t in tenants_data:
        t["created_at"] = now_iso
        await tenants_col.update_one({"tenant_id": t["tenant_id"]}, {"$set": t}, upsert=True)
        print(f"  + Tenant: {t['name']} ({t['code']})")

    # 2. SEED USERS ACROSS ALL ROLES
    print("👥 [2/12] Seeding Users for all Personas & Roles...")
    users_data = [
        # Farmers
        {
            "phone": "+919876543201",
            "password_hash": get_password_hash("Farmer@123"),
            "full_name": "వెంకటేశ్వర్లు (Venkateswarlu)",
            "role": "FARMER",
            "tenant_id": "tenant_guntur",
            "preferred_language": "te",
            "district": "Guntur",
            "mandal": "Tenali",
            "village": "Kollipara",
            "status": "ACTIVE",
            "verification_status": "VERIFIED"
        },
        {
            "phone": "+919848012345",
            "password_hash": get_password_hash("Farmer@123"),
            "full_name": "సుబ్బారావు (Subba Rao)",
            "role": "FARMER",
            "tenant_id": "tenant_krishna",
            "preferred_language": "te",
            "district": "Krishna",
            "mandal": "Gudivada",
            "village": "Chilakalapudi",
            "status": "ACTIVE",
            "verification_status": "VERIFIED"
        },
        {
            "phone": "+919988776655",
            "password_hash": get_password_hash("Farmer@123"),
            "full_name": "రాఘవేంద్ర (Raghavendra)",
            "role": "FARMER",
            "tenant_id": "tenant_kurnool",
            "preferred_language": "te",
            "district": "Kurnool",
            "mandal": "Nandyal",
            "village": "Panyam",
            "status": "ACTIVE",
            "verification_status": "VERIFIED"
        },
        {
            "phone": "+919849098490",
            "password_hash": get_password_hash("Farmer@123"),
            "full_name": "అప్పారావు నాయుడు (Apparao Naidu)",
            "role": "FARMER",
            "tenant_id": "tenant_godavari",
            "preferred_language": "te",
            "district": "East Godavari",
            "mandal": "Kadiyam",
            "village": "Veeravaram",
            "status": "ACTIVE",
            "verification_status": "VERIFIED"
        },
        # Consumers
        {
            "phone": "+919123456789",
            "password_hash": get_password_hash("Customer@123"),
            "full_name": "లక్ష్మి దేవి (Lakshmi Devi)",
            "role": "CUSTOMER",
            "tenant_id": "tenant_krishna",
            "preferred_language": "te",
            "district": "Krishna",
            "mandal": "Vijayawada Urban",
            "status": "ACTIVE",
            "verification_status": "VERIFIED"
        },
        {
            "phone": "+919345678901",
            "password_hash": get_password_hash("Customer@123"),
            "full_name": "రాజేష్ వర్మ (Rajesh Varma)",
            "role": "CUSTOMER",
            "tenant_id": "tenant_guntur",
            "preferred_language": "en",
            "district": "Guntur",
            "mandal": "Guntur Urban",
            "status": "ACTIVE",
            "verification_status": "VERIFIED"
        },
        # Wholesalers / B2B
        {
            "phone": "+919988112233",
            "password_hash": get_password_hash("Business@123"),
            "full_name": "విజయ్ సూపర్ మార్కెట్ (Vijay Supermarket Procurement)",
            "role": "WHOLESALER",
            "tenant_id": "tenant_guntur",
            "preferred_language": "en",
            "district": "Guntur",
            "status": "ACTIVE",
            "verification_status": "VERIFIED"
        },
        {
            "phone": "+919440112233",
            "password_hash": get_password_hash("Business@123"),
            "full_name": "హెరిటేజ్ హోటల్స్ & రెస్టారెంట్స్ (Heritage Hospitality Group)",
            "role": "WHOLESALER",
            "tenant_id": "tenant_krishna",
            "preferred_language": "en",
            "district": "Krishna",
            "status": "ACTIVE",
            "verification_status": "VERIFIED"
        },
        # Delivery Partners
        {
            "phone": "+919848011223",
            "password_hash": get_password_hash("Delivery@123"),
            "full_name": "శివ కుమార్ (Siva Kumar - Rythu Dispatch)",
            "role": "DELIVERY_PARTNER",
            "tenant_id": "tenant_guntur",
            "preferred_language": "te",
            "district": "Guntur",
            "status": "ACTIVE",
            "verification_status": "VERIFIED"
        },
        # Admins
        {
            "phone": "+919701234567",
            "password_hash": get_password_hash("Admin@123"),
            "full_name": "గుంటూరు జిల్లా వ్యవసాయ అధికారి (Guntur District Officer)",
            "role": "DISTRICT_ADMIN",
            "tenant_id": "tenant_guntur",
            "preferred_language": "te",
            "district": "Guntur",
            "status": "ACTIVE",
            "verification_status": "VERIFIED"
        },
        {
            "phone": "+919876543210",
            "password_hash": get_password_hash("Admin@123"),
            "full_name": "రైతు కనెక్ట్ అడ్మిన్ (AP State SuperAdmin)",
            "role": "SUPER_ADMIN",
            "tenant_id": "tenant_ap_root",
            "preferred_language": "te",
            "district": "Guntur",
            "status": "ACTIVE",
            "verification_status": "VERIFIED"
        }
    ]

    for u in users_data:
        u["created_at"] = now_iso
        await users_col.update_one({"phone": u["phone"]}, {"$set": u}, upsert=True)
        print(f"  + User: {u['role']} -> {u['phone']} ({u['full_name']})")

    # 3. SEED FARMER PROFILES WITH LAND KYC
    print("📋 [3/12] Seeding Farmer Land Profiles & KYC Records...")
    farmer_profiles_data = [
        {
            "full_name": "వెంకటేశ్వర్లు (Venkateswarlu)",
            "phone": "+919876543201",
            "district": "Guntur",
            "mandal": "Tenali",
            "village": "Kollipara",
            "farm_size_acres": 4.5,
            "farming_category": "ORGANIC",
            "main_crops": ["Tomato", "Chilli", "Paddy"],
            "soil_type": "Black Alluvial (నల్ల రేగడి)",
            "water_source": "Krishna Canal & Borewell",
            "verification_status": "VERIFIED",
            "trust_score": 98.0,
            "pattadar_passbook": "AP-GNT-2024-8849",
            "organic_cert_no": "AP-ORG-2024-9912",
            "bank_name": "State Bank of India - Tenali",
            "bank_account_masked": "XXXXXX4501",
            "upi_id": "farmer@sbi"
        },
        {
            "full_name": "సుబ్బారావు (Subba Rao)",
            "phone": "+919848012345",
            "district": "Krishna",
            "mandal": "Gudivada",
            "village": "Chilakalapudi",
            "farm_size_acres": 6.0,
            "farming_category": "NATURAL",
            "main_crops": ["Paddy", "Banana", "Guava"],
            "soil_type": "Delta Clay (డెల్టా ఒండ్రు)",
            "water_source": "Canal Irrigation",
            "verification_status": "VERIFIED",
            "trust_score": 96.5,
            "pattadar_passbook": "AP-KRI-2024-1102",
            "bank_name": "Andhra Bank - Gudivada",
            "bank_account_masked": "XXXXXX2345",
            "upi_id": "subbarao@ybl"
        },
        {
            "full_name": "రాఘవేంద్ర (Raghavendra)",
            "phone": "+919988776655",
            "district": "Kurnool",
            "mandal": "Nandyal",
            "village": "Panyam",
            "farm_size_acres": 8.5,
            "farming_category": "CONVENTIONAL",
            "main_crops": ["Onion", "Turmeric"],
            "soil_type": "Deep Black Cotton Soil",
            "water_source": "Drip Irrigation",
            "verification_status": "VERIFIED",
            "trust_score": 94.0,
            "pattadar_passbook": "AP-KNL-2024-5541",
            "bank_name": "Canara Bank - Nandyal",
            "bank_account_masked": "XXXXXX6655",
            "upi_id": "raghavendra@axis"
        },
        {
            "full_name": "అప్పారావు నాయుడు (Apparao Naidu)",
            "phone": "+919849098490",
            "district": "East Godavari",
            "mandal": "Kadiyam",
            "village": "Veeravaram",
            "farm_size_acres": 5.0,
            "farming_category": "ORGANIC",
            "main_crops": ["Coconut", "Papaya", "Banana"],
            "soil_type": "Fertile River Silt",
            "water_source": "Godavari River Lift",
            "verification_status": "VERIFIED",
            "trust_score": 97.0,
            "pattadar_passbook": "AP-EGD-2024-3312",
            "bank_name": "Union Bank of India",
            "bank_account_masked": "XXXXXX8490",
            "upi_id": "apparao@okaxis"
        }
    ]
    for fp in farmer_profiles_data:
        fp["created_at"] = now_iso
        fp["updated_at"] = now_iso
        await farmers_col.update_one({"phone": fp["phone"]}, {"$set": fp}, upsert=True)
        print(f"  + Farmer Profile: {fp['full_name']} - Passbook: {fp['pattadar_passbook']}")

    # 4. SEED PRODUCT CATEGORIES
    print("🌾 [4/12] Seeding Product Categories...")
    categories = [
        {"slug": "vegetables", "name_en": "Vegetables", "name_te": "కూరగాయలు", "icon": "🥕", "sort_order": 1},
        {"slug": "fruits", "name_en": "Fruits", "name_te": "పండ్లు", "icon": "🍎", "sort_order": 2},
        {"slug": "grains", "name_en": "Grains & Millets", "name_te": "ధాన్యాలు & చిరుధాన్యాలు", "icon": "🌾", "sort_order": 3},
        {"slug": "pulses", "name_en": "Pulses & Dal", "name_te": "పప్పు దినుసులు", "icon": "🍲", "sort_order": 4},
        {"slug": "spices", "name_en": "Spices & Chilli", "name_te": "మిర్చి & మసాలాలు", "icon": "🌶️", "sort_order": 5},
        {"slug": "dairy", "name_en": "Dairy & Milk", "name_te": "పాడి & పాల ఉత్పత్తులు", "icon": "🧈", "sort_order": 6},
        {"slug": "clearance", "name_en": "Expiry Deals", "name_te": "క్లియరెన్స్ ఆఫర్లు", "icon": "⚡", "sort_order": 7}
    ]
    for c in categories:
        await categories_col.update_one({"slug": c["slug"]}, {"$set": c}, upsert=True)

    # 5. SEED DYNAMIC CROP MASTER
    print("🌱 [5/12] Seeding Futuristic Crop Registry...")
    custom_crops = [
        {
            "slug": "dragon-fruit",
            "category_slug": "fruits",
            "name_en": "Dragon Fruit (Kamalam)",
            "name_te": "డ్రాగన్ ఫ్రూట్ (కమలం పండు)",
            "modal_price": 120.0,
            "shelf_life_days": 10,
            "icon": "🐉",
            "storage_advice_en": "Keep refrigerated at 7-10°C in clean crates",
            "storage_advice_te": "చల్లని ఉష్ణోగ్రత వద్ద నిల్వ చేయండి"
        },
        {
            "slug": "chia-seeds",
            "category_slug": "grains",
            "name_en": "Organic Chia Seeds",
            "name_te": "సేంద్రీయ చియా విత్తనాలు",
            "modal_price": 280.0,
            "shelf_life_days": 365,
            "icon": "🌱",
            "storage_advice_en": "Store in airtight dark jars away from sunlight",
            "storage_advice_te": "గాలి చొరబడని చీకటి డబ్బాలో ఉంచండి"
        },
        {
            "slug": "hydroponic-lettuce",
            "category_slug": "vegetables",
            "name_en": "Hydroponic Butterhead Lettuce",
            "name_te": "హైడ్రోపోనిక్ లేత లెట్యూస్",
            "modal_price": 90.0,
            "shelf_life_days": 4,
            "icon": "🥬",
            "storage_advice_en": "Keep in moisture barrier ventilated packaging",
            "storage_advice_te": "తేమ నియంత్రణ ప్యాకింగ్‌లో ఉంచండి"
        },
        {
            "slug": "moringa-powder",
            "category_slug": "spices",
            "name_en": "Pure Moringa Leaf Powder",
            "name_te": "స్వచ్ఛమైన మునగాకు పొడి",
            "modal_price": 220.0,
            "shelf_life_days": 180,
            "icon": "🌿",
            "storage_advice_en": "Store in moisture-free sealable pouches",
            "storage_advice_te": "తేమ తగలకుండా పౌచ్‌లలో నిల్వ చేయండి"
        },
        {
            "slug": "quinoa-grains",
            "category_slug": "grains",
            "name_en": "AP High-Protein Quinoa",
            "name_te": "ఆంధ్ర పోషక క్వినోవా",
            "modal_price": 180.0,
            "shelf_life_days": 300,
            "icon": "🥣",
            "storage_advice_en": "Keep in cool, dry pantry bins",
            "storage_advice_te": "పొడి మరియు చల్లని ప్రదేశంలో నిల్వ చేయండి"
        }
    ]
    for cc in custom_crops:
        await crops_col.update_one({"slug": cc["slug"]}, {"$set": cc}, upsert=True)

    # 6. SEED PRODUCE CATALOG (15+ ITEMS)
    print("🥦 [6/12] Seeding Rich Produce Catalog across all Categories...")
    farmer_doc = await users_col.find_one({"phone": "+919876543201"})
    farmer_id = str(farmer_doc["_id"]) if farmer_doc else "farmer_demo_1"

    produce_catalog = [
        # Vegetables
        {
            "tenant_id": "tenant_guntur",
            "farmer_id": farmer_id,
            "farmer_name": "వెంకటేశ్వర్లు (Venkateswarlu)",
            "farmer_phone": "+919876543201",
            "category_slug": "vegetables",
            "name_en": "Farm Fresh Tomatoes (నాటు టమాటా)",
            "name_te": "తాజా నాటు టమాటాలు",
            "description": "Crisp red tomatoes picked early morning from farm vines. Rich in Lycopene with balanced acidity.",
            "total_quantity": 800.0,
            "available_quantity": 680.0,
            "reserved_quantity": 0.0,
            "sold_quantity": 120.0,
            "unit": "kg",
            "price_per_unit": 22.0,
            "min_order_quantity": 1.0,
            "quality_grade": "Grade A+ Premium",
            "organic_certified": True,
            "status": "ACTIVE",
            "district": "Guntur",
            "harvest_date": (now - timedelta(hours=6)).isoformat(),
            "shelf_life_days": 5,
            "estimated_expiry_date": (now + timedelta(days=4, hours=18)).isoformat(),
            "freshness_score": 96.0,
            "is_clearance_deal": False,
            "discount_percentage": 0.0,
            "storage_advice_en": "Store in a cool ventilated crate at 12-15°C. Avoid direct sunlight.",
            "storage_advice_te": "12-15 డిగ్రీల చల్లని నీడ ప్రదేశంలో ఉంచండి. నేరుగా ఎండ తగలనివ్వవద్దు.",
            "farm_location_name": "Kollipara Farm, Guntur"
        },
        {
            "tenant_id": "tenant_kurnool",
            "farmer_id": farmer_id,
            "farmer_name": "రాఘవేంద్ర (Raghavendra)",
            "farmer_phone": "+919988776655",
            "category_slug": "vegetables",
            "name_en": "Kurnool Red Onions (కర్నూలు ఎర్ర ఉల్లి)",
            "name_te": "కర్నూలు ఎర్ర ఉల్లిపాయలు",
            "description": "Firm pungent red onions with tight skin from Kurnool black soil. Perfect for bulk culinary & restaurant usage.",
            "total_quantity": 2500.0,
            "available_quantity": 2200.0,
            "reserved_quantity": 0.0,
            "sold_quantity": 300.0,
            "unit": "kg",
            "price_per_unit": 28.0,
            "min_order_quantity": 5.0,
            "quality_grade": "Grade A",
            "organic_certified": False,
            "status": "ACTIVE",
            "district": "Kurnool",
            "harvest_date": (now - timedelta(days=2)).isoformat(),
            "shelf_life_days": 35,
            "estimated_expiry_date": (now + timedelta(days=33)).isoformat(),
            "freshness_score": 95.0,
            "is_clearance_deal": False,
            "discount_percentage": 0.0,
            "storage_advice_en": "Keep well ventilated in net bags in a dry place.",
            "storage_advice_te": "పొడి మరియు గాలి ఆడే నెట్ సంచులలో భద్రపరచండి.",
            "farm_location_name": "Panyam Fields, Kurnool"
        },
        {
            "tenant_id": "tenant_guntur",
            "farmer_id": farmer_id,
            "farmer_name": "వెంకటేశ్వర్లు (Venkateswarlu)",
            "farmer_phone": "+919876543201",
            "category_slug": "vegetables",
            "name_en": "Gutti Vankaya Brinjals (గుత్తి వంకాయలు)",
            "name_te": "తాజా గుత్తి వంకాయలు",
            "description": "Small, tender purple-striped brinjals freshly plucked for authentic stuffed Gutti Vankaya curry.",
            "total_quantity": 400.0,
            "available_quantity": 310.0,
            "reserved_quantity": 0.0,
            "sold_quantity": 90.0,
            "unit": "kg",
            "price_per_unit": 32.0,
            "min_order_quantity": 1.0,
            "quality_grade": "Grade A Small",
            "organic_certified": True,
            "status": "ACTIVE",
            "district": "Guntur",
            "harvest_date": (now - timedelta(hours=14)).isoformat(),
            "shelf_life_days": 4,
            "estimated_expiry_date": (now + timedelta(days=3, hours=10)).isoformat(),
            "freshness_score": 92.0,
            "is_clearance_deal": False,
            "discount_percentage": 0.0,
            "storage_advice_en": "Refrigerate or keep in cool shade.",
            "storage_advice_te": "చల్లని నీడలో ఉంచండి.",
            "farm_location_name": "Tenali Riverbank Plots"
        },
        {
            "tenant_id": "tenant_guntur",
            "farmer_id": farmer_id,
            "farmer_name": "వెంకటేశ్వర్లు (Venkateswarlu)",
            "farmer_phone": "+919876543201",
            "category_slug": "vegetables",
            "name_en": "Fresh Guntur Gongura Leaves (గుంటూరు గోంగూర)",
            "name_te": "తాజా గుంటూరు ఎర్ర గోంగూర",
            "description": "Sour, tangy native Gongura leaves picked at dawn. Ideal for famous Andhra pickles and dal.",
            "total_quantity": 300.0,
            "available_quantity": 140.0,
            "reserved_quantity": 0.0,
            "sold_quantity": 160.0,
            "unit": "kg",
            "price_per_unit": 18.0,
            "min_order_quantity": 1.0,
            "quality_grade": "Grade A Crisp",
            "organic_certified": True,
            "status": "ACTIVE",
            "district": "Guntur",
            "harvest_date": (now - timedelta(hours=28)).isoformat(),
            "shelf_life_days": 2,
            "estimated_expiry_date": (now + timedelta(hours=20)).isoformat(),
            "freshness_score": 75.0,
            "is_clearance_deal": True,
            "discount_percentage": 25.0,
            "storage_advice_en": "Urgent Clearance: Leafy vegetable nearing peak freshness. Consume within 24 hours.",
            "storage_advice_te": "త్వరిత క్లియరెన్స్ ఆఫర్: 24 గంటలలోపు వాడండి, అత్యంత తాజా ఆకుకూర.",
            "farm_location_name": "Tenali Riverbank Farm"
        },
        # Spices & Chilli
        {
            "tenant_id": "tenant_guntur",
            "farmer_id": farmer_id,
            "farmer_name": "వెంకటేశ్వర్లు (Venkateswarlu)",
            "farmer_phone": "+919876543201",
            "category_slug": "spices",
            "name_en": "Guntur Teja Dry Chilli (గుంటూరు తేజ ఎండు మిర్చి)",
            "name_te": "గుంటూరు తేజ ఎర్ర మిర్చి",
            "description": "World-renowned pungent Guntur red chillies. High capsaicin content, naturally sun-cured on concrete yards.",
            "total_quantity": 1500.0,
            "available_quantity": 1350.0,
            "reserved_quantity": 0.0,
            "sold_quantity": 150.0,
            "unit": "kg",
            "price_per_unit": 165.0,
            "min_order_quantity": 5.0,
            "quality_grade": "Grade A Export",
            "organic_certified": False,
            "status": "ACTIVE",
            "district": "Guntur",
            "harvest_date": (now - timedelta(days=10)).isoformat(),
            "shelf_life_days": 180,
            "estimated_expiry_date": (now + timedelta(days=170)).isoformat(),
            "freshness_score": 98.0,
            "is_clearance_deal": False,
            "discount_percentage": 0.0,
            "storage_advice_en": "Keep sealed in airtight dry gunny bags. Protect from ambient moisture.",
            "storage_advice_te": "గాలి చొరబడని పొడి సంచులలో నిల్వ చేయండి. తేమ తగలకుండా చూడండి.",
            "farm_location_name": "Guntur Mirchi Yard Vicinity"
        },
        {
            "tenant_id": "tenant_guntur",
            "farmer_id": farmer_id,
            "farmer_name": "వెంకటేశ్వర్లు (Venkateswarlu)",
            "farmer_phone": "+919876543201",
            "category_slug": "spices",
            "name_en": "Duggirala Pure Turmeric Fingers (పసుపు కొమ్ములు)",
            "name_te": "దుగ్గిరాల స్వచ్ఛమైన పసుపు కొమ్ములు",
            "description": "High curcumin (4.8%) golden turmeric fingers cured in traditional hot water process in Duggirala.",
            "total_quantity": 1000.0,
            "available_quantity": 900.0,
            "reserved_quantity": 0.0,
            "sold_quantity": 100.0,
            "unit": "kg",
            "price_per_unit": 130.0,
            "min_order_quantity": 5.0,
            "quality_grade": "Grade A Curcumin Rich",
            "organic_certified": True,
            "status": "ACTIVE",
            "district": "Guntur",
            "harvest_date": (now - timedelta(days=30)).isoformat(),
            "shelf_life_days": 365,
            "estimated_expiry_date": (now + timedelta(days=335)).isoformat(),
            "freshness_score": 99.0,
            "is_clearance_deal": False,
            "discount_percentage": 0.0,
            "storage_advice_en": "Store in dry airtight container away from moisture.",
            "storage_advice_te": "తేమ తగలకుండా పొడి డబ్బాలో భద్రపరచండి.",
            "farm_location_name": "Duggirala Turmeric Fields"
        },
        # Grains & Rice
        {
            "tenant_id": "tenant_krishna",
            "farmer_id": farmer_id,
            "farmer_name": "సుబ్బారావు (Subba Rao)",
            "farmer_phone": "+919848012345",
            "category_slug": "grains",
            "name_en": "BPT 5204 Sona Masoori Aged Rice (సోనా మసూరి బియ్యం)",
            "name_te": "సోనా మసూరి పాత బియ్యం",
            "description": "Single-origin 1-year naturally aged rice from Krishna delta. Cooked grains remain slender and aromatic.",
            "total_quantity": 5000.0,
            "available_quantity": 4200.0,
            "reserved_quantity": 0.0,
            "sold_quantity": 800.0,
            "unit": "kg",
            "price_per_unit": 52.0,
            "min_order_quantity": 25.0,
            "quality_grade": "Premium 1-Year Aged",
            "organic_certified": False,
            "status": "ACTIVE",
            "district": "Krishna",
            "harvest_date": (now - timedelta(days=90)).isoformat(),
            "shelf_life_days": 365,
            "estimated_expiry_date": (now + timedelta(days=275)).isoformat(),
            "freshness_score": 100.0,
            "is_clearance_deal": False,
            "discount_percentage": 0.0,
            "storage_advice_en": "Store in moisture-free grain bins with dried neem leaves.",
            "storage_advice_te": "తేమ లేని బియ్యం డబ్బాల్లో నిల్వ చేయండి.",
            "farm_location_name": "Gudivada Delta, Krishna"
        },
        {
            "tenant_id": "tenant_kurnool",
            "farmer_id": farmer_id,
            "farmer_name": "రాఘవేంద్ర (Raghavendra)",
            "farmer_phone": "+919988776655",
            "category_slug": "grains",
            "name_en": "Native Finger Millet / Ragi (స్వచ్ఛమైన రాగులు)",
            "name_te": "రాయలసీమ నాటు రాగులు",
            "description": "Calcium-rich native red ragi cultivated under dryland natural farming. Exceptional for ragi sankati and malt.",
            "total_quantity": 1200.0,
            "available_quantity": 1050.0,
            "reserved_quantity": 0.0,
            "sold_quantity": 150.0,
            "unit": "kg",
            "price_per_unit": 45.0,
            "min_order_quantity": 5.0,
            "quality_grade": "Natural Unprocessed",
            "organic_certified": True,
            "status": "ACTIVE",
            "district": "Kurnool",
            "harvest_date": (now - timedelta(days=40)).isoformat(),
            "shelf_life_days": 300,
            "estimated_expiry_date": (now + timedelta(days=260)).isoformat(),
            "freshness_score": 98.0,
            "is_clearance_deal": False,
            "discount_percentage": 0.0,
            "storage_advice_en": "Store in sealed dry bins with salt rock chunks.",
            "storage_advice_te": "పొడి డబ్బాలలో భద్రపరచండి.",
            "farm_location_name": "Nandyal Uplands"
        },
        # Fruits
        {
            "tenant_id": "tenant_krishna",
            "farmer_id": farmer_id,
            "farmer_name": "సుబ్బారావు (Subba Rao)",
            "farmer_phone": "+919848012345",
            "category_slug": "fruits",
            "name_en": "Banganapalli GI Mangoes (బంగినపల్లి మామిడి)",
            "name_te": "బంగినపల్లి తీపి మామిడి పండ్లు",
            "description": "GI-tagged sweet Banganapalli mangoes. Naturally tree-ripened without calcium carbide chemicals.",
            "total_quantity": 1200.0,
            "available_quantity": 950.0,
            "reserved_quantity": 0.0,
            "sold_quantity": 250.0,
            "unit": "kg",
            "price_per_unit": 75.0,
            "min_order_quantity": 5.0,
            "quality_grade": "GI Certified Grade A",
            "organic_certified": True,
            "status": "ACTIVE",
            "district": "Krishna",
            "harvest_date": (now - timedelta(days=1)).isoformat(),
            "shelf_life_days": 8,
            "estimated_expiry_date": (now + timedelta(days=7)).isoformat(),
            "freshness_score": 93.0,
            "is_clearance_deal": False,
            "discount_percentage": 0.0,
            "storage_advice_en": "Keep at room temperature until fragrant, then refrigerate.",
            "storage_advice_te": "గది ఉష్ణోగ్రత వద్ద ఉంచండి, పండిన తర్వాత ఫ్రిజ్‌లో ఉంచవచ్చు.",
            "farm_location_name": "Nuzvid Orchard, Krishna"
        },
        {
            "tenant_id": "tenant_godavari",
            "farmer_id": farmer_id,
            "farmer_name": "అప్పారావు నాయుడు (Apparao Naidu)",
            "farmer_phone": "+919849098490",
            "category_slug": "fruits",
            "name_en": "Red Lady Sweet Papaya (తీపి బొప్పాయి)",
            "name_te": "తీపి రెడ్ లేడీ బొప్పాయి",
            "description": "Thick orange flesh, honey sweet table fruit plucked at 80% color break. High vitamin C and papain enzymes.",
            "total_quantity": 800.0,
            "available_quantity": 620.0,
            "reserved_quantity": 0.0,
            "sold_quantity": 180.0,
            "unit": "kg",
            "price_per_unit": 25.0,
            "min_order_quantity": 2.0,
            "quality_grade": "Grade A Table Fruit",
            "organic_certified": True,
            "status": "ACTIVE",
            "district": "East Godavari",
            "harvest_date": (now - timedelta(days=1)).isoformat(),
            "shelf_life_days": 5,
            "estimated_expiry_date": (now + timedelta(days=4)).isoformat(),
            "freshness_score": 94.0,
            "is_clearance_deal": False,
            "discount_percentage": 0.0,
            "storage_advice_en": "Keep in cool shaded room away from ethylene emitters.",
            "storage_advice_te": "చల్లని ప్రదేశంలో నిల్వ చేయండి.",
            "farm_location_name": "Kadiyam Fruit Nursery"
        },
        # Pulses
        {
            "tenant_id": "tenant_guntur",
            "farmer_id": farmer_id,
            "farmer_name": "వెంకటేశ్వర్లు (Venkateswarlu)",
            "farmer_phone": "+919876543201",
            "category_slug": "pulses",
            "name_en": "Native Yellow Toor Dal (నాటు కందిపప్పు)",
            "name_te": "స్వచ్ఛమైన నాటు కందిపప్పు",
            "description": "Unpolished farm-split yellow pigeon peas. Cooks velvety and thick with mouth-watering aroma.",
            "total_quantity": 1800.0,
            "available_quantity": 1600.0,
            "reserved_quantity": 0.0,
            "sold_quantity": 200.0,
            "unit": "kg",
            "price_per_unit": 145.0,
            "min_order_quantity": 2.0,
            "quality_grade": "Unpolished Pure",
            "organic_certified": True,
            "status": "ACTIVE",
            "district": "Guntur",
            "harvest_date": (now - timedelta(days=20)).isoformat(),
            "shelf_life_days": 240,
            "estimated_expiry_date": (now + timedelta(days=220)).isoformat(),
            "freshness_score": 99.0,
            "is_clearance_deal": False,
            "discount_percentage": 0.0,
            "storage_advice_en": "Store in an airtight container.",
            "storage_advice_te": "గాలి చొరబడని డబ్బాలో భద్రపరచండి.",
            "farm_location_name": "Vinukonda Uplands"
        },
        # Dairy
        {
            "tenant_id": "tenant_guntur",
            "farmer_id": farmer_id,
            "farmer_name": "వెంకటేశ్వర్లు (Venkateswarlu)",
            "farmer_phone": "+919876543201",
            "category_slug": "dairy",
            "name_en": "Pure Country Buffalo Ghee (గేదె నెయ్యి)",
            "name_te": "స్వచ్ఛమైన నాటు గేదె నెయ్యి",
            "description": "Traditional bilona churned ghee prepared from indigenous Murrah buffalo milk. Granular texture, golden aroma.",
            "total_quantity": 100.0,
            "available_quantity": 78.0,
            "reserved_quantity": 0.0,
            "sold_quantity": 22.0,
            "unit": "litre",
            "price_per_unit": 650.0,
            "min_order_quantity": 1.0,
            "quality_grade": "Grade A Bilona",
            "organic_certified": True,
            "status": "ACTIVE",
            "district": "Guntur",
            "harvest_date": (now - timedelta(days=3)).isoformat(),
            "shelf_life_days": 180,
            "estimated_expiry_date": (now + timedelta(days=177)).isoformat(),
            "freshness_score": 99.5,
            "is_clearance_deal": False,
            "discount_percentage": 0.0,
            "storage_advice_en": "Keep in a clean dry glass jar at room temp.",
            "storage_advice_te": "పొడి గాజు జార్‌లో గది ఉష్ణోగ్రత వద్ద ఉంచండి.",
            "farm_location_name": "Tenali Dairy Farm"
        }
    ]

    for prod in produce_catalog:
        prod["created_at"] = now_iso
        await products_col.update_one({"name_en": prod["name_en"]}, {"$set": prod}, upsert=True)
        print(f"  + Produce: {prod['name_en']} [{prod['category_slug']}] - ₹{prod['price_per_unit']}/{prod['unit']}")

    # 7. SEED AGMARKNET MARKET YARD PRICES
    print("📈 [7/12] Seeding Live AP Agmarknet Market Yard Prices...")
    market_prices_data = [
        {
            "yard_id": "amc_guntur_mirchi",
            "yard_name": "Guntur Mirchi Yard (ఆసియాలోనే అతిపెద్ద యార్డ్)",
            "district": "Guntur",
            "commodity": "Chilli (ఎండు మిర్చి)",
            "variety": "Teja Grade A",
            "min_price": 145.0,
            "max_price": 185.0,
            "modal_price": 165.0,
            "daily_arrivals_quintals": 14200.0,
            "trend": "+2.5%",
            "updated_at": now_iso
        },
        {
            "yard_id": "amc_guntur_veg",
            "yard_name": "Guntur Agriculture Market Yard",
            "district": "Guntur",
            "commodity": "Tomato (టమాటా)",
            "variety": "Hybrid & Naatu",
            "min_price": 18.0,
            "max_price": 26.0,
            "modal_price": 22.0,
            "daily_arrivals_quintals": 3500.0,
            "trend": "+4.0%",
            "updated_at": now_iso
        },
        {
            "yard_id": "amc_kurnool_onion",
            "yard_name": "Kurnool Onion Market Yard",
            "district": "Kurnool",
            "commodity": "Onion (ఉల్లిపాయలు)",
            "variety": "Bellary Red",
            "min_price": 24.0,
            "max_price": 34.0,
            "modal_price": 28.0,
            "daily_arrivals_quintals": 8900.0,
            "trend": "-1.5%",
            "updated_at": now_iso
        },
        {
            "yard_id": "amc_krishna_paddy",
            "yard_name": "Vijayawada Grain Market Yard",
            "district": "Krishna",
            "commodity": "Rice / Paddy (వరి ధాన్యం)",
            "variety": "BPT Sona Masoori",
            "min_price": 44.0,
            "max_price": 56.0,
            "modal_price": 50.0,
            "daily_arrivals_quintals": 12000.0,
            "trend": "0.0%",
            "updated_at": now_iso
        }
    ]
    for mp in market_prices_data:
        await prices_col.update_one({"yard_id": mp["yard_id"]}, {"$set": mp}, upsert=True)
        print(f"  + Yard Price: {mp['yard_name']} -> {mp['commodity']} Modal: ₹{mp['modal_price']}")

    # 8. SEED ORDERS WITH DUAL-OTPS
    print("📦 [8/12] Seeding Orders Lifecycle & Sub-Orders...")
    orders_data = [
        {
            "order_number": "RC-2026-88190",
            "tenant_id": "tenant_guntur",
            "buyer_id": "cust_demo_1",
            "buyer_name": "లక్ష్మి దేవి (Lakshmi Devi)",
            "buyer_phone": "+919123456789",
            "delivery_address": "Flat 402, Sri Nilayam, Vijayawada Urban, Krishna",
            "delivery_type": "DELIVERY",
            "pickup_otp": "8492",
            "delivery_otp": "3941",
            "status": "READY_FOR_PICKUP",
            "timeline": [
                {"status": "CONFIRMED", "timestamp": (now - timedelta(hours=3)).isoformat(), "message_en": "Order confirmed by buyer", "message_te": "ఆర్డర్ ధృవీకరించబడింది"},
                {"status": "ACCEPTED_BY_FARMER", "timestamp": (now - timedelta(hours=2)).isoformat(), "message_en": "Accepted by farmer Venkateswarlu", "message_te": "రైతు ఆర్డర్‌ను అంగీకరించారు"},
                {"status": "READY_FOR_PICKUP", "timestamp": (now - timedelta(hours=1)).isoformat(), "message_en": "Packed & ready for fleet dispatch", "message_te": "ప్యాకింగ్ పూర్తయింది, పికప్ సిద్ధం"}
            ],
            "items": [
                {
                    "product_id": "prod_tomato_1",
                    "product_name_en": "Farm Fresh Tomatoes",
                    "product_name_te": "తాజా నాటు టమాటాలు",
                    "farmer_name": "వెంకటేశ్వర్లు",
                    "quantity": 10.0,
                    "unit": "kg",
                    "price_per_unit": 22.0,
                    "total_price": 220.0
                },
                {
                    "product_id": "prod_brinjal_1",
                    "product_name_en": "Gutti Vankaya Brinjals",
                    "product_name_te": "తాజా గుత్తి వంకాయలు",
                    "farmer_name": "వెంకటేశ్వర్లు",
                    "quantity": 5.0,
                    "unit": "kg",
                    "price_per_unit": 32.0,
                    "total_price": 160.0
                }
            ],
            "financial_summary": {
                "gross_produce_value": 380.0,
                "platform_fee_2_percent": 7.6,
                "delivery_fee": 40.0,
                "net_farmer_credit": 372.4,
                "total_buyer_paid": 420.0
            },
            "payment_status": "PAID_VIA_UPI",
            "payment_reference": "UPI-TXN-99881122",
            "created_at": (now - timedelta(hours=3)).isoformat()
        },
        {
            "order_number": "RC-2026-88191",
            "tenant_id": "tenant_guntur",
            "buyer_id": "biz_demo_1",
            "buyer_name": "విజయ్ సూపర్ మార్కెట్ (Vijay Supermart Procurement)",
            "buyer_phone": "+919988112233",
            "delivery_address": "Guntur Main Road Distribution Hub",
            "delivery_type": "DELIVERY",
            "pickup_otp": "7712",
            "delivery_otp": "6643",
            "status": "ACCEPTED_BY_FARMER",
            "timeline": [
                {"status": "CONFIRMED", "timestamp": (now - timedelta(hours=5)).isoformat(), "message_en": "B2B Bulk Procurement confirmed", "message_te": "హోల్‌సేల్ బల్క్ ఆర్డర్ నమోదైంది"},
                {"status": "ACCEPTED_BY_FARMER", "timestamp": (now - timedelta(hours=4)).isoformat(), "message_en": "Farmer Subba Rao accepted 250kg order", "message_te": "రైతు సుబ్బారావు ఆర్డర్‌ను అంగీకరించారు"}
            ],
            "items": [
                {
                    "product_id": "prod_onion_1",
                    "product_name_en": "Kurnool Red Onions",
                    "product_name_te": "కర్నూలు ఎర్ర ఉల్లిపాయలు",
                    "farmer_name": "సుబ్బారావు",
                    "quantity": 250.0,
                    "unit": "kg",
                    "price_per_unit": 28.0,
                    "total_price": 7000.0
                }
            ],
            "financial_summary": {
                "gross_produce_value": 7000.0,
                "platform_fee_2_percent": 140.0,
                "delivery_fee": 150.0,
                "net_farmer_credit": 6860.0,
                "total_buyer_paid": 7150.0
            },
            "payment_status": "PAID_VIA_NETBANKING",
            "payment_reference": "SBI-B2B-449102",
            "created_at": (now - timedelta(hours=5)).isoformat()
        },
        {
            "order_number": "RC-2026-88192",
            "tenant_id": "tenant_krishna",
            "buyer_id": "cust_demo_2",
            "buyer_name": "రాజేష్ వర్మ (Rajesh Varma)",
            "buyer_phone": "+919345678901",
            "delivery_address": "Brodipet, Guntur City",
            "delivery_type": "CUSTOMER_PICKUP",
            "pickup_otp": "5124",
            "delivery_otp": "5124",
            "status": "DELIVERED",
            "timeline": [
                {"status": "CONFIRMED", "timestamp": (now - timedelta(days=1, hours=2)).isoformat()},
                {"status": "ACCEPTED_BY_FARMER", "timestamp": (now - timedelta(days=1, hours=1)).isoformat()},
                {"status": "READY_FOR_PICKUP", "timestamp": (now - timedelta(days=1)).isoformat()},
                {"status": "DELIVERED", "timestamp": (now - timedelta(hours=22)).isoformat(), "message_en": "Picked up from Tenali Farm", "message_te": "పొలం వద్ద పికప్ పూర్తి"}
            ],
            "items": [
                {
                    "product_id": "prod_rice_1",
                    "product_name_en": "BPT 5204 Sona Masoori Aged Rice",
                    "product_name_te": "సోనా మసూరి పాత బియ్యం",
                    "farmer_name": "సుబ్బారావు",
                    "quantity": 50.0,
                    "unit": "kg",
                    "price_per_unit": 52.0,
                    "total_price": 2600.0
                }
            ],
            "financial_summary": {
                "gross_produce_value": 2600.0,
                "platform_fee_2_percent": 52.0,
                "delivery_fee": 0.0,
                "net_farmer_credit": 2548.0,
                "total_buyer_paid": 2600.0
            },
            "payment_status": "PAID_VIA_UPI",
            "payment_reference": "UPI-TXN-11223344",
            "created_at": (now - timedelta(days=1, hours=2)).isoformat()
        }
    ]
    for ord_doc in orders_data:
        await orders_col.update_one({"order_number": ord_doc["order_number"]}, {"$set": ord_doc}, upsert=True)
        print(f"  + Order: {ord_doc['order_number']} -> {ord_doc['status']} (₹{ord_doc['financial_summary']['total_buyer_paid']})")

    # 9. SEED FINANCIAL LEDGER ENTRIES
    print("💰 [9/12] Seeding Double-Entry Accounting Ledger...")
    ledger_entries = [
        {
            "entry_id": "LED-AP-2026-001",
            "tenant_id": "tenant_guntur",
            "order_number": "RC-2026-88190",
            "entry_type": "ORDER_SETTLEMENT",
            "gross_amount": 380.0,
            "platform_commission_2_percent": 7.6,
            "net_farmer_credit": 372.4,
            "farmer_id": farmer_id,
            "farmer_phone": "+919876543201",
            "settlement_status": "SETTLED_TO_BANK",
            "debit_account": "BUYER_ESCROW_GATEWAY",
            "credit_account": "FARMER_SAVINGS_BANK",
            "timestamp": (now - timedelta(hours=2)).isoformat()
        },
        {
            "entry_id": "LED-AP-2026-002",
            "tenant_id": "tenant_guntur",
            "order_number": "RC-2026-88191",
            "entry_type": "B2B_BULK_SETTLEMENT",
            "gross_amount": 7000.0,
            "platform_commission_2_percent": 140.0,
            "net_farmer_credit": 6860.0,
            "farmer_id": farmer_id,
            "farmer_phone": "+919848012345",
            "settlement_status": "SETTLED_TO_BANK",
            "debit_account": "WHOLESALER_CORPORATE_GATEWAY",
            "credit_account": "FARMER_ANDHRA_BANK",
            "timestamp": (now - timedelta(hours=4)).isoformat()
        },
        {
            "entry_id": "LED-AP-2026-003",
            "tenant_id": "tenant_krishna",
            "order_number": "RC-2026-88192",
            "entry_type": "ORDER_SETTLEMENT",
            "gross_amount": 2600.0,
            "platform_commission_2_percent": 52.0,
            "net_farmer_credit": 2548.0,
            "farmer_id": farmer_id,
            "farmer_phone": "+919848012345",
            "settlement_status": "SETTLED_TO_BANK",
            "debit_account": "BUYER_ESCROW_GATEWAY",
            "credit_account": "FARMER_ANDHRA_BANK",
            "timestamp": (now - timedelta(hours=20)).isoformat()
        }
    ]
    for led in ledger_entries:
        await ledger_col.update_one({"entry_id": led["entry_id"]}, {"$set": led}, upsert=True)
        print(f"  + Ledger: {led['entry_id']} -> Gross ₹{led['gross_amount']} | Net ₹{led['net_farmer_credit']} (98%)")

    # 10. SEED B2B BUYER OFFERS & CONTRACTS
    print("🏷️ [10/12] Seeding B2B Buyer Quotation Bids & Institutional Requests...")
    buyer_offers_data = [
        {
            "offer_id": "OFFER-2026-551",
            "tenant_id": "tenant_guntur",
            "buyer_id": "biz_demo_1",
            "buyer_name": "విజయ్ సూపర్ మార్కెట్ (Vijay Supermart)",
            "buyer_phone": "+919988112233",
            "commodity": "Tomato (నాటు టమాటా)",
            "offered_quantity": 500.0,
            "unit": "kg",
            "offered_price_per_unit": 20.0,
            "farmer_id": farmer_id,
            "farmer_phone": "+919876543201",
            "farmer_asking_price": 22.0,
            "status": "PENDING_FARMER_REVIEW",
            "buyer_notes": "Prompt UPI payment upon quality inspection at Guntur yard.",
            "created_at": (now - timedelta(hours=1)).isoformat()
        },
        {
            "offer_id": "OFFER-2026-552",
            "tenant_id": "tenant_krishna",
            "buyer_id": "biz_demo_2",
            "buyer_name": "హెరిటేజ్ హోటల్స్ (Heritage Hospitality)",
            "buyer_phone": "+919440112233",
            "commodity": "Onion (ఎర్ర ఉల్లి)",
            "offered_quantity": 1000.0,
            "unit": "kg",
            "offered_price_per_unit": 26.5,
            "farmer_id": farmer_id,
            "farmer_phone": "+919988776655",
            "farmer_asking_price": 28.0,
            "status": "ACCEPTED",
            "buyer_notes": "Weekly recurring supply contract for 3 months.",
            "created_at": (now - timedelta(days=1)).isoformat()
        }
    ]
    for bo in buyer_offers_data:
        await offers_col.update_one({"offer_id": bo["offer_id"]}, {"$set": bo}, upsert=True)
        print(f"  + Buyer Offer: {bo['offer_id']} - {bo['commodity']} - Offered ₹{bo['offered_price_per_unit']}/{bo['unit']}")

    # 11. SEED QUALITY INSPECTIONS & DISPUTES
    print("🔍 [11/12] Seeding Quality Inspection & Dispute Records...")
    disputes_data = [
        {
            "dispute_id": "DISP-2026-0091",
            "tenant_id": "tenant_guntur",
            "order_number": "RC-2026-88190",
            "buyer_id": "cust_demo_1",
            "buyer_name": "లక్ష్మి దేవి",
            "buyer_phone": "+919123456789",
            "reason": "TRANSIT_DELAY_INSPECTION",
            "description": "Produce delivery requested delay check; freshness confirmed 94% on inspection.",
            "requested_refund_amount": 0.0,
            "status": "RESOLVED_FAVOR_CUSTOMER",
            "created_at": (now - timedelta(hours=2)).isoformat()
        }
    ]
    for d in disputes_data:
        await disputes_col.update_one({"dispute_id": d["dispute_id"]}, {"$set": d}, upsert=True)

    # 12. SEED IMMUTABLE AUDIT LOGS
    print("🔒 [12/12] Seeding Security & Tenancy Audit Trails...")
    audit_data = [
        {
            "action": "VERIFY_FARMER_PATTADAR_PASSBOOK",
            "actor_role": "DISTRICT_ADMIN",
            "resource_type": "farmer_profile",
            "resource_id": "AP-GNT-2024-8849",
            "tenant_id": "tenant_guntur",
            "timestamp": (now - timedelta(minutes=45)).isoformat()
        },
        {
            "action": "ATOMIC_INVENTORY_RESERVATION",
            "actor_role": "CUSTOMER",
            "resource_type": "inventory",
            "resource_id": "prod_tomato_1",
            "tenant_id": "tenant_guntur",
            "timestamp": (now - timedelta(minutes=25)).isoformat()
        },
        {
            "action": "DOUBLE_ENTRY_SETTLEMENT_CREDITED",
            "actor_role": "SYSTEM_LEDGER",
            "resource_type": "financial_ledger",
            "resource_id": "LED-AP-2026-001",
            "tenant_id": "tenant_ap_root",
            "timestamp": (now - timedelta(minutes=10)).isoformat()
        },
        {
            "action": "DYNAMIC_CROP_VARIETY_REGISTERED",
            "actor_role": "FARMER",
            "resource_type": "crop_master",
            "resource_id": "dragon-fruit",
            "tenant_id": "tenant_guntur",
            "timestamp": (now - timedelta(minutes=5)).isoformat()
        }
    ]
    for a in audit_data:
        await audit_col.insert_one(a)

    print("\n========================================================")
    print("🎉 ALL MODULES SEEDED WITH PRODUCTION-READY DATA!")
    print(f"  • Tenants Hierarchy: {len(tenants_data)}")
    print(f"  • User Accounts: {len(users_data)}")
    print(f"  • Farmer Profiles & Passbooks: {len(farmer_profiles_data)}")
    print(f"  • Product Categories: {len(categories)}")
    print(f"  • Dynamic Crop Masters: {len(custom_crops)}")
    print(f"  • Produce Catalog: {len(produce_catalog)}")
    print(f"  • AMC Market Yard Prices: {len(market_prices_data)}")
    print(f"  • Active Orders: {len(orders_data)}")
    print(f"  • Double-Entry Ledger: {len(ledger_entries)}")
    print(f"  • B2B Buyer Offers: {len(buyer_offers_data)}")
    print(f"  • Quality Disputes: {len(disputes_data)}")
    print(f"  • Security Audit Records: {len(audit_data)}")
    print("========================================================\n")

    await db_manager.close()

if __name__ == "__main__":
    asyncio.run(seed_data())
