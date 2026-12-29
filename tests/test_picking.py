import mir_eval
import numpy as np
import pytest
import soundfile as sf

from audio_engine.melody import detect_notes
from audio_engine.synth import render_picked
from ukulele_engine.frets import HIGHEST, LOWEST, best_path
from ukulele_engine.picking import PATTERNS, suggest_pattern, tab_from_notes
from ukulele_engine.shapes import OPEN_STRINGS, SHAPES


def midi(note: dict) -> int:
    return OPEN_STRINGS[note["string"]] + note["fret"]


def test_c_major_scale_stays_in_first_position():
    # string, fret: C0 C2 E0 E1 G0 A0 A2 A3
    assert best_path([60, 62, 64, 65, 67, 69, 71, 72]) == [
        (1, 0), (1, 2), (2, 0), (2, 1), (0, 0), (3, 0), (3, 2), (3, 3)]


def test_every_playable_note_gets_a_real_fret():
    notes = list(range(LOWEST, HIGHEST + 1))
    for note, (string, fret) in zip(notes, best_path(notes)):
        assert OPEN_STRINGS[string] + fret == note and 0 <= fret <= 12
    with pytest.raises(ValueError):
        best_path([LOWEST - 1])


@pytest.mark.parametrize("pattern", PATTERNS, ids=lambda p: p.id)
def test_patterns_fill_a_bar_and_never_repeat_a_string_in_one_pluck(pattern):
    assert len(pattern.slots) == 8
    assert all(len(s) == len(set(s)) and set(s) <= {0, 1, 2, 3} for s in pattern.slots)


def test_suggested_patterns_exist():
    assert {suggest_pattern(t) for t in (60, 100, 160)} <= {p.id for p in PATTERNS}


def test_tab_keeps_one_note_at_a_time_and_drops_blips():
    tab, shift = tab_from_notes([
        (0.0, 1.0, 60, 0.5), (0.02, 0.5, 72, 0.9),  # together: keep the louder
        (0.3, 0.35, 70, 0.9),  # too short
        (0.6, 1.0, 64, 0.5),
    ])
    assert shift == 0
    assert [midi(n) for n in tab] == [72, 64]
    assert tab[0]["end"] <= tab[1]["start"]


def test_ringing_strings_are_not_plucked_again():
    tab, _ = tab_from_notes([
        (0.0, 0.5, 60, 0.8),
        (0.5, 1.0, 60, 0.9), (0.5, 1.0, 64, 0.6),  # C still ringing, E is new
        (1.0, 1.5, 64, 0.8), (1.0, 1.5, 76, 0.3),  # E again, with a faint overtone
    ])
    assert [midi(n) for n in tab] == [60, 64, 64]


def test_tab_stays_inside_the_chord_being_held():
    a_minor = [{"start": 0.0, "end": 2.0, "chord": "Am"}]
    notes = [(i * 0.5, i * 0.5 + 0.4, m, 0.8) for i, m in enumerate([69, 60, 64, 69])]
    places = [(n["string"], n["fret"]) for n in tab_from_notes(notes, a_minor)[0]]
    assert places == [(0, 2), (1, 0), (2, 0), (3, 0)]  # G2 C0 E0 A0, a rising roll


def test_low_tune_moves_up_an_octave():
    tab, shift = tab_from_notes([(i, i + 0.8, m, 0.5) for i, m in enumerate([48, 52, 55, 60])])
    assert shift == 12
    assert [midi(n) for n in tab] == [60, 64, 67, 72]
    assert tab_from_notes([]) == ([], 0)


SCALE = [(i * 0.5, i * 0.5 + 0.48, m) for i, m in enumerate([60, 62, 64, 65, 67, 69, 71, 72])]
# A rolling pattern over C, Am, F, G7, with each string ringing for a beat and a half
ROLL = [
    (n * 0.3, n * 0.3 + 0.9, OPEN_STRINGS[s] + SHAPES[chord].frets[s])
    for n, (chord, s) in enumerate(
        (chord, s) for chord in ("C", "Am", "F", "G7") for s in (0, 1, 2, 3, 0, 1, 2, 3))
]


@pytest.mark.parametrize("truth,noise", [(SCALE, 0.0), (ROLL, 0.003)], ids=["scale", "roll"])
def test_picked_notes_are_heard(tmp_path, truth, noise):
    """The guide's target is an F1 of 85% on a single instrument."""
    path = tmp_path / "picked.wav"
    sf.write(path, render_picked(truth, noise=noise), 22050)
    tab, _ = tab_from_notes(detect_notes(str(path)))

    def hertz(values):
        return mir_eval.util.midi_to_hz(np.array(values, float))

    _, _, f1, _ = mir_eval.transcription.precision_recall_f1_overlap(
        np.array([[s, e] for s, e, _ in truth]), hertz([m for *_, m in truth]),
        np.array([[n["start"], n["end"]] for n in tab]), hertz([midi(n) for n in tab]),
        offset_ratio=None,
    )
    print(f"F1 {f1:.1%}")
    assert f1 >= 0.85
