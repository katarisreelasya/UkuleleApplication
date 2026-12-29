"""Hear several notes at once with Basic Pitch, running its ONNX model."""

import contextlib
import io
import tempfile
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

import numpy as np
import soundfile as sf

LOWEST_KEY = 21  # MIDI note of the first column of `activity`


@dataclass
class Heard:
    notes: list[tuple[float, float, int, float]]  # (start, end, midi, loudness), in time order
    activity: np.ndarray  # how surely each of 88 notes sounds, one row per 256 samples at 22050 Hz


@lru_cache(maxsize=1)
def _model():
    # Imported here because it is slow, and only the worker needs it.
    import basic_pitch
    from basic_pitch.inference import Model

    return Model(Path(basic_pitch.__file__).parent / "saved_models/icassp_2022/nmp.onnx")


def hear(y: np.ndarray, sr: int) -> Heard:
    from basic_pitch.inference import predict

    model = _model()
    with tempfile.TemporaryDirectory() as folder:
        path = str(Path(folder) / "part.wav")
        sf.write(path, y / max(np.abs(y).max(), 1e-6) * 0.8, sr)
        with contextlib.redirect_stdout(io.StringIO()):  # it prints progress
            output, _, notes = predict(path, model)
    return Heard(
        sorted((float(n[0]), float(n[1]), int(n[2]), float(n[3])) for n in notes), output["note"])


def detect_notes(path: str) -> list[tuple[float, float, int, float]]:
    """Return (start, end, midi, loudness) for every note heard, in time order."""
    import librosa

    return hear(*librosa.load(path, sr=22050)).notes
