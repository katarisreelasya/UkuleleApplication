import { useMemo, useRef, useState } from 'react'
import { Banner } from '../components/Banner'
import { AddSong } from '../components/AddSong'
import { DrillCard } from '../components/Card'
import { Icon } from '../components/Icon'
import { isDemo } from '../components/songSearch'
import { SongWords } from '../components/SongWords'
import { Listen } from '../learn/Listen'
import { Bars } from '../learn/MasterTest'
import { Practice } from '../learn/Practice'
import { currentStreak, dayOf, practisedToday, PRACTICE_COINS, SET_COINS } from '../rewards/rules'
import { addPlayTime, reward, useRewards } from '../rewards/store'
import { usePlayer } from '../store'
import type { Chord, PickingPattern, Song } from '../types'
import { AreaCards, DrillList, isList, listOf } from './Drills'
import { dailySet, DRILLS, favouritesDrill, GOAL, MIXES, SKILLS, type Drill } from './exercises'
import { INDIAN_SONGS, LANGUAGES, type IndianSong, type Language } from './indianSongs'
import { markDone, useMarks } from './marks'
import { TAB_DRILLS } from './tabs'
import { recordingOf, saveRecording, useWords } from '../words'

interface Props {
  chords: Chord[]
  patterns: PickingPattern[]
  /** The exercise or the list of exercises to show. Left out, it is the start of the page. */
  open?: string
  onOpen: (id?: string) => void
  songs: Song[]
  onAdded: (song: Song) => void
  /** Opens an uploaded song */
  onSong: (id: string) => void
}

export function PracticePage({ chords, patterns, open, onOpen, songs, onAdded, onSong }: Props) {
  const today = dayOf(new Date())
  const set = dailySet(today)
  const rewards = useRewards((s) => s.rewards)
  const done = practisedToday(rewards, today)
  const finished = set.filter((d) => done.includes(d.id)).length
  const next = set.find((d) => !done.includes(d.id))

  // Held on to, because a new exercise object would start the practice loop's steps again
  const favourites = useMemo(() => favouritesDrill(rewards.favourites), [rewards.favourites])
  const drill = [...(favourites ? [favourites] : []), ...DRILLS, ...MIXES, ...TAB_DRILLS, ...INDIAN_SONGS].find((d) => d.id === open)
  const inSet = set.some((d) => d.id === drill?.id)
  const indian = INDIAN_SONGS.find((s) => s.id === drill?.id)
  const [bar, setBar] = useState(-1)
  const drillDone = !!drill && done.includes(drill.id)
  const practised = useMarks((s) => s.done)

  // Seconds played of each exercise since this page was opened
  const played = useRef<Record<string, number>>({})
  const [, redraw] = useState(0)
  const seconds = Math.min(GOAL, played.current[drill?.id ?? ''] ?? 0)

  function addTime(more: number) {
    if (!drill) return
    const before = played.current[drill.id] ?? 0
    played.current[drill.id] = before + more
    redraw((n) => n + 1)
    if (before + more >= GOAL) markDone(drill.id)
    if (!inSet || drillDone) addPlayTime(more, false)
    else if (before + more >= GOAL) {
      reward({ kind: 'practice', id: drill.id, setSize: set.length, changes: drill.skill === 'changes' })
    }
  }

  if (open && isList(open)) return <DrillList id={open} chords={chords} favourites={favourites} onOpen={onOpen} />
  if (drill) {
    const list = listOf(drill)
    return (
      <main className="space-y-4">
        <button className="button gap-1.5" onClick={() => onOpen(indian ? undefined : list?.id)}><Icon name="back" className="size-5" />{(!indian && list?.name) || 'Practice'}</button>
        <div className="panel flex flex-wrap items-center justify-between gap-x-8 gap-y-3 p-5">
          <div className="max-w-prose">
            <h2 className="text-2xl font-bold whitespace-pre-wrap">{drill.title}</h2>
            <p className="text-muted">{drill.about ?? SKILLS[drill.skill].about}</p>
          </div>
          {inSet && drillDone ? (
            <div className="flex flex-wrap items-center gap-3">
              <p className="font-semibold">✓ Done today</p>
              {next && <button className="button button-primary h-12 px-6 text-base" onClick={() => onOpen(next.id)}>Next: {next.title}</button>}
            </div>
          ) : (
            <div className="w-52">
              <p className="mb-1 font-semibold tabular-nums">{!inSet && practised.includes(drill.id) ? '✓ Done' : `${Math.floor(seconds)} of ${GOAL} seconds played`}</p>
              <Bar part={!inSet && practised.includes(drill.id) ? 1 : seconds / GOAL} />
            </div>
          )}
        </div>
        <Player key={drill.id} drill={drill} chords={chords} patterns={patterns} checks={!indian} onPlayed={addTime} onBar={setBar} />
        {indian && <SongWords key={`words-${drill.id}`} id={drill.id} title={drill.title} bar={bar} />}
        {indian && indian.skill !== 'tune' && <FindTune key={`tune-${drill.id}`} practice={indian} songs={songs} onAdded={onAdded} onSong={onSong} />}
      </main>
    )
  }

  const streak = currentStreak(rewards, today)
  return (
    <main className="space-y-8">
      <Banner icon="practice" title="Practice">A few minutes every day beats an hour once a week</Banner>
      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">Today’s practice</h2>
            <p className="mt-1 text-lg text-muted">
              {next
                ? `Four exercises, one minute each. ${PRACTICE_COINS} coins apiece, and ${SET_COINS} more for all four.`
                : `All done for today${streak > 1 ? `, ${streak} days in a row` : ''}. A new set arrives tomorrow.`}
            </p>
          </div>
          <div className="w-52">
            <p className="mb-1 font-semibold">{finished} of {set.length} done</p>
            <Bar part={finished / set.length} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {set.map((d) => (
            <DrillCard key={d.id} drill={d} done={done.includes(d.id)} onClick={() => onOpen(d.id)} />
          ))}
        </div>
      </section>

      <AreaCards chords={chords} onOpen={onOpen} />
      <Songs onOpen={onOpen} />
    </main>
  )
}

interface PlayerProps {
  drill: Drill
  chords: Chord[]
  patterns: PickingPattern[]
  /** Whether it can be played for the microphone too */
  checks: boolean
  onPlayed: (seconds: number) => void
  onBar: (bar: number) => void
}

/** Play along with UkeSync first, then alone for the microphone */
function Player({ drill, chords, patterns, checks, onPlayed, onBar }: PlayerProps) {
  const [checking, setChecking] = useState(false)
  const [marks, setMarks] = useState<number>()
  const task = useMemo(() => ({ kind: 'listen' as const, id: drill.id, name: drill.title, about: '', exercise: drill.exercise, rounds: 1 }), [drill])
  const passed = (score: number) => { setMarks(score); if (score >= 0.7) markDone(drill.id) }
  return (
    <>
      {checks && (
        <div role="group" aria-label="How to practise" className="flex flex-wrap gap-2">
          <button className="button h-12 gap-2 px-6 text-base" aria-pressed={!checking} onClick={() => setChecking(false)}><Icon name="play" className="size-5 fill-current" />Play along</button>
          <button className="button h-12 gap-2 px-6 text-base" aria-pressed={checking} onClick={() => setChecking(true)}><Icon name="check" className="size-5" />Check my playing</button>
        </div>
      )}
      {!checking ? <Practice exercise={drill.exercise} chords={chords} patterns={patterns} onPlayed={onPlayed} onBar={onBar} />
        : drill.skill === 'changes' && 'chords' in drill.exercise ? (
          chords.length ? (
            <section aria-label="Check my playing" className="stage space-y-4 p-4 sm:p-6">
              {marks !== undefined && <p aria-live="polite" className="text-2xl font-bold">{Math.round(marks * 100)}% <span className="text-lg font-medium text-stage-muted">{marks >= 0.7 ? 'Well done, that counts!' : 'Get to 70% to finish it. Go back to Play along for a while.'}</span></p>}
              <Bars chords={chords} runs={[drill.exercise.chords]} counted={0} single onMarks={passed} />
            </section>
          ) : <p>Loading…</p>
        ) : <Listen task={task} chords={chords} patterns={patterns} onDone={() => markDone(drill.id)} />}
    </>
  )
}

/** The melody of a film song comes from the player's own recording of it */
function FindTune({ practice, songs, onAdded, onSong }: { practice: IndianSong; songs: Song[]; onAdded: (song: Song) => void; onSong: (id: string) => void }) {
  const recordings = useWords((s) => s.recordings)
  const uploads = songs.filter((s) => !isDemo(s))
  const recording = recordingOf(practice, uploads, recordings)
  function open(id: string) {
    usePlayer.setState({ mode: 'tune' })
    onSong(id)
  }
  return (
    <section aria-label="Pick the tune" className="panel space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="max-w-prose">
          <h3 className="text-xl font-bold">Pick the tune</h3>
          <p className="text-muted">
            {recording ? `From your recording “${recording.title}”, with its own chords too.` : `Add your recording of ${practice.title}. UkeSync listens to it, and writes down the chords and the tune it hears.`}
          </p>
        </div>
        {recording && <button className="button button-primary h-12 gap-2 px-7 text-base" onClick={() => open(recording.id)}><Icon name="songs" className="size-5" />Pick the tune</button>}
      </div>
      {!recording && <AddSong onAdded={(song) => { saveRecording(practice.id, song.id); onAdded(song); open(song.id) }} />}
      {uploads.length > 0 && (
        <label className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {recording ? 'Use another recording' : 'Or use one you have added'}
          <select className="h-11 max-w-full rounded-full border border-line bg-stage px-4" value={recording?.id ?? ''} onChange={(e) => e.target.value && saveRecording(practice.id, e.target.value)}>
            {!recording && <option value="">Choose…</option>}
            {uploads.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
          </select>
        </label>
      )}
    </section>
  )
}

/** The songs of one language at a time */
function Songs({ onOpen }: { onOpen: (id: string) => void }) {
  const [language, setLanguage] = useState<Language>('Telugu')
  return (
    <section aria-label="Songs">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h2 className="text-2xl font-bold sm:text-3xl">Songs</h2>
          <p className="mt-1 text-lg text-muted">Film songs to strum and traditional tunes to pick, with tabla.</p>
        </div>
        <div role="group" aria-label="Language" className="flex flex-wrap gap-2">
          {LANGUAGES.map((l) => <button key={l} className="button h-12 px-6 text-base" aria-pressed={l === language} onClick={() => setLanguage(l)}>{l}</button>)}
        </div>
      </div>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-3">
        {INDIAN_SONGS.filter((s) => s.language === language).map((s) => (
          <li key={s.id}>
            <button
              onClick={() => onOpen(s.id)}
              className="flex w-full cursor-pointer items-center gap-3.5 rounded-2xl border border-line bg-panel p-3 text-left hover:border-accent"
            >
              <span className="tile grid size-12 shrink-0 place-items-center rounded-xl"><Icon name={s.skill === 'tune' ? 'songs' : 'strum'} className="size-6" /></span>
              <span className="min-w-0">
                <span className="block truncate text-lg font-semibold">{s.title}</span>
                <span className="block truncate text-sm text-muted">{s.from}, {s.skill === 'tune' ? 'pick the tune' : 'strum the chords'}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Bar({ part }: { part: number }) {
  return (
    <div className="h-3 overflow-hidden rounded-full bg-line" aria-hidden>
      <div className="h-full rounded-full bg-mauve transition-[width] duration-300" style={{ width: `${part * 100}%` }} />
    </div>
  )
}
