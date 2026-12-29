import { useEffect, useRef, useState } from 'react'
import { TaskCard } from '../components/Banner'
import { ChordDiagram } from '../components/ChordDiagram'
import { Icon } from '../components/Icon'
import { addPlayTime } from '../rewards/store'
import { audioContext, pluck, strum, tick } from '../sound'
import { usePlayer } from '../store'
import { TunerStage } from '../tuner/Tuner'
import type { Chord, PickingPattern } from '../types'
import type { Exercise } from './classes'
import type { CourseLesson, Question, Task } from './course'
import { PARTS, type PartId } from './demos'
import { HoldPicture, PartsPicture } from './drawings'
import { Listen } from './Listen'
import { playSteps } from './loop'
import { shuffled } from './master'
import { MasterTest } from './MasterTest'
import { Practice } from './Practice'
import { toSteps } from './steps'

export const PARTS_NEEDED = 5

/** Everything there is to read about a lesson, over the page */
export function Notes({ lesson, chords, onClose }: { lesson: CourseLesson; chords: Chord[]; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null)
  useEffect(() => box.current?.showModal(), [])
  return (
    <dialog
      ref={box} aria-labelledby="notes-title" onClose={onClose}
      onClick={(e) => { if (e.target === box.current) box.current.close() }}
      className="m-auto max-h-[88dvh] w-[calc(100%-1.5rem)] max-w-3xl overflow-y-auto overscroll-contain rounded-3xl border border-line bg-page text-snow backdrop:bg-ink/80"
    >
      <div className="sticky top-0 z-1 flex items-center justify-between gap-4 border-b border-line bg-page px-5 py-3">
        <h2 id="notes-title" className="text-xl font-bold sm:text-2xl">Notes: {lesson.title}</h2>
        <button className="button size-11 shrink-0 px-0" aria-label="Close the notes" onClick={() => box.current?.close()}><Icon name="close" className="size-5" /></button>
      </div>
      <div className="space-y-4 p-3 sm:p-5">
        <section className="panel space-y-3 p-5">
          {lesson.about.map((text) => <p key={text} className="max-w-prose text-lg">{text}</p>)}
          {lesson.table && <Table {...lesson.table} />}
        </section>
        {lesson.chords && (
          <section aria-label="Chords" className={`grid gap-4 ${lesson.chords.length > 1 ? 'grid-cols-2' : ''}`}>
            {lesson.chords.map((name) => {
              const chord = chords.find((c) => c.name === name)
              return chord && <ChordCard key={name} chord={chord} />
            })}
          </section>
        )}
        <section className="panel p-5">
          <h3 className="mb-4 text-xl font-bold">Step by step</h3>
          <ol className="space-y-3">
            {lesson.steps.map((step, i) => (
              <li key={i} className="flex max-w-prose gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-bold">{i + 1}</span>
                <span className="pt-0.5">{step}</span>
              </li>
            ))}
          </ol>
        </section>
        {lesson.mistakes && <Reminders title="Common mistakes" icon="close" notes={lesson.mistakes} />}
        {lesson.tips && <Reminders title="Tips" icon="bulb" notes={lesson.tips} />}
      </div>
    </dialog>
  )
}

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full max-w-xl text-left">
        <thead><tr>{head.map((h) => <th key={h} scope="col" className="border-b-2 border-line py-2 pr-4 font-semibold text-muted">{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-line last:border-0">
              {row.map((cell, j) => <td key={j} className={`py-2 pr-4 ${j ? '' : 'font-semibold'}`}>{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Reminders({ title, icon, notes }: { title: string; icon: 'close' | 'bulb'; notes: string[] }) {
  return (
    <div className="panel p-5 sm:p-6">
      <h3 className="mb-3 text-xl font-bold">{title}</h3>
      <ul className="space-y-2.5">
        {notes.map((note) => (
          <li key={note} className="flex gap-3">
            <Icon name={icon} className={`mt-0.5 size-5 ${icon === 'close' ? 'text-danger' : 'text-accent'}`} />{note}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** The chord as a diagram: press a string to hear it, or the button for the whole chord */
function ChordCard({ chord }: { chord: Chord }) {
  const leftHanded = usePlayer((s) => s.leftHanded)
  const [plucked, setPlucked] = useState<number[]>([])
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  function ring(strings: number[]) {
    setPlucked(strings)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setPlucked([]), 500)
  }
  return (
    <div className="stage p-3 text-center sm:p-5">
      <button
        className="button button-primary mb-3 gap-2 text-base" aria-label={`Hear ${chord.label}`}
        onClick={() => { strum(chord.frets); ring([0, 1, 2, 3]) }}
      >
        {chord.label}<Icon name="sound" className="size-5" />
      </button>
      <ChordDiagram
        {...chord} leftHanded={leftHanded} plucked={plucked}
        onPluck={(string) => { pluck(string, chord.frets[string]); ring([string]) }}
      />
      <a className="mt-2 inline-block py-2 text-sm text-stage-muted underline hover:text-snow" href={`#chords/${encodeURIComponent(chord.name)}`}>Open {chord.label} in Chords</a>
    </div>
  )
}

interface PracticeProps {
  lesson: CourseLesson
  chords: Chord[]
  patterns: PickingPattern[]
  done: string[]
  onDone: (task: string) => void
}

export function PracticeMode({ lesson: { tasks }, chords, patterns, done, onDone }: PracticeProps) {
  const [chosen, setChosen] = useState(() => (tasks.find((t) => !done.includes(t.id)) ?? tasks[0]).id)
  const index = tasks.findIndex((t) => t.id === chosen)
  const task = tasks[index]
  const next = tasks[index + 1]
  const finished = done.includes(task.id)
  return (
    <section aria-label={tasks[0].kind === 'drill' && tasks[0].song ? 'Practice song' : 'Practice mode'} className="space-y-4">
      <TaskCard icon="bulb" title="Now you try">
        {tasks.length > 1 && (
          <div role="group" aria-label="Exercises" className="mt-3 flex flex-wrap gap-2">
            {tasks.map((t, i) => (
              <button key={t.id} className="button h-auto py-2 whitespace-normal" aria-pressed={t.id === chosen} onClick={() => setChosen(t.id)}>
                {done.includes(t.id) ? '✓' : `${i + 1}.`} {t.name}<span className="sr-only">{done.includes(t.id) && ', done'}</span>
              </button>
            ))}
          </div>
        )}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
          <div className="max-w-prose">
            {tasks.length === 1 && <p className="font-bold">{task.name}</p>}
            <p className="text-lg text-muted">{task.about}</p>
          </div>
          {finished && (
            <div className="flex flex-wrap items-center gap-3">
              <p role="status" className="font-semibold">✓ Done, well played!</p>
              {next && <button className="button button-primary h-auto py-2 whitespace-normal" onClick={() => setChosen(next.id)}>Next: {next.name}</button>}
            </div>
          )}
        </div>
      </TaskCard>
      <TaskStage key={task.id} {...{ task, chords, patterns, finished }} onDone={() => onDone(task.id)} />
    </section>
  )
}

interface StageProps {
  task: Task
  chords: Chord[]
  patterns: PickingPattern[]
  finished: boolean
  onDone: () => void
}

function TaskStage({ task, onDone, ...rest }: StageProps) {
  if (task.kind === 'listen') return <Listen task={task} chords={rest.chords} patterns={rest.patterns} onDone={onDone} />
  if (task.kind === 'test') return <MasterTest chords={rest.chords} onDone={onDone} />
  if (task.kind === 'tuner') return <div><TunerStage onDone={onDone} /></div>
  if (task.kind === 'hold') return <HoldTimer seconds={task.seconds} onDone={onDone} />
  if (task.kind === 'parts') return <FindParts find={task.find} onDone={onDone} />
  return <DrillStage {...rest} task={task} onDone={onDone} />
}

type DrillProps = Omit<StageProps, 'task'> & { task: Extract<Task, { kind: 'drill' }> }

function DrillStage({ task: { exercise, goal, song, solo }, chords, patterns, finished, onDone }: DrillProps) {
  const [rounds, setRounds] = useState(0)
  const [seconds, setSeconds] = useState(0)
  const [have, need, unit] = 'rounds' in goal ? [rounds, goal.rounds, 'times round'] : [Math.floor(seconds), goal.seconds, 'seconds']
  useEffect(() => { if (have >= need) onDone() }, [have >= need])
  const part = finished ? 1 : Math.min(1, have / need)
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-4">
        <div aria-hidden className="h-3 flex-1 overflow-hidden rounded-full bg-line">
          <div className="h-full rounded-full bg-linear-to-r from-brand to-mauve transition-[width] duration-300" style={{ width: `${part * 100}%` }} />
        </div>
        <p className="font-semibold tabular-nums">{finished && have < need ? 'Done' : `${Math.min(have, need)} of ${need} ${unit}`}</p>
      </div>
      <Practice
        exercise={exercise} chords={chords} patterns={patterns} solo={solo} rounds={song && 'rounds' in goal ? goal.rounds : undefined} onRound={() => setRounds((n) => n + 1)}
        onPlayed={(s) => { setSeconds((n) => n + s); addPlayTime(s, false) }}
      />
    </div>
  )
}

function HoldTimer({ seconds, onDone }: { seconds: number; onDone: () => void }) {
  const [until, setUntil] = useState<number | null>(null)
  const [left, setLeft] = useState(seconds)
  useEffect(() => {
    if (until === null) return
    const timer = setInterval(() => {
      const now = Math.max(0, Math.ceil((until - performance.now()) / 1000))
      setLeft(now)
      if (now) return
      setUntil(null)
      tick(0, true)
      onDone()
    }, 200)
    return () => clearInterval(timer)
  }, [until])
  const hint = until === null ? (left ? 'Ready when you are.' : 'That was it. Did it stay still?')
    : left > seconds * 0.6 ? 'Back straight, shoulders down.' : left > seconds * 0.3 ? 'Loosen your left hand. Is it still steady?' : 'Keep breathing. Nearly there.'
  return (
    <section aria-label="Hold it" className="stage grid items-center gap-5 p-5 sm:grid-cols-2">
      <HoldPicture tick={left === 0} />
      <div className="text-center">
        <p className="text-7xl font-bold tabular-nums">{left}</p>
        <p aria-live="polite" className="my-4 min-h-14 text-xl">{hint}</p>
        <button
          className="button button-primary h-12 px-8 text-base"
          onClick={() => {
            audioContext()
            setLeft(seconds)
            setUntil(until === null ? performance.now() + seconds * 1000 : null)
          }}
        >
          {until !== null ? 'Stop' : left ? 'Start' : 'Hold it again'}
        </button>
      </div>
    </section>
  )
}

function FindParts({ find, onDone }: { find: PartId[]; onDone: () => void }) {
  const [order, setOrder] = useState(() => shuffled(find))
  const [found, setFound] = useState<PartId[]>([])
  const [first, setFirst] = useState(0) // found at the first try
  const [missed, setMissed] = useState<PartId | null>(null)
  const [slipped, setSlipped] = useState(false)
  const target = order[found.length] as PartId | undefined
  const passed = first >= PARTS_NEEDED

  function press(part: PartId) {
    if (!target) return
    if (part !== target) {
      setMissed(part)
      setSlipped(true)
      return
    }
    pluck(found.length % 4, 0)
    const right = first + (slipped ? 0 : 1)
    setFirst(right)
    setFound([...found, part])
    setMissed(null)
    setSlipped(false)
    if (found.length + 1 === order.length && right >= PARTS_NEEDED) onDone()
  }

  return (
    <section aria-label="Find the parts" className="stage p-4 sm:p-6">
      <div aria-live="polite" className="mb-3 min-h-18 text-center">
        <p className="text-2xl font-bold">
          {target ? `Press the ${PARTS[target].name.toLowerCase()}` : `You found ${first} of ${order.length} the first time${passed ? '!' : ''}`}
        </p>
        <p className="mt-1 text-stage-muted">
          {target ? (missed ? `That one is the ${PARTS[missed].name.toLowerCase()}. Try another.` : `${found.length} of ${order.length} found`)
            : passed ? 'You know your ukulele.' : `Get ${PARTS_NEEDED} right the first time to finish. Have another go.`}
        </p>
      </div>
      <PartsPicture named={found} onPin={press} />
      {!target && (
        <div className="mt-3 text-center">
          <button
            className={`button h-12 px-6 text-base ${passed ? '' : 'button-primary'}`}
            onClick={() => { setOrder(shuffled(find)); setFound([]); setFirst(0) }}
          >
            Try again
          </button>
        </div>
      )}
    </section>
  )
}

/** Plays an exercise through once, with nothing on screen to give it away */
function Hear({ exercise, chords }: { exercise: Exercise; chords: Chord[] }) {
  const [playing, setPlaying] = useState(false)
  useEffect(() => {
    if (!playing) return
    const steps = toSteps(exercise, chords, [])
    if (!steps.length) return setPlaying(false)
    const { bpm, meter, swing, backing } = exercise
    return playSteps(() => ({ steps, bpm, meter, swing, backing, click: true, sound: true }), 0, () => {}, { after: steps.length, done: () => setPlaying(false) })
  }, [playing])
  return (
    <button type="button" className="button button-primary mb-3 gap-2 text-base" onClick={() => { audioContext(); setPlaying(!playing) }}>
      <Icon name={playing ? 'pause' : 'sound'} className="size-5" />{playing ? 'Stop' : 'Listen'}
    </button>
  )
}

/** Choose an answer to every question, then submit them together. Wrong ones can be changed and submitted again. */
export function Quiz({ questions, chords, done, onDone }: { questions: Question[]; chords: Chord[]; done: boolean; onDone: () => void }) {
  const [chosen, setChosen] = useState<(number | undefined)[]>(() => questions.map((q) => (done ? q.right : undefined)))
  /** The answers as last submitted */
  const [marked, setMarked] = useState<(number | undefined)[]>(() => (done ? questions.map((q) => q.right) : []))
  const right = questions.filter((q, i) => marked[i] === q.right).length
  const passed = right === questions.length
  const missing = chosen.filter((c) => c === undefined).length
  // An answer marked wrong has to be changed before it is worth submitting again
  const changed = questions.every((q, i) => marked[i] === undefined || marked[i] === q.right || chosen[i] !== marked[i])
  function submit() {
    setMarked(chosen)
    if (questions.every((q, i) => chosen[i] === q.right)) onDone()
  }
  return (
    <form className="panel space-y-6 p-5 sm:p-6" onSubmit={(e) => { e.preventDefault(); submit() }}>
      <div>
        <h3 className="text-2xl font-bold">Quick quiz</h3>
        <p className="mt-1 text-muted">Choose an answer to each question, then submit.</p>
      </div>
      {questions.map((q, i) => {
        const solved = marked[i] === q.right
        const wrong = marked[i] !== undefined && !solved && chosen[i] === marked[i]
        return (
          <fieldset key={q.ask}>
            <legend className="mb-2.5 text-lg font-semibold">{i + 1}. {q.ask}</legend>
            {q.hear && <Hear exercise={q.hear} chords={chords} />}
            <div className="flex flex-wrap gap-2">
              {q.answers.map((answer, a) => {
                const mine = chosen[i] === a
                return (
                  <button
                    type="button" key={answer} disabled={solved} aria-pressed={mine && !wrong} onClick={() => setChosen(chosen.map((c, k) => (k === i ? a : c)))}
                    className={`button h-auto min-h-11 py-2 text-base whitespace-normal ${mine ? 'disabled:opacity-100' : ''} ${mine && wrong ? 'border-danger text-danger' : ''}`}
                  >
                    {mine && (solved ? '✓ ' : wrong ? '✗ ' : '')}{answer}
                  </button>
                )
              })}
            </div>
            <p aria-live="polite" className="mt-2 min-h-6 text-muted">{solved ? q.because : wrong && 'Not quite. Choose another answer.'}</p>
          </fieldset>
        )
      })}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-line pt-5">
        {!passed && <button className="button button-primary h-13 gap-2.5 px-8 text-base" disabled={missing > 0 || !changed}><Icon name="check" className="size-5" />{marked.length ? 'Submit again' : 'Submit answers'}</button>}
        <p role="status" className="text-lg">
          {passed ? <strong>✓ All {questions.length} right. Well done!</strong>
            : marked.length && !changed ? `${right} of ${questions.length} right. Change the ones marked ✗.`
            : missing ? `${missing} ${missing === 1 ? 'question' : 'questions'} left to answer` : 'Ready to submit'}
        </p>
      </div>
    </form>
  )
}
