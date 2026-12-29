"""Score chord detection with mir_eval, and fail if it got worse.

    python scripts/evaluate_chords.py                your recordings in evaluation/recordings
    python scripts/evaluate_chords.py --synthetic    computer-generated ukulele
    add --save to record the result as the new baseline
"""

import argparse
import json
import sys
import tempfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import mir_eval
import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from audio_engine.analyze import analyze  # noqa: E402
from audio_engine.synth import render  # noqa: E402
from ukulele_engine.shapes import NO_CHORD, split_chord  # noqa: E402

RECORDINGS = ROOT / "evaluation" / "recordings"
BASELINE = ROOT / "evaluation" / "baseline.json"
TARGET = 0.85
TOLERANCE = 0.005  # rounding between library versions, not a real change
AUDIO_TYPES = {".wav", ".flac", ".mp3", ".m4a"}

SYNTHETIC = {
    "c-major": ([("C", 4), ("Am", 4), ("F", 4), ("G7", 4)] * 2, 100, {}),
    "g-major-fast": ([("G", 4), ("D", 4), ("Em", 4), ("C", 4)] * 3, 140, {}),
    "d-minor-slow": ([("Dm", 4), ("A7", 4), ("Gm", 4), ("A", 4)] * 2, 72, {}),
    "barre-chords": ([("A#", 4), ("Gm", 4), ("D#", 4), ("F7", 4)] * 2, 90, {}),
    "two-beat-changes": ([("A", 2), ("D", 2), ("E7", 2), ("F#m", 2)] * 4, 104, {}),
    "noisy-and-flat": (
        [("F", 4), ("C7", 4), ("Dm", 4), ("A#", 4)] * 2, 96, {"detune": -0.25, "noise": 0.03}),
    "with-a-rest": ([("C", 8), ("N", 8), ("G", 8), ("F", 8)], 110, {}),
}


def to_mir(chord: str) -> str:
    if chord == NO_CHORD:
        return "N"
    root, quality = split_chord(chord)
    return f"{root}:{ {'': 'maj', 'm': 'min', '7': '7'}[quality] }"


def score_file(path: str, truth: list[tuple[float, float, str]]) -> dict[str, float]:
    found = analyze(path)["chords"]
    scores = mir_eval.chord.evaluate(
        np.array([[s, e] for s, e, _ in truth]), [to_mir(c) for _, _, c in truth],
        np.array([[c["start"], c["end"]] for c in found]), [to_mir(c["chord"]) for c in found],
    )
    # majmin ignores the 7th, so G against G7 counts; sevenths does not forgive that
    return {name: round(float(scores[name]), 4) for name in ("majmin", "sevenths")}


def read_labels(path: Path) -> list[tuple[float, float, str]]:
    rows = [line.split() for line in path.read_text("utf-8").splitlines() if line.strip()]
    return [(float(start), float(end), chord) for start, end, chord in rows]


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--synthetic", action="store_true")
    parser.add_argument("--save", action="store_true")
    args = parser.parse_args()
    name = "synthetic" if args.synthetic else "recordings"

    with tempfile.TemporaryDirectory() as folder:
        jobs = {}
        if args.synthetic:
            for i, (title, (progression, bpm, options)) in enumerate(SYNTHETIC.items()):
                audio, truth = render(progression, bpm, seed=i, **options)
                path = Path(folder) / f"{title}.wav"
                sf.write(path, audio, 22050)
                jobs[title] = (str(path), truth)
        else:
            for path in sorted(RECORDINGS.iterdir()):
                labels = path.with_suffix(".lab")
                if path.suffix.lower() in AUDIO_TYPES and labels.exists():
                    jobs[path.stem] = (str(path), read_labels(labels))
        if not jobs:
            print("No labelled recordings yet. See evaluation/recordings/README.md.")
            return 2
        with ProcessPoolExecutor(max_workers=3) as pool:
            # Finish one file before starting the rest. The first run fills Numba's compile
            # cache, and processes filling it together can corrupt it and crash Python.
            futures = {}
            for title, job in jobs.items():
                futures[title] = pool.submit(score_file, *job)
                if len(futures) == 1:
                    futures[title].result()
            results = {title: future.result() for title, future in futures.items()}

    average = {k: round(float(np.mean([r[k] for r in results.values()])), 4)
               for k in ("majmin", "sevenths")}
    for title, scores in {**results, "AVERAGE": average}.items():
        print(f"{title:22} majmin {scores['majmin']:.1%}   sevenths {scores['sevenths']:.1%}")

    baselines = json.loads(BASELINE.read_text("utf-8")) if BASELINE.exists() else {}
    previous = baselines.get(name, {}).get("average")
    if args.save:
        baselines[name] = {"average": average, "files": results}
        BASELINE.write_text(json.dumps(baselines, indent=2) + "\n", "utf-8")
        print(f"Saved as the {name} baseline.")
    elif previous and any(average[k] < previous[k] - TOLERANCE for k in average):
        print(f"WORSE than the baseline {previous}")
        return 1
    if average["majmin"] < TARGET:
        print(f"Below the {TARGET:.0%} target.")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
