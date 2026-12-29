"""Accounts: a phone number with a password, or Google. Everyone has their own songs, coins and Premium."""

import base64
import hashlib
import hmac
import json
import os
import re
import secrets
import time
import urllib.request
from datetime import datetime, timedelta, timezone
from typing import Annotated

from fastapi import APIRouter, Cookie, Depends, HTTPException, Request, Response
from pydantic import BaseModel
from sqlalchemy import delete, select

from .config import google_client_id
from .db import Login, Session, User

router = APIRouter(prefix="/api")

COOKIE = "ukesync"
STAY = timedelta(days=90)
MIN_PASSWORD = 8
TRIES, WAIT = 5, 10 * 60  # wrong passwords for a number, and the seconds to wait after them


class Person(BaseModel):
    id: int
    name: str
    signed_in_with: str  # the phone number or the email address


class Now(BaseModel):
    user: Person | None
    google_client_id: str | None  # None leaves the Google button out
    fresh: bool  # nobody has an account yet


class PhoneLogin(BaseModel):
    phone: str
    password: str


class NewAccount(PhoneLogin):
    name: str


class GoogleLogin(BaseModel):
    credential: str


def clean_phone(text: str) -> str:
    """As +919876543210. Ten digits without a country are taken as Indian."""
    number = re.sub(r"[\s().-]", "", text)
    if re.fullmatch(r"0?[0-9]{10}", number, re.ASCII):
        return "+91" + number[-10:]
    if re.fullmatch(r"\+[0-9]{8,15}", number, re.ASCII):
        return number
    raise HTTPException(422, "Type a 10-digit phone number, or one that starts with + and the country code.")


def _scrypt(password: str, salt: bytes) -> bytes:
    return hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=5)


def hash_password(password: str) -> str:
    salt = os.urandom(16)
    return f"{salt.hex()}:{_scrypt(password, salt).hex()}"


NOBODY = hash_password(secrets.token_hex())


def _matches(password: str, saved: str) -> bool:
    salt, wanted = saved.split(":")
    return hmac.compare_digest(_scrypt(password, bytes.fromhex(salt)).hex(), wanted)


def _token_id(token: str) -> str:
    """What is stored, so that the database alone opens nobody's account"""
    return hashlib.sha256(token.encode()).hexdigest()


def _person(user: User) -> Person:
    return Person(id=user.id, name=user.name, signed_in_with=user.phone or user.email or "Google")


def _find_login(db, token: str | None) -> User | None:
    login = db.get(Login, _token_id(token)) if token else None
    if login is None or login.until < time.time():
        return None
    return db.get(User, login.user_id)


def signed_in(ukesync: Annotated[str | None, Cookie()] = None) -> int:
    with Session() as db:
        user = _find_login(db, ukesync)
        if user is None:
            raise HTTPException(401, "Sign in first.")
        return user.id


SignedIn = Annotated[int, Depends(signed_in)]


def _enter(db, user: User, request: Request, response: Response) -> Person:
    token = secrets.token_urlsafe(32)
    db.execute(delete(Login).where(Login.until < time.time()))
    db.add(Login(id=_token_id(token), user_id=user.id, until=time.time() + STAY.total_seconds()))
    db.commit()
    response.set_cookie(
        COOKIE, token, max_age=int(STAY.total_seconds()), httponly=True, samesite="lax", secure=request.url.scheme == "https"
    )
    return _person(user)


@router.get("/session")
def now(ukesync: Annotated[str | None, Cookie()] = None) -> Now:
    with Session() as db:
        user = _find_login(db, ukesync)
        fresh = db.scalar(select(User.id).limit(1)) is None
        return Now(user=_person(user) if user else None, google_client_id=google_client_id(), fresh=fresh)


@router.post("/accounts", status_code=201)
def sign_up(new: NewAccount, request: Request, response: Response) -> Person:
    phone, name = clean_phone(new.phone), " ".join(new.name.split())[:30]
    if not name:
        raise HTTPException(422, "Type your name.")
    if not MIN_PASSWORD <= len(new.password) <= 200:
        raise HTTPException(422, f"Choose a password of at least {MIN_PASSWORD} characters.")
    with Session() as db:
        if db.scalar(select(User).where(User.phone == phone)):
            raise HTTPException(409, "This number has an account already. Sign in instead.")
        user = User(phone=phone, name=name, password=hash_password(new.password))
        db.add(user)
        db.commit()
        return _enter(db, user, request, response)


_wrong: dict[str, list[float]] = {}


@router.post("/session")
def sign_in(login: PhoneLogin, request: Request, response: Response) -> Person:
    phone = clean_phone(login.phone)
    recent = [t for t in _wrong.get(phone, []) if t > time.time() - WAIT]
    if len(recent) >= TRIES:
        raise HTTPException(429, "Too many wrong passwords. Wait ten minutes and try again.")
    # Noted before the slow check, so that many tries at once do not slip past
    _wrong[phone] = [*recent, time.time()]
    with Session() as db:
        user = db.scalar(select(User).where(User.phone == phone))
        right = _matches(login.password[:200], user.password if user and user.password else NOBODY)
        if not (user and right):
            raise HTTPException(403, "The phone number or the password is wrong.")
        _wrong.pop(phone, None)
        return _enter(db, user, request, response)


@router.post("/session/google")
def sign_in_with_google(login: GoogleLogin, request: Request, response: Response) -> Person:
    client = google_client_id()
    if not client:
        raise HTTPException(404, "Google sign-in is not set up.")
    claims = check_google(login.credential, client)
    with Session() as db:
        user = db.scalar(select(User).where(User.google == claims["sub"]))
        if user is None:
            user = User(google=claims["sub"], email=claims.get("email"), name=str(claims.get("given_name") or claims.get("name") or "Player")[:30])
            db.add(user)
            db.commit()
        return _enter(db, user, request, response)


@router.delete("/session", status_code=204)
def sign_out(response: Response, ukesync: Annotated[str | None, Cookie()] = None) -> None:
    if ukesync:
        with Session() as db:
            db.execute(delete(Login).where(Login.id == _token_id(ukesync)))
            db.commit()
    response.delete_cookie(COOKIE)


# Google's sign-in: https://developers.google.com/identity/gsi/web/guides/verify-google-id-token
_keys: tuple[float, dict] = (0, {})


def google_keys() -> dict:
    """The public keys Google signs with now, kept for an hour"""
    global _keys
    if _keys[0] < time.time() - 3600:
        with urllib.request.urlopen("https://www.googleapis.com/oauth2/v3/certs", timeout=10) as reply:
            _keys = (time.time(), {k["kid"]: k for k in json.load(reply)["keys"]})
    return _keys[1]


def _decode(text: str) -> bytes:
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


SHA256 = bytes.fromhex("3031300d060960864801650304020105000420")


def _signed(message: bytes, signature: bytes, n: int, e: int) -> bool:
    """RSA with SHA-256 (RS256). The whole block is built and compared, never searched through."""
    size = (n.bit_length() + 7) // 8
    end = SHA256 + hashlib.sha256(message).digest()
    block = b"\x00\x01" + b"\xff" * (size - len(end) - 3) + b"\x00" + end
    number = int.from_bytes(signature, "big")
    return len(signature) == size and number < n and hmac.compare_digest(pow(number, e, n).to_bytes(size, "big"), block)


def check_google(credential: str, client: str) -> dict:
    """What Google says about the person, once its signature, its date and that it was meant for UkeSync are checked"""
    try:
        head, body, signature = credential.split(".")
        header = json.loads(_decode(head))
        claims = json.loads(_decode(body))
        key = google_keys()[header["kid"]]
        n, e = (int.from_bytes(_decode(key[part]), "big") for part in ("n", "e"))
        good = (
            header["alg"] == "RS256"
            and _signed(f"{head}.{body}".encode(), _decode(signature), n, e)
            and claims["aud"] == client
            and claims["iss"] in ("accounts.google.com", "https://accounts.google.com")
            and claims["exp"] > datetime.now(timezone.utc).timestamp()
            and bool(claims["sub"])
        )
    except OSError as error:
        raise HTTPException(503, "Google is not answering. Try again in a moment.") from error
    except (ValueError, KeyError, TypeError):
        good = False
    if not good:
        raise HTTPException(403, "Google could not confirm who you are. Try again.")
    return claims
