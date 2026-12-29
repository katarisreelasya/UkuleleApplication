import pytest

from ukulele_engine.lesson import build_lesson, easiest_shift, suggest_strumming
from ukulele_engine.shapes import (
    BEGINNER_CHORDS,
    CHORD_NAMES,
    SHAPES,
    chord_pitch_classes,
    display_name,
    sounding_pitch_classes,
    transpose,
)


@pytest.mark.parametrize("name", CHORD_NAMES)
def test_shape_sounds_exactly_the_notes_of_its_chord(name):
    assert sounding_pitch_classes(SHAPES[name]) == chord_pitch_classes(name)


@pytest.mark.parametrize("name", CHORD_NAMES)
def test_fingering_is_physically_consistent(name):
    shape = SHAPES[name]
    frets_by_finger = {}
    for fret, finger in zip(shape.frets, shape.fingers):
        assert (fret == 0) == (finger == 0)
        if finger:
            frets_by_finger.setdefault(finger, set()).add(fret)
    assert all(len(frets) == 1 for frets in frets_by_finger.values())
    # A later finger never sits closer to the nut than an earlier one
    ordered = [frets_by_finger[f].pop() for f in sorted(frets_by_finger)]
    assert ordered == sorted(ordered)
    assert max(shape.frets) <= 12


def test_guide_shapes():
    guide = dict(
        C="0003", Am="2000", F="2010", G="0232", G7="0212", Dm="2210",
        A="2100", D="2220", Em="0432", C7="0001", A7="0100", E7="1202",
    )
    assert set(guide) == set(BEGINNER_CHORDS)
    for name, frets in guide.items():
        assert "".join(map(str, SHAPES[name].frets)) == frets


def test_transpose_wraps_and_keeps_quality():
    assert transpose("B7", 1) == "C7"
    assert transpose("C", -1) == "B"
    assert transpose("N", 5) == "N"
    assert display_name("A#m") == "Bbm"


def test_simplify_finds_easy_shapes_and_leaves_easy_songs_alone():
    assert easiest_shift([("C", 2), ("Am", 2), ("F", 2), ("G7", 2)]) == 0
    # C# A#m F# G#7 is the same progression one semitone up
    assert easiest_shift([("C#", 2), ("A#m", 2), ("F#", 2), ("G#7", 2)]) == -1
    assert easiest_shift([]) == 0


ANALYSIS = {
    "duration": 4.0, "tempo": 100.0, "key": "C# major", "beats": [0.0, 0.6],
    "chords": [
        {"start": 0.0, "end": 2.0, "chord": "C#", "confidence": 0.9},
        {"start": 2.0, "end": 3.0, "chord": "N", "confidence": None},
        {"start": 3.0, "end": 4.0, "chord": "G#7", "confidence": None, "source": "manual"},
    ],
}


def test_lesson_events():
    lesson = build_lesson("id", "Song", ANALYSIS)
    first, rest, last = lesson.events
    assert (first.frets, first.source) == ([1, 1, 1, 4], "detected")
    assert rest.frets is None and rest.label == "No chord"
    assert last.source == "manual"


def test_simplified_lesson_explains_the_pitch_change():
    lesson = build_lesson("id", "Song", ANALYSIS, simplify=True)
    assert lesson.transposed_by == -1
    assert [e.chord for e in lesson.events] == ["C", "N", "G7"]
    assert lesson.key == "C major"
    assert "capo on fret 1" in lesson.pitch_note


@pytest.mark.parametrize("tempo", [50, 100, 180])
def test_strumming_fills_four_beats_and_is_only_suggested(tempo):
    strumming = suggest_strumming(tempo)
    assert len(strumming.pattern) == 8
    assert strumming.label == "suggested"
