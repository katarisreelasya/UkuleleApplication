"""Run the whole analysis on one prepared WAV file."""

from collections.abc import Callable

import librosa

from .chords import detect_chords
from .key import estimate_key
from .rhythm import HOP, detect_beats, tempo_from_beats

SAMPLE_RATE = 22050


def analyze(path: str, on_stage: Callable[[str], None] = lambda stage: None) -> dict:
    on_stage("opening the recording")  # slow the first time, while Librosa starts up
    y, sr = librosa.load(path, sr=SAMPLE_RATE, mono=True)
    if len(y) < sr:
        raise ValueError("The recording is shorter than one second.")

    on_stage("finding the beat")
    beats = detect_beats(y, sr)

    on_stage("listening for chords")
    chroma = librosa.feature.chroma_cqt(y=librosa.effects.harmonic(y), sr=sr, hop_length=HOP)
    return {
        "duration": len(y) / sr,
        "tempo": tempo_from_beats(beats),
        "beats": beats,
        "key": estimate_key(chroma),
        "chords": detect_chords(y, sr, chroma, beats),
    }
