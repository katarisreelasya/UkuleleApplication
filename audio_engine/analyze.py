"""Run the whole analysis on one prepared recording."""

import logging
from collections.abc import Callable

import librosa
import numpy as np

from .chords import detect_chords
from .harmony import chords_for_line
from .key import estimate_key
from .line import detect_line
from .melody import LOWEST_KEY, Heard, hear
from .rhythm import HOP, detect_beats, tempo_from_beats
from .separate import separate
from .voice import notes_from_voice

log = logging.getLogger(__name__)
SAMPLE_RATE = 22050
BASS_PRESENT = 0.2  # loudness of the bass against the other instruments
CHORD_NOTES = (48, 84)  # C3 to C6: above the bass, below most overtones


def _chroma_of(activity: np.ndarray, frames: int) -> np.ndarray:
    """Fold the note model's output into 12 pitch classes, on the chord detector's frames."""
    rows = activity[np.minimum(np.arange(frames) * HOP // 256, len(activity) - 1)]
    chroma = np.zeros((12, frames))
    for midi in range(CHORD_NOTES[0], CHORD_NOTES[1] + 1):
        chroma[midi % 12] += rows[:, midi - LOWEST_KEY]
    return chroma


def _bass_chroma(bass: np.ndarray, sr: int, frames: int) -> np.ndarray:
    chroma = librosa.feature.chroma_cqt(
        y=bass, sr=sr, hop_length=HOP, fmin=librosa.note_to_hz("C1"), n_octaves=4)
    rms = librosa.feature.rms(y=bass, hop_length=HOP)[0]
    size = min(chroma.shape[1], len(rms))
    playing = rms[:size] > 0.15 * np.percentile(rms, 95)
    return librosa.util.fix_length(chroma[:, :size] * playing, size=frames)


def _hush(part: np.ndarray, mix: np.ndarray) -> np.ndarray:
    """Silence a part where the recording is silent: the separator leaves faint sounds there."""
    rms = librosa.feature.rms(y=mix, hop_length=HOP)[0]
    playing = rms > 0.003 * np.percentile(rms, 95)
    return part * np.repeat(playing, HOP)[: len(part)]


def _loudness(y: np.ndarray) -> float:
    return float(np.sqrt(np.mean(y**2)))


def analyze(
    path: str, on_stage: Callable[[str], None] = lambda stage: None, full: str | None = None
) -> dict:
    """Everything a lesson needs. `full` is the same recording in stereo at full quality, if any.

    `line` holds a tune heard one note at a time (sung or picked), and `notes` holds every note
    heard when there is no such tune. One of them is None.
    """
    on_stage("opening the recording")  # slow the first time, while Librosa starts up
    y, sr = librosa.load(path, sr=SAMPLE_RATE, mono=True)
    if len(y) < sr:
        raise ValueError("The recording is shorter than one second.")
    duration = len(y) / sr

    on_stage("finding the beat")
    beats = detect_beats(y, sr)
    result = {"duration": duration, "tempo": tempo_from_beats(beats), "beats": beats,
              "line": None, "notes": None, "chords_suggested": False, "tune_from": "notes"}

    on_stage("listening for a tune")
    line = detect_line(y, sr)
    if line:
        key, chords = chords_for_line(line, duration)
        return result | {"line": line, "key": key, "chords": chords, "chords_suggested": True,
                         "tune_from": "picking"}

    band, bass = y, None
    if _loudness(y) > 1e-4:
        on_stage("separating the singer from the instruments")
        parts = separate(full or path)
        if parts:
            line = notes_from_voice(parts.vocals, sr, y)
            if line:
                result["tune_from"] = "singing"
            band = parts.other + parts.bass + (0 if line else parts.vocals)
            band = _hush(librosa.util.fix_length(band, size=len(y)), y)
            if _loudness(parts.bass) > BASS_PRESENT * _loudness(parts.other):
                bass = parts.bass
        if line and _loudness(band) < 0.05 * _loudness(y):  # singing with nothing behind it
            key, chords = chords_for_line(line, duration)
            return result | {"line": line, "key": key, "chords": chords, "chords_suggested": True}

    on_stage("listening for chords")
    chroma = librosa.feature.chroma_cqt(y=librosa.effects.harmonic(band), sr=sr, hop_length=HOP)
    evidence = [chroma]
    heard: Heard | None = None
    try:
        heard = hear(band, sr)
        evidence.append(_chroma_of(heard.activity, chroma.shape[1]))
    except Exception:  # the chords are worth having even if this part goes wrong
        log.exception("could not hear single notes")
    return result | {
        "key": estimate_key(chroma),
        "chords": detect_chords(
            band, sr, evidence, beats, None if bass is None else _bass_chroma(bass, sr, chroma.shape[1])),
        "line": line,
        "notes": None if line or not heard else heard.notes,
    }
