import type { Beat } from '../types'

export const ARROWS: Record<Beat, string> = { D: '↓', U: '↑', '-': '·', A: '↓', s: '↓', X: '×' }
const STROKES: Record<Beat, string> = { D: 'down', U: 'up', '-': 'rest', A: 'strong down', s: 'soft down', X: 'muted' }
const SIZES: Partial<Record<Beat, string>> = { A: 'text-5xl font-extrabold', s: 'text-xl opacity-80' }
const COUNTS = ['1', '&', '2', '&', '3', '&', '4', '&']

/** The picking hand: one finger looks after each string. */
export const PICKING_FINGERS = [
  { letter: 'T', name: 'Thumb', string: 'G' },
  { letter: 'I', name: 'Index', string: 'C' },
  { letter: 'M', name: 'Middle', string: 'E' },
  { letter: 'R', name: 'Ring', string: 'A' },
]

export function StrumPattern({ pattern, slot, counts = COUNTS }: { pattern: Beat[]; slot: number; counts?: string[] }) {
  return (
    <ol aria-label="Strumming pattern" className="grid max-w-md gap-1" style={{ gridTemplateColumns: `repeat(${pattern.length}, minmax(0, 1fr))` }}>
      {pattern.map((stroke, i) => (
        <li key={i} aria-label={`${counts[i]}: ${STROKES[stroke]}`} className="text-center">
          <span
            className={`grid h-14 place-items-center rounded-xl ${SIZES[stroke] ?? 'text-3xl'} transition-colors duration-75 ${
              i === slot ? 'bg-accent text-ink' : 'bg-stage-line/70'
            } ${stroke === '-' ? 'opacity-60' : ''}`}
          >
            {ARROWS[stroke]}
          </span>
          <span className={`text-stage-muted ${pattern.length > 8 ? 'text-xs' : 'text-sm'}`}>{counts[i]}</span>
        </li>
      ))}
    </ol>
  )
}

/** One bar of a picking pattern as tab. Each mark names the finger that plucks. */
export function PickPattern({ slots, slot, thumb = false }: { slots: number[][]; slot: number; /** The thumb plays every string */ thumb?: boolean }) {
  const finger = (string: number) => PICKING_FINGERS[thumb ? 0 : string]
  const spoken = slots
    .map((strings, i) => strings.length && `${COUNTS[i]}: ${strings.map((s) => thumb ? `Thumb on ${PICKING_FINGERS[s].string}` : finger(s).name).join(' and ')}`)
    .filter(Boolean)
    .join(', ')
  return (
    <div role="img" aria-label={`Picking pattern. ${spoken}`} className="max-w-md">
      <div className="grid grid-cols-[1.5rem_repeat(8,minmax(0,1fr))]">
        {[3, 2, 1, 0].map((string) => (
          <div key={string} className="contents">
            <span className="self-center text-sm font-semibold text-stage-muted">{PICKING_FINGERS[string].string}</span>
            {slots.map((strings, i) => (
              <span
                key={i}
                className={`relative grid h-9 place-items-center before:absolute before:inset-x-0 before:top-1/2 before:h-px before:bg-stage-muted/60 ${
                  i === slot ? 'bg-stage-line' : ''
                }`}
              >
                {strings.includes(string) && (
                  <span
                    className={`relative grid size-7 place-items-center rounded-full text-sm font-bold ${
                      i === slot ? 'bg-accent text-ink' : 'bg-stage-text text-ink'
                    }`}
                  >
                    {finger(string).letter}
                  </span>
                )}
              </span>
            ))}
          </div>
        ))}
        <span />
        {COUNTS.map((count, i) => (
          <span key={i} className="pt-1 text-center text-sm text-stage-muted">{count}</span>
        ))}
      </div>
    </div>
  )
}

export function PickingKey({ thumb = false }: { thumb?: boolean }) {
  if (thumb) return <p className="text-sm text-stage-muted"><strong className="text-stage-text">T</strong> Your thumb plays every string</p>
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-stage-muted">
      {PICKING_FINGERS.map((f) => (
        <li key={f.letter}>
          <strong className="text-stage-text">{f.letter}</strong> {f.name}, {f.string} string
        </li>
      ))}
    </ul>
  )
}
