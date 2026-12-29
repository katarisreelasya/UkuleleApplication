import { animate } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Fretboard, STRINGS } from '../components/Fretboard'
import { Icon } from '../components/Icon'
import { PickPattern, StrumPattern } from '../components/Patterns'
import { Switch } from '../components/Switch'
import { audioContext, OPEN_MIDI, pluck } from '../sound'
import { clip, speak } from '../speech'
import { usePlayer } from '../store'
import { judge, STRINGS as TUNING } from '../tuner/pitch'
import { Dial } from '../tuner/Tuner'
import type { Beat, Chord, PickingPattern, Stroke } from '../types'
import type { CourseLesson } from './course'
import { DEMOS, type DemoName, type Shot } from './demos'
import { HoldPicture, PartsPicture, StrumHand } from './drawings'
import { playSteps } from './loop'
import { barSeconds, METERS } from './meter'
import { nameIn, SCALES } from './scales'
import { chordOf, pickOf, toSteps } from './steps'

const VOICE_KEY = 'ukesync-demo-voice'
const GAP = 500 // ms between shots
const TURN = 1.8 // seconds to bring a string into tune

/** A film of the lesson, if one has been saved as public/lessons/<id>.mp4, or else the drawn demonstration */
interface DemoProps { lesson: CourseLesson; chords: Chord[]; patterns: PickingPattern[]; paused: boolean }

export function Demo({ lesson, chords, patterns, paused }: DemoProps) {
  const film = `/lessons/${lesson.id}.mp4`
  const [filmed, setFilmed] = useState(false)
  const video = useRef<HTMLVideoElement>(null)
  useEffect(() => { if (paused) video.current?.pause() }, [paused])
  useEffect(() => {
    // Where there is no such file the server may answer with the page itself
    fetch(film, { method: 'HEAD' }).then((r) => setFilmed(r.ok && !!r.headers.get('content-type')?.startsWith('video')), () => {})
  }, [film])
  return filmed
    ? <video ref={video} src={film} controls playsInline className="aspect-video w-full rounded-3xl bg-black" aria-label={`Video: ${lesson.title}`} />
    : <Drawn name={lesson.demo} {...{ chords, patterns, paused }} />
}

function Drawn({ name, chords, patterns, paused }: Omit<DemoProps, 'lesson'> & { name: DemoName }) {
  const shots = DEMOS[name]
  const [shot, setShot] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [ended, setEnded] = useState(false)
  const [acting, setActing] = useState(false) // the words are over, and the picture does its part
  const [position, setPosition] = useState(-1)
  const [voice, setVoice] = useState(() => localStorage.getItem(VOICE_KEY) !== 'off')
  useEffect(() => { if (paused) setPlaying(false) }, [paused])
  const current = shots[shot]
  const [slow, setSlow] = useState(false)
  const play = useMemo(() => current.play && { ...current.play, bpm: current.play.bpm / (slow ? 2 : 1) }, [current, slow])
  const pattern = useMemo(() => [...(play?.pattern ?? '')] as Beat[], [play])
  const steps = useMemo(() => (play ? toSteps(play.tune ? { kind: 'tune', ...play, notes: play.tune } : play.pick ? { kind: 'pick', ...play, pattern: play.pick } : { kind: 'strum', ...play, pattern }, chords, patterns) : []), [play, pattern, chords, patterns])
  const picking = pickOf(play?.pick, patterns)
  const { slots, counts } = METERS[play?.meter ?? '4/4']

  useEffect(() => {
    if (!playing) return
    let over = false
    const stops: (() => void)[] = []
    const later = (ms: number, then: () => void) => {
      const timer = setTimeout(then, ms)
      stops.push(() => clearTimeout(timer))
    }
    const next = () => later(GAP + (current.wait ?? 0) * 1000, () => {
      if (shot + 1 < shots.length) return setShot(shot + 1)
      setPlaying(false)
      setEnded(true)
    })
    const act = () => {
      setActing(true)
      if (play && steps.length) {
        const { bpm, meter, swing, backing } = play
        const settings = { steps, bpm, meter, swing, backing, click: !backing, sound: true }
        stops.push(playSteps(() => settings, 0, setPosition, { after: steps.length, done: next }))
      } else if (current.pluck !== undefined && current.show.kind === 'tune') {
        const string = current.pluck
        pluck(string, (current.show.from ?? 0) / 100, 0, 0.6)
        later(TURN * 1000, () => {
          pluck(string, 0, 0, 0.6)
          later(700, next)
        })
      } else next()
    }
    const read = () => later(Math.max(2500, current.say.split(' ').length * 380), act)
    if (voice) {
      clip(`${name}-${shot}`, 'lessons').then((sound) => {
        if (over) return
        const [source] = speak([sound])
        source.onended = act
        stops.push(() => {
          source.onended = null
          source.stop()
        })
      }, () => { if (!over) read() }) // no voice on this computer, so leave time to read
      if (shot + 1 < shots.length) clip(`${name}-${shot + 1}`, 'lessons').catch(() => {})
    } else read()
    return () => {
      over = true
      stops.forEach((stop) => stop())
      setActing(false)
      setPosition(-1)
    }
  }, [playing, shot, voice, steps])

  function toggle() {
    audioContext()
    if (ended) setShot(0)
    setEnded(false)
    setPlaying(!playing)
  }

  function jump(to: number) {
    audioContext()
    setEnded(false)
    setShot(to)
  }

  const step = position >= 0 ? steps[position] : undefined
  return (
    <section aria-label="Demonstration" className="stage overflow-hidden">
      <div className="relative grid min-h-52 place-items-center p-3 sm:min-h-88 sm:p-5">
        <div className="w-full">
          <Shown {...{ current, chords, acting, playing, position }} seconds={play ? barSeconds(play.bpm, play.meter) / slots : 0.5} note={step ? steps.slice(0, position + 1).findLast((s) => s.notes.length)?.notes[0] : undefined} muted={step?.muted} stroke={step?.stroke ?? null} next={steps[position + 1]?.stroke ?? null} picked={step?.notes.map((n) => n.string) ?? []} chord={step?.chord ?? null} />
          {play && !play.tune && (
            <div className="mt-4 [&>*]:mx-auto">
              {picking ? <PickPattern slots={picking.slots} slot={position < 0 ? -1 : position % slots} thumb={'thumb' in picking} />
                : <StrumPattern pattern={pattern} slot={position < 0 ? -1 : position % slots} counts={counts} />}
            </div>
          )}
        </div>
        {!playing && (
          <button className="group absolute inset-0 grid cursor-pointer place-items-center bg-stage/45" onClick={toggle}>
            <span className="flex items-center gap-2 rounded-full bg-brand py-3 pr-6 pl-4 text-lg font-bold text-white shadow-xl transition-transform group-hover:scale-105">
              <Icon name="play" className="size-7 fill-current" />{ended ? 'Watch again' : shot ? 'Carry on' : 'Watch how'}
            </span>
          </button>
        )}
      </div>
      <p aria-live="polite" className="grid min-h-20 place-items-center bg-stage px-5 py-3 text-center text-lg font-medium text-balance">{current.say}</p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 p-3 sm:px-5">
        <button className="button gap-1.5" onClick={toggle}>
          <Icon name={playing ? 'pause' : 'play'} className="size-5" />{playing ? 'Pause' : ended ? 'Again' : 'Play'}
        </button>
        <div role="group" aria-label="Parts of the demonstration" className="flex flex-1 gap-1">
          {shots.map((s, i) => (
            <button key={i} aria-label={`Part ${i + 1}: ${s.say}`} aria-current={i === shot ? 'step' : undefined} className="min-w-0 flex-1 cursor-pointer py-4" onClick={() => jump(i)}>
              <span className={`block h-1.5 rounded-full ${i < shot || ended ? 'bg-brand' : i === shot ? 'bg-accent' : 'bg-stage-line'}`} />
            </button>
          ))}
        </div>
        <Switch name="Half speed" on={slow} onChange={setSlow} />
        <Switch
          name="Voice" on={voice}
          onChange={(on) => {
            localStorage.setItem(VOICE_KEY, on ? 'on' : 'off')
            setVoice(on)
          }}
        />
      </div>
    </section>
  )
}

interface ShownProps {
  current: Shot
  chords: Chord[]
  acting: boolean
  playing: boolean
  position: number
  stroke: Stroke | null
  muted?: boolean
  /** How long a slot lasts */
  seconds: number
  /** The note of a melody that sounds now */
  note?: { string: number; fret: number }
  /** The stroke after this one, to get the hand ready */
  next: Stroke | null
  /** Strings plucked now */
  picked: number[]
  /** Sounding now, which may differ from the one the shot starts with */
  chord: Chord | null
}

function Shown({ current: { show }, chords, acting, playing, position, stroke, muted, seconds, note, next, picked, chord }: ShownProps) {
  const leftHanded = usePlayer((s) => s.leftHanded)
  if (show.kind === 'parts') return <PartsPicture part={show.part} named={show.part ? [show.part] : []} />
  if (show.kind === 'hold') return <HoldPicture focus={show.focus} wrong={show.wrong} cross={show.wrong} tick={show.right} />
  if (show.kind === 'tune') return <TunePicture string={show.string} from={show.from} acting={acting} />
  if (show.kind === 'strum') return <StrumHand position={position} stroke={stroke} muted={muted} next={next} seconds={seconds} />
  if (show.kind === 'scale') {
    const { name, spots } = SCALES[show.scale]
    return (
      <div>
        <p className="mb-2 text-center text-4xl font-bold">{note ? nameIn(show.scale, OPEN_MIDI[note.string] + note.fret) : name}</p>
        <Fretboard frets={null} fingers={null} label={name} leftHanded={leftHanded} spots={note ? spots.map((s) => ({ ...s, name: '' })) : spots} note={note} fretCount={9} />
      </div>
    )
  }

  const shape = chord ?? chordOf(show.chord, chords)
  if (!shape) return <p className="text-center">Loading…</p>
  const down = (string: number) => chord || !show.fingers || show.fingers.includes(shape.fingers[string])
  const plucked = stroke ? { strings: [0, 1, 2, 3], at: position } : picked.length ? { strings: picked, at: position }
    : show.string !== undefined && playing ? { strings: [show.string], at: 0 } : undefined
  return (
    <div className="mx-auto max-w-2xl">
      <p className="mb-2 text-center text-4xl font-bold">{shape.label}</p>
      <Fretboard
        frets={shape.frets.map((f, s) => (down(s) ? f : 0))} fingers={shape.fingers.map((f, s) => (down(s) ? f : 0))}
        label={shape.label} leftHanded={leftHanded} fretCount={5} width={620} plucked={plucked}
      />
    </div>
  )
}

function TunePicture({ string, from, acting }: { string: number; from: number | null; acting: boolean }) {
  const [cents, setCents] = useState(from)
  useEffect(() => {
    setCents(from)
    if (!acting || !from) return
    const turning = animate(from, 0, { duration: TURN, ease: 'easeInOut', onUpdate: setCents })
    return () => turning.stop()
  }, [string, from, acting])
  return (
    <div>
      <Dial reading={cents === null ? null : { cents, hertz: TUNING[string].hertz }} verdict={cents === null ? null : judge(cents)} />
      <div className="mt-3 flex justify-center gap-3" aria-hidden>
        {STRINGS.map((s, i) => (
          <span key={s} className={`grid size-12 place-items-center rounded-2xl text-2xl font-bold ${i === string && from !== null ? 'bg-accent text-ink' : 'bg-stage-line/70'}`}>{s}</span>
        ))}
      </div>
    </div>
  )
}
