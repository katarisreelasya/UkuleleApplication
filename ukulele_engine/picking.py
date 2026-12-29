"""Fingerpicking: ready-made patterns, and tab from the notes heard in a recording."""

from pydantic import BaseModel

from .frets import HIGHEST, LOWEST, best_path
from .shapes import SHAPES

MIN_SECONDS = 0.1  # shorter detections are usually noise or overtones
SAME_MOMENT = 0.06  # notes starting this close together are one pluck
STILL_RINGING = 0.05  # a note starting this soon after the same pitch ended is not a new pluck
FAINT = 0.5  # of the loudest note at that moment

Note = tuple[float, float, int, float]  # start, end, midi, loudness


class PickingPattern(BaseModel):
    id: str
    name: str
    about: str
    # Eight half-beat slots across four beats. Each lists strings to pluck, 0-3 = G C E A
    slots: list[list[int]]


class TabNote(BaseModel):
    start: float
    end: float
    string: int
    fret: int


G, C, E, A = range(4)

PATTERNS = [
    PickingPattern(
        id="steps", name="One at a time", about="One string per beat. The easiest place to start.",
        slots=[[G], [], [C], [], [E], [], [A], []],
    ),
    PickingPattern(
        id="rising", name="Rising roll", about="Thumb to ring finger, twice in every bar.",
        slots=[[G], [C], [E], [A], [G], [C], [E], [A]],
    ),
    PickingPattern(
        id="wave", name="Wave", about="Climb to the A string, then roll back down.",
        slots=[[G], [C], [E], [A], [E], [C], [E], [C]],
    ),
    PickingPattern(
        id="pinch", name="Pinch", about="Pluck the outer strings together, then fill in between.",
        slots=[[G, A], [C], [E], [C], [G, A], [C], [E], [C]],
    ),
    PickingPattern(
        id="thumb", name="Alternating thumb",
        about="The thumb swaps between G and C on every beat while the fingers answer.",
        slots=[[G], [E], [C], [A], [G], [E], [C], [A]],
    ),
]


def suggest_pattern(tempo: float) -> str:
    """Pick something playable: rolling notes at gentle tempos, single notes at fast ones."""
    if tempo < 90:
        return "wave"
    if tempo <= 125:
        return "rising"
    return "steps"


def _plucked_note(moment: list[Note], earlier: list[Note]) -> Note:
    """The note most likely plucked at this moment.

    When one string is plucked, others still ringing are often heard again, sometimes louder.
    So prefer a pitch that was not already sounding, unless it is faint enough to be an overtone.
    """
    loudest = max(moment, key=lambda n: n[3])
    fresh = [
        n for n in moment
        if n[3] >= FAINT * loudest[3]
        and not any(e[2] == n[2] and n[0] - e[1] < STILL_RINGING for e in earlier)
    ]
    return max(fresh, key=lambda n: n[3]) if fresh else loudest


def tab_from_notes(notes: list[Note], chords: list[dict] = ()) -> tuple[list[dict], int]:
    """Turn detected notes into one playable line of tab, inside the chord shapes if possible.

    Returns the tab and how many semitones the tune was moved to fit the ukulele.
    """
    notes = [n for n in notes if n[1] - n[0] >= MIN_SECONDS]
    if not notes:
        return [], 0

    def fitting(shift: int) -> float:
        return sum(n[3] for n in notes if LOWEST <= n[2] + shift <= HIGHEST)

    # Whole octaves keep the tune recognisable. The first best wins, so 0 is preferred.
    shift = max((0, 12, 24, -12), key=fitting)
    notes = sorted(n for n in notes if LOWEST <= n[2] + shift <= HIGHEST)

    moments: list[list[Note]] = []
    for note in notes:
        if moments and note[0] - moments[-1][0][0] < SAME_MOMENT:
            moments[-1].append(note)
        else:
            moments.append([note])
    line = [
        _plucked_note(moment, [n for m in moments[max(0, i - 12) : i] for n in m])
        for i, moment in enumerate(moments)
    ]

    def held(at: float):
        chord = next((c["chord"] for c in chords if c["start"] <= at + 0.03 < c["end"]), None)
        return SHAPES[chord].frets if chord in SHAPES else None

    places = best_path([n[2] + shift for n in line], [held(n[0]) for n in line])
    tab = []
    for i, (note, (string, fret)) in enumerate(zip(line, places)):
        end = min(note[1], line[i + 1][0]) if i + 1 < len(line) else note[1]
        tab.append({
            "start": round(note[0], 3), "end": round(end, 3), "string": string, "fret": fret,
        })
    return tab, shift
