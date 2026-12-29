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


def render_line(
    notes: list[tuple[float, int, int | None]], sr: int = 22050, seed: int = 0, noise: float = 0.0
) -> np.ndarray:
    """Play (seconds, midi, slide to) notes in turn. A slide keeps ringing while its pitch moves."""
    rng = np.random.default_rng(seed)
    parts = []
    for seconds, midi, to in notes:
        size = int(seconds * sr)
        t = np.arange(size) / sr
        pitch = np.full(size, float(midi))
        if to is not None:
            pitch += (to - midi) * np.clip((t - 0.12) / 0.1, 0, 1)
        phase = 2 * np.pi * np.cumsum(440 * 2 ** ((pitch - 69) / 12)) / sr
        tone = sum(np.sin(k * phase) * np.exp(-t * (2 + 2 * k)) / k for k in range(1, 7))
        tone[: sr // 100] += rng.uniform(-1, 1, min(size, sr // 100))[:size]  # the nail on the string
        fade = min(size, sr // 50)
        tone[size - fade :] *= np.linspace(1, 0, fade)
        parts.append(tone)
    audio = np.concatenate(parts + [np.zeros(sr // 3)])
    audio += noise * rng.standard_normal(len(audio))
    return (audio / np.abs(audio).max() * 0.8).astype(np.float32)


def render_sung(
    notes: list[tuple[float, float, int]], sr: int = 22050, vibrato: float = 0.3
) -> np.ndarray:
    """Sing (start, end, midi) notes: gliding between them, with vibrato on the long ones."""
    size = int((max(end for _, end, _ in notes) + 0.3) * sr)
    audio = np.zeros(size)
    last = None
    for start, end, midi in notes:
        at = int(start * sr)
        t = np.arange(int((end - start) * sr)) / sr
        pitch = midi + vibrato * np.sin(2 * np.pi * 5.5 * t) * np.clip((t - 0.2) / 0.2, 0, 1)
        if last is not None:
            pitch = pitch + (last - midi) * np.exp(-t / 0.025)
        phase = 2 * np.pi * np.cumsum(440 * 2 ** ((pitch - 69) / 12)) / sr
        tone = sum(np.sin(k * phase) / k for k in range(1, 9))
        audio[at : at + len(t)] += tone * np.minimum(1, t / 0.04) * np.minimum(1, (t[-1] - t) / 0.05)
        last = midi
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
