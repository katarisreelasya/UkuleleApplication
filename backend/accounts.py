"""Accounts. Firebase signs people in, with Google or an email. Everyone has their own songs, coins and Premium."""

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
from sqlalchemy import delete, func, select

from .config import FIREBASE_PROJECT
from .db import Login, Session, User

router = APIRouter(prefix="/api")

COOKIE = "ukesync"
STAY = timedelta(days=90)
TRIES, WAIT = 5, 10 * 60  # wrong passwords for an account, and the seconds to wait after them


class Person(BaseModel):
    id: int
    name: str
    signed_in_with: str  # the email address, or the phone number of an old account
    old: bool  # it still has a password of its own, from before Firebase


class Now(BaseModel):
    user: Person | None
    fresh: bool  # nobody has an account yet
    old: bool  # someone still signs in with a password from before Firebase


class PasswordLogin(BaseModel):
    who: str  # a phone number or an email address
    password: str


class Forgotten(BaseModel):
    email: str


class FirebaseLogin(BaseModel):
    token: str


def clean_phone(text: str) -> str:
    """As +919876543210. Ten digits without a country are taken as Indian."""
    number = re.sub(r"[\s().-]", "", text)
    if re.fullmatch(r"0?[0-9]{10}", number, re.ASCII):
        return "+91" + number[-10:]
    if re.fullmatch(r"\+[0-9]{8,15}", number, re.ASCII):
        return number
    raise HTTPException(422, "Type a 10-digit phone number, or one that starts with + and the country code.")


def clean_who(text: str) -> tuple[str, str]:
    """Which of the two it is, and how it is stored. Nobody's phone number has an @ in it."""
    if "@" not in text:
        return "phone", clean_phone(text)
    email = text.strip().lower()
    if len(email) > 254 or not re.fullmatch(r"[^@\s]+@[^@\s.]+(\.[^@\s.]+)+", email):
        raise HTTPException(422, "Type a whole email address, such as name@example.com.")
    return "email", email


def find_people(db, who: str) -> list[User]:
    """Whoever has this phone number or email. An email can be on an old account and on a new one."""
    kind, value = clean_who(who)
    column = User.phone if kind == "phone" else func.lower(User.email)
    return list(db.scalars(select(User).where(column == value).order_by(User.id)))


def _with_password(db, who: str) -> User | None:
    return next((u for u in find_people(db, who) if u.password), None)


def _any_old(db) -> bool:
    return db.scalar(select(User.id).where(User.password.is_not(None)).limit(1)) is not None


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
    way = user.email if user.firebase else " or ".join(filter(None, (user.phone, user.email)))
    return Person(id=user.id, name=user.name, signed_in_with=way or "Firebase", old=user.password is not None)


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
        return Now(user=_person(user) if user else None, fresh=fresh, old=_any_old(db))


_wrong: dict[str, list[float]] = {}


def _check_password(key: str, password: str, user: User | None, wrong: str) -> User:
    """`key` is what the wrong tries are counted for"""
    recent = [t for t in _wrong.get(key, []) if t > time.time() - WAIT]
    if len(recent) >= TRIES:
        raise HTTPException(429, "Too many wrong passwords. Wait ten minutes and try again.")
    # Noted before the slow check, so that many tries at once do not slip past
    _wrong[key] = [*recent, time.time()]
    right = _matches(password[:200], user.password if user and user.password else NOBODY)
    if not (user and right):
        raise HTTPException(403, wrong)
    _wrong.pop(key, None)
    return user


def _find_old(db, login: PasswordLogin) -> User:
    kind, value = clean_who(login.who)
    user = _with_password(db, login.who)
    # Counted for the account, so that its phone number and its email do not give twice the tries
    name = "email" if kind == "email" else "phone number"
    return _check_password(str(user.id) if user else value, login.password, user, f"The {name} or the password is wrong.")


@router.post("/session")
def sign_in(login: PasswordLogin, request: Request, response: Response) -> Person:
    """The old way in, for accounts that have not moved to Firebase"""
    with Session() as db:
        return _enter(db, _find_old(db, login), request, response)


@router.post("/session/forgot")
def is_old(asked: Forgotten) -> dict[str, bool]:
    """Firebase does not know the emails of old accounts, so the page has to introduce them before a reset"""
    with Session() as db:
        return {"old": "@" in asked.email and _with_password(db, asked.email) is not None}


@router.post("/session/firebase")
def sign_in_with_firebase(login: FirebaseLogin, request: Request, response: Response) -> Person:
    claims = check_firebase(login.token)
    email = str(claims.get("email") or "").lower() or None
    if not email or claims.get("email_verified") is not True:
        raise HTTPException(403, "Confirm your email first. Open the link that was sent to you.")
    with Session() as db:
        user = db.scalar(select(User).where(User.firebase == claims["sub"]))
        if user is None and (old := _with_password(db, email)):
            # Firebase has checked that the email is theirs, so their old account is too. Its old password ends here.
            user = old
            user.firebase, user.email, user.password = claims["sub"], email, None
            db.execute(delete(Login).where(Login.user_id == user.id))
        elif user is None:
            name = " ".join(str(claims.get("name") or email.split("@")[0]).split())[:30]
            user = User(firebase=claims["sub"], email=email, name=name or "Player")
            db.add(user)
        else:
            user.email = email
        db.commit()
        return _enter(db, user, request, response)


@router.delete("/session", status_code=204)
def sign_out(response: Response, ukesync: Annotated[str | None, Cookie()] = None) -> None:
    if ukesync:
        with Session() as db:
            db.execute(delete(Login).where(Login.id == _token_id(ukesync)))
            db.commit()
    response.delete_cookie(COOKIE)


# https://firebase.google.com/docs/auth/admin/verify-id-tokens#verify_id_tokens_using_a_third-party_jwt_library
_keys: tuple[float, dict] = (0, {})


def firebase_keys() -> dict:
    """The public keys Firebase signs with now, kept for an hour"""
    global _keys
    if _keys[0] < time.time() - 3600:
        with urllib.request.urlopen("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com", timeout=10) as reply:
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


def check_firebase(token: str) -> dict:
    """What Firebase says about the person, once its signature, its date and that it was meant for UkeSync are checked"""
    try:
        head, body, signature = token.split(".")
        header = json.loads(_decode(head))
        claims = json.loads(_decode(body))
        key = firebase_keys()[header["kid"]]
        n, e = (int.from_bytes(_decode(key[part]), "big") for part in ("n", "e"))
        good = (
            header["alg"] == "RS256"
            and _signed(f"{head}.{body}".encode(), _decode(signature), n, e)
            and claims["aud"] == FIREBASE_PROJECT
            and claims["iss"] == f"https://securetoken.google.com/{FIREBASE_PROJECT}"
            and claims["exp"] > datetime.now(timezone.utc).timestamp()
            and isinstance(claims["sub"], str)
            and bool(claims["sub"])
        )
    except OSError as error:
        raise HTTPException(503, "Firebase is not answering. Try again in a moment.") from error
    except (ValueError, KeyError, TypeError):
        good = False
    if not good:
        raise HTTPException(403, "Firebase could not confirm who you are. Try again.")
    return claims
