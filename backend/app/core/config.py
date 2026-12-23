from typing import List, Union
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", case_sensitive=True, extra="ignore")

    PROJECT_NAME: str = "RythuConnect"
    PROJECT_NAME_TE: str = "రైతు కనెక్ట్"
    TAGLINE_TE: str = "రైతు నుండి నేరుగా ప్రజలకు"
    ENVIRONMENT: str = "development"
    DEBUG: Union[bool, str] = True
    API_V1_PREFIX: str = "/api/v1"

    @field_validator("DEBUG", mode="before")
    def parse_debug(cls, v):
        if isinstance(v, str):
            return v.lower() in ("true", "1", "t", "yes", "y")
        return bool(v)

    @property
    def demo_profiles_enabled(self) -> bool:
        return self.ENVIRONMENT.strip().lower() in {"development", "demo", "test"}

    # Security
    SECRET_KEY: str = "rythuconnect-ultra-secure-jwt-secret-key-production-ready-2026"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 1 day for convenient mobile session
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30

    # Databases
    MONGODB_URI: str = "mongodb://localhost:27017"
    MONGODB_DB_NAME: str = "rythuconnect"
    REDIS_URL: str = "redis://localhost:6379/0"

    # Tenant Defaults
    DEFAULT_TENANT_ID: str = "tenant_ap_root"
    DEFAULT_STATE: str = "Andhra Pradesh"
    PLATFORM_COMMISSION_PERCENTAGE: float = 2.0  # Fair 2% transparent fee

    # CORS
    BACKEND_CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:8000",
        "*"
    ]

settings = Settings()
