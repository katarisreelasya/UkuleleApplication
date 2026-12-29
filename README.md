# UkeSync

UkeSync turns a recording into a ukulele lesson. Upload a song and choose how to play it, in step
with the audio:

- **Strum chords:** the detected chords with a suggested strum.
- **Fingerpick chords:** the same chords as picking tab, with five patterns to choose from.
- **Pick the tune:** tab of the notes heard in the recording. It keeps one note at a time, so it
  suits a single instrument. Strumming and full bands give a rougher result.

Home shows your next lesson, progress, practice for today and songs.
The Tuner tab listens through the microphone and tunes G, C, E and A in turn.
The Learn tab has 13 short classes to play along with, and the Chords tab shows and plays 36 chords.
Finishing lessons and tuning up earn coins and keep a daily streak, saved in the browser.
It all runs on your own computer, using only free, open-source software.

## Set up

You need [uv](https://docs.astral.sh/uv/), Python 3.11, Node.js 24 or later, and FFmpeg.
On Windows:

```powershell
winget install astral-sh.uv
winget install Python.Python.3.11
winget install OpenJS.NodeJS.LTS
winget install BtbN.FFmpeg.LGPL.9.1
```

Open a new terminal in this folder, then:

```powershell
uv sync
npm.cmd --prefix frontend install
```

## Run

```powershell
uv run python scripts/dev.py
```

Open http://localhost:5173. This starts the API, the analysis worker and the web page, and
Ctrl+C stops all three. For something to upload, make two computer-generated songs in `data/demo`:

```powershell
uv run python scripts/make_demo.py
```

## Test

```powershell
uv run pytest
npm.cmd --prefix frontend test
uv run python scripts/evaluate_chords.py --synthetic
```

The last command scores chord detection with mir_eval and fails if it drops below
`evaluation/baseline.json`. Without `--synthetic` it scores your own recordings: see
[evaluation/recordings/README.md](evaluation/recordings/README.md).

The first analysis after installing takes about a minute while Librosa compiles. Let it finish
before starting another one in a second terminal: two at once can corrupt the compile cache, and
Python then crashes with an "access violation". To repair it, delete `.venv` and run `uv sync` again.

Synthetic scores show that the code works. They do not predict accuracy on real recordings.

## Where things are

| Folder | What it does |
| --- | --- |
| `audio_engine/` | Audio to tempo, beats, key, chords and notes |
| `ukulele_engine/` | Chords and notes to frets, fingers, strumming, picking and easier keys |
| `backend/` | FastAPI, SQLite, FFmpeg and the Huey worker |
| `frontend/` | React fretboard, player and classes (`src/learn/classes.ts`) |
| `evaluation/` | Labelled recordings and the scores to beat |

`LessonEvent` is written twice, in `ukulele_engine/lesson.py` and `frontend/src/types.ts`.
Change both together.

Songs, databases and uploads live in `data/`, which Git ignores. Deleting a song in the app also
deletes its audio.
