import json
import re
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlalchemy import func, select

from audio_engine.rhythm import double_tempo, half_tempo, tempo_from_beats
from ukulele_engine.lesson import Lesson, Level, build_lesson, song_level
from ukulele_engine.picking import PATTERNS, PickingPattern
from ukulele_engine.shapes import (
    BEGINNER_CHORDS, CHORD_NAMES, LIBRARY_NAMES, NO_CHORD, SHAPES, display_name, split_chord,
)

from .accounts import SignedIn, router as accounts
from .config import AUDIO_DIR, FREE_UPLOADS, MAX_UPLOAD_BYTES
from .db import Job, Premium, Progress, Session, Song, StoredLesson, _new_id
from .media import MEDIA_TYPES, MediaError, check_audio
from .tasks import analyze_song

app = FastAPI(title="UkeSync")
app.include_router(accounts)


class JobOut(BaseModel):
    id: str
    song_id: str
    status: Literal["queued", "running", "completed", "failed"]
    stage: str
    error: str | None


class SongOut(BaseModel):
    id: str
    title: str
    level: Level | None  # None until it has been analysed
    job: JobOut


class ChordOut(BaseModel):
    name: str
    label: str
    root: str
    quality: str
    in_songs: bool  # one of the chords that songs are written with
    frets: list[int]
    fingers: list[int]
    tip: str
    beginner: bool


class NewTitle(BaseModel):
    title: str


class PremiumOut(BaseModel):
    active: bool
    waiting: str | None  # the payment that is still to be checked
    free_uploads: int


class Payment(BaseModel):
    reference: str


class Correction(BaseModel):
    chord: str


class TempoChange(BaseModel):
    change: Literal["half", "double"]


def _job_out(job: Job) -> JobOut:
    return JobOut(
        id=job.id, song_id=job.song_id, status=job.status, stage=job.stage, error=job.error
    )


def _song_out(db, song: Song) -> SongOut:
    stored = db.get(StoredLesson, song.id)
    level = song_level([c["chord"] for c in stored.analysis["chords"]]) if stored else None
    return SongOut(id=song.id, title=song.title, level=level, job=_job_out(song.job))


def _find(db, model, key: str, what: str):
    found = db.get(model, key)
    if found is None:
        raise HTTPException(404, f"{what} not found.")
    return found


def _find_song(db, song_id: str, user: int) -> Song:
    """Someone else's song is as good as missing."""
    song = _find(db, Song, song_id, "Song")
    if song.owner != user:
        raise HTTPException(404, "Song not found.")
    return song


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok"}


MAX_PROGRESS_BYTES = 500_000  # over a century of daily playing


@app.get("/api/progress")
def get_progress(user: SignedIn) -> dict:
    with Session() as db:
        saved = db.get(Progress, user)
        return saved.data if saved else {}


@app.put("/api/progress", status_code=204)
def save_progress(progress: dict, user: SignedIn) -> None:
    if len(json.dumps(progress)) > MAX_PROGRESS_BYTES:
        raise HTTPException(413, "This is too much to save.")
    with Session() as db:
        db.merge(Progress(id=user, data=progress))
        db.commit()


@app.get("/api/chords")
def chords() -> list[ChordOut]:
    return [
        ChordOut(
            name=name, label=display_name(name), root=split_chord(name)[0],
            quality=split_chord(name)[1], in_songs=name in CHORD_NAMES, frets=list(SHAPES[name].frets),
            fingers=list(SHAPES[name].fingers), tip=SHAPES[name].tip,
            beginner=name in BEGINNER_CHORDS,
        )
        for name in BEGINNER_CHORDS + [c for c in LIBRARY_NAMES if c not in BEGINNER_CHORDS]
    ]


@app.get("/api/picking")
def picking_patterns() -> list[PickingPattern]:
    return PATTERNS


def _has_premium(db, user: int) -> bool:
    return db.scalar(select(Premium).where(Premium.approved, Premium.owner == user).limit(1)) is not None


def _premium_out(db, user: int) -> PremiumOut:
    latest = select(Premium.reference).where(~Premium.approved, Premium.owner == user).order_by(Premium.asked_at.desc()).limit(1)
    return PremiumOut(active=_has_premium(db, user), waiting=db.scalar(latest), free_uploads=FREE_UPLOADS)


@app.get("/api/premium")
def premium(user: SignedIn) -> PremiumOut:
    with Session() as db:
        return _premium_out(db, user)


@app.post("/api/premium", status_code=202)
def ask_for_premium(payment: Payment, user: SignedIn) -> PremiumOut:
    """Notes the payment. It opens nothing by itself, as anyone can type twelve digits."""
    if not re.fullmatch(r"[0-9]{12}", payment.reference):
        raise HTTPException(422, "The payment number has 12 digits.")
    with Session() as db:
        known = db.get(Premium, payment.reference)
        if known is None:
            db.add(Premium(reference=payment.reference, owner=user))
            db.commit()
        elif known.owner != user:
            raise HTTPException(409, "This payment number was sent in from another account.")
        return _premium_out(db, user)


def _check_room(db, user: int) -> None:
    """The practice songs of scripts/make_demo.py do not count."""
    kept = db.scalar(select(func.count()).select_from(Song).where(Song.owner == user, Song.title.not_in(["demo-in-c", "demo-picked"])))
    if kept >= FREE_UPLOADS and not _has_premium(db, user):
        raise HTTPException(403, f"The free version keeps {FREE_UPLOADS} songs. Delete one, or get Premium for more.")


@app.get("/api/songs")
def list_songs(user: SignedIn) -> list[SongOut]:
    with Session() as db:
        return [_song_out(db, s) for s in db.scalars(select(Song).where(Song.owner == user).order_by(Song.created_at.desc()))]


@app.post("/api/songs", status_code=201)
def upload_song(file: UploadFile, user: SignedIn) -> SongOut:
    original = Path(file.filename or "song")
    extension = original.suffix.lower()
    if extension not in MEDIA_TYPES:
        raise HTTPException(415, "Choose an MP3, WAV, FLAC or M4A file.")
    with Session() as db:
        _check_room(db, user)

    # The stored name is ours, so nothing in the uploaded name reaches the disk.
    song_id = _new_id()
    path = AUDIO_DIR / f"{song_id}{extension}"
    try:
        size = 0
        with path.open("wb") as out:
            while chunk := file.file.read(1024 * 1024):
                size += len(chunk)
                if size > MAX_UPLOAD_BYTES:
                    limit = MAX_UPLOAD_BYTES // 1024 // 1024
                    raise HTTPException(413, f"This file is larger than the {limit} MB limit.")
                out.write(chunk)
        try:
            check_audio(path)
        except MediaError as error:
            raise HTTPException(422, str(error)) from error
        with Session() as db:
            job = Job(id=_new_id(), song_id=song_id, status="queued")
            song = Song(id=song_id, title=original.stem[:200], filename=path.name, owner=user, job=job)
            db.add(song)
            db.commit()
            job_id = job.id
    except BaseException:
        path.unlink(missing_ok=True)
        raise
    analyze_song(job_id)
    with Session() as db:
        return _song_out(db, db.get(Song, song_id))


@app.patch("/api/songs/{song_id}")
def rename_song(song_id: str, body: NewTitle, user: SignedIn) -> SongOut:
    title = " ".join(body.title.split())[:200]
    if not title:
        raise HTTPException(422, "Give the song a name.")
    with Session() as db:
        song = _find_song(db, song_id, user)
        song.title = title
        db.commit()
        return _song_out(db, song)


@app.delete("/api/songs/{song_id}", status_code=204)
def delete_song(song_id: str, user: SignedIn) -> None:
    with Session() as db:
        song = _find_song(db, song_id, user)
        try:
            (AUDIO_DIR / song.filename).unlink(missing_ok=True)
        except PermissionError as error:  # Windows locks files that are being read
            raise HTTPException(409, "This song is in use. Try again in a moment.") from error
        db.delete(song)
        db.commit()


@app.get("/api/songs/{song_id}/audio")
def song_audio(song_id: str, user: SignedIn) -> FileResponse:
    with Session() as db:
        path = AUDIO_DIR / _find_song(db, song_id, user).filename
    if not path.exists():
        raise HTTPException(404, "The audio for this song is missing.")
    return FileResponse(path, media_type=MEDIA_TYPES[path.suffix])


@app.get("/api/jobs/{job_id}")
def get_job(job_id: str, user: SignedIn) -> JobOut:
    with Session() as db:
        job = _find(db, Job, job_id, "Job")
        _find_song(db, job.song_id, user)
        return _job_out(job)


def _lesson(db, song_id: str, user: int, simplify: bool = False) -> Lesson:
    song = _find_song(db, song_id, user)
    stored = _find(db, StoredLesson, song_id, "Lesson")
    return build_lesson(song_id, song.title, stored.analysis, simplify)


@app.get("/api/songs/{song_id}/lesson")
def get_lesson(song_id: str, user: SignedIn, simplify: bool = False) -> Lesson:
    with Session() as db:
        return _lesson(db, song_id, user, simplify)


@app.patch("/api/songs/{song_id}/events/{event_id}")
def correct_chord(song_id: str, event_id: int, correction: Correction, user: SignedIn) -> Lesson:
    if correction.chord not in SHAPES and correction.chord != NO_CHORD:
        raise HTTPException(422, "Unknown chord.")
    with Session() as db:
        _find_song(db, song_id, user)
        stored = _find(db, StoredLesson, song_id, "Lesson")
        events = [dict(e) for e in stored.analysis["chords"]]
        if not 0 <= event_id < len(events):
            raise HTTPException(404, "Chord not found.")
        events[event_id] |= {"chord": correction.chord, "source": "manual", "confidence": None}
        stored.analysis = stored.analysis | {"chords": events}
        db.commit()
        return _lesson(db, song_id, user)


@app.post("/api/songs/{song_id}/tune", status_code=202)
def find_tune(song_id: str, user: SignedIn) -> SongOut:
    """Write tab for a lesson that has none, keeping its corrections."""
    with Session() as db:
        song = _find_song(db, song_id, user)
        _find(db, StoredLesson, song_id, "Lesson")
        if song.job.status in ("queued", "running"):
            raise HTTPException(409, "This song is already being analysed.")
        song.job.status, song.job.stage = "queued", "waiting for the worker"
        db.commit()
        job_id = song.job.id
    analyze_song(job_id, only_tune=True)
    with Session() as db:
        return _song_out(db, db.get(Song, song_id))


@app.post("/api/songs/{song_id}/tempo")
def change_tempo(song_id: str, body: TempoChange, user: SignedIn) -> Lesson:
    with Session() as db:
        _find_song(db, song_id, user)
        stored = _find(db, StoredLesson, song_id, "Lesson")
        beats = stored.analysis["beats"]
        beats = half_tempo(beats) if body.change == "half" else double_tempo(beats)
        tempo = tempo_from_beats(beats)
        if len(beats) < 2 or not 20 <= tempo <= 400:
            raise HTTPException(422, "The tempo cannot go any further that way.")
        stored.analysis = stored.analysis | {"beats": beats, "tempo": tempo}
        db.commit()
        return _lesson(db, song_id, user)
