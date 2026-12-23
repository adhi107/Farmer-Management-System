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
async def test_tenant_isolation_and_admin_security():
    ts = str(int(time.time() * 1000))[-8:]
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # 1. Register regular customer in Guntur tenant
        res_user = await client.post("/api/v1/auth/register", json={
            "phone": f"+9197{ts}",
            "password": "Password@123",
            "full_name": "Guntur Buyer",
            "role": "CUSTOMER",
            "district": "Guntur"
        })
        assert res_user.status_code == 201
        buyer_token = res_user.json()["access_token"]

        # 2. Regular user attempts to access admin metrics -> MUST BE 403 FORBIDDEN
        metrics_res = await client.get("/api/v1/admin/metrics", headers={"Authorization": f"Bearer {buyer_token}"})
        assert metrics_res.status_code == 403

        # 3. Super Admin logs in
        admin_login = await client.post("/api/v1/auth/login", json={
            "phone": "+919876543210",
            "password": "Admin@123"
        })
        assert admin_login.status_code == 200
        admin_token = admin_login.json()["access_token"]

        # 4. Super Admin accesses admin metrics -> MUST BE 200
        super_metrics = await client.get("/api/v1/admin/metrics", headers={"Authorization": f"Bearer {admin_token}"})
        assert super_metrics.status_code == 200
        data = super_metrics.json()
        assert "gross_merchandise_value_inr" in data
        assert "total_farmers" in data

@pytest.mark.asyncio
async def test_fair_price_comparison():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        res = await client.post("/api/v1/prices/compare", json={
            "commodity": "Tomato",
            "quantity": 200.0,
            "farmer_asking_price": 24.0,
            "district": "Guntur"
        })
        assert res.status_code == 200
        data = res.json()
        assert data["local_amc_modal"] == 22.0
        assert data["estimated_gross"] == 200.0 * 24.0
        assert data["estimated_platform_fee"] == round((200.0 * 24.0 * 0.02), 2)
        assert "న్యాయమైన ధర" in data["price_recommendation_te"] or "సమతుల్యం" in data["price_recommendation_te"]

