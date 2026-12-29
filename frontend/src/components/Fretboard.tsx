import { motion } from 'motion/react'

export const STRINGS = ['G', 'C', 'E', 'A']
export const FINGERS = [
  null,
  { name: 'Index', fill: 'var(--color-index)', text: 'var(--color-ink)' },
  { name: 'Middle', fill: 'var(--color-middle)', text: 'var(--color-ink)' },
  { name: 'Ring', fill: 'var(--color-ring)', text: 'var(--color-ink)' },
  { name: 'Little', fill: 'var(--color-little)', text: '#fff' },
]
const INLAYS = [5, 7, 10, 12]

const HEIGHT = 200
const NUT = 72
const TOP = 28
const GAP = 48

interface Props {
  frets: number[] | null
  fingers: number[] | null
  label: string
  leftHanded: boolean
  fretCount?: number
  width?: number
  /** Strings sounding now. A new `at` makes them ring again. */
  plucked?: { strings: number[]; at: number }
  /** A single note to point at, for tunes */
  note?: { string: number; fret: number; slide?: number | null } | null
  /** Notes of a scale to choose from */
  spots?: { string: number; fret: number; name: string; root?: boolean }[]
  /** Makes the strings playable with a click */
  onPluck?: (string: number) => void
  onSpot?: (string: number, fret: number) => void
}

/** The neck as it looks lying across your lap: A string on top, nut at the left
 *  (at the right when left-handed). Frets narrow towards the body, as on a real one. */
export function Fretboard({
  frets, fingers, label, leftHanded, fretCount = 12, width = 1000, plucked, note, spots, onPluck, onSpot,
}: Props) {
  const neck = width - NUT - 14
  const scale = neck / (1 - 2 ** (-fretCount / 12))
  const wire = (fret: number) => NUT + scale * (1 - 2 ** (-fret / 12))
  const across = (x: number) => (leftHanded ? width - x : x)
  const stringY = (string: number) => TOP + (3 - string) * GAP
  const fretX = (fret: number) => across(fret === 0 ? NUT - 18 : (wire(fret - 1) + wire(fret)) / 2)
  const isPlucked = (string: number) => plucked?.strings.includes(string) ?? false

  const description = frets
    ? `${label}: ${STRINGS.map((s, i) => `${s} string ${frets[i] ? `fret ${frets[i]}` : 'open'}`).join(', ')}`
    : label

  return (
    <svg viewBox={`0 0 ${width} ${HEIGHT}`} role="img" aria-label={description} className="block w-full select-none">
      <rect x={leftHanded ? 0 : NUT} y={6} width={width - NUT} height={HEIGHT - 12} fill="var(--uke-board)" />
      {/* Grain */}
      {[24, 63, 88, 117, 149, 181].map((y, i) => (
        <path
          key={y} d={`M${leftHanded ? 0 : NUT} ${y} q ${width / 4} ${i % 2 ? 7 : -7} ${width / 2} 0 t ${width / 2 - NUT} 0`}
          fill="none" stroke="var(--uke-grain)" strokeWidth={1.5} opacity={0.7}
        />
      ))}
      {INLAYS.filter((f) => f <= fretCount).map((fret) =>
        (fret === 12 ? [TOP + GAP / 2, TOP + 2.5 * GAP] : [TOP + 1.5 * GAP]).map((y) => (
          <circle key={`${fret}-${y}`} cx={fretX(fret)} cy={y} r={7} fill="var(--uke-nut)" opacity={0.6} />
        )),
      )}
      {Array.from({ length: fretCount }, (_, i) => (
        <rect key={i} x={across(wire(i + 1)) - 1.5} y={6} width={3} height={HEIGHT - 12} fill="var(--uke-fret)" />
      ))}
      <rect x={across(NUT) - 4} y={3} width={8} height={HEIGHT - 6} rx={2} fill="var(--uke-nut)" />
      {STRINGS.map((name, string) => (
        <g key={name}>
          <line
            key={isPlucked(string) ? plucked!.at : 'still'}
            className={isPlucked(string) ? 'ringing' : undefined}
            x1={across(NUT)} x2={across(width)} y1={stringY(string)} y2={stringY(string)}
            stroke={isPlucked(string) ? '#e9b9dc' : '#faf6fa'} strokeWidth={[2.2, 3.4, 2.8, 2][string]}
          />
          <rect x={across(20) - 19} y={stringY(string) - 18} width={38} height={36} rx={14} fill="var(--color-raised)" />
          <text
            x={across(20)} y={stringY(string)} dy="0.35em" textAnchor="middle"
            fontSize={20} fontWeight={650} fill="currentColor"
          >
            {name}
          </text>
          {onPluck && (
            <rect
              x={0} y={stringY(string) - GAP / 2} width={width} height={GAP} fill="transparent"
              className="cursor-pointer" onPointerDown={() => onPluck(string)}
            />
          )}
        </g>
      ))}
      {spots?.map(({ string, fret, name, root }) => (
        <g key={`${string} ${fret}`} transform={`translate(${fretX(fret)} ${stringY(string)})`} className={onSpot && 'cursor-pointer'} onPointerDown={() => onSpot?.(string, fret)}>
          <circle r={19} fill={root ? 'var(--color-accent)' : 'var(--color-snow)'} stroke="var(--color-ink)" strokeWidth={2} />
          <text dy="0.36em" textAnchor="middle" fontSize={18} fontWeight={750} fill="var(--color-ink)">{name}</text>
        </g>
      ))}
      <g className="pointer-events-none">
        {frets &&
          STRINGS.map((name, string) => {
            const fret = frets[string]
            const finger = FINGERS[fingers?.[string] ?? 0]
            return (
              <motion.g
                key={name}
                initial={false}
                animate={{ x: fretX(fret), y: stringY(string), opacity: note ? 0.4 : 1 }}
                transition={{ type: 'spring', stiffness: 700, damping: 45 }}
              >
                {finger ? (
                  <>
                    <circle r={19} fill={finger.fill} stroke="#fff" strokeWidth={isPlucked(string) ? 5 : 2} />
                    <text dy="0.36em" textAnchor="middle" fontSize={21} fontWeight={700} fill={finger.text}>
                      {fingers![string]}
                    </text>
                  </>
                ) : (
                  <circle
                    r={8} fill={isPlucked(string) ? 'var(--color-accent)' : 'none'}
                    stroke="var(--color-accent)" strokeWidth={3}
                  />
                )}
              </motion.g>
            )
          })}
        {note?.slide != null && (
          <g>
            <line
              x1={fretX(note.fret)} x2={fretX(note.slide)} y1={stringY(note.string)} y2={stringY(note.string)}
              stroke="var(--color-accent)" strokeWidth={10} strokeLinecap="round" opacity={0.7}
            />
            <g transform={`translate(${fretX(note.slide)} ${stringY(note.string)})`}>
              <circle r={21} fill="var(--color-ink)" stroke="var(--color-accent)" strokeWidth={4} />
              <text dy="0.36em" textAnchor="middle" fontSize={21} fontWeight={750} fill="#fff">{note.slide}</text>
            </g>
          </g>
        )}
        {note && (
          <g transform={`translate(${fretX(note.fret)} ${stringY(note.string)})`}>
            <circle r={note.fret ? 21 : 15} fill="var(--color-accent)" stroke="#fff" strokeWidth={3} />
            <text dy="0.36em" textAnchor="middle" fontSize={21} fontWeight={750} fill="var(--color-ink)">
              {note.fret}
            </text>
          </g>
        )}
      </g>
    </svg>
  )
}

export function FingerKey() {
  return (
    <ul className="flex flex-wrap gap-2 text-sm">
      {FINGERS.slice(1).map((finger, i) => (
        <li key={finger!.name} className="flex min-h-9 items-center gap-2 rounded-full border border-line bg-panel pr-3.5 pl-2 text-snow">
          <span
            className="grid size-5 place-items-center rounded-full text-xs font-bold"
            style={{ background: finger!.fill, color: finger!.text }}
          >
            {i + 1}
          </span>
          {finger!.name}
        </li>
      ))}
      <li className="flex min-h-9 items-center gap-2 rounded-full border border-line bg-panel px-3 text-snow">
        <span className="size-3.5 rounded-full border-2 border-accent" /> Open string
      </li>
    </ul>
  )
}
