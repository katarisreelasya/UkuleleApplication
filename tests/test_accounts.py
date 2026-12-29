import base64
import hashlib
import json
import time

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from backend import accounts, main
from backend.db import Login, Session, Song, User
from scripts import premium

PASSWORD = "a test password"


def join(phone: str) -> TestClient:
    client = TestClient(main.app)
    assert client.post("/api/accounts", json={"phone": phone, "password": PASSWORD, "name": "Test"}).status_code == 201
    return client


def test_everything_personal_needs_an_account():
    client = TestClient(main.app)
    for path in ("songs", "progress", "premium", "songs/x/audio", "songs/x/lesson", "jobs/x"):
        assert client.get(f"/api/{path}").status_code == 401, path
    assert client.get("/api/chords").status_code == 200


def test_signing_up_in_and_out():
    client = join("98765 43210")
    assert client.get("/api/session").json()["user"]["signed_in_with"] == "+919876543210"
    assert client.get("/api/songs").status_code == 200
    again = {"phone": "+919876543210", "password": PASSWORD, "name": "Someone else"}
    assert TestClient(main.app).post("/api/accounts", json=again).status_code == 409
    client.delete("/api/session")
    assert client.get("/api/songs").status_code == 401
    assert client.post("/api/session", json={"phone": "9876543210", "password": "not this one"}).status_code == 403
    assert client.post("/api/session", json={"phone": "09876543210", "password": PASSWORD}).status_code == 200
    assert client.get("/api/songs").status_code == 200


def test_unusable_details_are_refused():
    client = TestClient(main.app)
    for change in ({"phone": "12345"}, {"password": "short"}, {"name": "  "}):
        assert client.post("/api/accounts", json={"phone": "9000000001", "password": PASSWORD, "name": "Test"} | change).status_code == 422


def test_neither_the_password_nor_the_cookie_is_stored():
    client = join("9000000002")
    with Session() as db:
        assert all(PASSWORD not in (u.password or "") for u in db.query(User))
        assert client.cookies["ukesync"] not in [login.id for login in db.query(Login)]


def test_guessing_passwords_is_stopped():
    join("9000000003")
    client = TestClient(main.app)
    tries = [client.post("/api/session", json={"phone": "9000000003", "password": f"guess {i}"}).status_code for i in range(6)]
    assert tries == [403] * 5 + [429]
    assert client.post("/api/session", json={"phone": "9000000003", "password": PASSWORD}).status_code == 429


def test_an_old_login_ends():
    client = join("9000000004")
    with Session() as db:
        for login in db.query(Login):
            login.until = time.time() - 1
        db.commit()
    assert client.get("/api/songs").status_code == 401


def test_people_cannot_reach_each_others_things():
    one, two = join("9000000005"), join("9000000006")
    owner = one.get("/api/session").json()["user"]["id"]
    with Session() as db:
        db.add(Song(id="theirs", title="Private", filename="theirs.wav", owner=owner, job=main.Job(id="their-job", song_id="theirs", status="completed")))
        db.commit()
    assert [s["title"] for s in one.get("/api/songs").json()] == ["Private"]
    assert two.get("/api/songs").json() == []
    for method, path, body in (
        ("GET", "songs/theirs/audio", None), ("GET", "songs/theirs/lesson", None), ("GET", "jobs/their-job", None), ("DELETE", "songs/theirs", None),
        ("PATCH", "songs/theirs", {"title": "Mine"}), ("PATCH", "songs/theirs/events/0", {"chord": "C"}),
        ("POST", "songs/theirs/tune", None), ("POST", "songs/theirs/tempo", {"change": "half"}),
    ):
        assert two.request(method, f"/api/{path}", json=body).status_code == 404, path
    one.put("/api/progress", json={"coins": 7})
    assert two.get("/api/progress").json() == {}


def test_premium_belongs_to_the_one_who_paid():
    one, two = join("9000000007"), join("9000000008")
    one.post("/api/premium", json={"reference": "222233334444"})
    assert two.post("/api/premium", json={"reference": "222233334444"}).status_code == 409
    premium.main(["approve", "222233334444"])
    assert one.get("/api/premium").json()["active"] is True
    assert two.get("/api/premium").json()["active"] is False
    assert premium.main(["gift", "9000000008"]) == 0
    assert two.get("/api/premium").json()["active"] is True


# A key like Google's, made of two known primes (2**521 - 1 and 2**607 - 1)
P, Q = 2**521 - 1, 2**607 - 1
N, E = P * Q, 65537
D = pow(E, -1, (P - 1) * (Q - 1))


def encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


def token(alg: str = "RS256", **change) -> str:
    claims = {"sub": "g-1", "aud": "ours", "iss": "https://accounts.google.com", "exp": time.time() + 60, "given_name": "Asha", "email": "asha@example.com"} | change
    text = ".".join(encode(json.dumps(part).encode()) for part in ({"alg": alg, "kid": "k"}, claims))
    size = (N.bit_length() + 7) // 8
    end = accounts.SHA256 + hashlib.sha256(text.encode()).digest()
    block = b"\x00\x01" + b"\xff" * (size - len(end) - 3) + b"\x00" + end
    return f"{text}.{encode(pow(int.from_bytes(block, 'big'), D, N).to_bytes(size, 'big'))}"


@pytest.fixture
def google(monkeypatch):
    key = {part: encode(value.to_bytes((value.bit_length() + 7) // 8, "big")) for part, value in (("n", N), ("e", E))}
    monkeypatch.setattr(accounts, "google_keys", lambda: {"k": key})
    monkeypatch.setattr(accounts, "google_client_id", lambda: "ours")


def test_google_signs_in_to_the_same_account_each_time(google):
    first, second = TestClient(main.app), TestClient(main.app)
    person = first.post("/api/session/google", json={"credential": token()}).json()
    assert person["name"] == "Asha" and person["signed_in_with"] == "asha@example.com"
    assert second.post("/api/session/google", json={"credential": token()}).json()["id"] == person["id"]


def test_false_google_sign_ins_are_refused(google):
    head, body, signature = token().split(".")
    other = token(sub="someone-else").split(".")[1]
    forged = [
        f"{head}.{other}.{signature}", f"{head}.{body}.", f"{head}.{body}.{encode(bytes(141))}", "nonsense",
        token(aud="another app"), token(iss="https://example.com"), token(exp=time.time() - 1), token(alg="none"),
    ]
    for credential in forged:
        with pytest.raises(HTTPException) as refused:
            accounts.check_google(credential, "ours")
        assert refused.value.status_code == 403
