import { useId } from 'react'

const SKIES = [
  ['#5b4bc4', '#c77bd0', '#ffb09c'], ['#3b3fa6', '#8f6be0', '#f59ac0'], ['#2f5bb7', '#7fa4ee', '#ffc9a8'],
  ['#48288f', '#b257c9', '#ff9d86'], ['#24408f', '#6d7fe6', '#e7a6e6'],
]
const LEAVES = [[-30, 4], [-26, -12], [-12, -20], [6, -21], [22, -13], [29, 2], [18, 12], [-18, 13]]

/** Cover art drawn from the song’s id, so it keeps its own evening whatever it is called */
export function Cover({ id: song, className = '' }: { id: string; className?: string }) {
  const id = useId()
  const seed = [...song].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7)
  const pick = (shift: number, span: number) => (seed >>> shift) % span
  const sky = SKIES[pick(7, SKIES.length)]
  const palms = [
    { x: 24 + pick(3, 14), y: 88 + pick(5, 10), size: 0.8 },
    { x: 118 + pick(9, 18), y: 58 + pick(11, 14), size: 1.25 },
    { x: 58 + pick(13, 26), y: 106, size: 0.6 },
  ]
  return (
    <svg viewBox="0 0 160 160" preserveAspectRatio="xMidYMax slice" className={`block ${className}`} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">{sky.map((c, i) => <stop key={c} stopColor={c} offset={i * 0.36} />)}</linearGradient>
      </defs>
      <path d="M0 0H160V160H0Z" fill={`url(#${id})`} />
      <circle cx={46 + pick(4, 60)} cy={96} r={17} fill="#fff1d6" opacity={0.75} />
      <path d="M0 116Q34 98 74 112T160 104V160H0Z" fill="#5a3b8c" opacity={0.6} />
      <g fill="#1c1444">
        {palms.map((p) => (
          <g key={p.x} transform={`translate(${p.x} ${p.y}) scale(${p.size})`}>
            <path d="M-2 0Q4 40 0 110H6Q8 40 2 0Z" />
            {LEAVES.map(([x, y]) => <path key={`${x}${y}`} d={`M0 0Q${x * 0.5} ${y - 9} ${x} ${y + 5}Q${x * 0.5} ${y + 1} 0 0Z`} />)}
          </g>
        ))}
        <path d="M0 136Q18 124 36 134T78 130T122 134T160 126V160H0Z" />
      </g>
    </svg>
  )
}
