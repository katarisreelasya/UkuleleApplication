import { useEffect, useMemo, useRef, useState } from 'react'
import { MARKS } from '../components/ChordDiagram'
import { Fretboard, STRINGS } from '../components/Fretboard'
import { Icon } from '../components/Icon'
import { ARROWS, PickingKey, PickPattern, StrumPattern } from '../components/Patterns'
import { Slider } from '../components/Slider'
import { SoundHole } from '../components/SoundHole'
import { Switch } from '../components/Switch'
import { audioContext, tick } from '../sound'
import { usePlayer } from '../store'
import type { Chord, PickingPattern } from '../types'
import type { Task } from './course'
import { pitchName } from './hear'
import { barSeconds, METERS } from './meter'
import { TuneTab } from './Practice'
import { isRest, pickOf, toDue, toSteps } from './steps'
import { judgeJam, judgePicking, judgeStrumming, type JamVerdict, type Take, type Verdict } from './rhythm'
import { nameIn, SCALES, type ScaleId } from './scales'
import { recordTake, type TakePhase } from './take'

export const LISTEN_PASS = 70
const HEADPHONES_KEY = 'ukesync-headphones'

export function useHeadphones() {
  const [on, setOn] = useState(() => localStorage.getItem(HEADPHONES_KEY) === 'on')
  return [on, (to: boolean) => {
    localStorage.setItem(HEADPHONES_KEY, to ? 'on' : 'off')
    setOn(to)
  }] as const
}

interface Props {
  task: Extract<Task, { kind: 'listen' }>
  chords: Chord[]
  patterns: PickingPattern[]
  onDone: () => void
}

/** The player plays the exercise alone, and sees which strokes or notes came out right */
export function Listen({ task: { exercise, rounds }, chords, patterns, onDone }: Props) {
  const leftHanded = usePlayer((s) => s.leftHanded)
  const [bpm, setBpm] = useState(exercise.bpm)
  const [headphones, setHeadphones] = useHeadphones()
  const [phase, setPhase] = useState<TakePhase | 'ready' | 'result'>('ready')
  const [position, setPosition] = useState(-1)
  const [problem, setProblem] = useState('')
  const [verdict, setVerdict] = useState<Verdict>()
  const [jamming, setJamming] = useState<JamVerdict>()
  const [takes, setTakes] = useState<{ take: Take; score: number }[]>([]) // the first and the latest
  const stop = useRef<() => void>(undefined)
  const replay = useRef<AudioBufferSourceNode>(undefined)
  useEffect(() => () => {
    stop.current?.()
    replay.current?.stop()
  }, [])

  const { meter = '4/4', swing } = exercise
  const { slots, counts, beats } = METERS[meter]
  const once = useMemo(() => toSteps(exercise, chords, patterns), [exercise, chords, patterns])
  if (!once.length) return <p>Loading…</p>
  const steps = Array.from({ length: rounds }, () => once).flat()
  const due = toDue(steps, { bpm, meter, swing })
  const seconds = (steps.length / slots) * barSeconds(bpm, meter)

  function start() {
    replay.current?.stop()
    setProblem('')
    setVerdict(undefined)
    setJamming(undefined)
    setPosition(-slots)
    stop.current = recordTake({
      playing: { steps, bpm, meter, swing, backing: headphones ? exercise.backing : undefined, click: headphones && !exercise.backing, sound: false },
      steps: steps.length, onPhase: setPhase, onStep: setPosition,
      onProblem: (words) => { setProblem(words); setPhase('ready') },
      onDone: (take) => {
        let score: number
        if (exercise.kind === 'jam') {
          const result = judgeJam(take, SCALES[exercise.scale].notes, 60 / bpm, seconds, swing)
          setJamming(result)
          score = result.score
        } else {
          const result = exercise.kind === 'strum' ? judgeStrumming(take, due) : judgePicking(take, due)
          setVerdict(result)
          score = result.score
        }
        setTakes((all) => [...all.slice(0, 1), { take, score }])
        setPosition(-1)
        setPhase('result')
        if (score < LISTEN_PASS) return
        tick(0, true)
        onDone()
      },
    })
  }
  function cancel() {
    stop.current?.()
    setPosition(-1)
    setPhase('ready')
  }
  function hear({ sound, rate }: Take) {
    replay.current?.stop()
    const ctx = audioContext()
    const buffer = ctx.createBuffer(1, sound.length, rate)
    const loudest = sound.reduce((most, v) => Math.max(most, Math.abs(v)), 0.01)
    buffer.copyToChannel(sound.map((v) => (v * 0.8) / loudest), 0)
    const source = replay.current = ctx.createBufferSource()
    source.buffer = buffer
    source.connect(ctx.destination)
    source.start()
  }

  const busy = phase !== 'ready' && phase !== 'result'
  const playing = phase === 'playing' && position >= 0
  const index = playing ? position % once.length : 0
  const slot = playing ? index % slots : -1
  const step = once[index]
  const bar = Math.floor(index / slots)
  const counting = phase === 'playing' && position < 0 ? beats.filter((b) => b > slots + position).length + 1 : 0
  const strumming = exercise.kind === 'strum' ? (exercise.patterns?.[bar] ?? exercise.pattern) : []
  const picking = exercise.kind === 'pick' ? pickOf(exercise.pattern, patterns) : undefined
  const score = verdict?.score ?? jamming?.score ?? 0
  const passed = score >= LISTEN_PASS
  const title = phase === 'opening' ? 'Allow the microphone' : phase === 'room' ? 'Quiet for a moment…'
    : phase === 'playing' ? (counting ? 'Get ready' : 'Play!')
    : phase === 'result' ? (passed ? (score >= 90 ? 'Excellent!' : 'Good, that counts') : 'Not there yet') : 'Your turn'
  const line = phase === 'opening' ? 'Your browser may ask you first.'
    : phase === 'room' ? 'Let the room and your strings go still.'
    : phase === 'playing' ? (headphones ? 'Follow the beat in your headphones.' : 'The clicks stop after the count-in, so follow the lights.')
    : phase === 'result' ? (jamming ? 'Any melody is right here. This is only about how it was played.' : verdict!.advice)
    : `${exercise.kind === 'jam' ? 'Make up a melody' : exercise.kind === 'tune' ? 'Play the tab' : 'Play the pattern'} for ${Math.round(seconds)} seconds. UkeSync counts you in, then listens.`

  return (
    <section aria-label="Play it for UkeSync" className="stage overflow-hidden p-4 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-3">
        <button className="button button-primary h-12 px-6 text-base" onClick={busy ? cancel : start}>
          {busy ? 'Stop' : phase === 'result' ? 'Play it again' : 'Start listening'}
        </button>
        <label className="flex items-center gap-3">
          Tempo
          <Slider min={40} max={120} step={5} value={bpm} disabled={busy} className="w-36" onChange={(e) => { setBpm(Number(e.target.value)); setVerdict(undefined); setJamming(undefined); setPhase('ready') }} />
          <span className="w-18 tabular-nums">{bpm} BPM</span>
        </label>
        <Switch name="I'm wearing headphones" on={headphones} onChange={busy ? () => {} : setHeadphones} />
      </div>

      <div className="grid items-center gap-6 md:grid-cols-[15rem_minmax(0,1fr)]">
        <SoundHole label={counting ? String(counting) : step.label} progress={playing ? (slot + 1) / slots : 0} beat={slot < 0 ? -1 : beats.filter((b) => b <= slot).length - 1} chordKey={bar} />
        <div className="min-w-0 space-y-3">
          <div aria-live="polite">
            <div className="flex items-baseline justify-between gap-4">
              <h4 className="text-3xl font-bold">{title}</h4>
              {phase === 'result' && <p className="text-3xl font-bold tabular-nums" style={{ color: MARKS[passed ? 'good' : 'bad'] }}>{score}%</p>}
            </div>
            <p className="mt-1 text-lg text-stage-muted">{line}</p>
          </div>
          {problem && <p role="alert" className="rounded-2xl bg-alert px-4 py-2.5 text-white">{problem}</p>}
          {exercise.kind === 'strum' && <StrumPattern pattern={isRest(step.chord) ? strumming.map(() => '-') : strumming} slot={slot} counts={counts} />}
          {exercise.kind === 'tune' && <TuneTab notes={exercise.notes} perLine={slots === 6 ? 6 : 8} beat={playing ? (exercise.quick ? index : index >> 1) : -1} />}
          {picking && <><PickPattern slots={picking.slots} slot={slot} thumb={'thumb' in picking} /><PickingKey thumb={'thumb' in picking} /></>}
        </div>
      </div>

      {verdict && phase === 'result' && <Strokes verdict={verdict} names={due.map((d) => d.name)} marks={steps.flatMap((s, i) => (s.stroke || s.notes.length ? [{ bar: Math.floor(i / slots), label: s.label, mark: s.muted ? ARROWS.X : s.stroke ? ARROWS[s.stroke] : STRINGS[s.notes[0].string] }] : []))} />}
      {jamming && phase === 'result' && <Melody verdict={jamming} scale={exercise.kind === 'jam' ? exercise.scale : 'c-major'} />}
      {takes.length > 0 && !busy && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {takes.map(({ take, score: s }, i) => (
            <button key={i} className="button gap-2" onClick={() => hear(take)}><Icon name="sound" className="size-5" />{takes.length === 1 ? 'Hear your take' : i ? 'Hear your latest' : 'Hear your first'} ({s}%)</button>
          ))}
          <span className="text-sm text-stage-muted">Kept only until you leave this page.</span>
        </div>
      )}

      <div className="mt-6">
        <Fretboard
          frets={exercise.kind === 'jam' ? null : step.chord?.frets ?? null} fingers={step.chord?.fingers ?? null} label={exercise.kind === 'jam' ? SCALES[exercise.scale].name : step.label} leftHanded={leftHanded}
          note={exercise.kind === 'tune' ? once.slice(0, index + 1).findLast((s) => s.notes.length)?.notes[0] : undefined} spots={exercise.kind === 'jam' ? SCALES[exercise.scale].spots : undefined}
        />
      </div>
      <p className="mt-4 text-center text-sm text-stage-muted">
        Sound is checked on this computer only and is never saved. {exercise.kind === 'strum' && 'The microphone hears when you strum, but not whether your hand goes down or up.'}
      </p>
    </section>
  )
}

/** Every stroke or note, bar by bar, in the colour of how it went */
function Strokes({ verdict: { results }, names, marks }: { verdict: Verdict; names: string[]; marks: { bar: number; label: string; mark: string }[] }) {
  const [chosen, setChosen] = useState<number>()
  const bars = [...new Set(marks.map((m) => m.bar))]
  const wrong = results.filter((r) => r.grade === 'bad').length
  return (
    <div className="mt-6 rounded-2xl bg-stage/70 p-4">
      <p className="mb-3 font-semibold">{results.length - wrong} of {results.length} came out right. Press one to read about it.</p>
      <ol className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,13rem),1fr))] gap-3">
        {bars.map((bar) => (
          <li key={bar} className="rounded-xl bg-stage-line/50 p-2">
            <p className="mb-1 text-sm text-stage-muted">Bar {bar + 1} · {marks.find((m) => m.bar === bar)!.label}</p>
            <div className="flex flex-wrap gap-1">
              {marks.map((m, i) => m.bar === bar && (
                <button
                  key={i} aria-label={`${names[i]}: ${results[i].note}`} aria-pressed={chosen === i} onClick={() => setChosen(i)}
                  className={`grid h-10 min-w-7 flex-1 cursor-pointer place-items-center rounded-lg text-lg font-bold text-ink ${chosen === i ? 'outline-3 outline-white' : ''}`}
                  style={{ background: MARKS[results[i].grade] }}
                >
                  {m.mark}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ol>
      <p aria-live="polite" className="mt-3 min-h-6">{chosen !== undefined && <><strong>{names[chosen]}, bar {marks[chosen].bar + 1}:</strong> {results[chosen].note}</>}</p>
    </div>
  )
}

function Melody({ verdict: { played, parts }, scale }: { verdict: JamVerdict; scale: ScaleId }) {
  return (
    <div className="mt-6 space-y-4 rounded-2xl bg-stage/70 p-4">
      <ul className="grid gap-2 sm:grid-cols-2">
        {parts.map((p) => (
          <li key={p.name} className="rounded-xl border-l-4 bg-stage-line/50 px-4 py-2" style={{ borderColor: MARKS[p.score >= 80 ? 'good' : 'soft'] }}>
            <p className="flex justify-between font-bold"><span>{p.name}</span><span className="tabular-nums">{p.score}%</span></p>
            <p>{p.note}</p>
          </li>
        ))}
      </ul>
      {played.length > 0 && (
        <div>
          <p className="mb-2 font-semibold">Your melody</p>
          <ol className="flex flex-wrap gap-1">
            {played.map((n, i) => (
              <li key={i} className="rounded-lg px-2 py-1 font-bold text-ink" style={{ background: MARKS[n.inside ? 'good' : 'soft'] }}>{nameIn(scale, n.midi) ?? pitchName(n.midi).replace(/\d/, '')}{!n.inside && <span className="sr-only">, outside the scale</span>}</li>
            ))}
          </ol>
        </div>
      )}
    </div>
  )
}
