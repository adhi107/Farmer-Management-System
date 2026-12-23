import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient

from app.database.init_db import init_database
from app.database.mongodb import db_manager
from app.main import app


@pytest_asyncio.fixture
async def workspace_api(monkeypatch):
    monkeypatch.setattr(db_manager, "is_connected", False)
    monkeypatch.setattr(db_manager, "_in_memory_collections", {})
    await init_database()
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test/api/v1/") as client:
        yield client


async def sign_in(client, username):
    response = await client.post("auth/login", json={"username": username, "password": "12345"})
    assert response.status_code == 200
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


@pytest.mark.asyncio
async def test_checkout_requires_buyer_workspace(workspace_api):
    for username in ("deliveryagent", "farmer", "collector", "superadmin"):
        response = await workspace_api.post("orders/checkout", json={"items": []}, headers=await sign_in(workspace_api, username))
        assert response.status_code == 403

    for username in ("customer", "wholeseller"):
        response = await workspace_api.post("orders/checkout", json={"items": []}, headers=await sign_in(workspace_api, username))
        assert response.status_code == 400
        assert "empty" in response.json()["detail"]


@pytest.mark.asyncio
async def test_freight_routes_persist_with_filters_and_owner_scope(workspace_api):
    agent = await sign_in(workspace_api, "deliveryagent")
    customer = await sign_in(workspace_api, "customer")
    path = "freight/routes"
    route = {"pickup": "  Tenali depot  ", "dropoff": "Guntur yard", "vehicle": "Tata Ace", "distance_km": 32, "duration_hours": 1.2, "rate_per_km": 18, "tolls": 0}
    created = await workspace_api.post(path, json=route, headers=agent)
    assert created.status_code == 201
    route_id = created.json()["route_id"]
    assert created.json()["pickup"] == "Tenali depot"
    other = await workspace_api.post(path, json={**route, "pickup": "Palnadu market"}, headers=agent)
    assert other.status_code == 201

    response = await workspace_api.get(path, params={"search": "tenali", "page_size": 1}, headers=agent)
    assert response.status_code == 200
    assert response.json()["total"] == 1
    assert response.json()["items"][0]["route_id"] == route_id
    assert (await workspace_api.get(path, headers=customer)).status_code == 403

    registered = await workspace_api.post("auth/register", json={"phone": "+919700051001", "full_name": "Other driver", "password": "Demo-test-1001", "role": "DELIVERY_PARTNER"})
    assert registered.status_code == 201
    outsider = {"Authorization": f"Bearer {registered.json()['access_token']}"}
    assert (await workspace_api.get(path, params={"search": "tenali"}, headers=outsider)).json()["items"] == []
    assert (await workspace_api.delete(f"{path}/{route_id}", headers=outsider)).status_code == 404

    updated = await workspace_api.put(f"{path}/{route_id}", json={**route, "dropoff": "Guntur wholesale depot"}, headers=agent)
    assert updated.status_code == 200
    assert updated.json()["dropoff"] == "Guntur wholesale depot"
    assert (await workspace_api.delete(f"{path}/{route_id}", headers=agent)).status_code == 204
    assert (await workspace_api.get(path, params={"search": "tenali"}, headers=agent)).json()["total"] == 0


@pytest.mark.asyncio
async def test_farmer_registry_partitions_search_and_pagination(workspace_api):
    collector = await sign_in(workspace_api, "collector")
    admin = await sign_in(workspace_api, "superadmin")
    registration = await workspace_api.post("farmers/register-assisted", headers=collector, json={
        "full_name": "Meera Orchard", "phone": "+919700052001", "district": "Guntur", "farm_size_acres": 4
    })
    assert registration.status_code == 200
    assert registration.json()["farmer"]["verification_status"] == "PENDING"

    profiles = db_manager.get_collection("farmer_profiles")
    await profiles.insert_one({"full_name": "Meera Krishna", "district": "Krishna", "tenant_id": "tenant_krishna", "verification_status": "PENDING"})
    params = {"search": "meera", "verification": "PENDING", "page_size": 1}
    scoped = await workspace_api.get("farmers/registry", params=params, headers=collector)
    assert scoped.json()["total"] == 1
    assert scoped.json()["items"][0]["district"] == "Guntur"

    statewide = await workspace_api.get("farmers/registry", params={**params, "page": 2}, headers=admin)
    assert statewide.json()["total"] == 2
    assert len(statewide.json()["items"]) == 1

    farmer_id = scoped.json()["items"][0]["id"]
    assert (await workspace_api.patch(f"farmers/{farmer_id}/verification", headers=collector)).status_code == 200
    verified = await workspace_api.get("farmers/registry", params={**params, "verification": "VERIFIED"}, headers=collector)
    assert verified.json()["total"] == 1


@pytest.mark.asyncio
async def test_customer_delivery_checkout_vehicle_and_dispatch_stages(workspace_api):
    customer = await sign_in(workspace_api, "customer")
    agent = await sign_in(workspace_api, "deliveryagent")
    farmer = await sign_in(workspace_api, "farmer")
    order = await workspace_api.post("orders/checkout", headers=customer, json={
        "items": [{"product_id": "prod_tomato_guntur", "quantity": 2}],
        "delivery_type": "DELIVERY", "delivery_address": "42 Test Market Road, Guntur",
    })
    assert order.status_code == 201
    order_data = order.json()
    order_path = f"orders/{order_data['id']}"
    assert len(order_data["delivery_otp"]) == 6

    pickup = await workspace_api.post("orders/checkout", headers=customer, json={
        "items": [{"product_id": "prod_tomato_guntur", "quantity": 1}], "delivery_type": "PICKUP",
    })
    assert pickup.status_code == 201

    pending = await workspace_api.get("orders/dispatch", headers=agent)
    assert pending.status_code == 200
    assert pending.json()["counts"] == {"pending": 1, "transit": 0, "delivered": 0}
    assert pending.json()["items"][0]["id"] == order_data["id"]
    assert pending.json()["items"][0]["delivery_otp"] is None
    assert (await workspace_api.get("orders/dispatch", headers=customer)).status_code == 403

    assert (await workspace_api.patch(f"{order_path}/status", params={"new_status": "READY_FOR_PICKUP"}, headers=farmer)).status_code == 200
    assert (await workspace_api.patch(f"{order_path}/status", params={"new_status": "IN_TRANSIT"}, headers=agent)).status_code == 409

    vehicle = {"registration": "ap-07-tj-1142", "model": "Tata Ace"}
    assert (await workspace_api.put(f"{order_path}/vehicle", json=vehicle, headers=customer)).status_code == 403
    assigned = await workspace_api.put(f"{order_path}/vehicle", json=vehicle, headers=agent)
    assert assigned.status_code == 200
    assert assigned.json()["registration"] == "AP-07-TJ-1142"
    assert (await workspace_api.patch(f"{order_path}/status", params={"new_status": "IN_TRANSIT"}, headers=agent)).status_code == 200

    transit = await workspace_api.get("orders/dispatch", params={"stage": "transit", "search": "ap-07"}, headers=agent)
    assert transit.json()["total"] == 1
    assert transit.json()["items"][0]["delivery_vehicle"]["model"] == "Tata Ace"
    assert (await workspace_api.put(f"{order_path}/vehicle", json=vehicle, headers=agent)).status_code == 409

    wrong_code = "999999" if order_data["delivery_otp"] != "999999" else "000000"
    assert (await workspace_api.post(f"{order_path}/handover", json={"otp": wrong_code}, headers=agent)).status_code == 400
    completed = await workspace_api.post(f"{order_path}/handover", json={"otp": order_data["delivery_otp"]}, headers=agent)
    assert completed.status_code == 200
    delivered = await workspace_api.get("orders/dispatch", params={"stage": "delivered"}, headers=agent)
    assert delivered.json()["counts"] == {"pending": 0, "transit": 0, "delivered": 1}
    assert delivered.json()["items"][0]["id"] == order_data["id"]


@pytest.mark.asyncio
async def test_registry_editor_respects_district_and_reopens_land_review(workspace_api):
    collector = await sign_in(workspace_api, "collector")
    admin = await sign_in(workspace_api, "superadmin")
    customer = await sign_in(workspace_api, "customer")
    registry = await workspace_api.get("farmers/registry", params={"search": "Venkateswarlu"}, headers=collector)
    original = registry.json()["items"][0]
    path = f"farmers/registry/{original['id']}"
    new_details = {**original, "full_name": "Updated farmer", "farm_size_acres": 5.75, "main_crops": ["Paddy", "Chilli"]}
    assert (await workspace_api.patch(path, headers=customer, json=new_details)).status_code == 403
    assert (await workspace_api.patch(path, headers=collector, json={**new_details, "district": "Krishna"})).status_code == 403

    edited = await workspace_api.patch(path, headers=collector, json=new_details)
    assert edited.status_code == 200
    assert edited.json()["farm_size_acres"] == 5.75
    assert edited.json()["verification_status"] == "PENDING"
    assert (await workspace_api.patch(f"farmers/{original['id']}/verification", headers=collector)).status_code == 200

    moved = await workspace_api.patch(path, headers=admin, json={**new_details, "district": "Krishna"})
    assert moved.status_code == 200
    assert (await workspace_api.patch(path, headers=collector, json=new_details)).status_code == 404
    found = await workspace_api.get("farmers/registry", headers=admin, params={"district": "Krishna", "search": "Updated farmer"})
    assert found.json()["items"][0]["id"] == original["id"]
    audit = await workspace_api.get("admin/audit-logs", headers=admin)
    assert any(entry["action"] == "FARMER_REGISTRY_UPDATED" for entry in audit.json())
