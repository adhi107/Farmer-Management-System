import logging
import mimetypes
from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI, Request, WebSocket, WebSocketDisconnect
from fastapi.exception_handlers import http_exception_handler
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException
from app.core.config import settings
from app.database.init_db import init_database
from app.database.mongodb import db_manager
from app.modules.admin.router import router as admin_router
from app.modules.auth.router import router as auth_router
from app.modules.inventory.router import router as inventory_router
from app.modules.ledger.router import router as ledger_router
from app.modules.orders.router import router as orders_router
from app.modules.prices.router import router as prices_router
from app.modules.products.router import router as products_router
from app.modules.tenants.router import router as tenants_router
from app.modules.voice.router import router as voice_router
from app.modules.farmers.router import router as farmers_router
from app.modules.freight.router import router as freight_router
from app.modules.disputes.router import router as disputes_router
from app.modules.offers.router import router as offers_router
from app.modules.quality.router import router as quality_router
from app.websockets.hub import hub

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("rythuconnect")

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Initializing RythuConnect Services...")
    await db_manager.connect()
    await init_database()
    yield
    logger.info("Shutting down RythuConnect Services...")
    await db_manager.close()

app = FastAPI(
    title=f"{settings.PROJECT_NAME} ({settings.PROJECT_NAME_TE})",
    description="Advanced Multilingual Digital Agricultural Marketplace & Direct Farmer Ecosystem",
    version="1.0.0",
    lifespan=lifespan
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount Modules
api_prefix = settings.API_V1_PREFIX
app.include_router(auth_router, prefix=api_prefix)
app.include_router(tenants_router, prefix=api_prefix)
app.include_router(products_router, prefix=api_prefix)
app.include_router(inventory_router, prefix=api_prefix)
app.include_router(orders_router, prefix=api_prefix)
app.include_router(prices_router, prefix=api_prefix)
app.include_router(voice_router, prefix=api_prefix)
app.include_router(ledger_router, prefix=api_prefix)
app.include_router(admin_router, prefix=api_prefix)
app.include_router(farmers_router, prefix=api_prefix)
app.include_router(freight_router, prefix=api_prefix)
app.include_router(disputes_router, prefix=api_prefix)
app.include_router(offers_router, prefix=api_prefix)
app.include_router(quality_router, prefix=api_prefix)

# Real-time WebSocket Endpoint
@app.websocket("/ws/{tenant_id}")
async def websocket_endpoint(websocket: WebSocket, tenant_id: str):
    await hub.connect(websocket, tenant_id)
    try:
        while True:
            data = await websocket.receive_text()
            # Echo heartbeat or client actions
            await websocket.send_json({"type": "pong", "payload": data})
    except WebSocketDisconnect:
        hub.disconnect(websocket, tenant_id)

@app.get("/health", tags=["System Health"])
async def health_check():
    return {
        "status": "healthy",
        "app": settings.PROJECT_NAME,
        "app_te": settings.PROJECT_NAME_TE,
        "tagline_te": settings.TAGLINE_TE,
        "database_connected": db_manager.is_connected,
        "default_tenant": settings.DEFAULT_TENANT_ID,
        "state": settings.DEFAULT_STATE
    }


frontend_dist = Path(__file__).resolve().parents[2] / "frontend" / "dist"
frontend_index = frontend_dist / "index.html"
frontend_assets = frontend_dist / "assets"

if frontend_index.is_file() and frontend_assets.is_dir():
    mimetypes.add_type("image/webp", ".webp")
    app.mount("/assets", StaticFiles(directory=frontend_assets), name="frontend-assets")
    backend_paths = (api_prefix.rstrip("/"), "/api", "/assets", "/docs", "/redoc", "/ws")

    @app.exception_handler(404)
    async def serve_frontend(request: Request, exc: StarletteHTTPException):
        path = request.url.path
        is_backend_path = any(
            prefix and (path == prefix or path.startswith(f"{prefix}/"))
            for prefix in backend_paths
        )
        if request.method in {"GET", "HEAD"} and not is_backend_path and not Path(path).suffix:
            return FileResponse(frontend_index, headers={"Cache-Control": "no-cache"})
        return await http_exception_handler(request, exc)

