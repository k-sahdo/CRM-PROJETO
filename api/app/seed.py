"""Fill an empty database with sample data.

python -m app.seed          # only if the database is empty
python -m app.seed --reset  # wipe everything first
"""

import json
import sys
from collections import defaultdict
from datetime import date, timedelta
from decimal import Decimal
from pathlib import Path

from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from app.db import SessionLocal
from app.models import Company, Contact, ContactStatus, Deal, Stage

DATA_FILE = Path(__file__).with_name("seed_data.json")


def seed(session: Session) -> None:
    data = json.loads(DATA_FILE.read_text(encoding="utf-8"))

    companies = [Company(**item) for item in data["companies"]]
    session.add_all(companies)

    contacts = []
    for item in data["contacts"]:
        company = item.pop("company")
        status = ContactStatus(item.pop("status"))
        contacts.append(
            Contact(
                **item,
                status=status,
                company=companies[company] if company is not None else None,
            )
        )
    session.add_all(contacts)

    positions: dict[Stage, int] = defaultdict(int)
    for item in data["deals"]:
        stage = Stage(item["stage"])
        session.add(
            Deal(
                title=item["title"],
                value=Decimal(item["value"]),
                stage=stage,
                position=positions[stage],
                notes=item.get("notes"),
                expected_close=date.today() + timedelta(days=item["close_in_days"]),
                company=companies[item["company"]] if item["company"] is not None else None,
                contact=contacts[item["contact"]] if item["contact"] is not None else None,
            )
        )
        positions[stage] += 1

    session.commit()


def main() -> None:
    with SessionLocal() as session:
        if "--reset" in sys.argv:
            session.execute(text("TRUNCATE deals, contacts, companies RESTART IDENTITY CASCADE"))
            session.commit()
        elif session.scalar(select(func.count(Company.id))):
            print("Database already has data. Use --reset to start over.")
            return
        seed(session)
        print("Sample data loaded.")


if __name__ == "__main__":
    main()
