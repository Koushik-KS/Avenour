from typing import Optional
from fastapi import APIRouter, Depends, Query
from pymongo.database import Database

from app.core.database import get_database
from app.core.security import get_current_user
from app.schemas.analysis import BodyImpactRequest, BodyImpactResponse
from app.services.analytics_service import (
    analyze_body_impact,
    get_body_evolution,
    get_body_systems_overview,
    get_cause_effect_insights,
)

router = APIRouter(prefix="/api", tags=["Insights & Analytics"])


@router.get("/body-systems")
def read_body_systems(
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    return get_body_systems_overview(
        db, user_id=current_user["id"], email=current_user["email"]
    )


@router.post("/body-impact", response_model=BodyImpactResponse)
def run_body_impact_analysis(
    payload: BodyImpactRequest,
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    return analyze_body_impact(
        db,
        user_id=current_user["id"],
        start_date=payload.start_date,
        end_date=payload.end_date,
        include_ai=payload.include_ai,
        email=current_user["email"],
    )


@router.get("/cause-effect")
def read_cause_effect(
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    return get_cause_effect_insights(db, user_id=current_user["id"])


@router.get("/evolution")
def read_body_evolution(
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    current_user: dict = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    return get_body_evolution(
        db,
        user_id=current_user["id"],
        start_date=start_date,
        end_date=end_date,
        email=current_user["email"],
    )
