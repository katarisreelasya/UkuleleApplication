import { useEffect, useMemo, useRef, useState } from 'react'
import { FingerKey, Fretboard } from '../components/Fretboard'
import { PickingKey, PickPattern, StrumPattern } from '../components/Patterns'
import { SoundHole } from '../components/SoundHole'
import { audioContext, pluck, strum, tick } from '../sound'
import { usePlayer } from '../store'
import type { Chord, PickingPattern } from '../types'
import type { Exercise } from './classes'
import { noteName, toSteps, type Step } from './steps'

const LOOKAHEAD = 0.12
const COUNT_IN = 8 // half-beats

/** Loops `steps` in time on the audio clock. `position` is -8 to -1 during the count-in. */
function usePracticeLoop(steps: Step[], bpm: number, click: boolean) {
  const [position, setPosition] = useState<number | null>(null)
  const settings = useRef({ steps, bpm, click })
  settings.current = { steps, bpm, click }
  const running = position !== null

  useEffect(() => {
    if (!running) return
    const ctx = audioContext()
    let step = -COUNT_IN
    let at = ctx.currentTime + 0.15
    const due: { step: number; at: number }[] = []
    let frame = 0
    const run = () => {
      frame = requestAnimationFrame(run)
      const now = ctx.currentTime
      const { steps, bpm, click } = settings.current
      // After a pause in drawing, such as a hidden tab, carry on from here rather than catch up
      if (at < now - 0.5) at = now + 0.05
      while (at < now + LOOKAHEAD) {
        const beat = Math.floor(step / 2)
        if (step % 2 === 0 && (step < 0 || click)) tick(at, beat % 4 === 0)
        if (step >= 0) {
          const { chord, stroke, notes } = steps[step % steps.length]
          if (stroke && chord) strum(chord.frets, at, stroke)
          notes.forEach((n) => pluck(n.string, n.fret, at, 0.6))
        }
        due.push({ step, at })
        step++
        at += 30 / bpm
      }
      let shown: number | undefined
      while (due.length && due[0].at <= now) shown = due.shift()!.step
      if (shown !== undefined) setPosition(shown)
    }
    frame = requestAnimationFrame(run)
    return () => cancelAnimationFrame(frame)
  }, [running])

  return { position, start: () => { audioContext(); setPosition(-COUNT_IN) }, stop: () => setPosition(null) }
}

interface Props {
  exercise: Exercise
  chords: Chord[]
  patterns: PickingPattern[]
}

export function Practice({ exercise, chords, patterns }: Props) {
  return exercise.kind === 'strings' ? <OpenStrings /> : <PracticeLoop {...{ exercise, chords, patterns }} />
}

function OpenStrings() {
  const leftHanded = usePlayer((s) => s.leftHanded)
  const [plucked, setPlucked] = useState<{ strings: number[]; at: number }>()
  const play = (string: number) => {
    pluck(string, 0, 0, 0.7)
    setPlucked({ strings: [string], at: performance.now() })
  }
  return (
    <section aria-label="Tuning notes" className="stage p-4 sm:p-6">
      <div className="mb-5 grid grid-cols-4 gap-2">
        {['G', 'C', 'E', 'A'].map((name, string) => (
          <button key={name} className="button h-20 rounded-2xl text-4xl font-bold" onClick={() => play(string)}>
            {name}
          </button>
        ))}
      </div>
      <Fretboard
        frets={[0, 0, 0, 0]} fingers={[0, 0, 0, 0]} label="Open strings" leftHanded={leftHanded}
        plucked={plucked} onPluck={play}
      />
    </section>
  )
}

function PracticeLoop({ exercise, chords, patterns }: Props) {
  const leftHanded = usePlayer((s) => s.leftHanded)
  const [bpm, setBpm] = useState(exercise.bpm)
  const [click, setClick] = useState(true)
  const steps = useMemo(() => toSteps(exercise, chords, patterns), [exercise, chords, patterns])
  const { position, start, stop } = usePracticeLoop(steps, bpm, click)
  if (!steps.length) return <p>Loading…</p>

  const index = position === null || position < 0 ? 0 : position % steps.length
  const playing = position !== null && position >= 0
  const slot = playing ? index % 8 : -1
  const step = steps[index]
  const bar = Math.floor(index / 8)
  const counting = position !== null && position < 0 ? Math.ceil(-position / 2) : 0
  const lastNote = exercise.kind === 'tune' ? steps.slice(0, index + 1).findLast((s) => s.notes.length)?.notes[0] : undefined
  const pattern = exercise.kind === 'pick' ? patterns.find((p) => p.id === exercise.pattern) : undefined
  const strings = step.stroke ? [0, 1, 2, 3] : step.notes.map((n) => n.string)

  return (
    <section aria-label="Practice" className="stage overflow-hidden p-4 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-3">
        <button className="button button-primary h-12 w-36 text-base" onClick={position === null ? start : stop}>
          {position === null ? 'Start practice' : 'Stop'}
        </button>
        <label className="flex items-center gap-3">
          Tempo
          <input
            type="range" min={40} max={140} step={5} value={bpm} className="w-36 accent-accent"
            onChange={(e) => setBpm(Number(e.target.value))}
          />
          <span className="w-18 tabular-nums">{bpm} BPM</span>
        </label>
        <button className="button" aria-pressed={click} onClick={() => setClick(!click)}>Click on beats</button>
      </div>

      <div className="grid items-center gap-6 md:grid-cols-[15rem_minmax(0,1fr)]">
        <SoundHole
          label={counting ? String(counting) : step.label}
          progress={playing ? (slot + 1) / 8 : 0}
          beat={slot < 0 ? -1 : slot >> 1}
          chordKey={bar}
        />
        <div className="min-w-0 space-y-3">
          {'chords' in exercise && (
            <ol aria-label="Chords in this exercise" className="flex flex-wrap gap-1.5">
              {exercise.chords.map((name, i) => (
                <li
                  key={i}
                  className={`rounded-full px-4 py-1 text-lg font-semibold ${
                    playing && i === bar ? 'bg-accent text-ink' : 'bg-stage-line/70'
                  }`}
                >
                  {chords.find((c) => c.name === name)?.label}
                </li>
              ))}
            </ol>
          )}
          {exercise.kind === 'strum' && <StrumPattern pattern={exercise.pattern} slot={slot} />}
          {pattern && <><PickPattern slots={pattern.slots} slot={slot} /><PickingKey /></>}
          {exercise.kind === 'tune' && <TuneTab notes={exercise.notes} beat={playing ? index >> 1 : -1} />}
        </div>
      </div>

      <div className="mt-6">
        <Fretboard
          frets={step.chord?.frets ?? null} fingers={step.chord?.fingers ?? null}
          label={step.chord ? step.label : `Note ${step.label}`} leftHanded={leftHanded}
          note={lastNote} plucked={playing && strings.length ? { strings, at: position! } : undefined}
        />
        {step.chord && <div className="mt-3 text-stage-muted"><FingerKey /></div>}
      </div>
    </section>
  )
}

function TuneTab({ notes, beat }: { notes: ([number, number] | null)[]; beat: number }) {
  const lines = Array.from({ length: Math.ceil(notes.length / 8) }, (_, i) => notes.slice(i * 8, i * 8 + 8))
  const spoken = notes.map((n) => (n ? `${noteName(...n)}, ${['G', 'C', 'E', 'A'][n[0]]} string fret ${n[1]}` : 'hold')).join('; ')
  return (
    <div role="img" aria-label={`Tab: ${spoken}`} className="space-y-4">
      {lines.map((line, l) => (
        <div key={l} className="grid max-w-lg grid-cols-[1.5rem_repeat(8,minmax(0,1fr))]">
          {[3, 2, 1, 0].map((string) => (
            <div key={string} className="contents">
              <span className="self-center text-sm font-semibold text-stage-muted">{['G', 'C', 'E', 'A'][string]}</span>
              {line.map((note, i) => (
                <span
                  key={i}
                  className="relative grid h-7 place-items-center before:absolute before:inset-x-0 before:top-1/2 before:h-px before:bg-stage-muted/60"
                >
                  {note?.[0] === string && (
                    <span
                      className={`relative grid size-6 place-items-center rounded-full font-bold ${
                        l * 8 + i === beat ? 'bg-accent text-ink' : 'bg-stage text-stage-text'
                      }`}
                    >
                      {note[1]}
                    </span>
                  )}
                </span>
              ))}
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
