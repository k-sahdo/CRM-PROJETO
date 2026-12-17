from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.db import Base


def get_or_404[M: Base](session: Session, model: type[M], obj_id: int) -> M:
    obj = session.get(model, obj_id)
    if obj is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"{model.__name__} {obj_id} not found")
    return obj


def ensure_exists(session: Session, model: type[Base], obj_id: int | None, field: str) -> None:
    """Turn a dangling foreign key into a 422 instead of a database error."""
    if obj_id is not None and session.get(model, obj_id) is None:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            [{"loc": ["body", field], "msg": f"{model.__name__} {obj_id} does not exist"}],
        )
