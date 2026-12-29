import { useRef, useState } from 'react'
import { Banner } from '../components/Banner'
import { addPlayTime, reward } from '../rewards/store'
import { audioContext, strum } from '../sound'
import type { Chord, PickingPattern } from '../types'
import { ALL_LESSONS, CLASSES } from './classes'
import { Practice } from './Practice'
import { loadDone, saveDone } from './progress'

interface Props {
  chords: Chord[]
  patterns: PickingPattern[]
  onUpload: () => void
  /** Lesson to open first. Left out, it is the first unfinished one. */
  start?: string
}

export function Learn({ chords, patterns, onUpload, start }: Props) {
  const [done, setDone] = useState(loadDone)
  const [open, setOpen] = useState(
    () => (ALL_LESSONS.find((l) => l.id === start) ?? ALL_LESSONS.find((l) => !done.includes(l.id)) ?? ALL_LESSONS[0]).id,
  )
  const [burst, setBurst] = useState(0)
  const [listOpen, setListOpen] = useState(false) // on narrow screens, where the list folds away
  const top = useRef<HTMLElement>(null)

  const index = ALL_LESSONS.findIndex((l) => l.id === open)
  const lesson = ALL_LESSONS[index]
  const next = ALL_LESSONS[index + 1]
  const parent = CLASSES.find((c) => c.lessons.includes(lesson))!
  const finished = done.includes(lesson.id)
  const count = ALL_LESSONS.filter((l) => done.includes(l.id)).length

  function show(id: string) {
    setOpen(id)
    setListOpen(false)
    top.current?.scrollIntoView({ block: 'start' })
  }

  function toggleDone() {
    const updated = finished ? done.filter((id) => id !== lesson.id) : [...done, lesson.id]
    saveDone(updated)
    setDone(updated)
    if (!finished) {
      setBurst((n) => n + 1)
      reward({ kind: 'lesson', id: lesson.id })
      strum([0, 0, 0, 3])
      strum([0, 0, 0, 7], audioContext().currentTime + 0.22)
    }
  }

  return (
    <>
    <Banner icon="learn" title="Learn">Short lessons, from your first chord to your first song</Banner>
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <nav aria-label="Classes" className="space-y-5">
        <Progress done={done} count={count} />
        <button className="button w-full lg:hidden" aria-expanded={listOpen} onClick={() => setListOpen(!listOpen)}>
          {listOpen ? 'Hide classes' : 'Show all classes'}
        </button>
        {CLASSES.map((c) => (
          <div key={c.title} className={listOpen ? '' : 'max-lg:hidden'}>
            <h2 className="font-bold">{c.title}</h2>
            <p className="mb-1 text-sm text-muted">{c.about}</p>
            <ul>
              {c.lessons.map((l) => (
                <li key={l.id}>
                  <button
                    onClick={() => show(l.id)} aria-current={l.id === open ? 'true' : undefined}
                    className={`flex w-full cursor-pointer items-center gap-3 rounded-full px-3 py-2 text-left ${
                      l.id === open ? 'bg-brand text-white' : 'hover:bg-brand-soft'
                    }`}
                  >
                    <span
                      className={`grid size-5 shrink-0 place-items-center rounded-full border-2 text-xs font-bold ${
                        done.includes(l.id) ? 'border-accent bg-accent text-ink' : 'border-current opacity-60'
                      }`}
                    >
                      {done.includes(l.id) && '✓'}
                    </span>
                    {l.title}
                    {done.includes(l.id) && <span className="sr-only">, done</span>}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <main ref={top} className="scroll-mt-5 space-y-4">
        <header>
          <p className="text-muted">{parent.title}</p>
          <h2 className="text-4xl font-bold">{lesson.title}</h2>
          <p className="mt-1 text-lg">Goal: {lesson.goal}</p>
        </header>
        <ol className="panel space-y-3 p-5 sm:p-6">
          {lesson.steps.map((step, i) => (
            <li key={i} className="flex max-w-prose gap-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-bold">{i + 1}</span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>
        <Practice key={lesson.id} exercise={lesson.exercise} chords={chords} patterns={patterns} onPlayed={(s) => addPlayTime(s, false)} />
        <div className="relative flex flex-wrap items-center gap-2">
          {burst > 0 && finished && (
            <span key={burst} aria-hidden className="pointer-events-none absolute -top-2 left-16 flex gap-6 text-3xl text-accent">
              {['♪', '♫', '♩', '♬', '♪'].map((note, i) => (
                <span
                  key={i} className="drifting"
                  style={{ '--dx': `${(i - 2) * 34}px`, '--turn': `${(i - 2) * 18}deg`, animationDelay: `${i * 60}ms` } as React.CSSProperties}
                >
                  {note}
                </span>
              ))}
            </span>
          )}
          <button className={`button h-12 px-6 text-base ${finished ? '' : 'button-primary'}`} onClick={toggleDone}>
            {finished ? 'Mark as not done' : 'I can play this'}
          </button>
          {next ? (
            <button className={`button h-12 px-6 text-base ${finished ? 'button-primary' : ''}`} onClick={() => show(next.id)}>
              Next: {next.title}
            </button>
          ) : (
            <button className="button h-12 px-6 text-base" onClick={onUpload}>Play your own song</button>
          )}
        </div>
      </main>
    </div>
    </>
  )
}

/** A neck with one fret per lesson. Each finished lesson puts a finger down. */
function Progress({ done, count }: { done: string[]; count: number }) {
  return (
    <div>
      <p className="mb-2 font-semibold">{count} of {ALL_LESSONS.length} lessons done</p>
      <div className="relative flex h-12 overflow-hidden rounded-lg border-l-6 border-[var(--uke-nut)] bg-[var(--uke-board)]" aria-hidden>
        {[20, 40, 60, 80].map((y) => (
          <span key={y} className="absolute inset-x-0 h-px bg-[#faf6fa]/70" style={{ top: `${y}%` }} />
        ))}
        {ALL_LESSONS.map((l, i) => (
          <span key={l.id} className="relative flex-1 border-r-2 border-[var(--uke-fret)]">
            {done.includes(l.id) && (
              <span
                className="absolute left-1/2 size-3 -translate-1/2 rounded-full bg-accent"
                style={{ top: `${[80, 60, 40, 20][i % 4]}%` }}
              />
            )}
          </span>
        ))}
      </div>
    </div>
  )
}
