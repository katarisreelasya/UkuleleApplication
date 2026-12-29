import { useEffect, useMemo, useState } from 'react'
import { AddSong } from '../components/AddSong'
import { Icon } from '../components/Icon'
import { LessonView } from '../components/LessonView'
import { isDemo } from '../components/songSearch'
import { SongWords } from '../components/SongWords'
import { Practice } from '../learn/Practice'
import { addPlayTime } from '../rewards/store'
import { usePlayer } from '../store'
import type { Chord, PickingPattern, Song } from '../types'
import { recordingOf, saveRecording, useWords } from '../words'
import { jamTune } from './jamTune'
import type { Drill } from './exercises'
import type { IndianSong } from './indianSongs'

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
      <div className="panel p-5">
        <h2 className="text-2xl font-bold sm:text-3xl">{song.title}</h2>
        <p className="max-w-prose text-muted">{song.about}</p>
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

/** Every song can be picked note by note. Those that are chords to strum offer both. */
export function SongPlay({ song, chords, patterns, onPlayed, ...uploads }: PlayProps) {
  const [way, setWay] = useState<(typeof WAYS)[number]['id']>('strum')
  const [bar, setBar] = useState(-1)
  const film = 'from' in song ? song.from : undefined
  const written = song.exercise.kind === 'tune'
  const own = useMemo(() => (written || film ? undefined : jamTune(song.exercise, chords)), [written, film, song, chords])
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
      {way === 'tune' && film !== undefined ? <RealTune song={song} film={film} chords={chords} {...uploads} /> : (
        <>
          {way === 'tune' && <p className="text-muted">A simple tune made for this song. Hold the chord, and every note is already under your fingers.</p>}
          <Practice key={way} exercise={exercise} chords={chords} patterns={patterns} onPlayed={onPlayed} onBar={setBar} />
          <SongWords id={song.id} title={song.title} bar={bar} />
        </>
      )}
    </>
  )
}

/** UkeSync has only the chords of a film song. Its tune is written down from the player's own recording, and played along with it. */
function RealTune({ song, film, chords, songs, onAdded, onSongChange }: { song: Drill | IndianSong; film: string; chords: Chord[] } & Uploads) {
  const recordings = useWords((s) => s.recordings)
  const uploads = songs.filter((s) => !isDemo(s))
  const recording = recordingOf(song, uploads, recordings)
  const [changing, setChanging] = useState(false)
  useEffect(() => usePlayer.setState({ mode: 'tune' }), [recording?.id])
  function choose(id: string) {
    saveRecording(song.id, id)
    setChanging(false)
  }
  const { status, stage, error } = recording?.job ?? {}
  return (
    <>
      <section aria-label="The recording" className="panel space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div className="max-w-prose">
            <h3 className="text-xl font-bold">{recording ? `The tune from “${recording.title}”` : 'Add the song to pick its tune'}</h3>
            <p className="text-muted">
              {!recording ? 'Film tunes belong to their makers, so UkeSync cannot come with them. Add your own recording once: UkeSync listens to it, writes the tune as tab, and plays the real song with you.'
                : status === 'completed' ? 'Written down from your own recording. Press play and follow the tab.'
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
            <AddSong used={uploads.length} onAdded={(added) => { onAdded(added); choose(added.id) }} />
            {uploads.length > 0 && (
              <label className="flex flex-wrap items-center gap-x-3 gap-y-2">
                Or use one you have added
                <select className="h-11 max-w-full rounded-full border border-line bg-stage px-4" value={recording?.id ?? ''} onChange={(e) => e.target.value && choose(e.target.value)}>
                  {!recording && <option value="">Choose…</option>}
                  {uploads.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
                </select>
              </label>
            )}
          </>
        )}
      </section>
      {recording && status === 'completed' && <LessonView key={recording.id} songId={recording.id} chords={chords} onSongChange={onSongChange} onAdd={() => setChanging(true)} />}
    </>
  )
}
