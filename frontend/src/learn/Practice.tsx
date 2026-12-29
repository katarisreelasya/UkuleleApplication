import { motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from '../components/Icon'
import { FingerKey, Fretboard } from '../components/Fretboard'
import { PickingKey, PickPattern, StrumPattern } from '../components/Patterns'
import { SoundHole } from '../components/SoundHole'
import { Slider } from '../components/Slider'
import { audioContext, pluck } from '../sound'
import { usePlayer } from '../store'
import type { Chord, PickingPattern } from '../types'
import type { Exercise } from './classes'
import { StrumHand } from './drawings'
import { playSteps, type Playing } from './loop'
import { barSeconds, METERS } from './meter'
import { SCALES } from './scales'
import { chordOf, isRest, noteName, pickOf, toSteps } from './steps'

const TEMPOS = [60, 80, 100]

/** Loops an exercise after a bar of counting in, or plays it `rounds` times. `position` is below 0 during the count-in, and null when stopped. */
function usePracticeLoop(settings: Playing, rounds: number | undefined, onEnd: () => void) {
  const [position, setPosition] = useState<number | null>(null)
  const latest = useRef({ settings, onEnd })
  latest.current = { settings, onEnd }
  const bar = METERS[settings.meter ?? '4/4'].slots
  const running = position !== null
  useEffect(() => {
    if (!running) return
    return playSteps(() => latest.current.settings, -bar, setPosition, rounds ? {
      after: settings.steps.length * rounds,
      done: () => { latest.current.onEnd(); setPosition(null) },
    } : undefined)
  }, [running])
  return { position, start: () => { audioContext(); setPosition(-bar) }, stop: () => setPosition(null) }
}

interface Props {
  exercise: Exercise
  chords: Chord[]
  patterns: PickingPattern[]
  /** Told how many more seconds have been played, not counting the count-in */
  onPlayed?: (seconds: number) => void
  /** Told each time the whole exercise has gone round once */
  onRound?: () => void
  /** Told which bar is playing, counted on through every round, or -1 */
  onBar?: (bar: number) => void
  /** Stop by itself after this many rounds, as a song does */
  rounds?: number
  /** Start without UkeSync's own ukulele, so that the player is on their own */
  solo?: boolean
}

export function Practice(props: Props) {
  return props.exercise.kind === 'strings' ? <OpenStrings /> : <PracticeLoop {...props} />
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

function PracticeLoop({ exercise, chords, patterns, onPlayed, onRound, onBar, rounds, solo = false }: Props) {
  const { meter = '4/4', swing } = exercise
  const { slots, counts, beats } = METERS[meter]
  const leftHanded = usePlayer((s) => s.leftHanded)
  const [bpm, setBpm] = useState(exercise.bpm)
  const [click, setClick] = useState(!exercise.backing) // the band keeps the beat
  const [sound, setSound] = useState(!solo)
  const [band, setBand] = useState(true)
  const steps = useMemo(() => toSteps(exercise, chords, patterns), [exercise, chords, patterns])
  const { position, start, stop } = usePracticeLoop({ steps, bpm, meter, swing, backing: band ? exercise.backing : undefined, sa: exercise.kind === 'tune' ? exercise.sa : undefined, click, sound }, rounds, () => onRound?.())
  const counted = useRef(-1)
  useEffect(() => {
    if (position === null || position < 0) counted.current = -1
    else if (position > counted.current) {
      onPlayed?.(((position - counted.current) * barSeconds(bpm, meter)) / slots)
      const round = (step: number) => Math.floor(Math.max(0, step) / steps.length)
      if (round(position) > round(counted.current)) onRound?.()
      counted.current = position
    }
  }, [position])
  const barNow = position === null || position < 0 ? -1 : Math.floor(position / slots)
  useEffect(() => onBar?.(barNow), [barNow])
  if (!steps.length) return <p>Loading…</p>

  const index = position === null || position < 0 ? 0 : position % steps.length
  const playing = position !== null && position >= 0
  const slot = playing ? index % slots : -1
  const step = steps[index]
  const bar = Math.floor(index / slots)
  const counting = position !== null && position < 0 ? beats.filter((b) => b > slots + position).length + 1 : 0
  const lastNote = exercise.kind === 'tune' ? steps.slice(0, index + 1).findLast((s) => s.notes.length)?.notes[0] : undefined
  const pattern = exercise.kind === 'pick' ? pickOf(exercise.pattern, patterns) : undefined
  const scale = exercise.kind === 'jam' ? SCALES[exercise.scale] : undefined
  // With no chord to hold, the strumming hand is the thing to watch
  const openStrum = exercise.kind === 'strum' && exercise.chords.every((c) => c === 'Open')
  const strumming = exercise.kind === 'strum' ? (exercise.patterns?.[bar] ?? exercise.pattern) : []
  const strings = step.stroke ? [0, 1, 2, 3] : step.notes.map((n) => n.string)

  return (
    <section aria-label="Practice" className="stage overflow-hidden p-4 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-3">
        <button className="button button-primary h-13 w-44 gap-2.5 text-base" onClick={position === null ? start : stop}>
          <Icon name={position === null ? 'play' : 'pause'} className="size-5 fill-current" />
          {position === null ? (rounds ? 'Start the song' : 'Start practice') : 'Stop'}
        </button>
        <label className="flex items-center gap-3 sm:border-l sm:border-stage-line sm:pl-5">
          Tempo
          <Slider min={40} max={140} step={5} value={bpm} className="w-36"
            onChange={(e) => setBpm(Number(e.target.value))}
          />
          <span className="w-24 rounded-full border border-stage-line bg-raised py-1.5 text-center text-sm font-semibold tabular-nums">{bpm} BPM</span>
        </label>
        {exercise.kind === 'strum' && (
          <div role="group" aria-label="Tempos to try" className="flex gap-2 sm:border-l sm:border-stage-line sm:pl-5">
            {TEMPOS.map((t) => <button key={t} className="button size-12 px-0 tabular-nums" aria-pressed={bpm === t} onClick={() => setBpm(t)}>{t}</button>)}
          </div>
        )}
        <button className="button toggle h-12 gap-2 px-5" aria-pressed={click} onClick={() => setClick(!click)}><Icon name="songs" className="size-5" />Click on beats</button>
        {!scale && <button className="button toggle h-12 gap-2 px-5" aria-pressed={sound} title="Turn this off to hear only yourself" onClick={() => setSound(!sound)}><Icon name="play" className="size-5 fill-current" />Play it with me</button>}
        {exercise.backing && <button className="button toggle h-12 gap-2 px-5" aria-pressed={band} onClick={() => setBand(!band)}><Icon name="sound" className="size-5" />Band</button>}
      </div>

      <div className="grid items-center gap-6 md:grid-cols-[15rem_minmax(0,1fr)]">
        <SoundHole
          label={counting ? String(counting) : step.label}
          progress={playing ? (slot + 1) / slots : 0}
          beat={slot < 0 ? -1 : beats.filter((b) => b <= slot).length - 1}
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
                  {chordOf(name, chords)?.label}
                </li>
              ))}
            </ol>
          )}
          {exercise.kind === 'strum' && <StrumPattern pattern={isRest(step.chord) ? strumming.map(() => '-') : strumming} slot={slot} counts={counts} />}
          {isRest(step.chord) && <p className="text-lg">Lift your fingers, then put the chord back for the next bar.</p>}
          {pattern && <><PickPattern slots={pattern.slots} slot={slot} thumb={'thumb' in pattern} /><PickingKey thumb={'thumb' in pattern} /></>}
          {scale && <p className="text-lg">The band plays the chords. You make up the melody from the {scale.name}. Press a note below to hear it.</p>}
          {exercise.kind === 'tune' && <TuneTab notes={exercise.notes} perLine={slots === 6 ? 6 : 8} beat={playing ? (exercise.quick ? index : index >> 1) : -1} />}
        </div>
      </div>

      <div className="mt-6">
        {openStrum ? <StrumHand position={playing ? position! : -1} stroke={playing ? step.stroke : null} muted={step.muted} next={steps[(index + 1) % steps.length].stroke} seconds={barSeconds(bpm, meter) / slots} /> : (
          <>
            <Fretboard
              frets={scale ? null : step.chord?.frets ?? null} fingers={step.chord?.fingers ?? null}
              label={scale ? scale.name : step.chord ? step.label : `Note ${step.label}`} leftHanded={leftHanded}
              spots={scale?.spots} onSpot={(string, fret) => pluck(string, fret, 0, 0.7)}
              note={lastNote} plucked={playing && strings.length ? { strings, at: position! } : undefined}
            />
            {step.chord && !scale && <div className="mt-3 text-stage-muted"><FingerKey /></div>}
          </>
        )}
      </div>
    </section>
  )
}

/** One line of tab at a time. It follows the music, and can be leafed through while stopped. */
export function TuneTab({ notes, beat, perLine }: { notes: ([number, number] | null)[]; beat: number; perLine: number }) {
  const [chosen, setChosen] = useState(0)
  const count = Math.ceil(notes.length / perLine)
  const playing = beat >= 0
  const shown = playing ? Math.floor(beat / perLine) : chosen
  const line = notes.slice(shown * perLine, (shown + 1) * perLine)
  const spoken = line.map((n) => (n ? `${noteName(...n)}, ${['G', 'C', 'E', 'A'][n[0]]} string fret ${n[1]}` : 'hold')).join('; ')
  return (
    <div className="max-w-lg space-y-3">
      <motion.div
        key={shown} role="img" aria-label={`Tab, line ${shown + 1} of ${count}: ${spoken}`}
        initial={{ opacity: 0.2 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}
        className="grid" style={{ gridTemplateColumns: `1.5rem repeat(${perLine}, minmax(0, 1fr))` }}
      >
        {[3, 2, 1, 0].map((string) => (
          <div key={string} className="contents">
            <span className="self-center font-semibold text-stage-muted">{['G', 'C', 'E', 'A'][string]}</span>
            {line.map((note, i) => (
              <span
                key={i}
                className="relative grid h-11 place-items-center before:absolute before:inset-x-0 before:top-1/2 before:h-px before:bg-stage-muted/60"
              >
                {note?.[0] === string && (
                  <span
                    className={`relative grid size-9 place-items-center rounded-full text-lg font-bold ${
                      shown * perLine + i === beat ? 'bg-accent text-ink' : 'bg-stage text-stage-text'
                    }`}
                  >
                    {note[1]}
                  </span>
                )}
              </span>
            ))}
          </div>
        ))}
      </motion.div>
      {count > 1 && (
        <div role="group" aria-label="Lines of the tune" className="flex flex-wrap gap-2 pl-6">
          {Array.from({ length: count }, (_, i) => (
            <button key={i} className="button" aria-pressed={i === shown} disabled={playing && i !== shown} onClick={() => setChosen(i)}>
              {count > 4 ? <><span className="sr-only">Line </span>{i + 1}</> : `Line ${i + 1}`}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
