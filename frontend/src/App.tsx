import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { api } from './api'
import { ChordLibrary } from './components/ChordLibrary'
import { HeaderStrings } from './components/HeaderStrings'
import { LessonView } from './components/LessonView'
import { SongList } from './components/SongList'
import { SoundHole } from './components/SoundHole'
import { Learn } from './learn/Learn'
import { setLeftHanded, usePlayer } from './store'
import type { Chord, PickingPattern, Song } from './types'

const VIEWS = [
  { id: 'songs', name: 'Songs' },
  { id: 'learn', name: 'Learn' },
  { id: 'chords', name: 'Chords' },
] as const

const isWorking = (song: Song) => song.job.status === 'queued' || song.job.status === 'running'

export function App() {
  const [connected, setConnected] = useState<boolean | null>(null)
  const [songs, setSongs] = useState<Song[]>([])
  const [chords, setChords] = useState<Chord[]>([])
  const [patterns, setPatterns] = useState<PickingPattern[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [view, setView] = useState<(typeof VIEWS)[number]['id']>('songs')
  const leftHanded = usePlayer((s) => s.leftHanded)

  // Keep trying until the API answers, then load everything once.
  useEffect(() => {
    if (connected) return
    const connect = () =>
      Promise.all([api.health(), api.songs(), api.chords(), api.picking()]).then(
        ([, loadedSongs, loadedChords, loadedPatterns]) => {
          setSongs(loadedSongs)
          setChords(loadedChords)
          setPatterns(loadedPatterns)
          setSelected((id) => id ?? loadedSongs[0]?.id ?? null)
          setConnected(true)
        },
        () => setConnected(false),
      )
    void connect()
    const timer = setInterval(connect, 2000)
    return () => clearInterval(timer)
  }, [connected])

  const working = songs.filter(isWorking).map((s) => s.job.id).join()
  useEffect(() => {
    if (!working) return
    const timer = setInterval(async () => {
      try {
        const jobs = await Promise.all(working.split(',').map(api.job))
        setSongs((all) => all.map((s) => ({ ...s, job: jobs.find((j) => j.id === s.job.id) ?? s.job })))
      } catch {
        setConnected(false)
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [working])

  const song = songs.find((s) => s.id === selected)

  return (
    <div className="pb-16">
      <header className="mb-6 bg-palm text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 pt-4 sm:px-6">
          <h1 className="text-2xl font-bold">UkeSync</h1>
          <nav aria-label="Main" className="flex gap-1">
            {VIEWS.map((v) => (
              <button
                key={v.id} aria-current={view === v.id ? 'page' : undefined} onClick={() => setView(v.id)}
                className={`relative min-h-10 cursor-pointer rounded-full px-4 font-semibold ${
                  view === v.id ? 'text-ink' : 'hover:bg-white/15'
                }`}
              >
                {view === v.id && (
                  <motion.span layoutId="tab" className="absolute inset-0 rounded-full bg-sun" transition={{ duration: 0.2 }} />
                )}
                <span className="relative">{v.name}</span>
              </button>
            ))}
          </nav>
          <label className="ml-auto flex min-h-10 cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox" checked={leftHanded} className="size-4 accent-sun"
              onChange={(e) => setLeftHanded(e.target.checked)}
            />
            Left-handed
          </label>
          <p role="status" className="flex items-center gap-2 text-sm">
            <span className={`size-2.5 rounded-full ${connected ? 'bg-sun' : 'border-2 border-white'}`} />
            {connected ? 'API connected' : connected === null ? 'Connecting…' : 'API not reachable, retrying'}
          </p>
        </div>
        <HeaderStrings />
      </header>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {view === 'learn' && <Learn chords={chords} patterns={patterns} onUpload={() => setView('songs')} />}
        {view === 'chords' && <ChordLibrary chords={chords} />}
        {view === 'songs' && (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
            <SongList songs={songs} selected={selected} onSelect={setSelected} onChange={setSongs} />
            <main>
              {!song ? (
                <Notice label="♪" title="Add a song to make your first lesson">
                  UkeSync finds the chords and the notes, then shows you how to strum or fingerpick them in time
                  with your recording. A clean recording of one instrument works best.
                </Notice>
              ) : song.job.status === 'completed' ? (
                <LessonView
                  key={song.id} songId={song.id} chords={chords} patterns={patterns}
                  onSongChange={(changed) => setSongs((all) => all.map((s) => (s.id === changed.id ? changed : s)))}
                />
              ) : song.job.status === 'failed' ? (
                <Notice label="Oops" title={song.title}>{song.job.error}</Notice>
              ) : (
                <Notice label="♪" title={song.title} busy>
                  {song.job.status === 'queued' ? 'Waiting for the analysis worker' : `Now ${song.job.stage}`}…
                </Notice>
              )}
            </main>
          </div>
        )}
      </div>
    </div>
  )
}

function Notice({ label, title, busy, children }: { label: string; title: string; busy?: boolean; children: React.ReactNode }) {
  return (
    <div className="stage grid items-center gap-6 p-6 sm:p-8 md:grid-cols-[13rem_minmax(0,1fr)]">
      <motion.div
        animate={busy ? { rotate: 360 } : { rotate: 0 }}
        transition={busy ? { duration: 9, repeat: Infinity, ease: 'linear' } : { duration: 0 }}
      >
        <SoundHole label={label} progress={busy ? 0.25 : 0} beat={-1} chordKey={0} />
      </motion.div>
      <div role="status">
        <h2 className="text-3xl font-bold">{title}</h2>
        <p className="mt-2 max-w-prose text-lg text-stage-muted">{children}</p>
      </div>
    </div>
  )
}
