from datetime import datetime, timedelta, timezone
from typing import Any

import jwt
from jwt.exceptions import InvalidTokenError
from passlib.context import CryptContext

from app.core.config import settings

_pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
_ALLOWED_JWT_ALGORITHMS = frozenset({"HS256", "HS384", "HS512"})


def _resolved_algorithm() -> str:
    alg = (settings.JWT_ALGORITHM or "HS256").strip().upper()
    if alg not in _ALLOWED_JWT_ALGORITHMS:
        raise ValueError(f"Unsupported JWT algorithm: {alg}")
    return alg


def hash_password(plain_password: str) -> str:
    return _pwd_context.hash(plain_password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return _pwd_context.verify(plain_password, hashed_password)


def create_access_token(subject: str, extra_claims: dict[str, Any] | None = None) -> str:
    if not subject or not str(subject).strip():
        raise ValueError("JWT subject must be non-empty")
    expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    payload: dict[str, Any] = {"sub": str(subject), "exp": expire}
    if extra_claims:
        for k, v in extra_claims.items():
            if k not in {"sub", "exp", "iat", "nbf"}:
                payload[k] = v
    return jwt.encode(payload, settings.JWT_SECRET, algorithm=_resolved_algorithm())


def decode_access_token(token: str) -> dict[str, Any] | None:
    if not token or not isinstance(token, str):
        return None
    try:
        decoded = jwt.decode(
            token,
            settings.JWT_SECRET,
            algorithms=[_resolved_algorithm()],
            options={"require": ["exp", "sub"]},
        )
        sub = decoded.get("sub")
        if not isinstance(sub, str) or not sub.strip():
            return None
        return decoded
    except (InvalidTokenError, ValueError):
        return None
