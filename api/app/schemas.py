from datetime import date, datetime
from decimal import Decimal
from typing import Annotated

from pydantic import BaseModel, ConfigDict, EmailStr, Field, PlainSerializer, StringConstraints

from app.models import ContactStatus, Stage

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
# Decimals go out as JSON numbers so the client does not have to parse strings.
Money = Annotated[Decimal, PlainSerializer(float, return_type=float, when_used="json")]
OptionalText = Annotated[str | None, StringConstraints(strip_whitespace=True, max_length=120)]


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class Page[T](BaseModel):
    items: list[T]
    total: int


# --- Companies -------------------------------------------------------------


class CompanyBase(BaseModel):
    name: Name
    domain: OptionalText = None
    industry: OptionalText = None
    size: Annotated[str | None, StringConstraints(max_length=20)] = None
    city: OptionalText = None


class CompanyCreate(CompanyBase):
    pass


class CompanyUpdate(BaseModel):
    name: Name | None = None
    domain: OptionalText = None
    industry: OptionalText = None
    size: Annotated[str | None, StringConstraints(max_length=20)] = None
    city: OptionalText = None


class CompanyRead(CompanyBase, ORMModel):
    id: int
    created_at: datetime
    contact_count: int = 0
    open_deal_value: Money = Decimal(0)


class CompanyRef(ORMModel):
    id: int
    name: str


# --- Contacts --------------------------------------------------------------


class ContactBase(BaseModel):
    first_name: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=60)
    ]
    last_name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=60)]
    email: EmailStr
    phone: Annotated[str | None, StringConstraints(strip_whitespace=True, max_length=30)] = None
    job_title: OptionalText = None
    status: ContactStatus = ContactStatus.LEAD
    company_id: int | None = None


class ContactCreate(ContactBase):
    pass


class ContactUpdate(BaseModel):
    first_name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)] | None = None
    last_name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)] | None = None
    email: EmailStr | None = None
    phone: str | None = None
    job_title: str | None = None
    status: ContactStatus | None = None
    company_id: int | None = None


class ContactRead(ContactBase, ORMModel):
    id: int
    created_at: datetime
    company: CompanyRef | None = None


class ContactRef(ORMModel):
    id: int
    first_name: str
    last_name: str


# --- Deals -----------------------------------------------------------------


class DealBase(BaseModel):
    title: Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=140)]
    value: Money = Field(default=Decimal(0), ge=0, max_digits=12, decimal_places=2)
    stage: Stage = Stage.LEAD
    expected_close: date | None = None
    notes: str | None = None
    company_id: int | None = None
    contact_id: int | None = None


class DealCreate(DealBase):
    pass


class DealUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=140)
    value: Decimal | None = Field(default=None, ge=0, max_digits=12, decimal_places=2)
    stage: Stage | None = None
    expected_close: date | None = None
    notes: str | None = None
    company_id: int | None = None
    contact_id: int | None = None


class DealMove(BaseModel):
    stage: Stage
    position: int = Field(ge=0)


class DealRead(DealBase, ORMModel):
    id: int
    position: int
    created_at: datetime
    updated_at: datetime
    company: CompanyRef | None = None
    contact: ContactRef | None = None


# --- Dashboard -------------------------------------------------------------


class StageSummary(BaseModel):
    stage: Stage
    count: int
    value: Money


class DashboardSummary(BaseModel):
    stages: list[StageSummary]
    open_value: Money
    won_value: Money
    win_rate: float
    contacts: int
    companies: int
    closing_soon: list[DealRead]
