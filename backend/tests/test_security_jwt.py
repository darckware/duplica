import base64
from datetime import datetime, timedelta, timezone
import json
import os

import jwt

os.environ.setdefault("POSTGRES_PASSWORD", "test-only-unused")
os.environ.setdefault("JWT_SECRET", "test-jwt-secret-key-with-at-least-32-bytes!!")

from app.core.security import create_access_token, decode_access_token


def test_create_and_decode_roundtrip():
    token = create_access_token("user-42", {"role": "admin"})
    payload = decode_access_token(token)
    assert payload is not None
    assert payload["sub"] == "user-42"
    assert payload["role"] == "admin"
    assert "exp" in payload


def test_rejects_forged_alg_none_token():
    header = base64.urlsafe_b64encode(json.dumps({"alg": "none", "typ": "JWT"}).encode()).rstrip(b"=").decode()
    body = base64.urlsafe_b64encode(
        json.dumps({"sub": "admin", "exp": int((datetime.now(timezone.utc) + timedelta(hours=1)).timestamp())}).encode()
    ).rstrip(b"=").decode()
    forged = f"{header}.{body}."
    assert decode_access_token(forged) is None


def test_rejects_expired_token():
    expired = jwt.encode(
        {"sub": "user-42", "exp": datetime.now(timezone.utc) - timedelta(seconds=10)},
        os.environ["JWT_SECRET"],
        algorithm="HS256",
    )
    assert decode_access_token(expired) is None


def test_rejects_token_missing_sub():
    no_sub = jwt.encode(
        {"exp": datetime.now(timezone.utc) + timedelta(minutes=10)},
        os.environ["JWT_SECRET"],
        algorithm="HS256",
    )
    assert decode_access_token(no_sub) is None


def test_rejects_wrong_secret():
    other = jwt.encode(
        {"sub": "user-42", "exp": datetime.now(timezone.utc) + timedelta(minutes=10)},
        "completely-different-secret-key-32-bytes!!",
        algorithm="HS256",
    )
    assert decode_access_token(other) is None


def test_rejects_missing_exp():
    no_exp = jwt.encode({"sub": "user-42"}, os.environ["JWT_SECRET"], algorithm="HS256")
    assert decode_access_token(no_exp) is None


def test_rejects_whitespace_sub():
    blank_sub = jwt.encode(
        {"sub": "   ", "exp": datetime.now(timezone.utc) + timedelta(minutes=10)},
        os.environ["JWT_SECRET"],
        algorithm="HS256",
    )
    assert decode_access_token(blank_sub) is None


def test_rejects_algorithm_mismatch():
    hs512 = jwt.encode(
        {"sub": "user-42", "exp": datetime.now(timezone.utc) + timedelta(minutes=10)},
        os.environ["JWT_SECRET"],
        algorithm="HS512",
    )
    assert decode_access_token(hs512) is None


def test_extra_claims_cannot_overwrite_reserved_claims():
    token = create_access_token("real-user", {"sub": "spoofed", "exp": 1, "iat": 1, "nbf": 1, "role": "viewer"})
    payload = decode_access_token(token)
    assert payload is not None
    assert payload["sub"] == "real-user"
    assert payload["role"] == "viewer"
    assert "iat" not in payload and "nbf" not in payload
