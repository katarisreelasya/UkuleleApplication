"""Write two computer-generated ukulele songs to data/demo: one strummed, one fingerpicked."""

import sys
from pathlib import Path

import soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from audio_engine.synth import render, render_picked  # noqa: E402
from ukulele_engine.shapes import OPEN_STRINGS, SHAPES  # noqa: E402

VERSE = [("C", 4), ("Am", 4), ("F", 4), ("G7", 4)]
BRIDGE = [("Dm", 4), ("G7", 4), ("Em", 4), ("Am", 4), ("F", 4), ("G", 4), ("C", 8)]

folder = ROOT / "data" / "demo"
folder.mkdir(parents=True, exist_ok=True)
audio, _ = render(VERSE * 2 + BRIDGE, bpm=96, seed=7, noise=0.002)
sf.write(folder / "demo-in-c.wav", audio, 22050)

# A rising roll, two notes to a beat at 90 BPM, two bars of each chord
HALF_BEAT = 60 / 90 / 2
slots = [(chord, s) for chord in ("C", "Am", "F", "G7") * 2 for s in (0, 1, 2, 3) * 4]
notes = [
    (i * HALF_BEAT, i * HALF_BEAT + 3 * HALF_BEAT, OPEN_STRINGS[s] + SHAPES[chord].frets[s])
    for i, (chord, s) in enumerate(slots)
]
sf.write(folder / "demo-picked.wav", render_picked(notes, noise=0.002), 22050)
print(folder)
