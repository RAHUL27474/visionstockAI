from typing import Optional

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from app.database import get_db
from app.core.security import decode_token
from app.models.user import User

security = HTTPBearer(auto_error=False)


def _credentials_exception(detail: str = "Invalid authentication credentials") -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=detail,
        headers={"WWW-Authenticate": "Bearer"},
    )


def _get_user_from_token(db: Session, token: str, expected_type: str) -> User:
    payload = decode_token(token)
    if not payload or payload.get("type") != expected_type:
        raise _credentials_exception("Invalid token")

    user_id = payload.get("sub")
    try:
        parsed_user_id = int(user_id)
    except (TypeError, ValueError):
        raise _credentials_exception("Invalid token")

    user = db.query(User).filter(User.id == parsed_user_id).first()
    if not user:
        raise _credentials_exception("Invalid token")

    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Inactive user")

    return user


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: Session = Depends(get_db),
) -> User:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise _credentials_exception("Not authenticated")

    token = credentials.credentials
    return _get_user_from_token(db, token, "access")


def get_current_user_id(current_user: User = Depends(get_current_user)) -> int:
    return current_user.id


def get_current_user_from_refresh_token(db: Session, token: str) -> User:
    return _get_user_from_token(db, token, "refresh")
