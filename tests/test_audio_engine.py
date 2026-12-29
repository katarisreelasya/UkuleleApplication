import numpy as np
import pytest
import soundfile as sf

from audio_engine.analyze import analyze
from audio_engine.rhythm import double_tempo, half_tempo, tempo_from_beats
from audio_engine.synth import render

PROGRESSION = [("C", 4), ("Am", 4), ("F", 4), ("G7", 4)] * 2


@pytest.fixture(scope="module")
def analysis(tmp_path_factory):
    path = tmp_path_factory.mktemp("audio") / "song.wav"
    sf.write(path, render(PROGRESSION, bpm=100)[0], 22050)
    return analyze(str(path))


def test_tempo(analysis):
    assert analysis["tempo"] == pytest.approx(100, abs=3)


def test_key(analysis):
    assert analysis["key"] == "C major"


def test_chords_in_order_and_on_time(analysis):
    chords = analysis["chords"]
    assert [c["chord"] for c in chords] == [c for c, _ in PROGRESSION]
    for i, event in enumerate(chords):
        assert event["start"] == pytest.approx(i * 2.4, abs=0.35)


def test_chords_cover_the_recording_without_gaps(analysis):
    chords = analysis["chords"]
    assert chords[0]["start"] == 0
    assert chords[-1]["end"] == pytest.approx(analysis["duration"])
    assert all(a["end"] == b["start"] for a, b in zip(chords, chords[1:]))


def test_silence_is_no_chord(tmp_path):
    path = tmp_path / "silence.wav"
    sf.write(path, np.zeros(22050 * 3), 22050)
    result = analyze(str(path))
    assert [c["chord"] for c in result["chords"]] == ["N"]


def test_very_short_recording_is_refused(tmp_path):
    path = tmp_path / "short.wav"
    sf.write(path, np.zeros(2000), 22050)
    with pytest.raises(ValueError, match="shorter than one second"):
        analyze(str(path))


def test_half_and_double_tempo():
    beats = [0.0, 0.5, 1.0, 1.5, 2.0]
    assert tempo_from_beats(beats) == 120
    assert tempo_from_beats(half_tempo(beats)) == 60
    assert tempo_from_beats(double_tempo(beats)) == 240
    assert half_tempo(double_tempo(beats)) == beats
