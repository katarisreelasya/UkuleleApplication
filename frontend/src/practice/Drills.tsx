import { useState } from 'react'
import { DrillCard } from '../components/Card'
import { Icon, type IconName } from '../components/Icon'
import { MiniChord } from '../components/MiniChord'
import { ARROWS } from '../components/Patterns'
import { ChordCheck } from '../learn/ChordCheck'
import { useCanPlay } from '../premium/access'
import { FREE_FOCUS, FREE_MIXES } from '../premium/free'
import { openPremium, Tag } from '../premium/parts'
import { usePremium } from '../premium/store'
import { chordOf } from '../learn/steps'
import { usePlayer } from '../store'
import type { Chord } from '../types'
import { ChordQuiz } from './ChordQuiz'
import { DRILLS, FAVOURITES_DRILL, mixesOf, SWITCHES, type Drill } from './exercises'
import { markDone, useMarks } from './marks'
import { TAB_DRILLS, TABS, type TabGroup } from './tabs'

/** The kinds of practice, each at #practice/<id> */
export const AREAS = [
  { id: 'chord-focus', name: 'Chord practice', about: 'Focus on one chord, switch between two, or mix up the order.', icon: 'chords' },
  { id: 'strum-drills', name: 'Strumming practice', about: 'Strum drills, from the beat to the island strum.', icon: 'strum' },
  { id: 'tabs', name: 'Tabs practice', about: 'Workouts, scales, fingerpicking and tunes, note by note.', icon: 'pick' },
  { id: 'quiz', name: 'Chords quiz', about: 'Name a chord, place its fingers, or know it by ear.', icon: 'question' },
] as const satisfies { id: string; name: string; about: string; icon: IconName }[]

const CHORD_PAGES = [
  { id: 'chord-focus', name: 'Chord Focus', about: 'One chord at a time. Play it right four times for the microphone.' },
  { id: 'chord-switching', name: 'Chord Switching', about: 'Two chords, back and forth, with a bar for each.' },
  { id: 'chord-mix', name: 'Chord Mix', about: 'The same two chords in a different order each time, so you have to think ahead.' },
]
const FOCUS = ['C', 'Am', 'F', 'G', 'Em', 'Dm', 'A', 'D', 'Gm', 'C7', 'G7', 'A7', 'E7', 'E', 'Bm', 'A#']

/** Whether an address opens a list of exercises, and not one exercise */
export const isList = (id: string | undefined) => !!id && [...AREAS, ...CHORD_PAGES, ...TABS].some((p) => p.id === id)

/** The list an exercise came from. Songs have none, and go back to the start. */
export function listOf(drill: Drill): { id: string; name: string } | undefined {
  if (drill.id.startsWith('mix-')) return CHORD_PAGES[2]
  if (drill.skill === 'changes') return CHORD_PAGES[1]
  if (DRILLS.some((d) => d.id === drill.id) && drill.skill === 'strumming') return { id: 'strum-drills', name: 'Strum Drills' }
  return TABS.find((g) => g.drills.some((d) => d.id === drill.id))
}

const CARDS = 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3'

/** Shows what is inside: dots on four strings, like a line of tab */
function TabBand({ group }: { group: TabGroup }) {
  const { exercise } = group.drills[0]
  const strings = exercise.kind === 'tune' ? exercise.notes.flatMap((n) => (n ? [n[0]] : [])).filter((s, i, all) => s !== all[i - 1] || s !== all[i - 2]).slice(0, 7) : [0, 1, 2, 3, 2, 1, 0]
  return (
    <svg viewBox="0 0 300 70" preserveAspectRatio="xMidYMid slice" className="block h-24 w-full bg-linear-to-r from-brand to-mauve" aria-hidden>
      {[0, 1, 2, 3].map((s) => <path key={s} d={`M0 ${11 + s * 16}H300`} stroke="#fff" strokeOpacity={0.55} strokeWidth={1.2} />)}
      {strings.map((s, i) => <circle key={i} cx={48 + i * 34} cy={11 + (3 - s) * 16} r={6.5} fill={i === 2 ? 'var(--color-blush)' : '#fff'} />)}
    </svg>
  )
}

export function AreaCards({ chords, onOpen }: { chords: Chord[]; onOpen: (id: string) => void }) {
  const leftHanded = usePlayer((s) => s.leftHanded)
  return (
    <section aria-label="Kinds of practice">
      <h2 className="mb-4 text-2xl font-bold sm:text-3xl">What do you want to practise?</h2>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {AREAS.map((a) => (
          <li key={a.id}>
            <button onClick={() => onOpen(a.id)} className="flex h-full w-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-line bg-panel text-center transition-transform hover:-translate-y-1 hover:border-accent">
              {a.id === 'tabs' ? <TabBand group={TABS[1]} /> : (
                <span aria-hidden className="flex h-24 items-center justify-center gap-4 bg-linear-to-r from-brand to-mauve text-4xl font-bold text-white">
                  {a.id === 'chord-focus' ? ['C', 'Am', 'F'].map((n) => chordOf(n, chords)).map((c) => c && <span key={c.name} className="rounded-xl bg-stage p-1.5"><MiniChord frets={c.frets} leftHanded={leftHanded} /></span>)
                    : a.id === 'strum-drills' ? (['D', 'D', 'U', 'U', 'D', 'U'] as const).map((s, i) => <span key={i}>{ARROWS[s]}</span>)
                    : <Icon name="question" className="size-16" />}
                </span>
              )}
              <span className="block p-5">
                <strong className="block text-xl">{a.name}</strong>
                <span className="mt-1 block text-muted">{a.about}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function DrillRows({ drills, label, onOpen, className = CARDS }: { className?: string; drills: Drill[]; label: (drill: Drill) => string; onOpen: (id: string) => void }) {
  const done = useMarks((s) => s.done)
  const canPlay = useCanPlay()
  return (
    <ul className={className}>
      {drills.map((d) => (
        <li key={d.id}>
          <button onClick={() => onOpen(d.id)} className="flex h-full min-h-24 w-full cursor-pointer items-stretch overflow-hidden rounded-2xl border-2 border-brand bg-panel text-left hover:border-accent">
            <span className="tile grid w-20 shrink-0 place-items-center"><Icon name={d.skill === 'strumming' ? 'strum' : d.skill === 'changes' ? 'chords' : 'songs'} className="size-9" /></span>
            <span className="min-w-0 flex-1 self-center px-4 py-3">
              <span className="block text-sm text-muted">{label(d)}</span>
              <strong className="block text-lg leading-tight whitespace-pre-wrap">{d.title}</strong>
              <span className="mt-1.5 flex"><Tag id={d.id} open={canPlay(d.id)} /></span>
            </span>
            {done.includes(d.id) && <span className="m-2 grid size-7 shrink-0 place-items-center rounded-full bg-brand text-sm font-bold text-white"><span aria-hidden>✓</span><span className="sr-only">Done</span></span>}
          </button>
        </li>
      ))}
    </ul>
  )
}

function TopLine({ title, about, back, onBack }: { title: string; about: string; back: string; onBack: () => void }) {
  return (
    <div>
      <button className="button mb-4 gap-1.5" onClick={onBack}><Icon name="back" className="size-5" />{back}</button>
      <h2 className="text-3xl font-bold sm:text-4xl">{title}</h2>
      <p className="mt-1 max-w-prose text-lg text-muted">{about}</p>
    </div>
  )
}

interface Props {
  id: string
  chords: Chord[]
  favourites?: Drill
  onOpen: (id?: string) => void
}

export function DrillList({ id, chords, favourites, onOpen }: Props) {
  const page = CHORD_PAGES.find((p) => p.id === id)
  if (page) return <ChordPage key={id} page={page} chords={chords} favourites={favourites} onOpen={onOpen} />
  const home = () => onOpen()
  if (id === 'strum-drills') {
    return (
      <main className="space-y-6">
        <TopLine title="Strum Drills" about="Keep your hand swinging down and up all the time, even when it misses the strings on purpose." back="Practice" onBack={home} />
        <DrillRows drills={DRILLS.filter((d) => d.skill === 'strumming')} label={() => 'Strum Drill:'} onOpen={onOpen} />
      </main>
    )
  }
  if (id === 'quiz') {
    return (
      <main className="space-y-6">
        <TopLine title="Chords quiz" about="Ten questions. Choose your answer, then press Submit." back="Practice" onBack={home} />
        <ChordQuiz chords={chords} />
      </main>
    )
  }
  return <TabPages key={id} group={TABS.find((g) => g.id === id)} onOpen={onOpen} />
}

function ChordPage({ page, chords, favourites, onOpen }: { page: (typeof CHORD_PAGES)[number] } & Omit<Props, 'id'>) {
  const done = useMarks((s) => s.done)
  const locked = usePremium((s) => s.known && !s.active)
  // Comes back to the pair whose exercise was open last
  const [pair, setPair] = useState(() => Math.max(0, Number(sessionStorage.getItem('ukesync-mix') ?? 0) || 0) % SWITCHES.length)
  return (
    <main className="space-y-6">
      <TopLine title="Chord practice" about={page.about} back="Practice" onBack={() => onOpen()} />
      <div role="group" aria-label="Kinds of chord practice" className="flex flex-wrap gap-2">
        {CHORD_PAGES.map((p) => <button key={p.id} className="button h-12 px-6 text-base" aria-pressed={p.id === page.id} onClick={() => onOpen(p.id)}>{p.name}</button>)}
      </div>
      {page.id === 'chord-focus' && (chords.length
        ? (
          <>
            <ChordCheck names={locked ? FOCUS.slice(0, FREE_FOCUS) : FOCUS} chords={chords} done={done} onDone={markDone} times={4} />
            {locked && <button className="button h-12 gap-2 px-6 text-base" onClick={openPremium}><Icon name="lock" className="size-5" />{FOCUS.length - FREE_FOCUS} more chords with Premium</button>}
          </>
        )
        : <p>Loading…</p>)}
      {page.id === 'chord-switching' && (
        <>
          {favourites && <div className="max-w-56"><DrillCard drill={favourites} done={done.includes(FAVOURITES_DRILL)} onClick={() => onOpen(favourites.id)} /></div>}
          <DrillRows drills={DRILLS.filter((d) => d.skill === 'changes')} label={() => 'Chord Switching:'} onOpen={onOpen} />
        </>
      )}
      {page.id === 'chord-mix' && (
        <>
          <div role="group" aria-label="Two chords to mix" className="flex flex-wrap gap-2">
            {SWITCHES.map(([a, b], i) => (
              <button key={`${a} ${b}`} className="button gap-1.5 px-4 text-base" aria-pressed={i === pair} onClick={() => { sessionStorage.setItem('ukesync-mix', String(i)); setPair(i) }}>{locked && i >= FREE_MIXES && <Icon name="lock" className="size-4" />}{a} and {b}</button>
            ))}
          </div>
          <DrillRows drills={mixesOf(...SWITCHES[pair])} className="grid gap-4 sm:grid-cols-2" label={() => 'Chord Mix:'} onOpen={onOpen} />
        </>
      )}
    </main>
  )
}

function TabPages({ group, onOpen }: { group?: TabGroup; onOpen: (id?: string) => void }) {
  const [search, setSearch] = useState('')
  const done = useMarks((s) => s.done)
  const words = search.trim().toLowerCase()
  const groupOf = (d: Drill) => TABS.find((g) => g.drills.includes(d))!
  const found = (group?.drills ?? TAB_DRILLS).filter((d) => `${d.title} ${groupOf(d).name}`.toLowerCase().includes(words))
  return (
    <main className="space-y-6">
      <TopLine title={group?.name ?? 'Tabs practice'} about={group?.about ?? 'Tab shows which string and fret to play, one note at a time. Choose a group to start.'} back={group ? 'Tabs practice' : 'Practice'} onBack={() => onOpen(group ? 'tabs' : undefined)} />
      <label className="flex h-13 max-w-xl items-center gap-3 rounded-full border border-line bg-panel px-5 focus-within:border-accent">
        <Icon name="search" className="size-5 shrink-0 text-accent" /><span className="sr-only">Search tab exercises</span>
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tab exercises" className="min-w-0 flex-1 bg-transparent text-lg outline-none" />
      </label>
      {group || words ? (
        found.length ? <DrillRows drills={found} label={(d) => `${groupOf(d).name}:`} onOpen={onOpen} /> : <p className="text-lg text-muted">Nothing by that name. Try a shorter word.</p>
      ) : (
        <ul className={CARDS}>
          {TABS.map((g) => (
            <li key={g.id}>
              <button onClick={() => onOpen(g.id)} className="flex h-full w-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-line bg-panel text-center transition-transform hover:-translate-y-1 hover:border-accent">
                <TabBand group={g} />
                <span className="block p-5">
                  <strong className="block text-xl">{g.name}</strong>
                  <span className="mt-1 block text-muted">{g.about}</span>
                  <span className="mt-2 block text-sm font-semibold text-accent">{g.drills.filter((d) => done.includes(d.id)).length} of {g.drills.length} done</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
