import { useEffect, useRef, useState } from 'react'
import { ChordDiagram, MARKS } from '../components/ChordDiagram'
import { Icon } from '../components/Icon'
import { pluck, strum, tick } from '../sound'
import { usePlayer } from '../store'
import { micProblem } from '../tuner/useTuner'
import type { Chord } from '../types'
import { findPluck, fromStrum, HEAD, hearPluck, isStrum, judgeString, judgeStrum, loudness, NOT_HEARD, PASS, scoreOf, type Result } from './hear'
import { openMicrophone, type Microphone } from './microphone'

const STRINGS = ['G', 'C', 'E', 'A']
export const TAKES = [
  { name: 'Learn it', about: 'Look at the picture and put your fingers down one by one.' },
  { name: 'Let go, then place it again', about: 'Lift your fingers right off, then form the chord again.' },
  { name: 'From memory', about: 'The fingers are hidden this time. Can you find the chord without them?' },
]
const PATIENCE = 8 // seconds to wait for a string
const NOISY = 0.03 // loudness of a room too noisy to judge in
const STRUM_TAIL = 0.45

/** 'room' listens to the silence first, then comes the strum. If that was wrong, 0 to 3 is the string to pluck. */
type Phase = 'ready' | 'opening' | 'room' | number | 'strum' | 'result'

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms))

interface Props {
  names: string[]
  chords: Chord[]
  /** Finished tasks of the lesson. A chord counts as `check-<name>`. */
  done: string[]
  onDone: (task: string) => void
}
export const checkId = (chord: string) => `check-${chord}`

/** Each chord is played for the microphone until three takes have come out right */
export function ChordCheck({ names, chords, done, onDone }: Props) {
  const [chosen, setChosen] = useState(() => names.find((n) => !done.includes(checkId(n))) ?? names[0])
  const chord = chords.find((c) => c.name === chosen)
  const next = names.find((n) => n !== chosen && !done.includes(checkId(n)))
  return (
    <section aria-label="Chord check" className="space-y-4">
      <div className="panel p-5 sm:p-6">
        <h3 className="text-2xl font-bold">Chord check</h3>
        <p className="mt-1 max-w-prose text-lg text-muted">
          Strum the chord once, and UkeSync tells you if it is right. If not, it asks for one string at a time to find the one to fix. Get it right three times to finish a chord.
        </p>
        {names.length > 1 && (
          <div role="group" aria-label="Chords to check" className="mt-3 flex flex-wrap gap-2">
            {names.map((n) => (
              <button key={n} className="button px-5 text-base" aria-pressed={n === chosen} onClick={() => setChosen(n)}>
                {done.includes(checkId(n)) && '✓ '}{chords.find((c) => c.name === n)?.label ?? n}
              </button>
            ))}
          </div>
        )}
      </div>
      {chord ? (
        <Takes
          key={chosen} chord={chord} finished={done.includes(checkId(chosen))} onDone={() => onDone(checkId(chosen))}
          next={chords.find((c) => c.name === next)} onNext={() => next && setChosen(next)}
        />
      ) : <p>Loading…</p>}
      <p className="text-center text-sm text-muted">
        Sound is checked on this computer only and is never saved. The microphone can hear your strings but cannot see your fingers, so the notes are suggestions.
      </p>
    </section>
  )
}

interface TakesProps {
  chord: Chord
  finished: boolean
  onDone: () => void
  /** Another chord still to check */
  next?: Chord
  onNext: () => void
}

function Takes({ chord, finished, onDone, next, onNext }: TakesProps) {
  const leftHanded = usePlayer((s) => s.leftHanded)
  const [phase, setPhase] = useState<Phase>('ready')
  const [results, setResults] = useState<Result[]>([]) // the four strings, then the strum
  const [passed, setPassed] = useState(0)
  const [failed, setFailed] = useState(0)
  const [problem, setProblem] = useState('')
  const [hint, setHint] = useState('') // while listening
  const [level, setLevel] = useState(0)
  const [peek, setPeek] = useState(false)
  const mic = useRef<Microphone | null>(null)
  const quietFrom = useRef(0) // when the chord played for the learner has died away
  const run = useRef(0) // goes up to call off a take that is under way

  function close() {
    run.current++
    mic.current?.close()
    mic.current = null
    setLevel(0)
  }
  useEffect(() => close, [])

  async function take() {
    close()
    const mine = run.current
    const over = () => run.current !== mine
    setProblem('')
    setHint('')
    setResults([])
    setPeek(false)
    setPhase('opening')
    try {
      const opened = await openMicrophone()
      if (over()) return opened.close()
      mic.current = opened
    } catch (e) {
      if (over()) return
      setPhase('ready')
      return setProblem(micProblem(e))
    }
    const { rate, now, between } = mic.current
    const seconds = (s: number) => Math.round(s * rate)

    setPhase('room')
    while (performance.now() < quietFrom.current) {
      await pause(40)
      if (over()) return
    }
    const opened = now()
    const waitFrom = performance.now()
    while (now() < opened + seconds(0.8)) {
      await pause(40)
      if (over()) return
      if (performance.now() - waitFrom > 5000) {
        close()
        setPhase('ready')
        return setProblem('No sound is arriving from the microphone. Check that it is switched on and chosen in the browser.')
      }
    }
    // The quietest tenth of a second, so that a cough does not count as the room
    const quietest = () => Math.min(...[1, 2, 3, 4, 5, 6].map((i) => loudness(between(now() - seconds(i / 10), now() - seconds((i - 1) / 10)))))
    let floor = quietest()
    // Strings may still be ringing, so give them time to die away
    for (const until = now() + seconds(PATIENCE); floor > NOISY && now() < until; floor = quietest()) {
      await pause(40)
      if (over()) return
    }
    if (floor > NOISY) {
      close()
      setPhase('ready')
      return setProblem('There is too much noise to judge your chord. Try again somewhere quieter, with music and fans off.')
    }

    /** Waits for the next pluck, and gives the sound around it */
    async function listen() {
      const from = now()
      while (now() < from + seconds(PATIENCE)) {
        await pause(40)
        if (over()) return null
        setLevel(Math.min(1, loudness(between(now() - seconds(0.05), now())) * 6))
        const start = from - seconds(HEAD)
        const onset = findPluck(between(start, now()), rate, floor, seconds(HEAD))
        if (onset < 0) continue
        while (now() < start + onset + seconds(STRUM_TAIL)) {
          await pause(20)
          if (over()) return null
        }
        return { sound: between(start, start + onset + seconds(STRUM_TAIL)), onset }
      }
      return null
    }

    setPhase('strum')
    const first = await listen()
    if (over()) return
    if (!first) {
      close()
      setPhase('ready')
      return setProblem('I did not hear a strum. Move closer to the microphone, and brush down across all four strings.')
    }
    let strummed = judgeStrum(first.sound, rate, first.onset, chord.frets)
    let all: Result[] = []
    // One string at a time, to find what was wrong. A strum that comes out right in the meantime settles it.
    for (let string = 0, strums = 0; string < 4 && strummed.grade !== 'good';) {
      setPhase(string)
      const heard = await listen()
      if (over()) return
      if (heard && isStrum(heard.sound, rate, heard.onset)) {
        const retry = judgeStrum(heard.sound, rate, heard.onset, chord.frets)
        if (retry.grade === 'good') strummed = retry
        else if (++strums > 4) {
          close()
          setResults([])
          setPhase('ready')
          setFailed(failed + 1)
          return setProblem(`I heard only full strums, and they did not sound like ${chord.label}. Compare your fingers with the picture and try again. When a string lights up, pluck only that one.`)
        } else setHint(`That was more than one string. Pluck only the ${STRINGS[string]} string.`)
        continue
      }
      setHint('')
      all = [...all, heard ? judgeString(string, chord.frets[string], hearPluck(heard.sound, rate, heard.onset)) : NOT_HEARD]
      setResults(all)
      string++
    }
    all = [...(strummed.grade === 'good' ? fromStrum(chord.frets) : all), strummed]
    close()
    setResults(all)
    setPhase('result')
    if (scoreOf(all) >= PASS) {
      tick(0, true)
      setPassed(passed + 1)
      if (passed + 1 >= TAKES.length) onDone()
    } else setFailed(failed + 1)
  }

  const listening = phase !== 'ready' && phase !== 'result'
  const score = scoreOf(results)
  const right = phase === 'result' && score >= PASS
  const complete = passed >= TAKES.length
  // The take on show. A result still belongs to the one just played.
  const number = Math.min(TAKES.length - 1, right ? passed - 1 : passed)
  const { name, about } = TAKES[number]
  const hidden = number === 2 && phase !== 'result' && !peek && !complete
  const worst = results.findIndex((r) => r.grade === 'bad')

  const title = phase === 'opening' ? 'Allow the microphone'
    : phase === 'room' ? 'Quiet for a moment…'
    : phase === 'strum' ? `Strum ${chord.label} once`
    : typeof phase === 'number' ? `Pluck the ${STRINGS[phase]} string`
    : phase === 'result' ? (right ? (score === 100 ? 'Great! Your chord sounds right' : 'Good, that counts') : 'Not there yet')
    : `Play ${chord.label}`
  const line = phase === 'opening' ? 'Your browser may ask you first.'
    : phase === 'room' ? 'Hold the chord down and let the room go still.'
    : phase === 'strum' ? 'Brush down across all four strings, and let them ring.'
    : typeof phase === 'number' ? hint || 'Something was off, so let us find the string. Pluck only this one, and keep the chord held down.'
    : phase === 'result' ? (right ? (worst >= 0 && worst < 4 ? `It counts, but the ${STRINGS[worst]} string still needs work.` : complete ? `You passed ${chord.label} three times.` : 'Let go, shake out your hand, and go again.') : worst >= 0 && worst < 4 ? `Look at the ${STRINGS[worst]} string, shown in red.` : 'Read the notes below, then try again.')
    : about

  return (
    <div className="stage grid gap-6 p-4 sm:p-6 md:grid-cols-[17rem_minmax(0,1fr)]">
      <div>
        <ChordDiagram
          {...chord} leftHanded={leftHanded} plucked={[]} hidden={hidden}
          marks={STRINGS.map((_, s) => results[s]?.grade ?? (phase === s ? 'now' : null))}
          onPluck={(s) => { if (listening) return; pluck(s, chord.frets[s]); quietFrom.current = performance.now() + 2500 }}
        />
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <button className="button gap-2" disabled={listening} onClick={() => { strum(chord.frets); quietFrom.current = performance.now() + 2500 }}><Icon name="sound" className="size-5" />Hear {chord.label}</button>
          {hidden && <button className="button" onClick={() => setPeek(true)}>Show the fingers</button>}
        </div>
      </div>

      <div className="flex min-w-0 flex-col">
        <ol aria-label="Takes" className="mb-4 flex gap-2">
          {TAKES.map((t, i) => (
            <li key={t.name} className={`flex-1 rounded-xl px-2 py-1.5 text-center text-sm font-semibold ${i < passed || finished && !passed ? 'bg-brand text-white' : i === passed ? 'bg-stage-line' : 'bg-stage-line/40 text-stage-muted'}`}>
              {i < passed || finished && !passed ? '✓ ' : ''}Attempt {i + 1}
            </li>
          ))}
        </ol>
        <div aria-live="polite">
          {phase === 'ready' && !complete && <p className="font-semibold text-accent">{name}</p>}
          <div className="flex items-baseline justify-between gap-4">
            <h4 className="text-3xl font-bold">{title}</h4>
            {phase === 'result' && <p className="text-3xl font-bold tabular-nums" style={{ color: MARKS[right ? 'good' : 'bad'] }}>{score}%</p>}
          </div>
          <p className="mt-1 text-lg text-stage-muted">{line}</p>
        </div>

        {listening && phase !== 'opening' && (
          <div aria-hidden className="mt-4 h-2.5 overflow-hidden rounded-full bg-stage-line">
            <div className="h-full rounded-full bg-accent transition-[width] duration-75" style={{ width: `${level * 100}%` }} />
          </div>
        )}
        {results.length > 0 && (
          <ul className="mt-4 space-y-2">
            {results.map((r, i) => (
              <li key={i} className="flex gap-3 rounded-2xl border-l-4 bg-stage/70 px-4 py-2.5" style={{ borderColor: MARKS[r.grade] }}>
                <span className="font-bold whitespace-nowrap" style={{ color: MARKS[r.grade] }}>
                  {r.grade === 'good' ? '✓' : r.grade === 'soft' ? '!' : '✗'} {i < 4 ? STRINGS[i] : 'Strum'}
                </span>
                <span>{r.note}</span>
              </li>
            ))}
          </ul>
        )}
        {problem && <p role="alert" className="mt-4 rounded-2xl bg-alert px-4 py-2.5 text-white">{problem}</p>}

        <div className="mt-auto flex flex-wrap gap-2 pt-5">
          {listening ? (
            <button className="button h-12 px-6 text-base" onClick={() => { close(); setResults([]); setPhase('ready') }}>Stop listening</button>
          ) : (
            <>
              {complete && next && <button className="button button-primary h-12 px-6 text-base" onClick={onNext}>Next chord: {next.label}</button>}
              <button className={`button h-12 px-6 text-base ${complete ? '' : 'button-primary'}`} onClick={() => { if (complete) setPassed(0); void take() }}>
                {complete ? 'Play it again' : phase === 'result' && !right ? 'Try again' : passed ? `Start attempt ${passed + 1}` : finished ? 'Check it again' : 'Start attempt 1'}
              </button>
              {!complete && failed >= 2 && next && <button className="button h-12 px-6 text-base" onClick={onNext}>Come back to it later</button>}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
