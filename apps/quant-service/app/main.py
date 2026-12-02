from datetime import datetime, timezone
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI(
    title="DeFi Trading Lab — Quant Service",
    description="Quantitative technical indicators and OHLCV analytics service",
    version="0.1.0",
)


class HealthResponse(BaseModel):
    status: str
    service: str
    timestamp: str


@app.get("/health", response_model=HealthResponse, tags=["health"])
def health_check() -> HealthResponse:
    """Return service health status."""
    return HealthResponse(
        status="ok",
        service="quant-service",
        timestamp=datetime.now(timezone.utc).isoformat(),
    )
