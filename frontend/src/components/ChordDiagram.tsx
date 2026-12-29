import { FINGERS, STRINGS } from './Fretboard'

const ROWS = 4
const LEFT = 70
const TOP = 52
const GAP = 60
const ROW = 62

interface Props {
  frets: number[]
  fingers: number[]
  label: string
  leftHanded: boolean
  plucked: number[]
  onPluck: (string: number) => void
}

/** The chord as songbooks print it: strings upright, nut at the top, G on the left */
export function ChordDiagram({ frets, fingers, label, leftHanded, plucked, onPluck }: Props) {
  // Shapes further up the neck start at their lowest fret, which is written beside the first row
  const first = Math.max(...frets) > ROWS ? Math.min(...frets.filter(Boolean)) : 1
  const x = (string: number) => LEFT + (leftHanded ? 3 - string : string) * GAP
  const y = (fret: number) => TOP + (fret - first + 0.5) * ROW
  const spoken = STRINGS.map((s, i) => `${s} string ${frets[i] ? `fret ${frets[i]}, finger ${fingers[i]}` : 'open'}`).join('; ')

  // One finger on the same fret of several strings is a barre
  const barres = [1, 2, 3, 4].flatMap((finger) => {
    const held = [0, 1, 2, 3].filter((s) => fingers[s] === finger)
    return held.length > 1 ? [{ finger, fret: frets[held[0]], ends: [x(held[0]), x(held.at(-1)!)] }] : []
  })

  return (
    <svg viewBox={`0 0 ${LEFT * 2 + GAP * 3} ${TOP + ROW * ROWS + 44}`} role="img" aria-label={`${label}: ${spoken}`} className="mx-auto block w-full max-w-80 select-none">
      {Array.from({ length: ROWS }, (_, i) => (
        <line key={i} x1={LEFT} x2={LEFT + GAP * 3} y1={TOP + (i + 1) * ROW} y2={TOP + (i + 1) * ROW} stroke="var(--color-sky)" strokeWidth={2.5} />
      ))}
      {first === 1
        ? <rect x={LEFT - 8} y={TOP - 11} width={GAP * 3 + 16} height={13} rx={4} fill="var(--color-snow)" />
        : (
          <>
            <line x1={LEFT} x2={LEFT + GAP * 3} y1={TOP} y2={TOP} stroke="var(--color-sky)" strokeWidth={2.5} />
            <text x={LEFT - 34} y={y(first)} dy="0.35em" textAnchor="end" fontSize={19} fontWeight={650} fill="var(--color-snow)">{first}fr</text>
          </>
        )}
      {STRINGS.map((name, s) => (
        <g key={name}>
          <line x1={x(s)} x2={x(s)} y1={TOP} y2={TOP + ROW * ROWS} stroke={plucked.includes(s) ? 'var(--color-accent)' : 'var(--color-snow)'} strokeWidth={[4, 7, 6, 4][s]} />
          <text x={x(s)} y={TOP + ROW * ROWS + 30} textAnchor="middle" fontSize={20} fontWeight={700} fill="var(--color-snow)">{name}</text>
          {!frets[s] && <circle cx={x(s)} cy={TOP - 28} r={9} fill="none" stroke="var(--color-accent)" strokeWidth={3.5} />}
        </g>
      ))}
      {barres.map((b) => (
        <line key={b.finger} x1={b.ends[0]} x2={b.ends[1]} y1={y(b.fret)} y2={y(b.fret)} stroke={FINGERS[b.finger]!.fill} strokeWidth={40} strokeLinecap="round" opacity={0.55} />
      ))}
      {STRINGS.map((name, s) => frets[s] > 0 && (
        <g key={name}>
          <circle cx={x(s)} cy={y(frets[s])} r={21} fill={FINGERS[fingers[s]]!.fill} stroke="#fff" strokeWidth={2} />
          <text x={x(s)} y={y(frets[s])} dy="0.36em" textAnchor="middle" fontSize={23} fontWeight={700} fill={FINGERS[fingers[s]]!.text}>{fingers[s]}</text>
        </g>
      ))}
      {STRINGS.map((name, s) => (
        <rect key={name} x={x(s) - GAP / 2} y={0} width={GAP} height={TOP + ROW * ROWS + 44} fill="transparent" className="cursor-pointer" onPointerDown={() => onPluck(s)} />
      ))}
    </svg>
  )
}
