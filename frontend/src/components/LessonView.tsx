import { useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../api'
import { usePlayer, type Mode } from '../store'
import { pickingTab } from '../timeline'
import type { Chord, Lesson, PickingPattern, Song } from '../types'
import { FingerKey, Fretboard } from './Fretboard'
import { PickingKey, PickPattern, StrumPattern } from './Patterns'
import { Player } from './Player'
import { SoundHole } from './SoundHole'
import { TabLane } from './TabLane'

const MODES: { id: Mode; name: string }[] = [
  { id: 'strum', name: 'Strum chords' },
  { id: 'pick', name: 'Fingerpick chords' },
  { id: 'tune', name: 'Pick the tune' },
]

interface Props {
  songId: string
  chords: Chord[]
  patterns: PickingPattern[]
  onSongChange: (song: Song) => void
}

export function LessonView({ songId, chords, patterns, onSongChange }: Props) {
  const [lesson, setLesson] = useState<Lesson | null>(null)
  const [simplify, setSimplify] = useState(false)
  const [chosen, setChosen] = useState<string | null>(null)
  const [error, setError] = useState('')
  const mode = usePlayer((s) => s.mode)

  useEffect(() => {
    let stale = false
    api.lesson(songId, simplify).then(
      (loaded) => !stale && (setLesson(loaded), setError('')),
      (e: Error) => !stale && setError(e.message),
    )
    return () => {
      stale = true
    }
  }, [songId, simplify])

  const pattern = patterns.find((p) => p.id === (chosen ?? lesson?.picking)) ?? patterns[0]
  const tab = useMemo(() => {
    if (!lesson || mode === 'strum') return []
    if (mode === 'tune') return lesson.tune ?? []
    return pattern ? pickingTab(lesson.events, lesson.beats, pattern) : []
  }, [lesson, mode, pattern])
  useEffect(() => usePlayer.setState({ tab, note: -1 }), [tab])

  async function save(change: Promise<Lesson>) {
    try {
      const updated = await change
      // Edits return the original key, so ask again when simplified chords are showing.
      setLesson(simplify ? await api.lesson(songId, true) : updated)
      setError('')
      return true
    } catch (e) {
      setError((e as Error).message)
      return false
    }
  }

  if (!lesson) return <p className={error ? 'text-alert' : 'text-muted'}>{error || 'Loading lesson…'}</p>

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-3xl font-bold">{lesson.title}</h2>
          <p className="text-muted">{lesson.key}, {Math.round(lesson.tempo)} BPM</p>
        </div>
        <div className="flex flex-wrap gap-1">
          <button className="button" onClick={() => save(api.changeTempo(songId, 'half'))}>Half tempo</button>
          <button className="button" onClick={() => save(api.changeTempo(songId, 'double'))}>Double tempo</button>
          <button className="button" aria-pressed={simplify} onClick={() => setSimplify(!simplify)}>Easier chords</button>
        </div>
      </header>
      {error && <p role="alert" className="text-alert">{error}</p>}
      {simplify && (
        <p className="rounded-2xl bg-brand-soft px-4 py-2">
          {lesson.transposed_by === 0 ? 'These are already the easiest chords for this song.' : lesson.pitch_note}
        </p>
      )}

      <section aria-label="Now playing" className="stage overflow-hidden p-4 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2">
          <StagePlay />
          <div role="group" aria-label="How to play" className="flex flex-wrap gap-1">
          {MODES.map((m) => (
            <button key={m.id} className="button" aria-pressed={mode === m.id} onClick={() => usePlayer.setState({ mode: m.id })}>
              {m.name}
            </button>
          ))}
          </div>
        </div>
        <Stage lesson={lesson} mode={mode} pattern={pattern} patterns={patterns} onPattern={setChosen} />
        {mode === 'tune' && !lesson.tune ? (
          <FindTune songId={songId} onSongChange={onSongChange} />
        ) : mode !== 'strum' && (
          <div className="mt-5">
            {tab.length ? <TabLane tab={tab} events={lesson.events} /> : <p>No clear notes were found in this recording.</p>}
          </div>
        )}
        <Neck lesson={lesson} mode={mode} />
        <FixChord
          lesson={lesson} chords={chords} editable={!simplify}
          onCorrect={(id, chord) => save(api.correct(songId, id, chord))}
        />
      </section>
      <ChordStrip lesson={lesson} />
      <Player key={songId} lesson={lesson} />
    </div>
  )
}

function StagePlay() {
  const { ready, playing, counting, toggle } = usePlayer()
  return (
    <button className="button button-primary h-12 w-28 text-base" disabled={!ready} onClick={toggle}>
      {counting ? 'Cancel' : playing ? 'Pause' : 'Play'}
    </button>
  )
}

interface StageProps {
  lesson: Lesson
  mode: Mode
  pattern: PickingPattern | undefined
  patterns: PickingPattern[]
  onPattern: (id: string) => void
}

function Stage({ lesson, mode, pattern, patterns, onPattern }: StageProps) {
  const { active, slot, counting, time } = usePlayer()
  const index = Math.max(active, 0)
  const current = lesson.events[index]
  if (!current) return <p>No chords were found in this recording.</p>
  const next = lesson.events.slice(index + 1).find((e) => e.frets)

  return (
    <div className="grid items-center gap-6 md:grid-cols-[15rem_minmax(0,1fr)]">
      <div>
        <SoundHole
          label={counting ? String(counting) : current.frets ? current.label : 'Rest'}
          progress={(time - current.start) / (current.end - current.start)}
          beat={slot < 0 ? -1 : slot >> 1}
          chordKey={index}
        />
        <p className="mt-2 text-center text-lg text-stage-muted">
          {next ? <>then <strong className="text-stage-text">{next.label}</strong></> : 'last chord'}
        </p>
      </div>

      <div className="min-w-0 space-y-3">
        {mode === 'strum' && (
          <>
            <h3 className="text-xl font-semibold">
              {lesson.strumming.name} <span className="text-base font-normal text-stage-muted">(suggested)</span>
            </h3>
            <StrumPattern pattern={lesson.strumming.pattern} slot={slot} />
          </>
        )}
        {mode === 'pick' && pattern && (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2">
                Pattern
                <select
                  className="min-h-10 rounded-full border border-stage-line bg-stage px-3 font-semibold"
                  value={pattern.id} onChange={(e) => onPattern(e.target.value)}
                >
                  {patterns.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}{p.id === lesson.picking ? ' (suggested)' : ''}</option>
                  ))}
                </select>
              </label>
              <span className="text-stage-muted">{pattern.about}</span>
            </div>
            <PickPattern slots={pattern.slots} slot={slot} />
            <PickingKey />
          </>
        )}
        {mode === 'tune' && (
          <>
            <h3 className="text-xl font-semibold">Notes heard in your recording</h3>
            <p className="max-w-prose text-stage-muted">
              The clearest note at each moment, placed where it is easiest to reach. This works best on one
              instrument picking single notes. Strumming and full bands give a rougher tab.
            </p>
            {lesson.tune && (
              <p>{lesson.tune_note}{lesson.transposed_by !== 0 && ' Easier chords do not change this tab.'}</p>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function Neck({ lesson, mode }: { lesson: Lesson; mode: Mode }) {
  const { active, slot, note, tab, playing, leftHanded } = usePlayer()
  const current = lesson.events[Math.max(active, 0)]
  if (!current) return null

  let plucked: { strings: number[]; at: number } | undefined
  const sounding = tab[note]
  if (playing && mode === 'strum' && slot >= 0 && lesson.strumming.pattern[slot] !== '-' && current.frets) {
    plucked = { strings: [0, 1, 2, 3], at: active * 8 + slot }
  } else if (playing && mode !== 'strum' && sounding) {
    plucked = {
      strings: tab.slice(Math.max(0, note - 3), note + 1).filter((n) => n.start === sounding.start).map((n) => n.string),
      at: sounding.start,
    }
  }

  return (
    <div className="mt-6">
      <Fretboard
        frets={current.frets} fingers={current.fingers} label={current.label} leftHanded={leftHanded}
        plucked={plucked} note={mode === 'tune' ? (sounding ?? null) : null}
      />
      <div className="mt-3 text-stage-muted"><FingerKey /></div>
    </div>
  )
}

function FindTune({ songId, onSongChange }: { songId: string; onSongChange: (song: Song) => void }) {
  const [error, setError] = useState('')
  return (
    <div className="mt-5 rounded-2xl bg-stage-line/50 p-4">
      <p className="mb-3">This song was added before UkeSync could hear single notes. Your chord corrections will be kept.</p>
      <button
        className="button button-primary"
        onClick={() => api.findTune(songId).then(onSongChange, (e: Error) => setError(e.message))}
      >
        Write the tab
      </button>
      {error && <p role="alert" className="mt-2">{error}</p>}
    </div>
  )
}

interface FixProps {
  lesson: Lesson
  chords: Chord[]
  editable: boolean
  onCorrect: (eventId: number, chord: string) => Promise<boolean>
}

function FixChord({ lesson, chords, editable, onCorrect }: FixProps) {
  const active = usePlayer((s) => s.active)
  const [editing, setEditing] = useState<{ id: number; label: string; chord: string } | null>(null)
  const current = lesson.events[Math.max(active, 0)]
  if (!current) return null

  return (
    <div className="mt-4 border-t border-stage-line pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-prose">{current.tip}</p>
        {editable && !editing && (
          <button
            className="button"
            onClick={() => {
              usePlayer.getState().pause()
              setEditing({ id: current.id, label: current.label, chord: current.chord })
            }}
          >
            Fix this chord
          </button>
        )}
      </div>
      {editable && editing && (
        <form
          className="mt-3 flex flex-wrap items-center gap-2"
          onSubmit={async (e) => {
            e.preventDefault()
            if (await onCorrect(editing.id, editing.chord)) setEditing(null)
          }}
        >
          <label className="flex items-center gap-2">
            Change {editing.label} to
            <select
              autoFocus
              className="min-h-10 rounded-full border border-stage-line bg-stage px-3"
              value={editing.chord}
              onChange={(e) => setEditing({ ...editing, chord: e.target.value })}
            >
              <option value="N">No chord</option>
              <optgroup label="Beginner chords">
                {chords.filter((c) => c.beginner).map((c) => <option key={c.name} value={c.name}>{c.label}</option>)}
              </optgroup>
              <optgroup label="More chords">
                {chords.filter((c) => !c.beginner).map((c) => <option key={c.name} value={c.name}>{c.label}</option>)}
              </optgroup>
            </select>
          </label>
          <button className="button button-primary">Save chord</button>
          <button type="button" className="button" onClick={() => setEditing(null)}>Cancel</button>
        </form>
      )}
    </div>
  )
}

function ChordStrip({ lesson }: { lesson: Lesson }) {
  const active = usePlayer((s) => s.active)
  const strip = useRef<HTMLOListElement>(null)

  useEffect(() => {
    const box = strip.current
    const item = box?.children[active] as HTMLElement | undefined
    if (box && item) {
      box.scrollTo({ left: item.offsetLeft - box.clientWidth / 2 + item.clientWidth / 2, behavior: 'smooth' })
    }
  }, [active])

  return (
    <ol
      ref={strip} aria-label="All chords in order"
      className="relative flex gap-1.5 overflow-x-auto p-1 pb-2 [scrollbar-color:var(--color-line)_transparent] [scrollbar-width:thin]"
    >
      {lesson.events.map((event, i) => (
        <li key={event.id} className="shrink-0" style={{ width: Math.max(64, (event.end - event.start) * 32) }}>
          <button
            aria-current={i === active ? 'true' : undefined}
            onClick={() => usePlayer.getState().seek(event.start + 0.001)}
            className={`flex h-14 w-full cursor-pointer flex-col items-start justify-center rounded-2xl border px-3 transition-[translate,background-color] duration-150 ${
              i === active ? '-translate-y-0.5 border-accent bg-accent' : 'border-line bg-panel hover:border-brand'
            }`}
          >
            <span className="text-lg leading-tight font-semibold">{event.frets ? event.label : 'Rest'}</span>
            {event.source === 'manual' && <span className="text-xs">edited</span>}
          </button>
        </li>
      ))}
    </ol>
  )
}
