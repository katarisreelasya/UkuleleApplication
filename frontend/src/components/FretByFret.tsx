import { useEffect, useRef, useState } from 'react'
import { allWords, planCalls, wordsFor, type Speed } from '../calls'
import { audioContext, pluck } from '../sound'
import { clip, say } from '../speech'
import { RATES, usePlayer } from '../store'
import { stepNote } from '../timeline'
import type { TabNote } from '../types'
import { Icon } from './Icon'
import { Switch } from './Switch'
import { fretText } from './TabLane'

const NAMES = ['G', 'C', 'E', 'A']
const YOUR_TURN = 1600 // milliseconds to play the note before the next one

const written = (note: TabNote) => NAMES[note.string] + fretText(note)

/** Two ways to learn the tune by ear: with the song, the frets called in time, or one fret at a time */
export function FretByFret({ tab }: { tab: TabNote[] }) {
  return (
    <div className="space-y-3">
      <WithSong tab={tab} />
      <OneByOne tab={tab} />
    </div>
  )
}

function WithSong({ tab }: { tab: TabNote[] }) {
  const { ready, playing, counting, rate, loop, sayFrets, toggle } = usePlayer()
  const [error, setError] = useState('')
  const started = playing || counting > 0

  useEffect(() => {
    if (!sayFrets) return
    let stale = false
    const words = allWords(tab)
    const sets: Speed[] = ['clear', 'quick']
    Promise.all(sets.map(async (speed) => Promise.all(words.map(async (w) => [`${speed} ${w}`, await clip(w, speed)] as const)))).then((loaded) => {
      if (stale) return
      const sounds = new Map(loaded.flat())
      const calls = planCalls(tab, rate, loop, (word, speed) => sounds.get(`${speed} ${word}`)!.duration)
      usePlayer.setState({ calls: calls.map((c) => ({ at: c.at, sounds: c.words.map((w) => sounds.get(`${c.speed} ${w}`)!) })) })
      setError('')
    }, () => !stale && setError('The voice has not been recorded on this computer yet. Restart UkeSync to record it (Windows only).'))
    return () => { stale = true }
  }, [tab, rate, loop, sayFrets])
  useEffect(() => () => usePlayer.setState({ calls: [] }), [tab, sayFrets])

  return (
    <div role="group" aria-label="With the song" className="flex flex-wrap items-center gap-2">
      <button className="button button-primary h-11 gap-2 text-base" disabled={!ready} onClick={toggle}>
        <Icon name={started ? 'pause' : 'play'} className="size-5" />{counting ? 'Cancel' : playing ? 'Pause' : 'Play with the song'}
      </button>
      {RATES.map((r) => (
        <button key={r} className="button h-11 px-3.5" aria-label={`Speed ${r}`} aria-pressed={rate === r} onClick={() => usePlayer.setState({ rate: r })}>{r}x</button>
      ))}
      <Switch name="Say the frets" on={sayFrets} title="A voice calls each fret just before its note" onChange={(on) => usePlayer.setState({ sayFrets: on })} />
      {error && <p role="alert" className="w-full text-danger">{error}</p>}
    </div>
  )
}

function OneByOne({ tab }: { tab: TabNote[] }) {
  const { note, ready, playing, counting } = usePlayer()
  const [running, setRunning] = useState(false)
  const stop = useRef(() => {})
  const halt = () => {
    stop.current()
    stop.current = () => {}
    setRunning(false)
  }
  // The song starting, another tab, or leaving the page all end it
  useEffect(() => { if (playing || counting) halt() }, [playing, counting])
  useEffect(() => halt, [tab])

  // While another song opens, the note can still be one from the last song
  const at = tab[note] ? note : 0
  const together = (index: number) => tab.filter((n) => n.start === tab[index].start)

  function hear(index: number, onward = false) {
    stop.current()
    setRunning(onward)
    audioContext()
    const { pause, seek, sayFrets } = usePlayer.getState()
    pause()
    seek(tab[index].start + 0.001)
    const notes = together(index)
    let timer = 0
    const play = () => {
      notes.forEach((n) => pluck(n.string, n.fret, 0, 0.8, undefined, n.slide))
      if (!onward) return
      timer = window.setTimeout(() => {
        const next = stepNote(tab, index, 1, usePlayer.getState().loop)
        if (next === null) halt()
        else hear(next, true)
      }, YOUR_TURN)
    }
    let quiet = () => {}
    if (sayFrets) quiet = say(wordsFor(notes), play)
    else play()
    stop.current = () => {
      quiet()
      clearTimeout(timer)
    }
  }

  const name = together(at).map(written).join(' ')
  const before = stepNote(tab, at, -1)
  const after = note < 0 ? 0 : stepNote(tab, at, 1)
  return (
    <div role="group" aria-label="One fret at a time" className="flex flex-wrap items-center gap-2">
      <button className="button size-11 p-0" aria-label="Fret before" title="Fret before" disabled={!ready || before === null} onClick={() => hear(before!)}>
        <Icon name="next" className="size-5 rotate-180" />
      </button>
      <button className="button h-11 min-w-28 gap-2 text-base" disabled={!ready} title="Hear this fret" onClick={() => hear(at)}>
        <Icon name="sound" className="size-5.5" /><span className="sr-only">Hear </span>{name}
      </button>
      <button className="button size-11 p-0" aria-label="Next fret" title="Next fret" disabled={!ready || after === null} onClick={() => hear(after!)}>
        <Icon name="next" className="size-5" />
      </button>
      <button
        className="button h-11 gap-2" disabled={!ready} aria-pressed={running} title="Slowly, one note after another, without the song"
        onClick={() => (running ? halt() : hear(stepNote(tab, at, 1) === null ? 0 : at, true))}
      >
        <Icon name={running ? 'pause' : 'play'} className="size-5" />{running ? 'Stop' : 'One fret at a time'}
      </button>
    </div>
  )
}
