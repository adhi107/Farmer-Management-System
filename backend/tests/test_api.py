import time
import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.database.mongodb import db_manager
from app.database.init_db import init_database

@pytest_asyncio.fixture(autouse=True)
async def setup_db():
    await db_manager.connect()
    await init_database()
    yield
    await db_manager.close()

@pytest.mark.asyncio
async def test_health_endpoint():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "healthy"
        assert "రైతు కనెక్ట్" in data["app_te"]

@pytest.mark.asyncio
async def test_auth_farmer_flow():
    ts = str(int(time.time() * 1000))[-8:]
    farmer_phone = f"+9199{ts}"
    cust_phone = f"+9198{ts}"

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # Register Farmer
        reg_payload = {
            "phone": farmer_phone,
            "password": "FarmerPassword@123",
            "full_name": "Venkat Rao",
            "role": "FARMER",
            "preferred_language": "te",
            "district": "Guntur"
        }
        res = await client.post("/api/v1/auth/register", json=reg_payload)
        assert res.status_code == 201
        token_data = res.json()
        assert "access_token" in token_data
        assert token_data["role"] == "FARMER"
        farmer_token = token_data["access_token"]

        # Farmer creates produce listing (Tomatoes 500 kg)
        prod_payload = {
            "category_slug": "vegetables",
            "name_en": "Fresh Farm Tomatoes",
            "name_te": "తాజా నాటు టమాటాలు",
            "description": "Directly harvested from Guntur farm today morning",
            "total_quantity": 500.0,
            "unit": "kg",
            "price_per_unit": 22.0,
            "district": "Guntur"
        }
        prod_res = await client.post(
            "/api/v1/products/",
            json=prod_payload,
            headers={"Authorization": f"Bearer {farmer_token}"}
        )
        assert prod_res.status_code == 201
        product = prod_res.json()
        product_id = product["id"]
        assert product["available_quantity"] == 500.0

        # Customer registers
        cust_payload = {
            "phone": cust_phone,
            "password": "CustomerPassword@123",
            "full_name": "Lakshmi Devi",
            "role": "CUSTOMER",
            "preferred_language": "te"
        }
        cust_res = await client.post("/api/v1/auth/register", json=cust_payload)
        assert cust_res.status_code == 201
        cust_token = cust_res.json()["access_token"]

        # Customer buys 50 kg tomatoes
        checkout_payload = {
            "items": [{"product_id": product_id, "quantity": 50.0}],
            "delivery_type": "DELIVERY",
            "payment_method": "UPI"
        }
        order_res = await client.post(
            "/api/v1/orders/checkout",
            json=checkout_payload,
            headers={"Authorization": f"Bearer {cust_token}"}
        )
        assert order_res.status_code == 201
        order = order_res.json()
        assert order["status"] == "CONFIRMED"
        assert order["gross_amount"] == 50.0 * 22.0

        # Verify stock decreased atomically
        get_prod = await client.get(f"/api/v1/products/{product_id}")
        assert get_prod.status_code == 200
        assert get_prod.json()["available_quantity"] == 450.0

        # Test overselling prevention
        excessive_payload = {
            "items": [{"product_id": product_id, "quantity": 1000.0}],
            "delivery_type": "DELIVERY",
            "payment_method": "UPI"
        }
        excess_res = await client.post(
            "/api/v1/orders/checkout",
            json=excessive_payload,
            headers={"Authorization": f"Bearer {cust_token}"}
        )
        assert excess_res.status_code == 400

@pytest.mark.asyncio
async def test_voice_parse():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # Telugu voice command to sell tomatoes
        res = await client.post(
            "/api/v1/voice/parse",
            json={"transcript": "నాకు 200 కేజీల టమాటాలు అమ్మాలి", "language": "te"}
        )
        assert res.status_code == 200
        intent_data = res.json()
        assert intent_data["intent"] == "SELL_PRODUCE"
        assert intent_data["extracted_commodity"] == "Tomato"
        assert intent_data["extracted_quantity"] == 200.0
