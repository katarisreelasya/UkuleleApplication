import { useMemo, useState } from 'react'
import { AddSong } from '../components/AddSong'
import { Icon } from '../components/Icon'
import { isDemo } from '../components/songSearch'
import { SongWords } from '../components/SongWords'
import { COURSE_LESSONS, COURSE_SONGS } from '../learn/course'
import { Practice } from '../learn/Practice'
import { addPlayTime } from '../rewards/store'
import { usePlayer } from '../store'
import type { Chord, PickingPattern, Song } from '../types'
import { recordingOf, saveRecording, useWords } from '../words'
import { BASIC_SONGS } from './basicSongs'
import type { Drill } from './exercises'
import { INDIAN_SONGS, type IndianSong } from './indianSongs'

/** A song that comes with UkeSync: an Indian one, a basic one, or the practice song of a module */
export function builtInSong(id: string | undefined): Drill | IndianSong | undefined {
  const known = [...INDIAN_SONGS, ...BASIC_SONGS].find((s) => s.id === id)
  if (known) return known
  const entry = COURSE_SONGS.find((s) => s.id === id)
  const task = COURSE_LESSONS.find((l) => l.id === id)?.tasks.find((t) => t.kind === 'drill' && t.song)
  if (entry && task?.kind === 'drill') return { id: entry.id, title: entry.title, skill: 'strumming', about: `${entry.about}. ${task.about}`, exercise: task.exercise }
}

interface Uploads {
  songs: Song[]
  onAdded: (song: Song) => void
  /** Opens an uploaded song */
  onSong: (id: string) => void
}

/** The song's own page in the Songs tab */
export function SongPage({ song, chords, patterns, onBack, ...uploads }: { song: Drill | IndianSong; chords: Chord[]; patterns: PickingPattern[]; onBack: () => void } & Uploads) {
  const [bar, setBar] = useState(-1)
  const exercise = useMemo(() => song.exercise, [song])
  return (
    <main className="space-y-4">
      <button className="button gap-1.5" onClick={onBack}><Icon name="back" className="size-5" />All songs</button>
      <div className="panel p-5">
        <h2 className="text-2xl font-bold sm:text-3xl">{song.title}</h2>
        <p className="max-w-prose text-muted">{song.about}</p>
      </div>
      <RealSong song={song} {...uploads} />
      <Practice exercise={exercise} chords={chords} patterns={patterns} onPlayed={(s) => addPlayTime(s, true)} onBar={setBar} />
      <SongWords id={song.id} title={song.title} bar={bar} />
    </main>
  )
}

/** UkeSync has only the chords of a film song. Its tune and its singer come from the player's own recording. */
export function RealSong({ song, songs, onAdded, onSong }: { song: Drill | IndianSong } & Uploads) {
  const recordings = useWords((s) => s.recordings)
  if (!('from' in song) || song.skill === 'tune') return null
  const uploads = songs.filter((s) => !isDemo(s))
  const recording = recordingOf(song, uploads, recordings)
  function open(id: string) {
    usePlayer.setState({ mode: 'tune' })
    onSong(id)
  }
  return (
    <section aria-label="The real song" className="panel space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="max-w-prose">
          <h3 className="text-xl font-bold">Play with the real song</h3>
          <p className="text-muted">
            {recording ? `Your recording “${recording.title}” plays the real music, with its tune and chords as tab.`
              : 'Below are only the chords, for you to sing over, so it will not sound like the film. Add your own recording to play along with the real music and get its tune as tab.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {recording && <button className="button button-primary h-12 gap-2 px-7 text-base" onClick={() => open(recording.id)}><Icon name="play" className="size-5 fill-current" />Play the real song</button>}
          <a className="button h-12 gap-2 px-6 text-base" target="_blank" rel="noreferrer" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${song.title} ${song.from} song`)}`}>
            <Icon name="search" className="size-5" />Find it on YouTube
          </a>
        </div>
      </div>
      {!recording && <AddSong used={uploads.length} onAdded={(added) => { saveRecording(song.id, added.id); onAdded(added); open(added.id) }} />}
      {uploads.length > 0 && (
        <label className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {recording ? 'Use another recording' : 'Or use one you have added'}
          <select className="h-11 max-w-full rounded-full border border-line bg-stage px-4" value={recording?.id ?? ''} onChange={(e) => e.target.value && saveRecording(song.id, e.target.value)}>
            {!recording && <option value="">Choose…</option>}
            {uploads.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
          </select>
        </label>
      )}
    </section>
  )
}
