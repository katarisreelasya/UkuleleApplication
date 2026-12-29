"""Turn a singer, already separated from the band, into notes."""

import librosa
import numpy as np

from .line import HOP, follow_pitch, tuning_of

PRESENT = 0.15  # loudness of the voice against the whole song, for there to be a singer
SUNG = 0.1  # share of the song with a clear sung pitch
QUIETEST = -25.0  # dB below the loud parts of the voice; under this it is the band leaking in

# The cost of explaining each frame of pitch by a note, in semitones of error
FURTHEST = 2.0  # one stray frame cannot cost more than this
CHANGE = 8.0  # starting another note, so glides and vibrato do not become notes
NO_PITCH = 0.8  # a frame without pitch inside a note, such as a consonant
REST = 1.0  # a frame with pitch inside a rest

SYLLABLE = 3.0  # dB the voice dips between two notes on the same pitch
SHORTEST = 0.1  # seconds


def _note_per_frame(pitch: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """The likeliest note for every frame (Viterbi). Returns (index per frame, notes)."""
    sung = ~np.isnan(pitch)
    notes = np.arange(int(np.nanmin(pitch)) - 1, int(np.nanmax(pitch)) + 3)
    cost = np.empty((len(pitch), len(notes) + 1))  # the last column is a rest
    error = np.minimum(np.abs(np.nan_to_num(pitch)[:, None] - notes), FURTHEST)
    cost[:, :-1] = np.where(sung[:, None], error, NO_PITCH)
    cost[:, -1] = np.where(sung, REST, 0)

    total = cost[0].copy()
    back = []
    for row in cost[1:]:
        best = total.argmin()
        switch = total[best] + CHANGE
        back.append(np.where(total <= switch, np.arange(len(total)), best))
        total = np.minimum(total, switch) + row
    path = [int(total.argmin())]
    for step in reversed(back):
        path.append(int(step[path[-1]]))
    return np.array(path[::-1]), notes


def _syllables(level: np.ndarray, sung: np.ndarray, start: int, end: int) -> list[int]:
    """Where a held pitch is sung again: the voice dips, or stops for a consonant."""
    starts = [start]
    for i in range(start + 9, end - 7):
        around = level[max(start, i - 8) : i + 8]
        lowest = level[i] == around.min()
        dip = min(level[max(start, i - 8) : i + 1].max(), level[i : i + 8].max()) - level[i]
        back = sung[i] and not sung[i - 1]
        if (lowest and dip > SYLLABLE or back) and i - starts[-1] >= 9:
            starts.append(i)
    return starts


def notes_from_voice(vocals: np.ndarray, sr: int, mix: np.ndarray) -> list[dict] | None:
    """The sung notes as {start, end, midi, slide}, or None if nobody is singing."""

    def loudness(y: np.ndarray) -> float:
        return float(np.sqrt(np.mean(y**2)))

    if loudness(vocals) < max(PRESENT * loudness(mix), 1e-4):
        return None
    pitch = follow_pitch(vocals, sr)
    rms = librosa.util.fix_length(
        librosa.feature.rms(y=vocals, hop_length=HOP)[0], size=len(pitch))
    level = 20 * np.log10(rms / np.percentile(rms, 95) + 1e-6)
    pitch = np.where(level > QUIETEST, pitch, np.nan)
    if np.mean(~np.isnan(pitch)) < SUNG:
        return None
    pitch = pitch - tuning_of(pitch)

    path, notes = _note_per_frame(pitch)
    smooth = np.convolve(level, np.ones(3) / 3, "same")
    edges = np.flatnonzero(np.diff(path)) + 1
    found = []
    for start, end in zip(np.r_[0, edges], np.r_[edges, len(path)]):
        if path[start] == len(notes):
            continue
        starts = _syllables(smooth, ~np.isnan(pitch), int(start), int(end))
        for a, b in zip(starts, starts[1:] + [int(end)]):
            if (b - a) * HOP / sr >= SHORTEST:
                found.append({
                    "start": a * HOP / sr, "end": b * HOP / sr,
                    "midi": int(notes[path[start]]), "slide": None,
                })
    return found or None
