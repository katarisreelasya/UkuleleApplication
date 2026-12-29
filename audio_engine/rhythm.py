"""Tempo and beats."""

import librosa
import numpy as np

HOP = 512
FALLBACK_BEAT = 0.5  # seconds, used when a recording has no steady beat


def tempo_from_beats(beats: list[float]) -> float:
    """BPM from the line of best fit, which averages out frame rounding."""
    if len(beats) < 2:
        return 60 / FALLBACK_BEAT
    seconds_per_beat = np.polyfit(np.arange(len(beats)), beats, 1)[0]
    return round(float(60 / seconds_per_beat), 1)


def detect_beats(y: np.ndarray, sr: int) -> list[float]:
    _, frames = librosa.beat.beat_track(y=y, sr=sr, hop_length=HOP)
    beats = librosa.frames_to_time(frames, sr=sr, hop_length=HOP).tolist()
    if len(beats) < 4:
        beats = np.arange(0, len(y) / sr, FALLBACK_BEAT).tolist()
    return beats


def half_tempo(beats: list[float]) -> list[float]:
    return beats[::2]


def double_tempo(beats: list[float]) -> list[float]:
    out = []
    for a, b in zip(beats, beats[1:]):
        out += [a, (a + b) / 2]
    return out + beats[-1:]
