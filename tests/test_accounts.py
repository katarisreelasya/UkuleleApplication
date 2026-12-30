import base64
import hashlib
import json
import time

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from backend import accounts, main
from backend.db import Login, Session, Song, User
from scripts import accounts as accounts_script
from scripts import premium

PASSWORD = "a test password"


def join(who: str) -> TestClient:
    """Someone with an account from before Firebase, signed in"""
    kind, value = accounts.clean_who(who)
    with Session() as db:
        db.add(User(name="Test", password=accounts.hash_password(PASSWORD), **{kind: value}))
        db.commit()
    client = TestClient(main.app)
    assert client.post("/api/session", json={"who": who, "password": PASSWORD}).status_code == 200
    return client


def test_everything_personal_needs_an_account():
    client = TestClient(main.app)
    for path in ("songs", "progress", "premium", "songs/x/audio", "songs/x/lesson", "jobs/x"):
        assert client.get(f"/api/{path}").status_code == 401, path
    assert client.get("/api/chords").status_code == 200


def test_an_old_account_still_opens():
    client = join("98765 43210")
    assert client.get("/api/session").json()["user"] | {"id": 0} == {"id": 0, "name": "Test", "signed_in_with": "+919876543210", "old": True}
    assert client.get("/api/songs").status_code == 200
    client.delete("/api/session")
    assert client.get("/api/songs").status_code == 401
    assert client.post("/api/session", json={"who": "9876543210", "password": "not this one"}).status_code == 403
    assert client.post("/api/session", json={"who": "09876543210", "password": PASSWORD}).status_code == 200
    join("ravi@example.com")
    assert client.post("/api/session", json={"who": " Ravi@EXAMPLE.com", "password": PASSWORD}).status_code == 200


def test_nobody_can_make_an_account_with_a_password_now():
    assert TestClient(main.app).post("/api/accounts", json={"who": "9000000001", "password": PASSWORD, "name": "Test"}).status_code in (404, 405)


@pytest.mark.parametrize("who", ["12345", "name@", "@example.com", "a b@example.com", "name@example"])
def test_unusable_details_are_refused(who):
    assert TestClient(main.app).post("/api/session", json={"who": who, "password": PASSWORD}).status_code == 422


def test_neither_the_password_nor_the_cookie_is_stored():
    client = join("9000000002")
    with Session() as db:
        assert all(PASSWORD not in (u.password or "") for u in db.query(User))
        assert client.cookies["ukesync"] not in [login.id for login in db.query(Login)]


def test_guessing_passwords_is_stopped():
    join("9000000003")
    client = TestClient(main.app)
    tries = [client.post("/api/session", json={"who": "9000000003", "password": f"guess {i}"}).status_code for i in range(6)]
    assert tries == [403] * 5 + [429]
    assert client.post("/api/session", json={"who": "9000000003", "password": PASSWORD}).status_code == 429


def test_an_old_login_ends():
    client = join("9000000004")
    owner = client.get("/api/session").json()["user"]["id"]
    with Session() as db:
        for login in db.query(Login).filter(Login.user_id == owner):  # the other tests stay signed in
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


# A key like Firebase's, made of two known primes (2**521 - 1 and 2**607 - 1)
P, Q = 2**521 - 1, 2**607 - 1
N, E = P * Q, 65537
D = pow(E, -1, (P - 1) * (Q - 1))


def encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


def token(alg: str = "RS256", **change) -> str:
    claims = {
        "sub": "f-1", "aud": "ukesync", "iss": "https://securetoken.google.com/ukesync", "exp": time.time() + 60,
        "name": "Asha", "email": "asha@example.com", "email_verified": True,
    } | change
    text = ".".join(encode(json.dumps(part).encode()) for part in ({"alg": alg, "kid": "k"}, claims))
    size = (N.bit_length() + 7) // 8
    end = accounts.SHA256 + hashlib.sha256(text.encode()).digest()
    block = b"\x00\x01" + b"\xff" * (size - len(end) - 3) + b"\x00" + end
    return f"{text}.{encode(pow(int.from_bytes(block, 'big'), D, N).to_bytes(size, 'big'))}"


@pytest.fixture(autouse=True)
def firebase(monkeypatch):
    key = {part: encode(value.to_bytes((value.bit_length() + 7) // 8, "big")) for part, value in (("n", N), ("e", E))}
    monkeypatch.setattr(accounts, "firebase_keys", lambda: {"k": key})


def enter(client: TestClient | None = None, **change):
    client = client or TestClient(main.app)
    return client.post("/api/session/firebase", json={"token": token(**change)})


def test_firebase_opens_the_same_account_each_time():
    client = TestClient(main.app)
    person = enter(client).json()
    assert person["name"] == "Asha" and person["signed_in_with"] == "asha@example.com" and not person["old"]
    assert client.get("/api/songs").status_code == 200
    again = enter(email="New@example.com").json()  # changed in Firebase
    assert again["id"] == person["id"] and again["signed_in_with"] == "new@example.com"
    assert enter(sub="f-2").json()["id"] != person["id"]


def test_an_unconfirmed_email_opens_nothing():
    for change in ({"email_verified": False}, {"email_verified": "true"}, {"email": None}):
        client = TestClient(main.app)
        assert enter(client, sub="f-3", **change).status_code == 403
        assert client.get("/api/songs").status_code == 401


def test_an_old_account_moves_with_everything_in_it():
    phone = join("9000000020")
    phone.put("/api/progress", json={"coins": 115})
    owner = phone.get("/api/session").json()["user"]["id"]
    who = {"sub": "f-4", "email": "moved@example.com"}
    move = ["move", str(owner), "Moved@example.com"]
    assert accounts_script.main(move) == 1  # nobody has signed in with it yet

    client = TestClient(main.app)
    new = enter(client, **who).json()["id"]
    assert new != owner and client.get("/api/progress").json() == {}
    client.put("/api/progress", json={"coins": 1})
    assert accounts_script.main(["move", str(new), "moved@example.com"]) == 1  # not an old account
    assert accounts_script.main(move) == 0
    assert client.get("/api/songs").status_code == phone.get("/api/songs").status_code == 401

    assert enter(client, **who).json() == {"id": owner, "name": "Test", "signed_in_with": "moved@example.com", "old": False}
    assert client.get("/api/progress").json() == {"coins": 115}
    assert TestClient(main.app).post("/api/session", json={"who": "9000000020", "password": PASSWORD}).status_code == 403


def test_a_login_with_songs_of_its_own_is_not_replaced():
    owner = join("9000000021").get("/api/session").json()["user"]["id"]
    new = enter(sub="f-8", email="busy@example.com").json()["id"]
    with Session() as db:
        db.add(Song(id="busy", title="Mine", filename="busy.wav", owner=new))
        db.commit()
    assert accounts_script.main(["move", str(owner), "busy@example.com"]) == 1
    with Session() as db:
        assert db.get(User, new) and db.get(User, owner).password


def test_a_checked_email_opens_the_old_account_with_it():
    old = join("asha2@example.com")
    owner = old.get("/api/session").json()["user"]["id"]
    ask = lambda email: TestClient(main.app).post("/api/session/forgot", json={"email": email}).json()  # noqa: E731
    assert ask(" Asha2@Example.com") == {"old": True}
    assert ask("stranger@example.com") == ask("9000000020") == {"old": False}

    who = {"sub": "f-6", "email": "asha2@example.com"}
    assert enter(email_verified=False, **who).status_code == 403  # typing the email is not enough
    assert old.get("/api/songs").status_code == 200
    assert enter(**who).json() == {"id": owner, "name": "Test", "signed_in_with": "asha2@example.com", "old": False}
    assert old.get("/api/songs").status_code == 401
    assert TestClient(main.app).post("/api/session", json={"who": "asha2@example.com", "password": PASSWORD}).status_code == 403
    assert ask("asha2@example.com") == {"old": False}  # Firebase knows it now
    assert enter(sub="f-9", email="asha2@example.com").json()["id"] != owner


def test_false_sign_ins_are_refused():
    head, body, signature = token().split(".")
    other = token(sub="someone-else").split(".")[1]
    forged = [
        f"{head}.{other}.{signature}", f"{head}.{body}.", f"{head}.{body}.{encode(bytes(141))}", "nonsense",
        token(aud="another-app"), token(iss="https://accounts.google.com"), token(iss="https://securetoken.google.com/another-app"),
        token(exp=time.time() - 1), token(sub=""), token(alg="none"),
    ]
    for credential in forged:
        with pytest.raises(HTTPException) as refused:
            accounts.check_firebase(credential)
        assert refused.value.status_code == 403


def test_a_phone_number_and_an_email_share_the_wrong_tries():
    client = join("9000000012")
    with Session() as db:
        db.get(User, client.get("/api/session").json()["user"]["id"]).email = "tries@example.com"
        db.commit()
    who = ["9000000012", "tries@example.com"] * 3
    assert [client.post("/api/session", json={"who": w, "password": "a guess"}).status_code for w in who] == [403] * 5 + [429]
