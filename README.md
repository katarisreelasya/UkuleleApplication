# UkeSync

UkeSync turns a recording into a ukulele lesson. Upload a song and choose how to play it, in step
with the audio:

- **Strum chords:** the detected chords with a suggested strum.
- **Pick the tune:** tab of the notes heard in the recording. It keeps one note at a time, so it
  suits a singer or a single instrument. Strumming with no singer gives a rougher result.

Home shows your next lesson, progress, practice for today and songs. The Learn page also has a metronome.
The Tuner tab listens through the microphone and tunes G, C, E and A in turn.
The Learn tab has six courses, Basics, Core Skills, Strum Mastery, Chord Explorer, Fingerstyle Flow and Freestyle Ukulele, with 93 lessons in 24 modules, and 13 extra lessons to play along with, and the Chords tab shows and plays 156 chords, 13 kinds on each note, and keeps your favourites.
The Practice tab gives four one-minute exercises a day (`src/practice/exercises.ts`). Below them are chord practice (focus, switching and mix), strum drills, tabs (`src/practice/tabs.ts`) and a chord quiz (`src/practice/quiz.ts`). What you finish there is kept in the browser. Basic songs such as Twinkle are whole tunes with chords for the band (`src/practice/basicSongs.ts`), and songs open on the Songs page itself. In the courses each lesson opens when the one before is finished; Courses 3 to 6 are unlocked with coins after Course 2 (`src/learn/locks.ts`).

Premium costs ₹500, once, by UPI (`src/premium`). It opens the songs, exercises and later courses that are not free, and lifts the limit of 10 uploads. A UPI ID cannot tell UkeSync who has paid, so the buyer sends in the 12-digit payment number, and you approve it after finding it in your bank: `python scripts/premium.py`. Premium belongs to the account that paid.

Everyone signs in (`backend/accounts.py`, `src/account`) through Firebase, with Google or with an email and a password. This needs the internet. Firebase keeps the passwords and sends the emails that confirm an address or reset a password; songs, coins and Premium stay on this computer. The project's settings are in `src/account/firebase.ts` and `backend/config.py`. To open UkeSync at another address, add it in Firebase under Authentication, Settings, Authorised domains. The first account gets what was in UkeSync before there were accounts. Accounts from before Firebase have a phone number and a password. They still open with “Use your old password”. One with an email moves over by itself when its owner signs in with that email or resets its password. To give another one to a Google or email login, its owner signs in that way first, and then you run `python scripts/accounts.py move 1 name@example.com` with the old account's number. `python scripts/accounts.py` lists the accounts and gives a new password to an old one.

The Indian songs, in Telugu, Hindi and Tamil, are in `src/practice/indianSongs.ts`: film songs have chords to strum (the order comes from published charts, with no words or melody, and the tempo and key from the recordings), and traditional tunes have tab with swara names. The band plays tabla and tanpura (`src/band.ts`). You can write in a song's lyrics, which follow the music and stay in the browser (`src/words.ts`), and a film song is played with your own recording of it: choose it on the song's page, and its chords, tune and music replace the plain chord practice.
In a lesson's Chord check you strum each chord three times. If a strum is wrong, you pluck one string at a time to find the one to fix. The microphone's sound is judged in the browser (`src/learn/hear.ts`) and never saved. In “Play it for UkeSync” you play a few bars, and it judges each stroke: timing, accents, mutes, triplets, picked notes, or a melody you make up (`src/learn/rhythm.ts`). Each module ends with a practice song and a small band (`src/band.ts`).
A minute of playing along, an exercise, a new lesson or tuning up earns coins and keeps the daily streak.
Time spent in the app earns coins too: 5 for every 5 minutes, for up to an hour a day.
In Pick the tune, a voice can call each fret in time with the song (`src/calls.ts`), or go one fret at a time.
On Windows the voice is recorded the first time UkeSync starts (`scripts/make_voice.py`), and again for any lesson line that changes.
To add a module, add its lessons to `src/learn/course.ts` (or the file of its course, such as `src/learn/strumMastery.ts`) and their narrated demonstrations to `src/learn/demos.json`. A real video saved as `frontend/public/lessons/<lesson id>.mp4` replaces the drawn one.
Profile, opened from the top right corner, shows the streak calendar and four skill levels. All of it is
saved in `data/`, so every browser on this computer shows the same.
Coins raise your level and unlock finishes, sounds and outfits (`src/rewards/shop.ts`).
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
| `frontend/` | React fretboard, player, courses (`src/learn/course.ts` and a file for each course) and extra lessons (`src/learn/classes.ts`) |
| `evaluation/` | Labelled recordings and the scores to beat |

`LessonEvent` is written twice, in `ukulele_engine/lesson.py` and `frontend/src/types.ts`.
Change both together.

Songs, databases and uploads live in `data/`, which Git ignores. Deleting a song in the app also
deletes its audio.

## How a song is taken apart

- With more than one instrument, Demucs (`audio_engine/separate.py`) separates the singer, bass and drums.
  Its model is downloaded once, about 80 MB, and then works offline. Without it, songs are still analysed
  as a whole, less accurately. Analysis takes about as long as the song.
- Chords come from everything but the singer and drums, with extra weight on the bass note.
- The Demucs code is MIT licensed, but its authors say the licence of the model is unclear. Check it
  before selling anything built on this.

## How a tune is written down

- Sung (`audio_engine/voice.py`): the singer's pitch, cut into notes at each change and syllable.

- One note at a time (`audio_engine/line.py`): the pitch is followed through the recording, each real pluck
  becomes a note, and slides are written as in printed tab (`4/9`). Chords that fit are suggested
  (`audio_engine/harmony.py`), because none are played.
- Anything else goes to Basic Pitch (`audio_engine/melody.py`), which gives a rougher tab.

`tests/test_line.py` holds a tab written by a player. Keep it passing when you change the detection.
