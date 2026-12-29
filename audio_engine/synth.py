"""A plucked-string ukulele, so tests and the demo need no copyrighted audio."""

import numpy as np
from scipy.signal import lfilter

from ukulele_engine.shapes import NO_CHORD, OPEN_STRINGS, SHAPES


def pluck(midi: float, seconds: float, sr: int, rng: np.random.Generator) -> np.ndarray:
    """Karplus-Strong: a noise burst circulating through a damped delay line."""
    period = sr / (440 * 2 ** ((midi - 69) / 12))
    delay = int(period - 0.5)
    fraction = period - 0.5 - delay  # tune between whole samples
    burst = np.zeros(int(seconds * sr))
    size = min(delay, len(burst))
    burst[:size] = rng.uniform(-1, 1, size)
    # y[n] = x[n] + damping * (two-point average of y[n - period])
    feedback = np.zeros(delay + 3)
    feedback[0] = 1
    damping = 0.994
    feedback[delay] -= damping * 0.5 * (1 - fraction)
    feedback[delay + 1] -= damping * 0.5
    feedback[delay + 2] -= damping * 0.5 * fraction
    return lfilter([1.0], feedback, burst)


def render_picked(
    notes: list[tuple[float, float, int]], sr: int = 22050, seed: int = 0, noise: float = 0.0
) -> np.ndarray:
    """Play (start, end, midi) notes one string at a time."""
    rng = np.random.default_rng(seed)
    audio = np.zeros(int((max(end for _, end, _ in notes) + 0.3) * sr))
    for start, end, midi in notes:
        at = int(start * sr)
        note = pluck(midi, end - start, sr, rng)
        audio[at : at + len(note)] += note
    audio += noise * rng.standard_normal(len(audio))
    return (audio / np.abs(audio).max() * 0.8).astype(np.float32)


def render(
    progression: list[tuple[str, int]],
    bpm: float,
    sr: int = 22050,
    seed: int = 0,
    detune: float = 0.0,
    noise: float = 0.0,
) -> tuple[np.ndarray, list[tuple[float, float, str]]]:
    """Strum (chord, beats) pairs. Returns the audio and its true chord labels."""
    rng = np.random.default_rng(seed)
    beat = 60 / bpm
    total = sum(beats for _, beats in progression) * beat
    audio = np.zeros(int(total * sr) + 1)
    labels = []
    position = 0.0
    for chord, beats in progression:
        labels.append((position, position + beats * beat, chord))
        if chord != NO_CHORD:
            for half in range(beats * 2):
                if half % 2 and rng.random() < 0.5:
                    continue  # skip some off-beats, as a person would
                start = position + half * beat / 2
                up = bool(half % 2)
                gain = 0.5 if up else 1.0
                ring = min(beat, position + beats * beat - start)
                strings = list(zip(OPEN_STRINGS, SHAPES[chord].frets))
                for order, (open_note, fret) in enumerate(reversed(strings) if up else strings):
                    at = int((start + order * 0.008) * sr)
                    note = pluck(open_note + fret + detune, ring, sr, rng) * gain
                    end = min(at + len(note), len(audio))
                    audio[at:end] += note[: end - at]
        position += beats * beat
    audio += noise * rng.standard_normal(len(audio))
    return (audio / np.abs(audio).max() * 0.8).astype(np.float32), labels
