"""Hear a tune picked one note at a time, including slides.

Basic Pitch is made for several notes at once. On a single line it splits ringing notes in two and
misses slides. Here one pitch is followed through the recording, and a new note needs a real pluck:
a sudden burst across the spectrum together with a jump in loudness.
"""

import librosa
import numpy as np

from .melody import hear

HOP = 256
FRAME = 2048
TOGETHER = 0.35  # share of the time two notes may sound at once. Picked tunes: up to 0.23 in
# tests. Ringing picking patterns and strumming: 0.64 and up.
SURE = 0.3  # how surely the note model must hear a note
SINGLE_LINE = 0.6  # share of the sound one note must explain, which rules out drums and noise

BURST = 8.0  # dB rise across the spectrum in two frames
JUMP = 6.0  # dB louder than just before
QUIETEST = -22.0  # dB below the loudest moment nearby; under this it is finger noise
NEARBY = 3.0  # seconds
SAME_PLUCK = 0.07  # seconds

STEADY = 0.35  # semitones a held pitch may wander
STEADY_FOR = 0.06  # seconds the end of a slide must be held
SILENCE = 0.3  # seconds without a pitch that end a note
BRIEF = 0.15  # seconds; a shorter move may only be the finger leaving


def follow_pitch(y: np.ndarray, sr: int) -> np.ndarray:
    """MIDI pitch for each frame, NaN where there is none."""
    hertz, _, _ = librosa.pyin(
        y, fmin=80, fmax=1100, sr=sr, frame_length=FRAME, hop_length=HOP, resolution=0.2)
    return librosa.hz_to_midi(hertz)


def _loudness(y: np.ndarray, frames: int) -> np.ndarray:
    rms = librosa.feature.rms(y=y, frame_length=1024, hop_length=HOP)[0]
    rms = librosa.util.fix_length(rms, size=frames)
    return 20 * np.log10(rms / max(rms.max(), 1e-9) + 1e-5)


def single_line_share(y: np.ndarray, sr: int, pitch: np.ndarray) -> float:
    """How much of the sound one note at a time explains, from 0 to 1."""
    power = np.abs(librosa.stft(y, n_fft=4096, hop_length=HOP)) ** 2
    frames = min(power.shape[1], len(pitch))
    loud = np.flatnonzero(_loudness(y, frames) > -30)
    if not len(loud):
        return 0.0
    width = sr / 4096
    freqs = np.arange(power.shape[0]) * width
    usable = (freqs > 70) & (freqs < 5000)
    shares = []
    for i in loud[:: max(1, len(loud) // 600)]:
        total = power[usable, i].sum()
        if np.isnan(pitch[i]) or total <= 0:
            shares.append(0.0)
            continue
        base = librosa.midi_to_hz(pitch[i])
        nearest = np.maximum(1, np.round(freqs / base)) * base
        near = np.abs(freqs - nearest) < np.maximum(2.5 * width, 0.025 * nearest)
        shares.append(power[usable & near, i].sum() / total)
    return float(np.mean(shares))


def overlap_share(activity: np.ndarray, level: np.ndarray) -> float:
    """How much of the time two or more notes sound together, from 0 to 1."""
    frames = [i for i in np.flatnonzero(level > -30) if i < len(activity)]
    if not frames:
        return 1.0
    count = 0
    for i in frames:
        own: list[int] = []
        for note in np.flatnonzero(activity[i] > SURE):
            # Overtones of a lower note, or a slide caught between two semitones, are not extra
            if not any((note - low) % 12 == 0 or note - low in (1, 19, 28) for low in own):
                own.append(int(note))
        count += len(own) >= 2
    return count / len(frames)


def find_plucks(y: np.ndarray, sr: int, frames: int) -> list[int]:
    """Frames where a string is plucked."""
    mel = librosa.power_to_db(
        librosa.feature.melspectrogram(y=y, sr=sr, n_fft=1024, hop_length=HOP, n_mels=80, fmax=8000),
        ref=np.max, top_db=70)
    burst = np.zeros(frames)
    rise = np.maximum(0, mel[:, 2:] - mel[:, :-2]).mean(axis=0)[: frames - 2]
    burst[2 : 2 + len(rise)] = rise
    level = _loudness(y, frames)
    near, gap = int(NEARBY * sr / HOP), int(SAME_PLUCK * sr / HOP)

    plucks: list[int] = []
    for i in range(frames):
        if burst[i] < BURST or burst[i] < burst[max(0, i - 3) : i + 4].max():
            continue
        after = level[i : i + 5].max()
        before = level[max(0, i - 6) : i].min() if i else -100.0
        if after - before < JUMP or after < level[max(0, i - near) : i + near].max() + QUIETEST:
            continue
        if plucks and i - plucks[-1] < gap:
            continue
        plucks.append(i)
    return plucks


def _held(pitch: np.ndarray, sr: int) -> list[tuple[float, int, int]]:
    """Stretches of steady pitch, as (pitch, first frame, frame after the last)."""
    shortest = max(3, round(STEADY_FOR * sr / HOP))
    out, start = [], 0
    while start < len(pitch):
        end = start
        while end < len(pitch) and np.ptp(pitch[start : end + 1]) <= STEADY:  # NaN ends it too
            end += 1
        if end - start >= shortest:
            out.append((float(np.median(pitch[start:end])), start, end))
            start = end
        else:
            start += 1
    return out


def notes_from_pitch(pitch: np.ndarray, plucks: list[int], sr: int) -> list[dict]:
    """One {start, end, midi, slide} for each pluck. `slide` is the pitch slid to, or None."""
    tuning = tuning_of(pitch)
    notes = []
    for n, at in enumerate(plucks):
        until = plucks[n + 1] - 1 if n + 1 < len(plucks) else len(pitch)
        heard = pitch[at:until]
        voiced = np.flatnonzero(~np.isnan(heard))
        if len(voiced) < 4:
            continue  # a tap or a muted string
        jumps = np.flatnonzero(np.diff(voiced) > SILENCE * sr / HOP)
        if len(jumps):  # it died away; anything later is not this note
            heard = heard[: voiced[jumps[0]] + 1]
        first = float(np.median(heard[voiced[:6]])) - tuning
        gone = np.flatnonzero(np.isnan(heard) & (np.arange(len(heard)) > voiced[0]))
        end = gone[0] if len(gone) else len(heard)
        notes.append({
            "start": (at - 1) * HOP / sr, "end": (at + max(end, 6)) * HOP / sr,
            "midi": round(first), "held": [(p - tuning, a, b) for p, a, b in _held(heard, sr)],
        })
    for note, after in zip(notes, notes[1:] + [None]):
        note["slide"] = _slide(note, after, BRIEF * sr / HOP)
    for note in notes:
        del note["held"]
    return notes


def _slide(note: dict, after: dict | None, brief: float) -> int | None:
    """Where the finger slid to: the held pitch furthest from the plucked one."""
    places = []
    for pitch, begin, end in note["held"]:
        move = pitch - note["midi"]
        if not 0.8 <= abs(move) <= 7:
            continue
        if end - begin < brief:
            # Fingers often move to the next note just before it is plucked, or drop as they let
            # go. Neither is a slide.
            ahead = after["midi"] - note["midi"] if after else 0
            if move * ahead > 0 and abs(move) < abs(ahead) + 0.5 or move < 0:
                continue
        places.append(round(pitch))
    far = max(places, key=lambda p: abs(p - note["midi"]), default=None)
    return far if far != note["midi"] else None


def tuning_of(pitch: np.ndarray) -> float:
    """How far the instrument is from A440, in semitones, between -0.5 and 0.5."""
    voiced = pitch[~np.isnan(pitch)]
    if not len(voiced):
        return 0.0
    return float(np.angle(np.exp(2j * np.pi * voiced).mean()) / (2 * np.pi))


def detect_line(y: np.ndarray, sr: int) -> list[dict] | None:
    """The notes of a tune plucked one at a time, or None if more than that is going on."""
    activity = hear(y, sr).activity
    if overlap_share(activity, _loudness(y, len(y) // HOP + 1)) > TOGETHER:
        return None
    quiet = 20 * HOP  # before the start, so a pluck at the very beginning stands out too
    y = np.pad(y, (quiet, 0))
    pitch = follow_pitch(y, sr)
    if single_line_share(y, sr, pitch) < SINGLE_LINE:
        return None
    notes = notes_from_pitch(pitch, find_plucks(y, sr, len(pitch)), sr)
    for note in notes:
        note["start"] = max(0.0, note["start"] - quiet / sr)
        note["end"] -= quiet / sr
    return notes if len(notes) >= 3 else None
