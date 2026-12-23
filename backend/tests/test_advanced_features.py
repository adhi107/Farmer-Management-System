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
async def test_farmer_onboarding_and_advisory():
    ts = str(int(time.time() * 1000))[-8:]
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # Register Farmer
        reg = await client.post("/api/v1/auth/register", json={
            "phone": f"+9196{ts}",
            "password": "Password@123",
            "full_name": "Rao Farm",
            "role": "FARMER",
            "district": "Guntur"
        })
        assert reg.status_code == 201
        token = reg.json()["access_token"]

        # Submit Full Farm Onboarding & Land Records
        onboard_payload = {
            "full_name": "Rao Farm Verified",
            "phone": f"+9196{ts}",
            "state": "Andhra Pradesh",
            "district": "Guntur",
            "mandal": "Tenali",
            "village": "Kollipara",
            "farm_size_acres": 6.5,
            "farming_category": "ORGANIC",
            "main_crops": ["Tomato", "Chilli"],
            "bank_account_number": "123456789012",
            "bank_ifsc": "SBIN0004321",
            "bank_name": "State Bank of India",
            "pattadar_passbook_number": "AP-GNT-2026-9912"
        }
        res = await client.post(
            "/api/v1/farmers/onboarding",
            json=onboard_payload,
            headers={"Authorization": f"Bearer {token}"}
        )
        assert res.status_code == 200
        assert res.json()["success"] is True

        # Check Government Agricultural Weather & Crop Advisory
        advisory_res = await client.get("/api/v1/farmers/advisory?district=Guntur")
        assert advisory_res.status_code == 200
        data = advisory_res.json()
        assert "weather" in data
        assert "crop_health_alerts" in data
        assert len(data["government_schemes"]) >= 2

@pytest.mark.asyncio
async def test_buyer_offer_bidding_and_negotiation():
    ts = str(int(time.time() * 1000))[-8:]
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # 1. Farmer posts 200 kg tomatoes at 25/kg
        f_reg = await client.post("/api/v1/auth/register", json={
            "phone": f"+9195{ts}",
            "password": "Password@123",
            "full_name": "Farmer Srinivas",
            "role": "FARMER"
        })
        f_token = f_reg.json()["access_token"]

        prod_res = await client.post("/api/v1/products/", json={
            "category_slug": "vegetables",
            "name_en": "Ripe Tomatoes",
            "name_te": "టమాటాలు",
            "total_quantity": 200.0,
            "price_per_unit": 25.0
        }, headers={"Authorization": f"Bearer {f_token}"})
        product_id = prod_res.json()["id"]

        # 2. Buyer bids 22/kg for 100 kg
        b_reg = await client.post("/api/v1/auth/register", json={
            "phone": f"+9194{ts}",
            "password": "Password@123",
            "full_name": "Buyer Anand",
            "role": "CUSTOMER"
        })
        b_token = b_reg.json()["access_token"]

        bid_res = await client.post("/api/v1/offers/", json={
            "product_id": product_id,
            "offered_price_per_unit": 22.0,
            "requested_quantity": 100.0,
            "buyer_notes": "Immediate pickup with my auto"
        }, headers={"Authorization": f"Bearer {b_token}"})
        assert bid_res.status_code == 201
        offer_id = bid_res.json()["offer_id"]

        # 3. Farmer responds: ACCEPTS offer
        resp = await client.patch(
            f"/api/v1/offers/{offer_id}/respond?action=ACCEPT",
            headers={"Authorization": f"Bearer {f_token}"}
        )
        assert resp.status_code == 200
        assert resp.json()["status"] == "ACCEPTED_BY_FARMER"

