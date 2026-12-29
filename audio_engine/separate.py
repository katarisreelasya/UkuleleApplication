"""Take a recording apart into the singer, the bass, the drums and everything else, with Demucs."""

import logging
from dataclasses import dataclass
from functools import lru_cache

import librosa
import numpy as np

log = logging.getLogger(__name__)
REPO = "adefossez/HTDemucs"
REVISION = "cbc8a9b1a87023b7fd74e7b3412e6321c0eab003"  # so the model cannot change underneath us
WEIGHTS = "955717e8.safetensors"
RATE = 44100
OUT_RATE = 22050
BLOCK = 60 * RATE  # worked on a minute at a time, to keep memory low on long songs
OVERLAP = 2 * RATE


@dataclass
class Parts:
    """Each is mono, at OUT_RATE."""

    drums: np.ndarray
    bass: np.ndarray
    other: np.ndarray
    vocals: np.ndarray


@lru_cache(maxsize=1)
def _model():
    # Imported here because it is slow, and only the worker needs it.
    from demucs.hf import load_safetensors_model
    from huggingface_hub import hf_hub_download
    from huggingface_hub.errors import LocalEntryNotFoundError

    try:  # the saved copy first: a song is never held up by the network
        path = hf_hub_download(REPO, WEIGHTS, revision=REVISION, local_files_only=True)
    except LocalEntryNotFoundError:
        log.info("Downloading the voice separator, 80 MB. This happens once.")
        path = hf_hub_download(REPO, WEIGHTS, revision=REVISION)
    return load_safetensors_model(path).eval()


def separate(path: str) -> Parts | None:
    """The parts of a recording, or None if the separator cannot be loaded."""
    try:
        model = _model()
    except Exception:
        log.exception("Could not load the voice separator. Carrying on without it.")
        return None
    import torch
    from demucs.apply import apply_model

    y, _ = librosa.load(path, sr=RATE, mono=False)
    y = np.stack([y, y]) if y.ndim == 1 else y[:2]
    middle, spread = float(y.mean()), float(y.std()) or 1.0

    blocks: list[np.ndarray] = []
    for start in range(0, y.shape[1], BLOCK):
        before, after = min(start, OVERLAP), OVERLAP
        piece = torch.from_numpy((y[:, start - before : start + BLOCK + after] - middle) / spread)
        with torch.inference_mode():
            out = apply_model(model, piece[None], shifts=0, overlap=0.1)[0].mean(1).numpy()
        size = min(BLOCK, y.shape[1] - start)
        blocks.append(out[:, before : before + size] * spread)
    whole = librosa.resample(np.concatenate(blocks, axis=1), orig_sr=RATE, target_sr=OUT_RATE)
    return Parts(**dict(zip(model.sources, whole)))
