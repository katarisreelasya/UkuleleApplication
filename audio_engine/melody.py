"""Hear individual notes with Basic Pitch, running its ONNX model."""

import contextlib
import io
from functools import lru_cache
from pathlib import Path


@lru_cache(maxsize=1)
def _model():
    # Imported here because it is slow, and only the worker needs it.
    import basic_pitch
    from basic_pitch.inference import Model

    return Model(Path(basic_pitch.__file__).parent / "saved_models/icassp_2022/nmp.onnx")


def detect_notes(path: str) -> list[tuple[float, float, int, float]]:
    """Return (start, end, midi, loudness) for every note heard, in time order."""
    from basic_pitch.inference import predict

    model = _model()
    with contextlib.redirect_stdout(io.StringIO()):  # it prints progress
        _, _, notes = predict(path, model)
    return sorted((float(n[0]), float(n[1]), int(n[2]), float(n[3])) for n in notes)
