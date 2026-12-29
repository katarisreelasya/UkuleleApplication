import { useEffect, useRef, useState } from 'react'
import { ChordDiagram, MARKS } from '../components/ChordDiagram'
import { Fretboard, STRINGS } from '../components/Fretboard'
import { Icon } from '../components/Icon'
import { SoundHole } from '../components/SoundHole'
import { strum, tick } from '../sound'
import { usePlayer } from '../store'
import type { Chord } from '../types'
import { judgeStrum } from './hear'
import { barMarks, PARTS, QUESTIONS, sameChord, shuffled, TEST_CHORDS, TEST_PASS, totalOf, TRANSITIONS, type PartId } from './master'
import { hitsOf, judgeChanges, type BarVerdict, type Take } from './rhythm'
import { chordOf, toSteps } from './steps'
import { recordTake, type TakePhase } from './take'

const BEST_KEY = 'ukesync-master-test'
const BPM = 60

interface Props { chords: Chord[]; onDone: () => void }

/** Five parts, 100 marks. Parts can be taken in any order, and one that went badly can be taken again. */
export function MasterTest({ chords, onDone }: Props) {
  const [scores, setScores] = useState<Partial<Record<PartId, number>>>({})
  const [open, setOpen] = useState<PartId>()
  const [best, setBest] = useState(() => Number(localStorage.getItem(BEST_KEY)) || 0)
  const total = totalOf(scores)
  const complete = PARTS.every((p) => p.id in scores)
  if (!TEST_CHORDS.every((name) => chordOf(name, chords))) return <p>Loading…</p>

  function finish(id: PartId, marks: number) {
    const updated = { ...scores, [id]: Math.max(marks, scores[id] ?? 0) }
    setScores(updated)
    setOpen(undefined)
    const sum = totalOf(updated)
    if (sum > best) {
      localStorage.setItem(BEST_KEY, String(sum))
      setBest(sum)
    }
    if (sum >= TEST_PASS && total < TEST_PASS) {
      tick(0, true)
      onDone()
    }
  }

  const part = PARTS.find((p) => p.id === open)
  if (part) {
    const props = { chords, onMarks: (share: number) => finish(part.id, share * part.marks) }
    return (
      <section aria-label={part.name} className="stage p-4 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h4 className="text-2xl font-bold">{part.name} <span className="text-lg font-medium text-stage-muted">{part.marks} marks</span></h4>
          <button className="button gap-1.5" onClick={() => setOpen(undefined)}><Icon name="back" className="size-5" />Back to the test</button>
        </div>
        {open === 'name' ? <NameIt {...props} /> : open === 'place' ? <PlaceIt {...props} /> : open === 'play' ? <PlayIt {...props} />
          : <Bars key={open} {...props} runs={open === 'change' ? TRANSITIONS : [TEST_CHORDS]} counted={open === 'change' ? 1 : 0} />}
      </section>
    )
  }
  return (
    <section aria-label="Chord Master Test" className="stage p-4 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-4xl font-bold tabular-nums">{total} <span className="text-xl font-medium text-stage-muted">of 100</span></p>
          <p aria-live="polite" className="text-lg">{total >= TEST_PASS ? '✓ Passed! You are a Chord Explorer.' : complete ? `You need ${TEST_PASS}. Take a part again to raise your score.` : `${TEST_PASS} marks pass the test.`}</p>
        </div>
        {best > 0 && <p className="text-stage-muted">Best so far: <strong className="text-snow">{best}</strong></p>}
      </div>
      <ol className="space-y-2">
        {PARTS.map((p, i) => (
          <li key={p.id}>
            <button className="flex w-full cursor-pointer flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl bg-stage-line/50 px-4 py-3 text-left hover:bg-stage-line" onClick={() => setOpen(p.id)}>
              <span className="grid size-9 place-items-center rounded-full bg-brand font-bold text-white">{p.id in scores ? '✓' : i + 1}</span>
              <span className="min-w-0 flex-1 basis-48"><strong className="block text-lg">{p.name}</strong><span className="text-stage-muted">{p.about}</span></span>
              <span className="font-bold tabular-nums">{p.id in scores ? `${Math.round(scores[p.id]!)} of ${p.marks}` : `${p.marks} marks`}</span>
            </button>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-sm text-stage-muted">Take the parts in any order. If you take one again, the better score counts. Marks last until you leave this page.</p>
    </section>
  )
}

interface PartProps {
  chords: Chord[]
  /** From 0 to 1 */
  onMarks: (share: number) => void
}

/** Goes through some questions, and adds up what each was worth */
function useQuestions(onMarks: (share: number) => void) {
  const [asked] = useState(() => shuffled(TEST_CHORDS).slice(0, QUESTIONS))
  const [index, setIndex] = useState(0)
  const earned = useRef(0)
  return {
    index, name: asked[index],
    next(worth: number) {
      earned.current += worth
      if (index + 1 === QUESTIONS) onMarks(earned.current / QUESTIONS)
      else setIndex(index + 1)
    },
  }
}

const Count = ({ index }: { index: number }) => <p className="font-semibold text-accent">Question {index + 1} of {QUESTIONS}</p>

function NameIt({ chords, onMarks }: PartProps) {
  const leftHanded = usePlayer((s) => s.leftHanded)
  const { index, name, next } = useQuestions(onMarks)
  const [picked, setPicked] = useState<string>()
  const [answers, setAnswers] = useState(() => optionsFor(name))
  const [shown, setShown] = useState(name)
  if (shown !== name) {
    setShown(name)
    setAnswers(optionsFor(name))
    setPicked(undefined)
  }
  const chord = chordOf(name, chords)!
  const label = (n: string) => chordOf(n, chords)!.label
  return (
    <div className="grid items-center gap-6 md:grid-cols-[17rem_minmax(0,1fr)]">
      <ChordDiagram {...chord} label="Which chord is this?" leftHanded={leftHanded} plucked={[]} onPluck={() => {}} />
      <div>
        <Count index={index} />
        <p className="mb-4 text-3xl font-bold">Which chord is this?</p>
        <div className="flex flex-wrap gap-2">
          {answers.map((a) => (
            <button key={a} disabled={!!picked} onClick={() => setPicked(a)} className="button h-14 min-w-24 px-5 text-xl font-bold disabled:opacity-100" style={picked && (a === name || a === picked) ? { background: MARKS[a === name ? 'good' : 'bad'], color: 'var(--color-ink)' } : undefined}>{label(a)}</button>
          ))}
        </div>
        {picked && <Onwards text={picked === name ? `Yes, ${label(name)}.` : `This one is ${label(name)}.`} last={index + 1 === QUESTIONS} onNext={() => next(picked === name ? 1 : 0)} />}
      </div>
    </div>
  )
}
const optionsFor = (name: string) => shuffled([name, ...shuffled(TEST_CHORDS.filter((c) => c !== name)).slice(0, 3)])

function Onwards({ text, last, onNext }: { text: string; last: boolean; onNext: () => void }) {
  return (
    <div aria-live="polite" className="mt-4 flex flex-wrap items-center gap-4">
      <p className="text-lg">{text}</p>
      <button className="button button-primary h-12 px-6 text-base" onClick={onNext}>{last ? 'Finish this part' : 'Next'}</button>
    </div>
  )
}

interface NeckProps {
  frets: number[]
  onFrets: (frets: number[]) => void
  /** Given once the player has answered: no more changes, and what is wrong turns red */
  answer?: number[]
}

/** The first four frets, to put the fingers on */
export function NeckPicker({ frets, onFrets, answer }: NeckProps) {
  const leftHanded = usePlayer((s) => s.leftHanded)
  const strings = leftHanded ? [3, 2, 1, 0] : [0, 1, 2, 3]
  return (
    <div className="mx-auto grid grid-cols-4" role="group" aria-label="The neck. Press a fret for each string">
      {strings.map((s) => <span key={s} className="pb-1 text-center text-lg font-bold">{STRINGS[s]}</span>)}
      {[0, 1, 2, 3, 4].map((fret) => strings.map((s) => (
        <button
          key={`${fret} ${s}`} disabled={!!answer} aria-pressed={frets[s] === fret} aria-label={`${STRINGS[s]} string, ${fret ? `fret ${fret}` : 'open'}`}
          onClick={() => onFrets(frets.map((f, i) => (i === s ? fret : f)))}
          className={`relative grid h-14 w-16 cursor-pointer place-items-center border-b-3 before:absolute before:inset-y-0 before:left-1/2 before:w-0.5 before:bg-snow/70 ${fret ? 'border-sky' : 'h-11 border-b-8 border-snow before:hidden'}`}
        >
          {frets[s] === fret && <span className={`relative rounded-full ${fret ? 'size-10 border-2 border-white bg-accent' : 'size-6 border-4 border-accent'}`} style={answer && !sameChord(frets, answer) && fret !== answer[s] ? { background: fret ? MARKS.bad : undefined, borderColor: MARKS.bad } : undefined} />}
        </button>
      )))}
    </div>
  )
}

function PlaceIt({ chords, onMarks }: PartProps) {
  const { index, name, next } = useQuestions(onMarks)
  const [frets, setFrets] = useState([0, 0, 0, 0])
  const [checked, setChecked] = useState(false)
  const chord = chordOf(name, chords)!
  const right = sameChord(frets, chord.frets)
  return (
    <div className="grid items-center gap-6 md:grid-cols-[17rem_minmax(0,1fr)]">
      <NeckPicker frets={frets} onFrets={setFrets} answer={checked ? chord.frets : undefined} />
      <div>
        <Count index={index} />
        <p className="text-3xl font-bold">Show me {chord.label}</p>
        <p className="mt-1 mb-4 text-lg text-stage-muted">Press one place on each string. The top row is an open string.</p>
        {checked ? (
          <Onwards
            text={right ? `Yes, that is ${chord.label}.` : `${chord.label} is ${chord.frets.map((f, s) => `${STRINGS[s]} ${f || 'open'}`).join(', ')}.`} last={index + 1 === QUESTIONS}
            onNext={() => { setFrets([0, 0, 0, 0]); setChecked(false); next(right ? 1 : 0) }}
          />
        ) : <button className="button button-primary h-12 px-6 text-base" onClick={() => { strum(frets); setChecked(true) }}>Check it</button>}
      </div>
    </div>
  )
}

/** Hear a chord, then strum it. A second go is worth half. */
function PlayIt({ chords, onMarks }: PartProps) {
  const { index, name, next } = useQuestions(onMarks)
  const chord = chordOf(name, chords)!
  const [tries, setTries] = useState(0)
  const [right, setRight] = useState(false)
  const recorder = useRecorder()
  function listen() {
    // Three beats after the count to strum in
    recorder.start(toSteps({ kind: 'strum', bpm: 80, chords: [name], pattern: ['D', '-', '-', '-', '-', '-', '-', '-'] }, chords, []), 80, (take) => {
      const good = hitsOf(take).some((h) => {
        const from = Math.round((h + take.lead) * take.rate)
        return judgeStrum(take.sound.slice(from, from + Math.round(0.45 * take.rate)), take.rate, 0, chord.frets).grade === 'good'
      })
      setRight(good)
      setTries((n) => n + 1)
    })
  }
  const over = right || tries >= 2
  return (
    <div className="space-y-4">
      <Count index={index} />
      <p className="text-3xl font-bold">Play {chord.label}</p>
      <p aria-live="polite" className="text-lg text-stage-muted">
        {recorder.phase === 'playing' ? (recorder.position < 0 ? 'Get ready…' : 'Strum now, and let it ring.')
          : recorder.phase ? 'Quiet for a moment…'
          : tries ? (right ? 'That is it!' : tries < 2 ? 'Not quite. Listen again, check each finger, and have one more go for half the marks.' : `That did not sound like ${chord.label}.`)
          : 'Listen to it, find the shape from memory, then strum once after the count of four.'}
      </p>
      {recorder.problem && <p role="alert" className="rounded-2xl bg-alert px-4 py-2.5 text-white">{recorder.problem}</p>}
      {over ? <Onwards text="" last={index + 1 === QUESTIONS} onNext={() => { const worth = right ? (tries === 1 ? 1 : 0.5) : 0; setTries(0); setRight(false); next(worth) }} /> : (
        <div className="flex flex-wrap gap-2">
          <button className="button h-12 gap-2 px-6 text-base" disabled={!!recorder.phase} onClick={() => strum(chord.frets)}><Icon name="sound" className="size-5" />Hear {chord.label}</button>
          <button className="button button-primary h-12 px-6 text-base" onClick={recorder.phase ? recorder.stop : listen}>{recorder.phase ? 'Stop' : 'Strum it for UkeSync'}</button>
        </div>
      )}
    </div>
  )
}

function useRecorder() {
  const [phase, setPhase] = useState<TakePhase>()
  const [position, setPosition] = useState(-1)
  const [problem, setProblem] = useState('')
  const cancel = useRef<() => void>(undefined)
  useEffect(() => () => cancel.current?.(), [])
  return {
    phase, position, problem,
    stop() {
      cancel.current?.()
      setPhase(undefined)
    },
    start(steps: ReturnType<typeof toSteps>, bpm: number, onTake: (take: Take) => void) {
      setProblem('')
      setPosition(-8)
      cancel.current = recordTake({
        playing: { steps, bpm, click: false, sound: false }, steps: steps.length, onPhase: setPhase, onStep: setPosition,
        onProblem: (words) => { setProblem(words); setPhase(undefined) },
        onDone: (take) => { setPhase(undefined); onTake(take) },
      })
    },
  }
}

/** Plays rows of chords, a bar each. The first `counted` bars of a row earn nothing, as nothing was changed yet. */
export function Bars({ chords, onMarks, runs, counted, single = false }: PartProps & { runs: string[][]; counted: number; /** One run that can be played again and again, marked each time */ single?: boolean }) {
  const leftHanded = usePlayer((s) => s.leftHanded)
  const [run, setRun] = useState(0)
  const [heard, setHeard] = useState<BarVerdict[]>()
  const all = useRef<BarVerdict[]>([])
  const recorder = useRecorder()
  const names = runs[run]
  const shapes = names.map((n) => chordOf(n, chords)!)
  const playing = recorder.phase === 'playing' && recorder.position >= 0
  const bar = playing ? Math.min(names.length - 1, recorder.position >> 3) : 0
  const last = run + 1 === runs.length

  function next() {
    all.current.push(...heard!.slice(counted))
    if (last) return onMarks(barMarks(all.current, 1))
    setHeard(undefined)
    setRun(run + 1)
  }
  return (
    <div className="space-y-4">
      {runs.length > 1 && <p className="font-semibold text-accent">Change {run + 1} of {runs.length}</p>}
      <ol aria-label="Chords to play" className="flex flex-wrap gap-1.5">
        {shapes.map((c, i) => (
          <li key={i} className={`rounded-full px-4 py-1 text-lg font-semibold ${playing && i === bar ? 'bg-accent text-ink' : heard ? 'text-ink' : 'bg-stage-line/70'}`} style={heard ? { background: MARKS[heard[i].right ? (heard[i].onTime ? 'good' : 'soft') : 'bad'] } : undefined}>
            {c.label}{heard && <span className="sr-only">: {heard[i].right ? 'right chord' : 'not the right chord'}{heard[i].onTime ? '' : ', late'}</span>}
          </li>
        ))}
      </ol>
      <div className="grid items-center gap-6 md:grid-cols-[12rem_minmax(0,1fr)]">
        <SoundHole label={recorder.phase === 'playing' && recorder.position < 0 ? String(Math.min(4, Math.floor((8 + recorder.position) / 2) + 1)) : shapes[bar].label} progress={playing ? ((recorder.position % 8) + 1) / 8 : 0} beat={playing ? (recorder.position % 8) >> 1 : -1} chordKey={bar} />
        <Fretboard frets={shapes[bar].frets} fingers={shapes[bar].fingers} label={shapes[bar].label} leftHanded={leftHanded} fretCount={5} width={620} />
      </div>
      <p aria-live="polite" className="text-lg text-stage-muted">
        {recorder.phase === 'playing' ? 'Strum down on every beat, and follow the lights.' : recorder.phase ? 'Quiet for a moment…'
          : heard ? 'Green is right and in time, yellow came late, and red did not sound like the chord.'
          : 'Strum down on every beat, four for each chord. After the count of four the clicks stop.'}
      </p>
      {recorder.problem && <p role="alert" className="rounded-2xl bg-alert px-4 py-2.5 text-white">{recorder.problem}</p>}
      <div className="flex flex-wrap gap-2">
        {heard && !single && <button className="button button-primary h-12 px-6 text-base" onClick={next}>{last ? 'Finish this part' : 'Next change'}</button>}
        <button
          className={`button h-12 px-6 text-base ${heard && !single ? '' : 'button-primary'}`}
          onClick={() => {
            if (recorder.phase) return recorder.stop()
            setHeard(undefined)
            recorder.start(toSteps({ kind: 'strum', bpm: BPM, chords: names, pattern: ['D', '-', 'D', '-', 'D', '-', 'D', '-'] }, chords, []), BPM, (take) => {
              const bars = judgeChanges(take, shapes.map((c) => c.frets), 60 / BPM)
              setHeard(bars)
              if (single) onMarks(barMarks(bars.slice(counted), 1))
            })
          }}
        >
          {recorder.phase ? 'Stop' : heard ? 'Play it again' : 'Start'}
        </button>
      </div>
    </div>
  )
}
