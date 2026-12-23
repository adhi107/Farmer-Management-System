from typing import Any, Dict, Optional
from fastapi import HTTPException, status

class RythuException(HTTPException):
    def __init__(
        self,
        status_code: int,
        detail: str,
        detail_te: Optional[str] = None,
        code: str = "GENERIC_ERROR",
        extra: Optional[Dict[str, Any]] = None
    ):
        content = {
            "success": False,
            "error": {
                "code": code,
                "message": detail,
                "message_te": detail_te or detail,
                "extra": extra or {}
            }
        }
        super().__init__(status_code=status_code, detail=content)

class TenantAccessDenied(RythuException):
    def __init__(self, tenant_id: str):
        super().__init__(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Access denied to tenant {tenant_id}.",
            detail_te=f"ఈ ప్రాంతం/సంస్థకు ప్రాప్యత నిరాకరించబడింది ({tenant_id}).",
            code="TENANT_ACCESS_DENIED"
        )

class InsufficientStockException(RythuException):
    def __init__(self, available: float, requested: float):
        super().__init__(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Requested {requested} kg/units, but only {available} is available in stock.",
            detail_te=f"మీరు కోరిన పరిమాణం {requested}, కానీ కేవలం {available} మాత్రమే అందుబాటులో ఉంది.",
            code="INSUFFICIENT_STOCK",
            extra={"available": available, "requested": requested}
        )

