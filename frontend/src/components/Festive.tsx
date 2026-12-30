/** Two small touches from home: a marigold garland for the login page, and a lotus for the side menu */
import { useId } from 'react'

const Marigold = ({ x, y, r = 4.8, deep }: { x: number; y: number; r?: number; deep?: boolean }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={r} fill={deep ? '#f26a1b' : '#ffb21f'} stroke={deep ? '#c94a0c' : '#e58a00'} strokeWidth={r * 0.2} strokeDasharray={`${r * 0.5} ${r * 0.22}`} />
    <circle r={r * 0.45} fill={deep ? '#ffb21f' : '#f26a1b'} />
  </g>
)
const MangoLeaf = ({ x, y, turn = 0, size = 1 }: { x: number; y: number; turn?: number; size?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
    <path d="M0 0C6 6 6 14 0 23C-6 14-6 6 0 0Z" fill="#3c9a55" stroke="#1f6b3a" strokeWidth={0.8} /><path d="M0 2V19" stroke="#8fdc9a" strokeWidth={0.8} />
  </g>
)

/** A toran: the string of marigolds and mango leaves hung over a doorway to welcome people */
export function Toran({ className = '' }: { className?: string }) {
  const id = useId()
  const string = Array.from({ length: 9 }, (_, i) => [i * 8, 5 + 10 * (1 - ((i - 4) / 4) ** 2)])
  return (
    <svg className={`pointer-events-none absolute inset-x-0 top-0 h-10 w-full ${className}`} aria-hidden>
      <defs>
        <pattern id={id} width={64} height={40} patternUnits="userSpaceOnUse">
          {[0, 64].map((x) => <g key={x}><MangoLeaf x={x} y={6} size={1.25} /><MangoLeaf x={x} y={5} turn={28} /><MangoLeaf x={x} y={5} turn={-28} /></g>)}
          <MangoLeaf x={32} y={16} size={0.75} />
          {string.map(([x, y], i) => <Marigold key={x} x={x} y={y} r={i % 8 ? 4.6 : 6} deep={i % 2 === 0} />)}
        </pattern>
      </defs>
      <rect width="100%" height={40} fill={`url(#${id})`} />
    </svg>
  )
}

export const Lotus = ({ className = '' }: { className?: string }) => (
  <svg viewBox="-60 -52 120 60" className={className} aria-hidden>
    <g stroke="#7a1238" strokeWidth={1.500}>
      {[[-74, '#ff9fc2'], [74, '#ff9fc2'], [-48, '#ff7fb0'], [48, '#ff7fb0'], [-23, '#ff9fc2'], [23, '#ff9fc2'], [0, '#ffd0e0']].map(([turn, colour]) => (
        <path key={turn} d="M0 0C-15-16-13-34 0-48C13-34 15-16 0 0Z" fill={colour as string} transform={`rotate(${turn})`} />
      ))}
    </g>
  </svg>
)
