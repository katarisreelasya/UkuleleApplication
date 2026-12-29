import { useEffect, useMemo, useRef } from 'react'
import { usePlayer } from '../store'
import type { LessonEvent, TabNote } from '../types'

const PER_SECOND = 130 // pixels
const PLAYHEAD = 96
const ROW = 34
const TOP = 34
const WINDOW = 4 // seconds; notes are drawn a few windows at a time

/** A slide is written as in printed tab: 4/9 is pluck fret 4, then slide to 9 */
export const fretText = (note: TabNote) => (note.slide == null ? `${note.fret}` : `${note.fret}/${note.slide}`)

/** Tab that scrolls towards a fixed playhead, in time with the song. */
export function TabLane({ tab, events }: { tab: TabNote[]; events: LessonEvent[] }) {
  const roll = useRef<HTMLDivElement>(null)
  const chunk = usePlayer((s) => Math.floor(s.time / WINDOW))
  const current = usePlayer((s) => (s.note >= 0 ? s.tab[s.note]?.start : undefined))

  useEffect(() => {
    let frame = 0
    const follow = () => {
      if (roll.current) {
        roll.current.style.transform = `translateX(${PLAYHEAD - usePlayer.getState().now() * PER_SECOND}px)`
      }
      frame = requestAnimationFrame(follow)
    }
    follow()
    return () => cancelAnimationFrame(frame)
  }, [])

  const from = (chunk - 1) * WINDOW
  const to = (chunk + 4) * WINDOW
  const notes = useMemo(() => tab.filter((n) => n.start >= from && n.start < to), [tab, from, to])
  const chords = useMemo(() => events.filter((e) => e.end > from && e.start < to), [events, from, to])

  return (
    <div
      role="img" aria-label="Scrolling tab. Numbers are frets, and lines are the A, E, C and G strings."
      className="relative overflow-hidden rounded-2xl bg-[#0e1f2f]" style={{ height: TOP + ROW * 4 + 6 }}
    >
      {['A', 'E', 'C', 'G'].map((name, row) => (
        <div
          key={name} className="absolute inset-x-0 h-px bg-stage-muted/50"
          style={{ top: TOP + row * ROW + ROW / 2 }}
        />
      ))}
      <div ref={roll} className="absolute inset-y-0 left-0 will-change-transform">
        {chords.map((event) => (
          <div
            key={event.id} className="absolute top-0 h-full border-l border-stage-line pl-2 font-semibold whitespace-nowrap text-stage-muted"
            style={{ left: event.start * PER_SECOND - 16 }}
          >
            {event.frets ? event.label : ''}
          </div>
        ))}
        {notes.map((note) => {
          const sounding = note.start === current
          return (
            <span
              key={`${note.start}-${note.string}`}
              className={`absolute grid h-8 min-w-8 -translate-x-1/2 place-items-center rounded-full text-lg font-bold ${note.slide == null ? '' : 'px-2'} transition-[scale,background-color] duration-100 ${
                sounding ? 'scale-125 bg-accent text-ink' : 'bg-brand text-white'
              }`}
              style={{ left: note.start * PER_SECOND, top: TOP + (3 - note.string) * ROW + 1 }}
            >
              {fretText(note)}
            </span>
          )
        })}
      </div>
      <div className="absolute inset-y-0 left-0 w-8 bg-[#0e1f2f]">
        {['A', 'E', 'C', 'G'].map((name, row) => (
          <span key={name} className="absolute w-full text-center text-sm font-semibold" style={{ top: TOP + row * ROW + 7 }}>
            {name}
          </span>
        ))}
      </div>
      <div className="absolute inset-y-0 w-0.5 bg-accent/80" style={{ left: PLAYHEAD }} />
    </div>
  )
}
