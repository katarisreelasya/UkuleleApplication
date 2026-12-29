import { useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../api'
import { usePlayer, type Mode } from '../store'
import type { Chord, Lesson, Song } from '../types'
import { FingerKey, Fretboard } from './Fretboard'
import { StrumPattern } from './Patterns'
import { Player } from './Player'
import { SoundHole } from './SoundHole'
import { TabLane } from './TabLane'
import { WrittenTune } from './WrittenTune'

const TUNES: Record<Lesson['tune_from'], { title: string; about: string }> = {
  singing: {
    title: 'The tune being sung',
    about: 'The singer was separated from the instruments, and the sung notes are written here as tab.',
  },
  picking: {
    title: 'The tune being picked',
    about: 'A slash is a slide: for 4/9, pluck fret 4 and slide up to 9.',
  },
  notes: {
    title: 'Notes heard in your recording',
    about: 'No singer or single tune was found, so this is the clearest note at each moment. Expect a rougher tab.',
  },
}

const MODES: { id: Mode; name: string }[] = [
  { id: 'strum', name: 'Strum chords' },
  { id: 'tune', name: 'Pick the tune' },
]

interface Props {
  songId: string
  chords: Chord[]
  /** The button that opens the song list */
  menu: React.ReactNode
  onSongChange: (song: Song) => void
}

export function LessonView({ songId, chords, menu, onSongChange }: Props) {
  const [lesson, setLesson] = useState<Lesson | null>(null)
  const [simplify, setSimplify] = useState(false)
  const [error, setError] = useState('')
  const mode = usePlayer((s) => s.mode)
  const slot = usePlayer((s) => s.slot)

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

  const tab = useMemo(() => (mode === 'tune' ? (lesson?.tune ?? []) : []), [lesson, mode])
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

  if (!lesson) {
    return <div className="stage flex items-center gap-4 p-4 sm:p-6">{menu}<p role={error ? 'alert' : undefined}>{error || 'Loading lesson…'}</p></div>
  }

  return (
    <article aria-label={lesson.title} className="stage space-y-5 overflow-hidden p-4 sm:p-6">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-3">
        {menu}
        <div className="min-w-0 flex-1 basis-48">
          <h2 className="truncate text-2xl font-bold sm:text-3xl">{lesson.title}</h2>
          <p className="text-stage-muted">{lesson.key}, {Math.round(lesson.tempo)} BPM</p>
        </div>
        <div role="group" aria-label="How to play" className="flex gap-1">
          {MODES.map((m) => (
            <button key={m.id} className="button h-11" aria-pressed={mode === m.id} onClick={() => usePlayer.setState({ mode: m.id })}>
              {m.name}
            </button>
          ))}
        </div>
      </header>
      {error && <p role="alert" className="rounded-2xl bg-alert px-4 py-2 text-white">{error}</p>}

      <Player key={songId} lesson={lesson} />
      <ChordStrip lesson={lesson} />
      <Stage lesson={lesson}>
        {mode === 'strum' ? (
          <>
            <h3 className="text-xl font-semibold">
              {lesson.strumming.name} <span className="text-base font-normal text-stage-muted">(suggested)</span>
            </h3>
            <StrumPattern pattern={lesson.strumming.pattern} slot={slot} />
          </>
        ) : lesson.tune ? (
          <>
            <h3 className="text-xl font-semibold">{TUNES[lesson.tune_from].title}</h3>
            {tab.length ? <TabLane tab={tab} events={lesson.events} /> : <p>No clear notes were found in this recording.</p>}
            <p className="text-stage-muted">
              {TUNES[lesson.tune_from].about} {lesson.tune_note}
              {lesson.transposed_by !== 0 && ' Easier chords do not change this tab.'}
            </p>
          </>
        ) : (
          <FindTune songId={songId} onSongChange={onSongChange} />
        )}
      </Stage>
      <Neck lesson={lesson} mode={mode} />
      {mode === 'tune' && tab.length > 0 && <WrittenTune tab={tab} />}

      <div className="space-y-4 border-t border-stage-line pt-4">
        <FixChord
          lesson={lesson} chords={chords} editable={!simplify}
          onCorrect={(id, chord) => save(api.correct(songId, id, chord))}
        />
        {lesson.chords_suggested && (
          <p className="text-stage-muted">This recording is a tune with no chords in it, so these are chords that go with the tune.</p>
        )}
        {simplify && (
          <p>{lesson.transposed_by === 0 ? 'These are already the easiest chords for this song.' : lesson.pitch_note}</p>
        )}
        <div role="group" aria-label="Change this lesson" className="flex flex-wrap gap-1">
          <button className="button" aria-pressed={simplify} onClick={() => setSimplify(!simplify)}>Easier chords</button>
          <button className="button" onClick={() => save(api.changeTempo(songId, 'half'))}>Half tempo</button>
          <button className="button" onClick={() => save(api.changeTempo(songId, 'double'))}>Double tempo</button>
        </div>
        {mode === 'tune' && lesson.tune && <ListenAgain songId={songId} onSongChange={onSongChange} />}
      </div>
    </article>
  )
}

/** The chord sounding now, beside whatever the hands are doing with it */
function Stage({ lesson, children }: { lesson: Lesson; children: React.ReactNode }) {
  const { active, slot, counting, time } = usePlayer()
  const index = Math.max(active, 0)
  const current = lesson.events[index]
  const next = lesson.events.slice(index + 1).find((e) => e.frets)

  return (
    <section aria-label="Now playing" className="grid items-center gap-6 md:grid-cols-[12rem_minmax(0,1fr)]">
      {current ? (
        <div className="mx-auto w-full max-w-48">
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
      ) : <p>No chords were found in this recording.</p>}
      <div className="min-w-0 space-y-3">{children}</div>
    </section>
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
    <div>
      <Fretboard
        frets={current.frets} fingers={current.fingers} label={current.label} leftHanded={leftHanded}
        plucked={plucked} note={mode === 'tune' ? (sounding ?? null) : null}
      />
      <div className="mt-3 text-stage-muted"><FingerKey /></div>
    </div>
  )
}

function ListenAgain({ songId, onSongChange }: { songId: string; onSongChange: (song: Song) => void }) {
  const [error, setError] = useState('')
  return (
    <p className="flex flex-wrap items-center gap-3 text-stage-muted">
      <button
        className="button"
        onClick={() => api.findTune(songId).then(onSongChange, (e: Error) => setError(e.message))}
      >
        Listen again
      </button>
      {error || 'Writes the tab and chords again. If you fixed any chords, all the chords are kept.'}
    </p>
  )
}

function FindTune({ songId, onSongChange }: { songId: string; onSongChange: (song: Song) => void }) {
  const [error, setError] = useState('')
  return (
    <div className="rounded-2xl bg-stage-line/50 p-4">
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
    <div>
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
                {chords.filter((c) => !c.beginner && c.in_songs).map((c) => <option key={c.name} value={c.name}>{c.label}</option>)}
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
      className="relative flex gap-1.5 overflow-x-auto p-1 pb-2 [scrollbar-color:var(--color-stage-line)_transparent] [scrollbar-width:thin]"
    >
      {lesson.events.map((event, i) => (
        <li key={event.id} className="shrink-0" style={{ width: Math.max(64, (event.end - event.start) * 32) }}>
          <button
            aria-current={i === active ? 'true' : undefined}
            onClick={() => usePlayer.getState().seek(event.start + 0.001)}
            className={`flex h-14 w-full cursor-pointer flex-col items-start justify-center rounded-2xl border px-3 transition-[translate,background-color] duration-150 ${
              i === active ? '-translate-y-0.5 border-accent bg-accent text-ink' : 'border-stage-line bg-stage-line/40 hover:border-stage-muted'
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
