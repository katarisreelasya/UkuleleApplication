"""Key estimation: compare average chroma with the Krumhansl-Kessler key profiles."""

import numpy as np

from ukulele_engine.shapes import NOTES

_MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88]
_MINOR = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17]


def estimate_key(chroma: np.ndarray) -> str:
    """Return a key such as "C major" or "F# minor"."""
    average = chroma.mean(axis=1)
    if average.std() < 1e-9:
        return "C major"
    scores = {
        f"{note} {mode}": np.corrcoef(average, np.roll(profile, i))[0, 1]
        for mode, profile in (("major", _MAJOR), ("minor", _MINOR))
        for i, note in enumerate(NOTES)
    }
    return max(scores, key=scores.get)
