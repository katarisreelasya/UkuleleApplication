from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import JSON, ForeignKey, create_engine, event
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship, sessionmaker

from .config import DATA_DIR

engine = create_engine(
    f"sqlite:///{(DATA_DIR / 'ukesync.db').as_posix()}", connect_args={"timeout": 15}
)
Session = sessionmaker(engine, expire_on_commit=False)


@event.listens_for(engine, "connect")
def _configure(connection, _):
    # The API and the worker are separate processes sharing this file.
    connection.execute("PRAGMA journal_mode=WAL")
    connection.execute("PRAGMA foreign_keys=ON")


def _new_id() -> str:
    return uuid4().hex


class Base(DeclarativeBase):
    pass


class Song(Base):
    __tablename__ = "songs"

    id: Mapped[str] = mapped_column(primary_key=True, default=_new_id)
    title: Mapped[str]
    filename: Mapped[str]  # the original, inside AUDIO_DIR
    created_at: Mapped[datetime] = mapped_column(default=lambda: datetime.now(timezone.utc))
    job: Mapped["Job"] = relationship(cascade="all, delete-orphan")
    lesson: Mapped["StoredLesson | None"] = relationship(cascade="all, delete-orphan")


class Job(Base):
    __tablename__ = "jobs"

    id: Mapped[str] = mapped_column(primary_key=True, default=_new_id)
    song_id: Mapped[str] = mapped_column(ForeignKey("songs.id"), unique=True)
    status: Mapped[str] = mapped_column(default="queued")  # queued, running, completed, failed
    stage: Mapped[str] = mapped_column(default="waiting for the worker")
    error: Mapped[str | None] = mapped_column(default=None)


class StoredLesson(Base):
    """The analysis plus any corrections. Frets and tips are added when it is read."""

    __tablename__ = "lessons"

    song_id: Mapped[str] = mapped_column(ForeignKey("songs.id"), primary_key=True)
    analysis: Mapped[dict] = mapped_column(JSON)


class Progress(Base):
    """Streak, coins and unlocked things: one row, whose contents belong to the web page."""

    __tablename__ = "progress"

    id: Mapped[int] = mapped_column(primary_key=True)
    data: Mapped[dict] = mapped_column(JSON)


class Premium(Base):
    """A payment someone says they made. scripts/premium.py approves it once it has been found in the bank."""

    __tablename__ = "premium"

    reference: Mapped[str] = mapped_column(primary_key=True)  # the 12 digits of a UPI payment
    asked_at: Mapped[datetime] = mapped_column(default=lambda: datetime.now(timezone.utc))
    approved: Mapped[bool] = mapped_column(default=False)


Base.metadata.create_all(engine)
