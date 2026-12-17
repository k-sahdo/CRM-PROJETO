from decimal import Decimal

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy import func, or_, select, update
from sqlalchemy.orm import Session, joinedload

from app.db import get_session
from app.deps import ensure_exists, get_or_404
from app.models import Company, Contact, Deal, Stage
from app.schemas import DealCreate, DealMove, DealRead, DealUpdate, Page

router = APIRouter(prefix="/deals", tags=["deals"])


def _next_position(session: Session, stage: Stage) -> int:
    current = session.scalar(select(func.max(Deal.position)).where(Deal.stage == stage))
    return 0 if current is None else current + 1


def _load(session: Session, deal_id: int) -> Deal:
    deal = session.scalar(
        select(Deal)
        .options(joinedload(Deal.company), joinedload(Deal.contact))
        .where(Deal.id == deal_id)
    )
    return deal or get_or_404(session, Deal, deal_id)


@router.get("", response_model=Page[DealRead])
def list_deals(
    q: str | None = None,
    stage: list[Stage] | None = Query(None),
    company_id: int | None = None,
    contact_id: int | None = None,
    min_value: Decimal | None = Query(None, ge=0),
    max_value: Decimal | None = Query(None, ge=0),
    limit: int = Query(200, ge=1, le=500),
    offset: int = Query(0, ge=0),
    session: Session = Depends(get_session),
):
    query = select(Deal).outerjoin(Deal.company)
    if q:
        term = f"%{q.strip()}%"
        query = query.where(or_(Deal.title.ilike(term), Company.name.ilike(term)))
    if stage:
        query = query.where(Deal.stage.in_(stage))
    if company_id:
        query = query.where(Deal.company_id == company_id)
    if contact_id:
        query = query.where(Deal.contact_id == contact_id)
    if min_value is not None:
        query = query.where(Deal.value >= min_value)
    if max_value is not None:
        query = query.where(Deal.value <= max_value)

    total = session.scalar(select(func.count()).select_from(query.subquery()))
    items = session.scalars(
        query.options(joinedload(Deal.company), joinedload(Deal.contact))
        .order_by(Deal.stage, Deal.position, Deal.id)
        .limit(limit)
        .offset(offset)
    ).all()
    return Page(items=items, total=total or 0)


@router.get("/{deal_id}", response_model=DealRead)
def get_deal(deal_id: int, session: Session = Depends(get_session)):
    return _load(session, deal_id)


@router.post("", response_model=DealRead, status_code=status.HTTP_201_CREATED)
def create_deal(payload: DealCreate, session: Session = Depends(get_session)):
    ensure_exists(session, Company, payload.company_id, "company_id")
    ensure_exists(session, Contact, payload.contact_id, "contact_id")
    deal = Deal(**payload.model_dump(), position=_next_position(session, payload.stage))
    session.add(deal)
    session.commit()
    return _load(session, deal.id)


@router.patch("/{deal_id}", response_model=DealRead)
def update_deal(deal_id: int, payload: DealUpdate, session: Session = Depends(get_session)):
    deal = get_or_404(session, Deal, deal_id)
    changes = payload.model_dump(exclude_unset=True)
    ensure_exists(session, Company, changes.get("company_id"), "company_id")
    ensure_exists(session, Contact, changes.get("contact_id"), "contact_id")

    new_stage = changes.pop("stage", None)
    for field, value in changes.items():
        setattr(deal, field, value)
    if new_stage and new_stage != deal.stage:
        # Changing the stage from the form drops the card at the end of the column.
        _move(session, deal, new_stage, _next_position(session, new_stage))
    session.commit()
    return _load(session, deal_id)


@router.post("/{deal_id}/move", response_model=DealRead)
def move_deal(deal_id: int, payload: DealMove, session: Session = Depends(get_session)):
    deal = get_or_404(session, Deal, deal_id)
    _move(session, deal, payload.stage, payload.position)
    session.commit()
    return _load(session, deal_id)


def _move(session: Session, deal: Deal, stage: Stage, position: int) -> None:
    """Take the card out of its column and insert it at `position` in `stage`."""
    session.execute(
        update(Deal)
        .where(Deal.stage == deal.stage, Deal.position > deal.position)
        .values(position=Deal.position - 1)
    )
    column_size = session.scalar(
        select(func.count(Deal.id)).where(Deal.stage == stage, Deal.id != deal.id)
    )
    position = min(position, column_size or 0)
    session.execute(
        update(Deal)
        .where(Deal.stage == stage, Deal.position >= position, Deal.id != deal.id)
        .values(position=Deal.position + 1)
    )
    deal.stage = stage
    deal.position = position


@router.delete("/{deal_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_deal(deal_id: int, session: Session = Depends(get_session)):
    deal = get_or_404(session, Deal, deal_id)
    session.execute(
        update(Deal)
        .where(Deal.stage == deal.stage, Deal.position > deal.position)
        .values(position=Deal.position - 1)
    )
    session.delete(deal)
    session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
