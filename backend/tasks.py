"""Background analysis. Start the worker with: huey_consumer backend.tasks.huey"""

import logging

from huey import SqliteHuey
from sqlalchemy import select

from audio_engine.analyze import analyze
from ukulele_engine.picking import tab_from_line, tab_from_notes

from .config import AUDIO_DIR, DATA_DIR, JOBS_IMMEDIATE
from .db import Job, Session, Song, StoredLesson
from .media import MediaError, convert_to_wav

log = logging.getLogger(__name__)
huey = SqliteHuey("ukesync", filename=str(DATA_DIR / "queue.db"), immediate=JOBS_IMMEDIATE)


def _update(job_id: str, **fields) -> None:
    with Session() as db:
        job = db.get(Job, job_id)
        if job:  # the song may have been deleted meanwhile
            for name, value in fields.items():
                setattr(job, name, value)
            db.commit()


def _mark_failed(db, job: Job, message: str) -> None:
    if db.get(StoredLesson, job.song_id):  # only the tab was being added; the lesson is fine
        job.status, job.stage = "completed", "ready to play"
    else:
        job.status, job.error = "failed", message


def _fail(job_id: str, message: str) -> None:
    with Session() as db:
        job = db.get(Job, job_id)
        if job:
            _mark_failed(db, job, message)
            db.commit()


@huey.on_startup()
def fail_interrupted_jobs() -> None:
    """A job still "running" when the only worker starts was cut off by a restart."""
    with Session() as db:
        for job in db.scalars(select(Job).where(Job.status == "running")):
            _mark_failed(db, job, "Analysis was interrupted. Delete this song and add it again.")
        db.commit()


def _with_tab(found: dict, job_id: str) -> dict:
    """Swap the notes heard for ukulele tab. The chords are worth having even if that goes wrong."""
    line, notes = found.pop("line"), found.pop("notes")
    try:
        if line:
            tab, shift = tab_from_line(line)
        elif notes is not None:
            tab, shift = tab_from_notes(notes, found["chords"])
        else:
            return found
        return found | {"tune": tab, "tune_shift": shift}
    except Exception:
        log.exception("job %s: could not write the tab", job_id)
        return found


@huey.task()
def analyze_song(job_id: str, only_tune: bool = False) -> None:
    """Analyse an upload. `only_tune` listens again, keeping the beats and any corrected chords."""
    with Session() as db:
        job = db.get(Job, job_id)
        if job is None:
            return
        song_id = job.song_id
        source = AUDIO_DIR / db.get(Song, song_id).filename
    wav = AUDIO_DIR / f"{song_id}.analysis.wav"
    full = AUDIO_DIR / f"{song_id}.full.analysis.wav"
    try:
        _update(job_id, status="running", stage="converting audio")
        convert_to_wav(source, wav)
        convert_to_wav(source, full, full=True)
        found = analyze(str(wav), lambda stage: _update(job_id, stage=stage), str(full))
        _update(job_id, stage="writing the tab")
        analysis = _with_tab(found, job_id)
        with Session() as db:
            job = db.get(Job, job_id)
            if job is None:
                return
            stored = db.get(StoredLesson, song_id)
            if stored and only_tune:  # read again here, so a correction made meanwhile survives
                keep = {"duration", "beats", "tempo"}
                if any(c.get("source") == "manual" for c in stored.analysis["chords"]):
                    keep |= {"chords", "key", "chords_suggested"}
                analysis = {k: v for k, v in analysis.items() if k not in keep}
            if stored:
                stored.analysis = stored.analysis | analysis
            else:
                db.add(StoredLesson(song_id=song_id, analysis=analysis))
            job.status, job.stage = "completed", "ready to play"
            db.commit()
    except (MediaError, ValueError) as error:
        log.warning("job %s: %s", job_id, error)
        _fail(job_id, str(error))
    except Exception:
        log.exception("job %s failed", job_id)
        _fail(job_id, "Analysis failed. The worker log has the details.")
    finally:
        wav.unlink(missing_ok=True)
        full.unlink(missing_ok=True)
