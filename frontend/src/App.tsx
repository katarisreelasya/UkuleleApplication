import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { api } from './api'
import { ChordLibrary } from './components/ChordLibrary'
import { Icon } from './components/Icon'
import { Mascot } from './components/Mascot'
import { LessonView } from './components/LessonView'
import { SongList } from './components/SongList'
import { SoundHole } from './components/SoundHole'
import { Home } from './home/Home'
import { Learn } from './learn/Learn'
import { FAVOURITES_DRILL } from './practice/exercises'
import { PracticePage } from './practice/PracticePage'
import { Profile } from './rewards/Profile'
import { RewardBar, RewardMessage } from './rewards/RewardBar'
import { RewardsPage } from './rewards/RewardsPage'
import { FINISHES } from './rewards/shop'
import { syncRewards, useRewards } from './rewards/store'
import { setLeftHanded, usePlayer } from './store'
import { Tuner } from './tuner/Tuner'
import type { Chord, PickingPattern, Song } from './types'

const VIEWS = [
  { id: 'home', name: 'Home' },
  { id: 'tuner', name: 'Tuner' },
  { id: 'learn', name: 'Learn' },
  { id: 'practice', name: 'Practice' },
  { id: 'songs', name: 'Songs' },
  { id: 'chords', name: 'Chords' },
] as const

// Profile opens from the header, and Rewards from there and from Home, so the menu stays short enough for a phone
type View = (typeof VIEWS)[number]['id'] | 'rewards' | 'profile'

/** The page, and the lesson or chord open on it, are kept in the address: #learn/add-f. So Back and reload work. */
function readAddress(): { view: View; open?: string } {
  const [page, item] = location.hash.slice(1).split('/')
  let open: string | undefined
  try {
    open = item && decodeURIComponent(item)
  } catch {
    // A mistyped address: open the page without the item
  }
  return { view: page === 'rewards' || page === 'profile' ? page : (VIEWS.find((v) => v.id === page)?.id ?? 'home'), open }
}

const LIST_KEY = 'ukesync-song-list'

const isWorking = (song: Song) => song.job.status === 'queued' || song.job.status === 'running'

export function App() {
  const [connected, setConnected] = useState<boolean | null>(null)
  const [songs, setSongs] = useState<Song[]>([])
  const [chords, setChords] = useState<Chord[]>([])
  const [patterns, setPatterns] = useState<PickingPattern[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [{ view, open }, setAddress] = useState(readAddress)
  const leftHanded = usePlayer((s) => s.leftHanded)
  const finish = useRewards((s) => s.rewards.using.finish)
  const wide = useWide()
  const [listOpen, setListOpen] = useState(() => localStorage.getItem(LIST_KEY) !== 'closed' && matchMedia('(min-width: 64rem)').matches)

  useEffect(() => {
    const follow = () => {
      setAddress(readAddress())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', follow)
    return () => window.removeEventListener('hashchange', follow)
  }, [])

  function go(to: View, item?: string) {
    location.hash = item ? `${to}/${encodeURIComponent(item)}` : to
  }

  function showList(open: boolean) {
    setListOpen(open)
    if (wide) localStorage.setItem(LIST_KEY, open ? 'open' : 'closed')
  }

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
          void syncRewards()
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

  const menu = (
    <button className="button h-11 shrink-0 gap-2" aria-expanded={listOpen} aria-controls="song-list" onClick={() => showList(!listOpen)}>
      <Icon name="list" className="size-5" />Songs
    </button>
  )

  const links = (
    <>
      {VIEWS.map((v) => (
        <button
          key={v.id} aria-current={view === v.id ? 'page' : undefined} onClick={() => go(v.id)}
          className={`relative flex min-h-11 cursor-pointer items-center gap-1.5 rounded-2xl px-2.5 font-semibold xl:gap-2 xl:px-4 max-[72rem]:flex-1 max-[72rem]:flex-col max-[72rem]:gap-0.5 max-[72rem]:px-1 max-[72rem]:py-2 max-[72rem]:text-xs ${
            view === v.id ? 'text-white' : 'hover:bg-brand-soft'
          }`}
        >
          {view === v.id && (
            <motion.span layoutId="tab" className="absolute inset-0 rounded-2xl bg-brand" transition={{ duration: 0.2 }} />
          )}
          <Icon name={v.id} className="relative size-5 max-[72rem]:size-6" />
          <span className="relative">{v.name}</span>
        </button>
      ))}
    </>
  )

  return (
    <div className="flex min-h-dvh flex-col max-[72rem]:pb-20" style={FINISHES[finish]}>
      <header className="sticky top-0 z-20 border-b border-line bg-panel/95 backdrop-blur">
        <div className="relative mx-auto flex h-18 max-w-7xl items-center gap-2 px-4 sm:gap-4 sm:px-6 xl:gap-6">
          <h1 className="shrink-0">
            <button className="flex cursor-pointer items-center gap-1.5 text-xl font-bold sm:gap-2 sm:text-2xl" onClick={() => go('home')}>
              <Mascot className="size-11 sm:size-14" />
              <span className="max-[359px]:sr-only">UkeSync</span>
            </button>
          </h1>
          {wide && <nav aria-label="Main" className="flex gap-1">{links}</nav>}
          <RewardBar
            current={view === 'profile'} onStreak={() => go('profile', 'streak')} onCoins={() => go('rewards')} onProfile={() => go('profile')}
          />
        </div>
      </header>
      {!wide && (
        <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 flex gap-1 border-t border-line bg-panel p-2">{links}</nav>
      )}
      <RewardMessage />

      <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {connected === false && (
          <p role="alert" className="mb-4 rounded-2xl bg-alert px-4 py-2 text-white">
            Songs and chords are not loading because the UkeSync server is not answering. Trying again…
          </p>
        )}
        {view === 'home' && (
          <Home
            songs={songs} chords={chords} onTune={() => go('tuner')} onRewards={() => go('rewards')} onPractice={(id) => go('practice', id)} onLesson={(id) => go('learn', id)}
            onChord={(name) => go('chords', name)}
            onSong={(id) => {
              if (id) setSelected(id)
              go('songs')
            }}
          />
        )}
        {view === 'learn' && <Learn key={open} chords={chords} patterns={patterns} start={open} onUpload={() => go('songs')} />}
        {view === 'practice' && (
          <PracticePage chords={chords} patterns={patterns} open={open} onOpen={(id) => go('practice', id)} />
        )}
        {view === 'profile' && <Profile start={open} onRewards={() => go('rewards')} onSongs={() => go('songs')} />}
        {view === 'rewards' && <RewardsPage />}
        {view === 'tuner' && <Tuner />}
        {view === 'chords' && <ChordLibrary key={open} chords={chords} start={open} onPractise={() => go('practice', FAVOURITES_DRILL)} />}
        {view === 'songs' && (
          <div className={`grid grid-cols-[minmax(0,1fr)] gap-6 ${listOpen ? 'lg:grid-cols-[17rem_minmax(0,1fr)]' : ''}`}>
            <SongList
              songs={songs} selected={selected} open={listOpen} onClose={() => showList(false)} onChange={setSongs}
              onSelect={(id) => {
                setSelected(id)
                if (!wide) setListOpen(false)
              }}
            />
            <main>
              {!song ? (
                <Notice mascot menu={menu} title="Add a song to make your first lesson">
                  UkeSync finds the chords and the notes, then shows you how to play them in time
                  with your recording. Press Songs to add one.
                </Notice>
              ) : song.job.status === 'completed' ? (
                <LessonView
                  key={song.id} songId={song.id} chords={chords} menu={menu}
                  onSongChange={(changed) => setSongs((all) => all.map((s) => (s.id === changed.id ? changed : s)))}
                />
              ) : song.job.status === 'failed' ? (
                <Notice label="Oops" menu={menu} title={song.title}>{song.job.error}</Notice>
              ) : (
                <Notice label="♪" menu={menu} title={song.title} busy>
                  {song.job.status === 'queued' ? 'Waiting for the analysis worker' : `Now ${song.job.stage}`}…
                </Notice>
              )}
            </main>
          </div>
        )}
      </div>

      <footer className="mt-6 border-t border-line bg-panel">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 px-4 py-4 text-sm text-muted sm:px-6">
          <p>UkeSync. Your songs and progress stay on this computer.</p>
          <label className="flex min-h-10 cursor-pointer items-center gap-2 font-semibold text-ink">
            <input
              type="checkbox" checked={leftHanded} className="size-4 accent-brand"
              onChange={(e) => setLeftHanded(e.target.checked)}
            />
            Left-handed view
          </label>
        </div>
      </footer>
    </div>
  )
}

/** True when there is room for the menu in the header. Phones get it at the bottom, within reach. */
function useWide() {
  const [wide, setWide] = useState(() => matchMedia('(min-width: 72rem)').matches)
  useEffect(() => {
    const query = matchMedia('(min-width: 72rem)')
    const update = () => setWide(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return wide
}

interface NoticeProps {
  title: string
  /** Text for the sound hole, unless the mascot is shown instead */
  label?: string
  mascot?: boolean
  busy?: boolean
  menu?: React.ReactNode
  children: React.ReactNode
}

function Notice({ label = '', mascot, title, busy, menu, children }: NoticeProps) {
  return (
    <div className="stage grid items-center gap-6 p-6 sm:p-8 md:grid-cols-[13rem_minmax(0,1fr)]">
      <motion.div
        animate={busy ? { rotate: 360 } : { rotate: 0 }}
        transition={busy ? { duration: 9, repeat: Infinity, ease: 'linear' } : { duration: 0 }}
      >
        {mascot ? <Mascot className="mx-auto w-full max-w-52" />
          : <SoundHole label={label} progress={busy ? 0.25 : 0} beat={-1} chordKey={0} />}
      </motion.div>
      <div role="status">
        <h2 className="text-3xl font-bold">{title}</h2>
        <p className="mt-2 max-w-prose text-lg text-stage-muted">{children}</p>
      </div>
      {menu && <div>{menu}</div>}
    </div>
  )
}
