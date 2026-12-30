import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { LogOut } from './account/LogOut'
import { useAccount } from './account/store'
import { api } from './api'
import { Banner } from './components/Banner'
import { ChordLibrary } from './components/ChordLibrary'
import { Lotus } from './components/Festive'
import { Icon } from './components/Icon'
import { Mascot } from './components/Mascot'
import { LessonView } from './components/LessonView'
import { SongFinder } from './components/SongFinder'
import { SoundHole } from './components/SoundHole'
import { Switch } from './components/Switch'
import { Home } from './home/Home'
import { Learn } from './learn/Learn'
import { FAVOURITES_DRILL } from './practice/exercises'
import { builtInSong } from './practice/builtIn'
import { SongPage } from './practice/SongPage'
import { useCanPlay } from './premium/access'
import { PremiumGate } from './premium/parts'
import { PremiumPage } from './premium/PremiumPage'
import { loadPremium } from './premium/store'
import { PracticePage } from './practice/PracticePage'
import { Profile } from './rewards/Profile'
import { countActiveTime } from './rewards/activeTime'
import { Counters, RewardBar, RewardMessage } from './rewards/RewardBar'
import { RewardsPage } from './rewards/RewardsPage'
import { FINISHES } from './rewards/shop'
import { rename, syncRewards, useRewards } from './rewards/store'
import { setLeftHanded, usePlayer } from './store'
import { Tuner } from './tuner/Tuner'
import { useMinWidth } from './useWide'
import type { Chord, PickingPattern, Song } from './types'

const VIEWS = [
  { id: 'home', name: 'Home' },
  { id: 'tuner', name: 'Tuner' },
  { id: 'chords', name: 'Chords' },
  { id: 'learn', name: 'Learn' },
  { id: 'practice', name: 'Practice' },
  { id: 'songs', name: 'Songs' },
] as const

// Profile opens from the header, and Rewards from there and from Home, so the menu stays short enough for a phone
type View = (typeof VIEWS)[number]['id'] | 'rewards' | 'profile' | 'premium'

/** The page, and the lesson or chord open on it, are kept in the address: #learn/add-f. So Back and reload work. */
function readAddress(): { view: View; open?: string } {
  const [page, item] = location.hash.slice(1).split('/')
  let open: string | undefined
  try {
    open = item && decodeURIComponent(item)
  } catch {
    // A mistyped address: open the page without the item
  }
  return { view: page === 'rewards' || page === 'profile' || page === 'premium' ? page : (VIEWS.find((v) => v.id === page)?.id ?? 'home'), open }
}

const isWorking = (song: Song) => song.job.status === 'queued' || song.job.status === 'running'

export function App() {
  const [connected, setConnected] = useState<boolean | null>(null)
  const [songs, setSongs] = useState<Song[]>([])
  const [chords, setChords] = useState<Chord[]>([])
  const [patterns, setPatterns] = useState<PickingPattern[]>([])
  const [{ view, open }, setAddress] = useState(readAddress)
  const leftHanded = usePlayer((s) => s.leftHanded)
  const finish = useRewards((s) => s.rewards.using.finish)
  // A phone has a bar at the bottom instead of the side menu, and a header on Home
  const side = useMinWidth(30)
  const [visit, setVisit] = useState(0)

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

  /** From a menu, Songs starts afresh with every song listed */
  function openPage(to: View) {
    if (to === 'songs') setVisit((n) => n + 1)
    go(to)
  }

  useEffect(countActiveTime, [])

  // Keep trying until the API answers, then load everything once.
  useEffect(() => {
    if (connected) return
    const connect = () =>
      Promise.all([api.health(), api.songs(), api.chords(), api.picking()]).then(
        ([, loadedSongs, loadedChords, loadedPatterns]) => {
          setSongs(loadedSongs)
          setChords(loadedChords)
          setPatterns(loadedPatterns)
          setConnected(true)
          void syncRewards().then(() => {
            const { user } = useAccount.getState()
            if (user && !useRewards.getState().rewards.name) rename(user.name)
          })
          void loadPremium()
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
        // A finished song now has a level too
        if (jobs.some((j) => j.status === 'completed')) setSongs(await api.songs())
      } catch {
        setConnected(false)
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [working])

  const song = songs.find((s) => view === 'songs' && s.id === open)
  const canPlay = useCanPlay()
  const builtIn = view === 'songs' && !song ? builtInSong(open) : undefined

  const changeSong = (changed: Song) => setSongs((all) => all.map((s) => (s.id === changed.id ? changed : s)))

  const links = (
    <>
      {VIEWS.map((v) => (
        <button
          key={v.id} aria-current={view === v.id ? 'page' : undefined} onClick={() => openPage(v.id)}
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
    <div className={`flex min-h-dvh flex-col ${side ? '' : 'pb-20'}`} style={FINISHES[finish]}>
      {view === 'home' && !side && (
      <header className="daylight sticky top-0 z-20 border-b border-line bg-panel">
        <div className="relative flex h-18 items-center gap-2 px-4 sm:gap-4 sm:px-6 xl:gap-6">
          <h1 className="shrink-0">
            <button className="flex cursor-pointer items-center gap-1.5 text-xl font-bold sm:gap-2 sm:text-2xl" onClick={() => go('home')}>
              <Mascot className="size-11 sm:size-14" />
              <span className="max-[359px]:sr-only">UkeSync</span>
            </button>
          </h1>
          <RewardBar
            onStreak={() => go('profile', 'streak')} onCoins={() => go('rewards')} onProfile={() => go('profile')}
          />
        </div>
      </header>
      )}
      {!side && (
        <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 flex gap-1 border-t border-line bg-panel p-2">{links}</nav>
      )}
      <RewardMessage />

      <div className="flex flex-1">
      {side && <SideMenu view={view} onGo={openPage} onStreak={() => go('profile', 'streak')} />}
      <div className="flex min-w-0 flex-1 flex-col">
      <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6">
        {connected === false && (
          <p role="alert" className="mb-4 rounded-2xl bg-alert px-4 py-2 text-white">
            Songs and chords are not loading because the UkeSync server is not answering. Trying again…
          </p>
        )}
        {view === 'home' && (
          <Home
            songs={songs} chords={chords} onTune={() => go('tuner')} onRewards={() => go('rewards')} onProfile={() => go('profile')} onPractice={(id) => go('practice', id)} onLesson={(id) => go('learn', id)}
            onChord={(name) => go('chords', name)}
            onSong={(id) => go('songs', id)}
          />
        )}
        {view === 'learn' && <Learn key={open} chords={chords} patterns={patterns} start={open} onOpen={(id) => go('learn', id)} onUpload={() => go('songs')} onTune={() => go('tuner')} onChords={() => go('chords')} />}
        {view === 'practice' && (
          <PracticePage chords={chords} patterns={patterns} open={open} onOpen={(id) => go('practice', id)}
            songs={songs} onAdded={(song) => setSongs((all) => [song, ...all])} onSongChange={changeSong}
          />
        )}
        {view === 'profile' && <Profile start={open} onRewards={() => go('rewards')} onSongs={() => go('songs')} />}
        {view === 'premium' && <PremiumPage />}
        {view === 'rewards' && <RewardsPage />}
        {view === 'tuner' && <Tuner />}
        {view === 'chords' && <ChordLibrary key={open} chords={chords} start={open} onPractise={() => go('practice', FAVOURITES_DRILL)} />}
        {view === 'songs' && (
          <>
            <Banner icon="songs" title="Songs">Play along with your favorite songs <Icon name="heart" className="ml-1.5 inline size-5.5 align-[-0.2em] text-accent" /></Banner>
            <SongFinder
              key={visit} songs={songs} listing={!song && !builtIn} onChange={setSongs}
              onList={() => go('songs')} onSong={(id) => go('songs', id)}
            />
            {builtIn && !canPlay(builtIn.id) && <PremiumGate title={builtIn.title} back="All songs" onBack={() => go('songs')} />}
            {builtIn && canPlay(builtIn.id) && (
              <SongPage key={builtIn.id} song={builtIn} chords={chords} patterns={patterns} songs={songs} onBack={() => go('songs')}
                onAdded={(added) => setSongs((all) => [added, ...all])} onSongChange={changeSong}
              />
            )}
            {song && <main>
              {song.job.status === 'completed' ? (
                <LessonView
                  key={song.id} songId={song.id} chords={chords}
                  onAdd={() => go('songs')}
                  onSongChange={changeSong}
                />
              ) : song.job.status === 'failed' ? (
                <Notice label="Oops" title={song.title}>{song.job.error}</Notice>
              ) : (
                <Notice label="♪" title={song.title} busy>
                  {song.job.status === 'queued' ? 'Waiting for the analysis worker' : `Now ${song.job.stage}`}…
                </Notice>
              )}
            </main>}
          </>
        )}
      </div>

      <footer className="mt-6 border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 px-4 py-4 text-sm text-muted sm:px-6">
          <p>UkeSync. Your songs and progress stay on this computer.</p>
          <Switch name="Left-handed view" on={leftHanded} onChange={setLeftHanded} />
        </div>
      </footer>
      </div>
      </div>
    </div>
  )
}

interface SideProps {
  view: View
  onGo: (to: View) => void
  onStreak: () => void
}

/** The menu down the side of every page: slim with small labels, or wide where there is room */
function SideMenu({ view, onGo, onStreak }: SideProps) {
  const item = 'flex w-full cursor-pointer items-center rounded-2xl font-medium max-[72rem]:min-h-14 max-[72rem]:flex-col max-[72rem]:justify-center max-[72rem]:gap-0.5 max-[72rem]:text-xs min-[72rem]:min-h-12 min-[72rem]:gap-3.5 min-[72rem]:px-3.5 max-[72rem]:[@media(max-height:52rem)]:min-h-12 min-[72rem]:[@media(max-height:52rem)]:min-h-10'
  const look = (on: boolean) => (on ? 'bg-linear-to-r from-[#8a1548] to-[#b8175f] text-white shadow-[inset_0_0_0_1px_#ffb84d]' : 'hover:bg-brand-soft')
  return (
    <nav
      aria-label="Main"
      className="sticky top-0 flex h-dvh w-20 shrink-0 flex-col justify-between gap-1 overflow-y-auto side border-r border-line [scrollbar-width:none] min-[72rem]:w-40"
    >
      <div className="p-2 pt-4 min-[72rem]:p-3 min-[72rem]:pt-5">
        <h1>
          <button className="mb-6 flex w-full cursor-pointer flex-col items-center justify-center gap-1 text-xl font-bold [@media(max-height:52rem)]:mb-1 [@media(max-height:52rem)]:flex-row" aria-label="UkeSync home" onClick={() => onGo('home')}>
            <Mascot className="size-11 shrink-0 min-[72rem]:[@media(min-height:52rem)]:size-20" /><span className="max-[72rem]:hidden">UkeSync</span>
          </button>
        </h1>
        <ul className="space-y-1.5 [@media(max-height:52rem)]:space-y-0.5">
          {VIEWS.map((v) => (
            <li key={v.id} className="relative">
              {view === v.id && <span aria-hidden className="absolute inset-y-0 -left-2 w-1 rounded-r bg-accent min-[72rem]:-left-3" />}
              <button aria-current={view === v.id ? 'page' : undefined} onClick={() => onGo(v.id)} className={`${item} ${look(view === v.id)}`}>
                <Icon name={v.id} className="size-6" />{v.name}
              </button>
            </li>
          ))}
          <li className="space-y-2 border-t border-line pt-3 [@media(max-height:52rem)]:space-y-1 [@media(max-height:52rem)]:pt-1">
            <button aria-current={view === 'profile' ? 'page' : undefined} onClick={() => onGo('profile')} className={`${item} ${look(view === 'profile')}`}>
              <Mascot className="size-7" />Profile
            </button>
            <button aria-current={view === 'premium' ? 'page' : undefined} onClick={() => onGo('premium')} className={`${item} ${look(view === 'premium')}`}>
              <Icon name="gem" className="size-6 text-accent" />Premium
            </button>
            <LogOut className={`${item} ${look(false)}`} />
            <Counters stacked onStreak={onStreak} onCoins={() => onGo('rewards')} />
          </li>
        </ul>
      </div>
      <div aria-hidden className="shrink-0 bg-linear-to-t from-brand/45 to-transparent text-center text-accent">
        <p className="script -rotate-6 text-xs leading-relaxed min-[72rem]:text-lg">Strum.<br />Learn.<br />Play Better.</p>
        <Lotus className="mx-auto mt-3 w-12 min-[72rem]:w-20" />
        <svg viewBox="0 0 160 70" className="-mt-1 block w-full">
          <linearGradient id="side-wave" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--color-accent)" /><stop offset="1" stopColor="var(--color-brand)" />
          </linearGradient>
          <path d="M0 14C34 14 46 44 82 44S130 14 160 14V70H0Z" fill="url(#side-wave)" opacity={0.8} />
        </svg>
      </div>
    </nav>
  )
}

interface NoticeProps {
  title: string
  /** Text for the sound hole */
  label?: string
  busy?: boolean
  children: React.ReactNode
}

function Notice({ label = '', title, busy, children }: NoticeProps) {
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
        <div className="mt-2 max-w-prose text-lg text-stage-muted">{children}</div>
      </div>
    </div>
  )
}
