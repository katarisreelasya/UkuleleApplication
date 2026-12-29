"""Chord detection: match each beat's notes to 36 templates, then smooth.

Based on the starter code in the build guide, plus a "no chord" state for silence.
"""

import librosa
import numpy as np

from ukulele_engine.shapes import CHORD_NAMES, NO_CHORD, NOTES, chord_pitch_classes, split_chord

from .rhythm import HOP

LABELS = CHORD_NAMES + [NO_CHORD]
BASS_WEIGHT = 0.3  # a bass player mostly plays the root of the chord
SILENCE_DB = -40.0  # below the recording's loud parts
SILENCE_RMS = 1e-3  # below this, a segment is silent however quiet the rest is

TEMPLATES = np.zeros((len(CHORD_NAMES), 12))
for _i, _name in enumerate(CHORD_NAMES):
    TEMPLATES[_i, list(chord_pitch_classes(_name))] = 1
ROOTS = np.array([NOTES.index(split_chord(name)[0]) for name in CHORD_NAMES])
TEMPLATES /= np.linalg.norm(TEMPLATES, axis=1, keepdims=True)


def detect_chords(
    y: np.ndarray,
    sr: int,
    evidence: list[np.ndarray],
    beats: list[float],
    bass: np.ndarray | None = None,
    stay: float = 0.8,
    sharpness: float = 25.0,
) -> list[dict]:
    """Return back-to-back {start, end, chord, confidence} covering the recording.

    `evidence` is one or more 12-row chromas of the same length; their matches are averaged.
    Raise `stay` if chords flicker; lower it if quick changes are missed.
    `confidence` is a similarity score from 0 to 1, not a probability.
    """
    frames = evidence[0].shape[1]
    beat_frames = librosa.time_to_frames(beats, sr=sr, hop_length=HOP)
    edges = librosa.util.fix_frames(beat_frames, x_min=0, x_max=frames)


    def per_beat(chroma: np.ndarray) -> np.ndarray:
        return librosa.util.normalize(
            librosa.util.sync(chroma, edges, aggregate=np.mean), norm=2, axis=0)

    score = np.mean([TEMPLATES @ per_beat(chroma) for chroma in evidence], axis=0)
    match = score
    if bass is not None:
        match = score + BASS_WEIGHT * per_beat(bass)[ROOTS]

    rms = librosa.feature.rms(y=y, hop_length=HOP)
    rms = librosa.util.fix_length(rms, size=frames, axis=1)
    loudness = librosa.util.sync(rms, edges, aggregate=np.median)[0]
    threshold = max(np.percentile(rms, 95) * 10 ** (SILENCE_DB / 20), SILENCE_RMS)
    silent = loudness < threshold

    likelihood = np.full((len(LABELS), score.shape[1]), 1e-9)
    likelihood[:-1] = np.exp(sharpness * (match - match.max(axis=0)))
    likelihood[:-1, silent] = 1e-9
    likelihood[-1, silent] = 1.0
    likelihood /= likelihood.sum(axis=0)

    states = librosa.sequence.viterbi_discriminative(
        likelihood, librosa.sequence.transition_loop(len(LABELS), stay)
    )

    duration = len(y) / sr
    times = np.minimum(librosa.frames_to_time(edges, sr=sr, hop_length=HOP), duration)
    times[-1] = duration

    out: list[dict] = []
    scores: list[list[float]] = []
    for i, state in enumerate(states):
        start, end = float(times[i]), float(times[i + 1])
        if end <= start:
            continue
        name = LABELS[state]
        similarity = 0.0 if name == NO_CHORD else float(score[state, i])
        if out and out[-1]["chord"] == name:
            out[-1]["end"] = end
            scores[-1].append(similarity)
        else:
            out.append({"start": start, "end": end, "chord": name})
            scores.append([similarity])
    for event, values in zip(out, scores):
        event["confidence"] = (
            None if event["chord"] == NO_CHORD else round(float(np.mean(values)), 3)
        )
    return out
