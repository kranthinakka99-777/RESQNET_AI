from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.api import HealthOut

router = APIRouter()


@router.get("/health", response_model=HealthOut)
@router.get("/api/health", response_model=HealthOut)
def health_check(db: Session = Depends(get_db)) -> HealthOut:
    db.execute(text("SELECT 1"))
    return HealthOut(status="ok", services=["database", "incidents", "resources", "ai"])