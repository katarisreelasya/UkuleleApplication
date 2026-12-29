"""Choose chords to go with a tune that was recorded on its own.

Nothing here is heard: these are suggestions, made from the notes of the tune and its key.
"""

import numpy as np

from ukulele_engine.shapes import NO_CHORD, NOTES, chord_pitch_classes

from .key import estimate_key

LONGEST = 1.5  # seconds one note can count for, so a long last note does not outweigh a phrase
CHANGE = 0.7  # what a chord change costs, in seconds of notes that do not fit


def _sounding(note: dict, until: float) -> tuple[int, float]:
    """The pitch class that matters, and for how long. A slide is heard where it arrives."""
    midi = note["midi"] if note["slide"] is None else note["slide"]
    return midi % 12, min(until - note["start"], LONGEST)


def _choices(key: str) -> dict[str, float]:
    """Chords of the key, with how unusual each one is."""
    root, mode = key.split(" ")
    tonic = NOTES.index(root)
    if mode == "major":
        degrees = [(0, "", 0.0), (5, "", 0.1), (7, "", 0.05), (9, "m", 0.15), (2, "m", 0.25), (4, "m", 0.35)]
    else:
        degrees = [(0, "m", 0.0), (5, "m", 0.1), (7, "", 0.1), (8, "", 0.15), (3, "", 0.15), (10, "", 0.2)]
    return {NOTES[(tonic + step) % 12] + quality: rare for step, quality, rare in degrees}


def chords_for_line(notes: list[dict], duration: float) -> tuple[str, list[dict]]:
    """Return the key, and back-to-back chords covering the recording."""
    ends = [n["start"] for n in notes[1:]] + [duration]
    heard = [_sounding(n, end) for n, end in zip(notes, ends)]
    weights = np.zeros((12, 1))
    for pitch, seconds in heard:
        weights[pitch] += seconds
    key = estimate_key(weights)
    choices = _choices(key)
    tones = {name: set(chord_pitch_classes(name)) for name in choices}

    best = {name: (0.0, []) for name in choices}
    for pitch, seconds in heard:
        cheapest = min(best, key=lambda name: best[name][0])
        step = {}
        for name, rare in choices.items():
            cost, path = best[name]
            if best[cheapest][0] + CHANGE < cost:
                cost, path = best[cheapest][0] + CHANGE, best[cheapest][1]
            wrong = 0.0 if pitch in tones[name] else 1.0
            step[name] = (cost + seconds * (wrong + rare), path + [name])
        best = step
    path = min(best.values(), key=lambda option: option[0])[1]

    chords: list[dict] = []
    if notes[0]["start"] > 0.05:
        chords.append({"start": 0.0, "end": notes[0]["start"], "chord": NO_CHORD, "confidence": None})
    for note, end, name in zip(notes, ends, path):
        if chords and chords[-1]["chord"] == name:
            chords[-1]["end"] = end
        else:
            chords.append({"start": note["start"], "end": end, "chord": name, "confidence": None})
    return key, chords
