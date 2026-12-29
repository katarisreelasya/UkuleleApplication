"""Record the voice of UkeSync, with the one that comes with Windows: the frets it calls out, and the lines of the lessons.

The clips stay on this computer (they are not in Git). scripts/dev.py runs this at every start. It only records
what is new or has been reworded, so it is over at once when there is nothing to do.
"""

import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

FRONTEND = Path(__file__).resolve().parent.parent / "frontend"
FOLDER = FRONTEND / "public" / "voice"
SAID = FOLDER / "said.json"  # what each clip says, to see which ones are out of date

SPEEDS = {"clear": 4, "quick": 8}  # quick is for notes that follow each other closely
LESSON_SPEED = 0
FRETS = {str(fret): "open" if fret == 0 else str(fret) for fret in range(13)}
# On its own, A can be read as in "a song"
STRINGS = {"G": "G", "C": "C", "E": "E", "A": "Ay"}

WORDS = dict(FRETS)
WORDS |= {name + fret: f"{string} {said}" for name, string in STRINGS.items() for fret, said in FRETS.items()}
WORDS |= {f"to{fret}": f"to {said}" for fret, said in FRETS.items()}


def lines() -> dict[str, tuple[int, str]]:
    """Every clip, as folder/name, with its speed and words."""
    clips = {f"{speed}/{name}": (rate, words) for speed, rate in SPEEDS.items() for name, words in WORDS.items()}
    demos = json.loads((FRONTEND / "src/learn/demos.json").read_text(encoding="utf-8"))
    for demo, shots in demos.items():
        for number, shot in enumerate(shots):
            # A capital A inside a sentence is the note
            words = re.sub(r"(?<=[^.!?] )A\b", "Ay", shot["say"])
            clips[f"lessons/{demo}-{number}"] = (LESSON_SPEED, words)
    return clips


def main() -> None:
    if sys.platform != "win32":
        sys.exit("The voice needs Windows.")
    clips = lines()
    said = json.loads(SAID.read_text(encoding="utf-8")) if SAID.exists() else {}
    todo = {
        name: clip for name, clip in clips.items() if said.get(name) != list(clip) or not (FOLDER / f"{name}.wav").exists()
    }
    if not todo:
        return

    import numpy as np
    import soundfile as sf

    with tempfile.TemporaryDirectory() as raw:
        script = ["Add-Type -AssemblyName System.Speech", "$s = New-Object System.Speech.Synthesis.SpeechSynthesizer"]
        for number, (rate, words) in enumerate(todo.values()):
            quoted = words.replace("'", "''")
            script += [f"$s.Rate = {rate}", f"$s.SetOutputToWaveFile('{raw}\\{number}.wav')", f"$s.Speak('{quoted}')"]
        script.append("$s.Dispose()")
        path = Path(raw) / "speak.ps1"
        path.write_text("\n".join(script), encoding="utf-8-sig")
        subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(path)], check=True)
        for number, name in enumerate(todo):
            sound, rate = sf.read(f"{raw}\\{number}.wav")
            loud = np.flatnonzero(np.abs(sound) > 0.01)
            if not len(loud):
                sys.exit(f"The voice made no sound for {name}.")
            sound = sound[max(0, loud[0] - rate // 200) : loud[-1] + rate // 100]
            target = FOLDER / f"{name}.wav"
            target.parent.mkdir(parents=True, exist_ok=True)
            sf.write(target, sound * 0.9 / np.abs(sound).max(), rate)
    SAID.write_text(json.dumps(clips, indent=1), encoding="utf-8")
    print(f"{len(todo)} voice clips saved in {FOLDER}")


if __name__ == "__main__":
    main()
