import { useMemo, useState } from 'react'
import { AddSong } from '../components/AddSong'
import { Icon } from '../components/Icon'
import { LessonView } from '../components/LessonView'
import { isDemo } from '../components/songSearch'
import { FavouriteButton, SongStars } from '../components/SongMarks'
import { SongWords } from '../components/SongWords'
import { Practice } from '../learn/Practice'
import { addPlayTime } from '../rewards/store'
import type { Chord, PickingPattern, Song } from '../types'
import { recordingOf, saveRecording, useWords } from '../words'
import { jamTune } from './jamTune'
import type { Drill } from './exercises'
import { higher, type IndianSong } from './indianSongs'

interface Uploads {
  songs: Song[]
  onAdded: (song: Song) => void
  onSongChange: (song: Song) => void
}

/** The song's own page in the Songs tab */
export function SongPage({ song, onBack, ...rest }: { onBack: () => void } & Omit<PlayProps, 'onPlayed'>) {
  return (
    <main className="space-y-4">
      <button className="button gap-1.5" onClick={onBack}><Icon name="back" className="size-5" />All songs</button>
      <div className="panel flex flex-wrap items-start justify-between gap-x-8 gap-y-3 p-5">
        <div className="max-w-prose">
          <h2 className="text-2xl font-bold sm:text-3xl">{song.title}</h2>
          <p className="text-muted">{song.about}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <SongStars id={song.id} title={song.title} />
          <FavouriteButton id={song.id} title={song.title} />
        </div>
      </div>
      <SongPlay song={song} {...rest} onPlayed={(s) => addPlayTime(s, true)} />
    </main>
  )
}

interface PlayProps extends Uploads {
  song: Drill | IndianSong
  chords: Chord[]
  patterns: PickingPattern[]
  onPlayed: (seconds: number) => void
}

const WAYS = [
  { id: 'strum', name: 'Strum the chords', icon: 'strum' },
  { id: 'tune', name: 'Pick the tune', icon: 'songs' },
] as const

/** Every song can be picked note by note, or strummed. A film song is played along with the player's own recording of it. */
export function SongPlay({ song, chords, patterns, onPlayed, ...uploads }: PlayProps) {
  const film = 'from' in song && song.exercise.kind !== 'tune' ? song.from : undefined
  if (film !== undefined) return <FilmSong song={song} film={film} chords={chords} patterns={patterns} onPlayed={onPlayed} {...uploads} />
  return <OwnSong song={song} chords={chords} patterns={patterns} onPlayed={onPlayed} />
}

type OwnProps = Omit<PlayProps, keyof Uploads>

function OwnSong({ song, chords, patterns, onPlayed }: OwnProps) {
  const [way, setWay] = useState<(typeof WAYS)[number]['id']>('strum')
  const [bar, setBar] = useState(-1)
  const written = song.exercise.kind === 'tune'
  const own = useMemo(() => (written ? undefined : jamTune(song.exercise, chords)), [written, song, chords])
  const exercise = way === 'tune' && own ? own : song.exercise
  return (
    <>
      {!written && (
        <div role="group" aria-label="How to play" className="flex flex-wrap gap-2">
          {WAYS.map((w) => (
            <button key={w.id} className="button h-12 gap-2 px-6 text-base" aria-pressed={way === w.id} onClick={() => { setWay(w.id); setBar(-1) }}><Icon name={w.icon} className="size-5" />{w.name}</button>
          ))}
        </div>
      )}
      {way === 'tune' && <p className="text-muted">A simple tune made for this song. Hold the chord, and every note is already under your fingers.</p>}
      <Practice key={way} exercise={exercise} chords={chords} patterns={patterns} onPlayed={onPlayed} onBar={setBar} />
      <SongWords id={song.id} title={song.title} bar={bar} />
    </>
  )
}

/** UkeSync has only the order of the chords of a film song. The song itself, with its tune, comes from the player's own recording. */
function FilmSong({ song, film, chords, patterns, onPlayed, songs, onAdded, onSongChange }: PlayProps & { film: string }) {
  const recordings = useWords((s) => s.recordings)
  const uploads = songs.filter((s) => !isDemo(s))
  const recording = recordingOf(song, uploads, recordings)
  const [changing, setChanging] = useState(false)
  const [plain, setPlain] = useState(false)
  const [bar, setBar] = useState(-1)
  const up = ('up' in song && song.up) || 0
  const [easy, setEasy] = useState(false)
  const exercise = useMemo(() => (up && !easy && song.exercise.kind === 'strum' ? { ...song.exercise, chords: higher(song.exercise.chords, up) } : song.exercise), [song, up, easy])
  function choose(id: string) {
    saveRecording(song.id, id)
    setChanging(false)
    setPlain(false)
  }
  const { status, stage, error } = recording?.job ?? {}
  const ready = recording && status === 'completed'
  return (
    <>
      {ready && (
        <div role="group" aria-label="What to play with" className="flex flex-wrap gap-2">
          <button className="button h-12 gap-2 px-6 text-base" aria-pressed={!plain} onClick={() => setPlain(false)}><Icon name="songs" className="size-5" />The real song</button>
          <button className="button h-12 gap-2 px-6 text-base" aria-pressed={plain} onClick={() => setPlain(true)}><Icon name="strum" className="size-5" />Chord practice</button>
        </div>
      )}
      {!(ready && plain) && (
        <section aria-label="The recording" className="panel space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <div className="max-w-prose">
              <h3 className="text-xl font-bold">{recording ? `Playing with “${recording.title}”` : 'Play it with the real song'}</h3>
              <p className="text-muted">
                {!recording ? 'Film songs belong to their makers, so UkeSync cannot come with their music. Add your own recording once. UkeSync finds its chords, writes the tune as tab, and plays the real song with you.'
                  : ready ? 'The chords and the tune below come from your own recording. Strum the chords, or pick the tune the singer sings.'
                  : status === 'failed' ? `UkeSync could not use this recording. ${error ?? ''}` : `UkeSync is listening to it. This takes a few minutes. Now: ${stage}…`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {recording && <button className="button h-12 px-6 text-base" aria-expanded={changing} onClick={() => setChanging(!changing)}>Use another recording</button>}
              <a className="button h-12 gap-2 px-6 text-base" target="_blank" rel="noreferrer" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${song.title} ${film} song`)}`}>
                <Icon name="search" className="size-5" />Hear it on YouTube
              </a>
            </div>
          </div>
          {(!recording || changing) && (
            <>
              {uploads.length > 0 && (
                <label className="flex flex-wrap items-center gap-x-3 gap-y-2 font-semibold">
                  Already added it? Choose it here
                  <select className="h-11 max-w-full rounded-full border border-line bg-stage px-4 font-normal" value={recording?.id ?? ''} onChange={(e) => e.target.value && choose(e.target.value)}>
                    {!recording && <option value="">Your songs…</option>}
                    {uploads.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
                  </select>
                </label>
              )}
              <AddSong used={uploads.length} onAdded={(added) => { onAdded(added); choose(added.id) }} />
            </>
          )}
        </section>
      )}
      {ready && !plain ? <LessonView key={recording.id} songId={recording.id} chords={chords} onSongChange={onSongChange} onAdd={() => setChanging(true)} marked /> : (
        <>
          {up > 0 && (
            <div role="group" aria-label="Key" className="flex flex-wrap gap-2">
              <button className="button h-12 px-6 text-base" aria-pressed={!easy} onClick={() => { setEasy(false); setBar(-1) }}>The song’s key</button>
              <button className="button h-12 px-6 text-base" aria-pressed={easy} onClick={() => { setEasy(true); setBar(-1) }}>Easy chords</button>
            </div>
          )}
          <p className="text-muted">
            Chord practice only: the chords and speed of the song, with a simple beat. It does not have the song’s own tune.
            {!easy ? ' These chords are in the key of the recording.' : up <= 7 ? ` To sound like the recording with these chords, put a capo on fret ${up}.` : ' These are not in the key of the recording.'}
          </p>
          <Practice key={String(easy)} exercise={exercise} chords={chords} patterns={patterns} onPlayed={onPlayed} onBar={setBar} />
          <SongWords id={song.id} title={song.title} bar={bar} />
        </>
      )}
    </>
  )
}
