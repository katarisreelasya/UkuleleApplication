"""Full songs: sung notes, the separator, and chords backed by the bass."""

import numpy as np
import pytest

from audio_engine import separate as separator
from audio_engine.chords import detect_chords
from audio_engine.synth import render, render_sung
from audio_engine.voice import notes_from_voice
from ukulele_engine.shapes import NOTES, chord_pitch_classes

SR = 22050
SUNG = [
    (0.2, 0.65, 64), (0.7, 1.4, 67), (1.45, 1.9, 67), (1.95, 2.4, 65), (2.45, 3.6, 62),
    (4.2, 4.6, 60), (4.65, 5.05, 60), (5.1, 6.2, 72),
]


def test_sung_notes_are_found_without_counting_vibrato_or_glides():
    voice = render_sung(SUNG)
    found = notes_from_voice(voice, SR, voice)
    assert [n["midi"] for n in found] == [m for *_, m in SUNG]
    assert [n["start"] for n in found] == pytest.approx([s for s, *_ in SUNG], abs=0.1)


@pytest.mark.parametrize("voice", [np.zeros(SR * 3), 0.01 * render_sung(SUNG)], ids=["silent", "a leak"])
def test_songs_without_a_singer_have_no_sung_notes(voice):
    band = render([("C", 8)], 100)[0]
    assert notes_from_voice(voice, SR, band) is None


def test_parts_add_up_to_the_recording(tmp_path, monkeypatch):
    """Also crosses a block edge, where a join could click or shift."""
    import soundfile as sf

    monkeypatch.setattr(separator, "BLOCK", 3 * separator.RATE)
    song = render([("C", 4), ("G", 4)], 100)[0]
    sf.write(tmp_path / "song.wav", song, SR)
    parts = separator.separate(str(tmp_path / "song.wav"))
    whole = parts.drums + parts.bass + parts.other + parts.vocals
    size = min(len(whole), len(song))
    assert abs(len(whole) - len(song)) < SR // 100
    assert np.corrcoef(whole[:size], song[:size])[0, 1] > 0.95


def test_a_song_still_works_without_the_separator(monkeypatch):
    def missing():
        raise OSError("no network")

    monkeypatch.setattr(separator, "_model", missing)
    assert separator.separate("any.wav") is None


def test_the_bass_decides_between_chords_that_share_notes():
    """C6 is Am7: only the lowest note tells C and Am apart."""
    frames = 400
    chroma = np.zeros((12, frames))
    for pitch in chord_pitch_classes("C") | chord_pitch_classes("Am"):
        chroma[pitch] = 1
    y = np.random.default_rng(0).normal(0, 0.1, frames * 512)
    beats = [i * 0.5 for i in range(1, 18)]
    for root, chord in (("C", "C"), ("A", "Am")):
        bass = np.zeros((12, frames))
        bass[NOTES.index(root)] = 1
        assert {c["chord"] for c in detect_chords(y, SR, [chroma], beats, bass)} == {chord}
