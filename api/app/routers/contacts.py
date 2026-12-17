from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.db import get_session
from app.deps import ensure_exists, get_or_404
from app.models import Company, Contact, ContactStatus
from app.schemas import ContactCreate, ContactRead, ContactUpdate, Page

router = APIRouter(prefix="/contacts", tags=["contacts"])

SORTS = {
    "name": (Contact.first_name, Contact.last_name),
    "-name": (Contact.first_name.desc(), Contact.last_name.desc()),
    "created": (Contact.created_at,),
    "-created": (Contact.created_at.desc(),),
}


def _commit(session: Session) -> None:
    try:
        session.commit()
    except IntegrityError as exc:
        session.rollback()
        raise HTTPException(
            status.HTTP_409_CONFLICT, "A contact with this email already exists"
        ) from exc


@router.get("", response_model=Page[ContactRead])
def list_contacts(
    q: str | None = None,
    status_: ContactStatus | None = Query(None, alias="status"),
    company_id: int | None = None,
    sort: Literal["name", "-name", "created", "-created"] = "name",
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    session: Session = Depends(get_session),
):
    query = select(Contact).outerjoin(Contact.company)
    if q:
        term = f"%{q.strip()}%"
        full_name = func.concat(Contact.first_name, " ", Contact.last_name)
        query = query.where(
            or_(full_name.ilike(term), Contact.email.ilike(term), Company.name.ilike(term))
        )
    if status_:
        query = query.where(Contact.status == status_)
    if company_id:
        query = query.where(Contact.company_id == company_id)

    total = session.scalar(select(func.count()).select_from(query.subquery()))
    items = session.scalars(
        query.options(joinedload(Contact.company))
        .order_by(*SORTS[sort], Contact.id)
        .limit(limit)
        .offset(offset)
    ).all()
    return Page(items=items, total=total or 0)


@router.get("/{contact_id}", response_model=ContactRead)
def get_contact(contact_id: int, session: Session = Depends(get_session)):
    return get_or_404(session, Contact, contact_id)


@router.post("", response_model=ContactRead, status_code=status.HTTP_201_CREATED)
def create_contact(payload: ContactCreate, session: Session = Depends(get_session)):
    ensure_exists(session, Company, payload.company_id, "company_id")
    contact = Contact(**payload.model_dump())
    session.add(contact)
    _commit(session)
    session.refresh(contact)
    return contact


@router.patch("/{contact_id}", response_model=ContactRead)
def update_contact(
    contact_id: int, payload: ContactUpdate, session: Session = Depends(get_session)
):
    contact = get_or_404(session, Contact, contact_id)
    changes = payload.model_dump(exclude_unset=True)
    ensure_exists(session, Company, changes.get("company_id"), "company_id")
    for field, value in changes.items():
        setattr(contact, field, value)
    _commit(session)
    session.refresh(contact)
    return contact


@router.delete("/{contact_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_contact(contact_id: int, session: Session = Depends(get_session)):
    session.delete(get_or_404(session, Contact, contact_id))
    session.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
