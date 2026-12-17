from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy import Select, func, or_, select
from sqlalchemy.orm import Session

from app.db import get_session
from app.deps import get_or_404
from app.models import Company, Contact, Deal, Stage
from app.schemas import CompanyCreate, CompanyRead, CompanyUpdate, Page

router = APIRouter(prefix="/companies", tags=["companies"])

OPEN_STAGES = [s for s in Stage if s not in (Stage.WON, Stage.LOST)]


def _with_metrics(query: Select) -> Select:
    contact_count = (
        select(func.count(Contact.id)).where(Contact.company_id == Company.id).scalar_subquery()
    )
    open_value = (
        select(func.coalesce(func.sum(Deal.value), 0))
        .where(Deal.company_id == Company.id, Deal.stage.in_(OPEN_STAGES))
        .scalar_subquery()
    )
    return query.add_columns(contact_count.label("contact_count"), open_value.label("open_value"))


def _to_read(row) -> CompanyRead:
    company, contact_count, open_value = row
    data = CompanyRead.model_validate(company)
    data.contact_count = contact_count
    data.open_deal_value = open_value
    return data


@router.get("", response_model=Page[CompanyRead])
def list_companies(
    q: str | None = None,
    industry: str | None = None,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    session: Session = Depends(get_session),
):
    query = select(Company)
    if q:
        term = f"%{q.strip()}%"
        query = query.where(
            or_(Company.name.ilike(term), Company.domain.ilike(term), Company.city.ilike(term))
        )
    if industry:
        query = query.where(Company.industry == industry)

    total = session.scalar(select(func.count()).select_from(query.subquery()))
    rows = session.execute(_with_metrics(query).order_by(Company.name).limit(limit).offset(offset))
    return Page(items=[_to_read(row) for row in rows], total=total or 0)


@router.get("/industries", response_model=list[str])
def list_industries(session: Session = Depends(get_session)):
    query = (
        select(Company.industry)
        .where(Company.industry.is_not(None))
        .distinct()
        .order_by(Company.industry)
    )
    return session.scalars(query).all()


@router.get("/{company_id}", response_model=CompanyRead)
def get_company(company_id: int, session: Session = Depends(get_session)):
    get_or_404(session, Company, company_id)
    row = session.execute(_with_metrics(select(Company).where(Company.id == company_id))).one()
    return _to_read(row)


@router.post("", response_model=CompanyRead, status_code=status.HTTP_201_CREATED)
def create_company(payload: CompanyCreate, session: Session = Depends(get_session)):
    company = Company(**payload.model_dump())
    session.add(company)
    session.commit()
    return CompanyRead.model_validate(company)


@router.patch("/{company_id}", response_model=CompanyRead)
def update_company(
    company_id: int, payload: CompanyUpdate, session: Session = Depends(get_session)
):
    company = get_or_404(session, Company, company_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(company, field, value)
    session.commit()
    return get_company(company_id, session)


@router.delete("/{company_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_company(company_id: int, session: Session = Depends(get_session)):
    session.delete(get_or_404(session, Company, company_id))
    session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
