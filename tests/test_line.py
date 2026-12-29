"""Tunes played one note at a time: plucks, slides, strings and chords that fit."""

import numpy as np
import pytest

from audio_engine.harmony import chords_for_line
from audio_engine.line import detect_line
from audio_engine.synth import render, render_line, render_picked
from ukulele_engine.frets import line_path
from ukulele_engine.picking import PATTERNS, tab_from_line
from ukulele_engine.shapes import OPEN_STRINGS, SHAPES

# Frets as a player wrote them down, line by line, for a real recording in D. The strings and the
# slides are theirs; this is what the tab should look like.
WRITTEN = """
A 5 5 5 4 5 2 2/4
A 5 5 5 4/9 7 5 4
A 2 2 2 E 2 2/5 2 0
C 2 1 2/4 2 4/6 4 2 2 1
C 2 1 2/4 6 4 2 2 2
"""
# A second recording, in B minor. The app wrote this, and the player confirmed it.
CONFIRMED = """
A 2 5 5/7 5 2 0 2 5 2 0 E 2
A 2 5 5/7 5 2 0 2 5 2 E 3 3/5
"""
TABS = pytest.mark.parametrize("text", [WRITTEN, CONFIRMED], ids=["in-d", "in-b-minor"])
OPEN = {"G": 67, "C": 60, "E": 64, "A": 69}


def read(text: str) -> list[tuple[str, int, int | None]]:
    notes, string = [], "A"
    for word in text.split():
        if word in OPEN:
            string = word
        else:
            fret, _, to = word.partition("/")
            notes.append((string, int(fret), int(to) if to else None))
    return notes


def written(tab: list[dict]) -> list[tuple[str, int, int | None]]:
    return [("GCEA"[n["string"]], n["fret"], n["slide"]) for n in tab]


def pitches(notes):
    return [(OPEN[s] + f, None if to is None else OPEN[s] + to) for s, f, to in notes]


def heard(audio):
    return detect_line(audio, 22050)


@TABS
def test_strings_are_chosen_as_the_player_chose_them(text):
    notes = read(text)
    assert line_path(pitches(notes)) == [(list(OPEN).index(s), f) for s, f, _ in notes]


@TABS
@pytest.mark.parametrize("tuning,noise", [(0.0, 0.0), (0.3, 0.004)], ids=["clean", "sharp-and-noisy"])
def test_a_tune_with_slides_is_written_exactly(text, tuning, noise):
    notes = read(text)
    played = [
        (0.7 if to is not None else 0.4, midi + tuning, None if to is None else to + tuning)
        for midi, to in pitches(notes)
    ]
    tab, shift = tab_from_line(heard(render_line(played, noise=noise)))
    assert shift == 0
    assert written(tab) == notes


@pytest.mark.parametrize("pattern", PATTERNS[1:], ids=lambda p: p.id)
def test_picking_patterns_with_ringing_strings_are_not_a_single_line(pattern):
    notes = [
        ((bar * 8 + slot) * 0.3, (bar * 8 + slot) * 0.3 + 0.9, OPEN_STRINGS[s] + SHAPES[chord].frets[s])
        for bar, chord in enumerate(("C", "Am"))
        for slot, strings in enumerate(pattern.slots) for s in strings
    ]
    assert heard(render_picked(notes, noise=0.002)) is None


def test_a_note_ends_when_the_string_dies_away():
    """A knock long after the last note must not become a slide."""
    tail = np.concatenate([
        render_line([(0.5, 67, None), (0.5, 64, None), (0.8, 67, 69)]),
        np.zeros(22050 // 2), 0.05 * render_line([(0.2, 64, None)]),
    ])
    assert [(n["midi"], n["slide"]) for n in heard(tail)][:3] == [(67, None), (64, None), (67, 69)]


def test_repeated_notes_are_counted():
    found = heard(render_line([(0.25, 69, None)] * 6 + [(1.5, 71, None)]))
    assert [n["midi"] for n in found] == [69] * 6 + [71]


def test_strumming_is_not_taken_for_a_single_line():
    assert heard(render([("C", 4), ("F", 4)], 100)[0]) is None


def test_silence_is_not_a_line():
    assert heard(np.zeros(22050 * 3)) is None


def test_low_tunes_move_up_an_octave_with_their_slides():
    tab, shift = tab_from_line([
        {"start": i, "end": i + 0.5, "midi": m, "slide": to}
        for i, (m, to) in enumerate([(50, None), (52, 54), (50, None)])
    ])
    assert shift == 12
    assert written(tab) == [("C", 2, None), ("C", 4, 6), ("C", 2, None)]


def test_chords_fit_the_key_and_cover_the_recording():
    line = [
        {"start": 0.5 + i * 0.5, "end": 0.9 + i * 0.5, "midi": m, "slide": None}
        for i, m in enumerate([60, 64, 67, 64, 65, 69, 72, 69, 67, 71, 74, 71, 60, 64, 60, 60])
    ]
    key, chords = chords_for_line(line, 9.0)
    assert key == "C major"
    assert [c["chord"] for c in chords] == ["N", "C", "F", "G", "C"]
    assert (chords[0]["start"], chords[-1]["end"]) == (0.0, 9.0)
    assert all(a["end"] == b["start"] for a, b in zip(chords, chords[1:]))
