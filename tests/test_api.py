import io
import subprocess

import pytest
import soundfile as sf
from fastapi.testclient import TestClient

from audio_engine.synth import render, render_line
from backend import accounts, db, main
from backend.config import AUDIO_DIR, FFMPEG
from scripts import premium


def join(who: str) -> TestClient:
    """An account from before Firebase, as those need no internet"""
    with db.Session() as session:
        session.add(db.User(name="Test", phone=accounts.clean_phone(who), password=accounts.hash_password("a test password")))
        session.commit()
    joined = TestClient(main.app)
    joined.post("/api/session", json={"who": who, "password": "a test password"}).raise_for_status()
    return joined


client = join("9111111111")


@pytest.fixture(scope="module")
def wav() -> bytes:
    buffer = io.BytesIO()
    sf.write(buffer, render([("C", 4), ("F", 4), ("G7", 4), ("C", 4)], 100)[0], 22050, format="WAV")
    return buffer.getvalue()


def upload(name: str, content: bytes):
    return client.post("/api/songs", files={"file": (name, content)})


@pytest.fixture(scope="module")
def song(wav):
    response = upload("My tune.wav", wav)
    assert response.status_code == 201
    return response.json()


def test_health():
    assert client.get("/api/health").json() == {"status": "ok"}


def test_chord_library_starts_with_beginner_chords():
    chords = client.get("/api/chords").json()
    assert len(chords) == 156  # 13 kinds of 12
    assert [c["beginner"] for c in chords] == [True] * 12 + [False] * 144
    assert sum(c["in_songs"] for c in chords) == 36


def test_good_file_becomes_a_lesson(song):
    assert song["title"] == "My tune"
    assert client.get(f"/api/jobs/{song['job']['id']}").json()["status"] == "completed"
    lesson = client.get(f"/api/songs/{song['id']}/lesson").json()
    assert [e["chord"] for e in lesson["events"]] == ["C", "F", "G7", "C"]
    assert lesson["events"][0]["frets"] == [0, 0, 0, 3]
    levels = {s["id"]: s["level"] for s in client.get("/api/songs").json()}
    assert levels[song["id"]] == "beginner"
    assert not list(AUDIO_DIR.glob("*.analysis.wav"))
    assert lesson["tune"], "an upload gives tab as well as chords"
    assert client.get("/api/picking").json(), "the classes and exercises need the patterns"


def test_progress_is_shared_between_browsers():
    assert client.get("/api/progress").json() == {}
    for coins in (5, 40):
        assert client.put("/api/progress", json={"coins": coins, "days": ["2026-12-29"]}).status_code == 204
    second = TestClient(main.app)
    second.post("/api/session", json={"who": "9111111111", "password": "a test password"})
    assert second.get("/api/progress").json() == {"coins": 40, "days": ["2026-12-29"]}
    assert client.put("/api/progress", json={"name": "x" * 600_000}).status_code == 413
    assert client.put("/api/progress", json=[1]).status_code == 422


@pytest.mark.parametrize("extension,codec", [("mp3", "libmp3lame"), ("flac", "flac"), ("m4a", "aac")])
def test_other_formats(tmp_path, wav, extension, codec):
    source, target = tmp_path / "in.wav", tmp_path / f"out.{extension}"
    source.write_bytes(wav)
    subprocess.run([FFMPEG, "-v", "error", "-i", source, "-c:a", codec, target], check=True)
    assert upload(target.name, target.read_bytes()).json()["job"]["status"] == "completed"


def test_audio_supports_seeking(song):
    response = client.get(f"/api/songs/{song['id']}/audio", headers={"Range": "bytes=0-3"})
    assert response.status_code == 206
    assert response.content == b"RIFF"


@pytest.mark.parametrize(
    "name,content,status,message",
    [
        ("notes.txt", b"hello", 415, "MP3, WAV, FLAC or M4A"),
        ("fake.mp3", b"this is not audio at all" * 100, 422, "no audio we can read"),
        ("empty.wav", b"", 422, "no audio we can read"),
        ("list.mp3", b"#EXTM3U\n#EXTINF:1,\nfile:///etc/passwd\n#EXT-X-ENDLIST", 422, "no audio"),
    ],
)
def test_bad_files_get_a_clear_error_and_leave_nothing_behind(name, content, status, message):
    before = set(AUDIO_DIR.iterdir())
    response = upload(name, content)
    assert response.status_code == status
    assert message in response.json()["detail"]
    assert set(AUDIO_DIR.iterdir()) == before


def test_corrupted_audio_data_fails_the_job_clearly(wav):
    # A valid header followed by almost nothing passes ffprobe but cannot be analysed
    song = upload("cut.wav", wav[:400]).json()
    assert song["job"]["status"] == "failed"
    assert "damaged" in song["job"]["error"]


def test_size_limit(monkeypatch, wav):
    monkeypatch.setattr(main, "MAX_UPLOAD_BYTES", 1000)
    assert upload("big.wav", wav).status_code == 413


def test_length_limit(monkeypatch, wav):
    monkeypatch.setattr("backend.media.MAX_SECONDS", 2)
    response = upload("long.wav", wav)
    assert response.status_code == 422 and "longer than" in response.json()["detail"]


def test_correction_is_saved_as_manual(song):
    url = f"/api/songs/{song['id']}"
    lesson = client.patch(f"{url}/events/1", json={"chord": "Dm"}).json()
    assert (lesson["events"][1]["chord"], lesson["events"][1]["source"]) == ("Dm", "manual")
    saved = client.get(f"{url}/lesson").json()["events"]
    assert (saved[1]["frets"], saved[0]["source"]) == ([2, 2, 1, 0], "detected")
    assert client.patch(f"{url}/events/1", json={"chord": "H9"}).status_code == 422
    assert client.patch(f"{url}/events/99", json={"chord": "C"}).status_code == 404


def test_adding_tab_to_an_old_lesson_keeps_corrections(song):
    with main.Session() as db:
        stored = db.get(main.StoredLesson, song["id"])
        stored.analysis = {k: v for k, v in stored.analysis.items() if k != "tune"}
        db.commit()
    url = f"/api/songs/{song['id']}"
    assert client.get(f"{url}/lesson").json()["tune"] is None
    client.patch(f"{url}/events/0", json={"chord": "Em"})
    assert client.post(f"{url}/tune").json()["job"]["status"] == "completed"
    lesson = client.get(f"{url}/lesson").json()
    assert lesson["tune"] and lesson["events"][0]["chord"] == "Em"


def test_failed_tab_still_gives_chords(monkeypatch, wav):
    def broken(*args):
        raise RuntimeError("model missing")

    monkeypatch.setattr("backend.tasks.tab_from_notes", broken)
    song = upload("chords only.wav", wav).json()
    assert song["job"]["status"] == "completed"
    assert client.get(f"/api/songs/{song['id']}/lesson").json()["tune"] is None


def test_a_tune_on_its_own_gets_slides_and_fitting_chords():
    buffer = io.BytesIO()
    notes = [(0.5, 60, None), (0.7, 62, 64), (0.5, 67, None), (0.5, 64, None), (0.9, 60, None)] * 2
    sf.write(buffer, render_line(notes), 22050, format="WAV")
    url = f"/api/songs/{upload('picked.wav', buffer.getvalue()).json()['id']}"
    lesson = client.get(f"{url}/lesson").json()
    assert lesson["chords_suggested"]
    assert [n["slide"] for n in lesson["tune"]] == [None, 4, None, None, None] * 2

    client.patch(f"{url}/events/0", json={"chord": "Am"})
    client.post(f"{url}/tune")
    assert client.get(f"{url}/lesson").json()["events"][0]["chord"] == "Am"


def test_tempo_buttons(song):
    url = f"/api/songs/{song['id']}/tempo"
    half = client.post(url, json={"change": "half"}).json()["tempo"]
    double = client.post(url, json={"change": "double"}).json()["tempo"]
    assert double == pytest.approx(half * 2, rel=0.05)


def test_rename(song):
    url = f"/api/songs/{song['id']}"
    renamed = client.patch(url, json={"title": "  Beach   song "}).json()
    assert renamed["title"] == "Beach song"
    assert renamed["level"] == "beginner"
    assert client.get(f"{url}/lesson").json()["title"] == "Beach song"
    assert client.patch(url, json={"title": "   "}).status_code == 422
    assert client.patch("/api/songs/nothing", json={"title": "x"}).status_code == 404
    client.patch(url, json={"title": song["title"]})


def test_delete_removes_the_audio(wav):
    song = upload("gone.wav", wav).json()
    assert client.delete(f"/api/songs/{song['id']}").status_code == 204
    assert not list(AUDIO_DIR.glob(f"{song['id']}*"))
    assert client.get(f"/api/songs/{song['id']}/lesson").status_code == 404
    assert client.get(f"/api/jobs/{song['job']['id']}").status_code == 404


def test_free_uploads_run_out_until_a_payment_is_approved(wav, monkeypatch):
    kept = len(client.get("/api/songs").json())
    monkeypatch.setattr(main, "FREE_UPLOADS", kept)
    monkeypatch.setattr(main, "analyze_song", lambda _: None)  # only the counting matters here
    full = upload("One too many.wav", wav)
    assert full.status_code == 403 and "Premium" in full.json()["detail"]
    assert len(client.get("/api/songs").json()) == kept

    assert client.post("/api/premium", json={"reference": "12345"}).status_code == 422
    asked = client.post("/api/premium", json={"reference": "123456789012"})
    assert asked.json() == {"active": False, "waiting": "123456789012", "free_uploads": kept}
    assert upload("Not checked yet.wav", wav).status_code == 403

    assert premium.main(["approve", "999999999999"]) == 1
    assert premium.main(["approve", "123456789012"]) == 0
    assert client.get("/api/premium").json()["active"] is True
    assert upload("Room again.wav", wav).status_code == 201
    premium.main(["remove", "123456789012"])
    assert client.get("/api/premium").json() == {"active": False, "waiting": None, "free_uploads": kept}
