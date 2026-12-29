"""Turn detected chords into something a person can play."""

from typing import Literal

from pydantic import BaseModel

from .picking import TabNote
from .shapes import BEGINNER_CHORDS, NO_CHORD, SHAPES, difficulty, display_name, transpose


class LessonEvent(BaseModel):
    """One chord to hold. Mirrored by hand in frontend/src/types.ts."""

    id: int
    start: float
    end: float
    chord: str
    label: str
    frets: list[int] | None
    fingers: list[int] | None
    tip: str
    confidence: float | None
    source: Literal["detected", "manual"]


class Strumming(BaseModel):
    name: str
    # Eight half-beat slots across four beats: down, up, or let it ring
    pattern: list[Literal["D", "U", "-"]]
    label: Literal["suggested"] = "suggested"


class Lesson(BaseModel):
    song_id: str
    title: str
    duration: float
    tempo: float
    key: str
    beats: list[float]
    strumming: Strumming
    tune: list[TabNote] | None  # None: this recording has not been checked for notes
    tune_note: str
    tune_from: Literal["singing", "picking", "notes"]  # notes: several at once, so rougher
    chords_suggested: bool  # True: a tune on its own, with chords chosen to fit it
    transposed_by: int
    pitch_note: str
    events: list[LessonEvent]


def suggest_strumming(tempo: float) -> Strumming:
    if tempo < 80:
        return Strumming(name="Island strum", pattern=list("D-DU-UDU"))
    if tempo <= 125:
        return Strumming(name="Down, down-up", pattern=list("D-DUD-DU"))
    return Strumming(name="Steady downs", pattern=list("D-D-D-D-"))


def easiest_shift(chords: list[tuple[str, float]]) -> int:
    """Semitones to transpose (chord, seconds) pairs by to make them easiest.

    Moving down 1-5 is preferred because a capo then restores the original pitch.
    """

    def cost(shift: int) -> float:
        total = sum(seconds for _, seconds in chords) or 1.0
        effort = sum(difficulty(transpose(c, shift)) * s for c, s in chords) / total
        # Only move for a real gain, and only move up for a bigger one.
        return effort + (0.3 if shift else 0.0) + 0.02 * abs(shift) + (0.4 if shift > 0 else 0.0)

    return min(range(-5, 7), key=cost)


def describe_shift(shift: int) -> str:
    if shift == 0:
        return "Same pitch as the recording."
    amount = f"{abs(shift)} semitone{'s' if abs(shift) != 1 else ''}"
    if shift < 0:
        return (
            f"These shapes sound {amount} lower than the recording. "
            f"Put a capo on fret {-shift} to play along with it."
        )
    return (
        f"These shapes sound {amount} higher than the recording, "
        "so practise without the audio."
    )


def describe_tune(shift: int) -> str:
    if shift == 0:
        return "These notes are at the same pitch as the recording."
    octaves = f"{abs(shift) // 12} octave{'s' if abs(shift) != 12 else ''}"
    return f"Moved {octaves} {'up' if shift > 0 else 'down'} to fit the ukulele."


Level = Literal["beginner", "intermediate", "advanced"]


def song_level(chords: list[str]) -> Level | None:
    """How hard a song is to strum: by how many of its chords go beyond the beginner ones."""
    used = set(chords) - {NO_CHORD}
    if not used:
        return None
    harder = len(used - set(BEGINNER_CHORDS))
    return "beginner" if harder == 0 else "intermediate" if harder <= 2 else "advanced"


def build_event(index: int, raw: dict, shift: int = 0) -> LessonEvent:
    chord = transpose(raw["chord"], shift)
    shape = SHAPES.get(chord)
    return LessonEvent(
        id=index,
        start=raw["start"],
        end=raw["end"],
        chord=chord,
        label=display_name(chord),
        frets=list(shape.frets) if shape else None,
        fingers=list(shape.fingers) if shape else None,
        tip=shape.tip if shape else "Rest here and get ready for the next chord.",
        confidence=raw.get("confidence"),
        source=raw.get("source", "detected"),
    )


def build_lesson(song_id: str, title: str, analysis: dict, simplify: bool = False) -> Lesson:
    chords = analysis["chords"]
    shift = 0
    if simplify:
        shift = easiest_shift(
            [(c["chord"], c["end"] - c["start"]) for c in chords if c["chord"] != NO_CHORD]
        )
    root, mode = analysis["key"].split(" ")
    key = f"{display_name(transpose(root, shift))} {mode}"
    return Lesson(
        song_id=song_id,
        title=title,
        duration=analysis["duration"],
        tempo=analysis["tempo"],
        key=key,
        beats=analysis["beats"],
        strumming=suggest_strumming(analysis["tempo"]),
        tune=analysis.get("tune"),
        tune_note=describe_tune(analysis.get("tune_shift", 0)),
        # Lessons saved before this was recorded: chords were only suggested for picked tunes
        tune_from=analysis.get(
            "tune_from", "picking" if analysis.get("chords_suggested") else "notes"),
        chords_suggested=analysis.get("chords_suggested", False),
        transposed_by=shift,
        pitch_note=describe_shift(shift),
        events=[build_event(i, c, shift) for i, c in enumerate(chords)],
    )
