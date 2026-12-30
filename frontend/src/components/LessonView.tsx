import { useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../api'
import { usePlayer, type Mode } from '../store'
import { useWide } from '../useWide'
import type { Chord, Lesson, Song } from '../types'
import { FretByFret } from './FretByFret'
import { FingerKey, Fretboard } from './Fretboard'
import { Icon } from './Icon'
import { StrumPattern } from './Patterns'
import { Player } from './Player'
import { RenameSong } from './RenameSong'
import { SongWords } from './SongWords'
import { SongHeart, SongStars } from './SongMarks'
import { isDemo } from './songSearch'
import { SoundHole } from './SoundHole'
import { Switch } from './Switch'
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
  onSongChange: (song: Song) => void
  /** Opens the list, to add a song */
  onAdd: () => void
  /** Shown within a song's own page, which has its heart and stars */
  marked?: boolean
}

export function LessonView({ songId, chords, onSongChange, onAdd, marked }: Props) {
  const [lesson, setLesson] = useState<Lesson | null>(null)
  const [simplify, setSimplify] = useState(false)
  const [why, setWhy] = useState(false)
  const [renaming, setRenaming] = useState(false)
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
    return <div className="stage p-6"><p role={error ? 'alert' : undefined}>{error || 'Loading lesson…'}</p></div>
  }

  const listenAgain = () => void api.findTune(songId).then(onSongChange, (e: Error) => setError(e.message))

  return (
    <article aria-label={lesson.title} className="space-y-4">
      {error && <p role="alert" className="rounded-2xl bg-alert px-4 py-2 text-white">{error}</p>}

      <Player key={songId} lesson={lesson}>
        <header className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            {renaming ? (
              <RenameSong
                id={songId} title={lesson.title} onClose={() => setRenaming(false)}
                onRenamed={(song) => { setLesson({ ...lesson, title: song.title }); onSongChange(song) }}
              />
            ) : <h2 className="truncate text-2xl font-bold">{lesson.title}</h2>}
            <div className="mt-0.5 flex flex-wrap items-center gap-x-5 text-stage-muted">
              <p className="flex items-center gap-2"><Icon name="clock" className="size-5" />{lesson.key} • {Math.round(lesson.tempo)} BPM</p>
              {!marked && <SongStars id={songId} title={lesson.title} />}
            </div>
          </div>
          {!marked && <SongHeart id={songId} title={lesson.title} />}
          <More
            actions={[
              ...(isDemo(lesson) ? [] : [{ name: 'Rename', about: 'Call this song something else', run: () => setRenaming(true) }]),
              { name: 'Half tempo', about: 'If the beat feels twice too fast', run: () => save(api.changeTempo(songId, 'half')) },
              { name: 'Double tempo', about: 'If the beat feels twice too slow', run: () => save(api.changeTempo(songId, 'double')) },
              { name: 'Add another song', about: 'Get the chords and tab for a new recording', run: onAdd },
              ...(lesson.tune ? [{ name: 'Listen again', about: 'Writes the tab and chords again. If you fixed any chords, all the chords are kept.', run: listenAgain }] : []),
            ]}
          />
        </header>
      </Player>

      <SongWords key={`words-${songId}`} id={songId} title={lesson.title} />

      <section aria-label="What to play" className="stage space-y-4 p-3 sm:p-4">
        <Stage lesson={lesson} choice={
          <div role="group" aria-label="How to play" className="flex flex-wrap gap-2">
            {MODES.map((m) => (
              <button key={m.id} className="button" aria-pressed={mode === m.id} onClick={() => usePlayer.setState({ mode: m.id })}>
                {m.name}
              </button>
            ))}
          </div>
        }>
          {mode === 'strum' ? (
            <>
              <h3 className="flex items-center gap-2 text-xl font-semibold">
                <span>{lesson.strumming.name} <span className="text-lg font-normal text-stage-muted">(suggested)</span></span>
                <button
                  className="grid size-8 cursor-pointer place-items-center rounded-full text-stage-muted hover:bg-brand-soft" aria-expanded={why}
                  aria-label="About this strumming" title="About this strumming" onClick={() => setWhy(!why)}
                >
                  <Icon name="info" className="size-5" />
                </button>
              </h3>
              {why && <p className="text-stage-muted">A pattern that fits this song’s beat. The player in your recording may strum it differently.</p>}
              <StrumPattern pattern={lesson.strumming.pattern} slot={slot} />
            </>
          ) : lesson.tune ? (
            <>
              <h3 className="text-xl font-semibold">{TUNES[lesson.tune_from].title}</h3>
              {tab.length ? <><TabLane tab={tab} events={lesson.events} /><FretByFret tab={tab} /></> : <p>No clear notes were found in this recording.</p>}
              <p className="text-stage-muted">
                {TUNES[lesson.tune_from].about} {lesson.tune_note}
                {lesson.transposed_by !== 0 && ' Easy Mode does not change this tab.'}
              </p>
            </>
          ) : (
            <FindTune songId={songId} onSongChange={onSongChange} />
          )}
        </Stage>
        <Neck lesson={lesson} mode={mode} />
        <FixChord
          lesson={lesson} chords={chords} editable={!simplify}
          onCorrect={(id, chord) => save(api.correct(songId, id, chord))}
        />
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <FingerKey />
        <Switch name="Easy Mode" on={simplify} onChange={setSimplify} title="Changes the key to one with easier chords" />
      </div>

      <section aria-label="The whole song" className="stage space-y-4 p-4 sm:p-5">
        <h3 className="text-lg font-semibold">All the chords</h3>
        <ChordStrip lesson={lesson} />
        {mode === 'tune' && tab.length > 0 && <WrittenTune tab={tab} />}
        {lesson.chords_suggested && (
          <p className="text-stage-muted">This recording is a tune with no chords in it, so these are chords that go with the tune.</p>
        )}
        {simplify && (
          <p>{lesson.transposed_by === 0 ? 'These are already the easiest chords for this song.' : lesson.pitch_note}</p>
        )}
      </section>
    </article>
  )
}

/** The three dots: changes to the lesson that are seldom needed */
function More({ actions }: { actions: { name: string; about: string; run: () => void }[] }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])
  return (
    <div
      ref={box} className="relative shrink-0"
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !open) return
        setOpen(false)
        box.current?.querySelector('button')?.focus()
      }}
      onBlur={(e) => { if (e.relatedTarget && !box.current?.contains(e.relatedTarget)) setOpen(false) }}
    >
      <button
        className="grid size-11 cursor-pointer place-items-center rounded-full hover:bg-brand-soft" aria-expanded={open}
        aria-label="More for this song" title="More for this song" onClick={() => setOpen(!open)}
      >
        <Icon name="more" className="size-6 stroke-3" />
      </button>
      {open && (
        <ul className="absolute top-12 right-0 z-15 w-72 rounded-2xl border border-stage-line bg-raised p-2 shadow-2xl">
          {actions.map((a) => (
            <li key={a.name}>
              <button className="w-full cursor-pointer rounded-xl px-3 py-2 text-left hover:bg-brand-soft" onClick={() => { setOpen(false); a.run() }}>
                <span className="block font-semibold">{a.name}</span>
                <span className="block text-sm text-stage-muted">{a.about}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** The chord sounding now, beside whatever the hands are doing with it */
function Stage({ lesson, choice, children }: { lesson: Lesson; choice: React.ReactNode; children: React.ReactNode }) {
  const { active, slot, counting, time } = usePlayer()
  const index = Math.max(active, 0)
  const current = lesson.events[index]
  const next = lesson.events.slice(index + 1).find((e) => e.frets)

  return (
    <section aria-label="Now playing" className="grid relative items-center gap-x-6 gap-y-4 md:grid-cols-[11.5rem_minmax(0,1fr)]">
      {current ? (
        <div className="mx-auto w-full max-w-36">
          <SoundHole
            label={counting ? String(counting) : current.frets ? current.label : 'Rest'}
            progress={(time - current.start) / (current.end - current.start)}
            beat={slot < 0 ? -1 : slot >> 1}
            chordKey={index}
          />
          <p className="mt-1 text-center text-lg text-stage-muted">
            {next ? <>then <strong className="text-accent">{next.label}</strong></> : 'last chord'}
          </p>
        </div>
      ) : <p>No chords were found in this recording.</p>}
      <div className="flex min-w-0 flex-col gap-3">
        <div className="self-start lg:absolute lg:top-0 lg:right-0">{choice}</div>
        {children}
      </div>
    </section>
  )
}

function Neck({ lesson, mode }: { lesson: Lesson; mode: Mode }) {
  const wide = useWide()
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
    <Fretboard
      width={wide ? 1400 : 1000}
      frets={current.frets} fingers={current.fingers} label={current.label} leftHanded={leftHanded}
      plucked={plucked} note={mode === 'tune' ? (sounding ?? null) : null}
    />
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
    <div className="rounded-2xl bg-brand-soft/70 px-4 py-2.5">
      <div className="flex min-h-10 flex-wrap items-center gap-x-4 gap-y-2">
        <p className="flex min-w-0 flex-1 basis-60 items-center gap-3">
          <Icon name="bulb" className="size-6 text-[#ffd451]" /><span><span className="font-semibold">Tip:</span> {current.tip}</span>
        </p>
        {editable && !editing && (
          <button
            className="button gap-2"
            onClick={() => {
              usePlayer.getState().pause()
              setEditing({ id: current.id, label: current.label, chord: current.chord })
            }}
          >
            <Icon name="wrench" className="size-4.5" />Fix this chord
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
