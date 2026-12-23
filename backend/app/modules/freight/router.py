from datetime import datetime, timezone
from re import escape
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.database.mongodb import db_manager
from app.dependencies.auth import AuthenticatedUser, get_current_user

router = APIRouter(prefix="/freight/routes", tags=["Delivery Freight Routes"])


class RouteInput(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, allow_inf_nan=False)

    pickup: str = Field(min_length=2, max_length=120)
    dropoff: str = Field(min_length=2, max_length=120)
    vehicle: str = Field(min_length=2, max_length=80)
    distance_km: float = Field(gt=0, le=10000)
    duration_hours: float = Field(gt=0, le=720)
    rate_per_km: float = Field(ge=0, le=10000)
    tolls: float = Field(default=0, ge=0, le=1000000)

    @model_validator(mode="after")
    def distinct_locations(self):
        if self.pickup.casefold() == self.dropoff.casefold():
            raise ValueError("Pickup and drop-off must be different locations.")
        return self


class FreightRoute(RouteInput):
    route_id: str


def delivery_scope(user: AuthenticatedUser = Depends(get_current_user)) -> dict:
    if user.role != "DELIVERY_PARTNER" or not user.tenant_id:
        raise HTTPException(status_code=403, detail="Freight routes are available to delivery accounts.")
    return {"owner_id": user.user_id, "tenant_id": user.tenant_id}


class FreightPage(BaseModel):
    items: list[FreightRoute]
    total: int


@router.get("", response_model=FreightPage)
async def list_routes(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=50),
    search: str = Query("", max_length=100),
    scope: dict = Depends(delivery_scope),
):
    routes = db_manager.get_collection("freight_routes")
    criteria = dict(scope)
    if search.strip():
        match = {"$regex": escape(search.strip()), "$options": "i"}
        criteria["$or"] = [{field: match} for field in ("pickup", "dropoff", "vehicle")]
    total = await routes.count_documents(criteria)
    items = await routes.find(criteria).sort([("updated_at", -1), ("route_id", 1)]).skip((page - 1) * page_size).limit(page_size).to_list(page_size)
    return {"items": items, "total": total}


@router.post("", response_model=FreightRoute, status_code=status.HTTP_201_CREATED)
async def create_route(payload: RouteInput, scope: dict = Depends(delivery_scope)):
    route = payload.model_dump()
    route_id = uuid4().hex
    await db_manager.get_collection("freight_routes").insert_one({
        **scope, **route, "route_id": route_id, "updated_at": datetime.now(timezone.utc).isoformat()
    })
    return {**route, "route_id": route_id}


@router.put("/{route_id}", response_model=FreightRoute)
async def replace_route(route_id: str, payload: RouteInput, scope: dict = Depends(delivery_scope)):
    route = payload.model_dump()
    result = await db_manager.get_collection("freight_routes").update_one(
        {**scope, "route_id": route_id},
        {"$set": {**route, "updated_at": datetime.now(timezone.utc).isoformat()}},
    )
    if not result.matched_count:
        raise HTTPException(status_code=404, detail="Freight route not found.")
    return {**route, "route_id": route_id}


@router.delete("/{route_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_route(route_id: str, scope: dict = Depends(delivery_scope)):
    result = await db_manager.get_collection("freight_routes").delete_one({**scope, "route_id": route_id})
    if not result.deleted_count:
        raise HTTPException(status_code=404, detail="Freight route not found.")
    return Response(status_code=status.HTTP_204_NO_CONTENT)
