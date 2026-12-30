from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import JSON, ForeignKey, create_engine, event, text
from sqlalchemy.exc import OperationalError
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


class User(Base):
    """The first account, number 1, has what was in UkeSync before there were accounts."""

    __tablename__ = "users"
    __table_args__ = {"sqlite_autoincrement": True}  # never gives the number of a deleted account to someone new

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str]
    phone: Mapped[str | None] = mapped_column(unique=True, default=None)
    password: Mapped[str | None] = mapped_column(default=None)  # only accounts from before Firebase: salted and hashed
    firebase: Mapped[str | None] = mapped_column("google", unique=True, default=None)  # Firebase's name for the person
    email: Mapped[str | None] = mapped_column(default=None)
    created_at: Mapped[datetime] = mapped_column(default=lambda: datetime.now(timezone.utc))


class Login(Base):
    __tablename__ = "logins"

    id: Mapped[str] = mapped_column(primary_key=True)  # a hash of the cookie
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    until: Mapped[float]


class Song(Base):
    __tablename__ = "songs"

    id: Mapped[str] = mapped_column(primary_key=True, default=_new_id)
    title: Mapped[str]
    filename: Mapped[str]  # the original, inside AUDIO_DIR
    owner: Mapped[int] = mapped_column(default=1, server_default="1")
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
    """Streak, coins and unlocked things: a row for each account, with its number, whose contents belong to the web page."""

    __tablename__ = "progress"

    id: Mapped[int] = mapped_column(primary_key=True)
    data: Mapped[dict] = mapped_column(JSON)


class Premium(Base):
    """A payment someone says they made. scripts/premium.py approves it once it has been found in the bank."""

    __tablename__ = "premium"

    reference: Mapped[str] = mapped_column(primary_key=True)  # the 12 digits of a UPI payment
    asked_at: Mapped[datetime] = mapped_column(default=lambda: datetime.now(timezone.utc))
    approved: Mapped[bool] = mapped_column(default=False)
    owner: Mapped[int] = mapped_column(default=1, server_default="1")


def _add_owners() -> None:
    """Databases from before there were accounts have no owners."""
    for table in ("songs", "premium"):
        with engine.begin() as connection:
            if any(column[1] == "owner" for column in connection.execute(text(f"PRAGMA table_info({table})"))):
                continue
            try:
                connection.execute(text(f"ALTER TABLE {table} ADD COLUMN owner INTEGER NOT NULL DEFAULT 1"))
            except OperationalError as error:  # the API and the worker start together, and the other was first
                if "duplicate column" not in str(error):
                    raise


Base.metadata.create_all(engine)
_add_owners()
