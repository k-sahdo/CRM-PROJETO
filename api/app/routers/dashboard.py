from datetime import date, timedelta
from decimal import Decimal

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.db import get_session
from app.models import Company, Contact, Deal, Stage
from app.schemas import DashboardSummary, StageSummary

router = APIRouter(prefix="/dashboard", tags=["dashboard"])

CLOSING_WINDOW_DAYS = 30


@router.get("", response_model=DashboardSummary)
def get_summary(session: Session = Depends(get_session)):
    rows = session.execute(
        select(Deal.stage, func.count(Deal.id), func.coalesce(func.sum(Deal.value), 0)).group_by(
            Deal.stage
        )
    ).all()
    by_stage = {stage: (count, value) for stage, count, value in rows}
    stages = [
        StageSummary(
            stage=stage, count=by_stage.get(stage, (0, 0))[0], value=by_stage.get(stage, (0, 0))[1]
        )
        for stage in Stage
    ]

    open_value = sum(
        (s.value for s in stages if s.stage not in (Stage.WON, Stage.LOST)), Decimal(0)
    )
    won = by_stage.get(Stage.WON, (0, 0))
    lost = by_stage.get(Stage.LOST, (0, 0))
    closed = won[0] + lost[0]

    today = date.today()
    closing_soon = session.scalars(
        select(Deal)
        .options(joinedload(Deal.company), joinedload(Deal.contact))
        .where(
            Deal.stage.not_in([Stage.WON, Stage.LOST]),
            Deal.expected_close.between(today, today + timedelta(days=CLOSING_WINDOW_DAYS)),
        )
        .order_by(Deal.expected_close)
        .limit(6)
    ).all()

    return DashboardSummary(
        stages=stages,
        open_value=open_value,
        won_value=won[1],
        win_rate=round(won[0] / closed, 3) if closed else 0.0,
        contacts=session.scalar(select(func.count(Contact.id))) or 0,
        companies=session.scalar(select(func.count(Company.id))) or 0,
        closing_soon=closing_soon,
    )
