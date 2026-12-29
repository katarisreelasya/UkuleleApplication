import { motion } from 'motion/react'

const INLAYS = 32
const RADIUS = 104
const AROUND = 2 * Math.PI * RADIUS

interface Props {
  /** Big text in the middle: a chord, or a count-in number */
  label: string
  /** 0 to 1: how much of this chord has gone by */
  progress: number
  /** Changes on every beat, to make the ring pulse; -1 when nothing is playing */
  beat: number
  /** Changes with every chord, to send a few notes drifting */
  chordKey: number
}

/** The ukulele's sound hole. Its rosette fills as the chord goes by, so you can see a change coming. */
export function SoundHole({ label, progress, beat, chordKey }: Props) {
  const size = label.length > 4 ? 38 : label.length > 2 ? 54 : 74
  return (
    <div className="relative mx-auto w-full max-w-60">
      <svg viewBox="0 0 260 260" role="img" aria-label={label} className="block w-full">
        <motion.g
          key={beat}
          initial={beat < 0 ? false : { scale: 1.045 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          style={{ transformOrigin: '130px 130px' }}
        >
          <circle cx={130} cy={130} r={126} fill="#86a5f5" />
          <circle cx={130} cy={130} r={118} fill="#0a0f2a" />
          {Array.from({ length: INLAYS }, (_, i) => (
            <rect
              key={i} x={127} y={16} width={6} height={18} rx={1.5}
              fill={i % 2 ? '#d9c2f7' : '#86a5f5'} transform={`rotate(${(i * 360) / INLAYS} 130 130)`}
            />
          ))}
        </motion.g>
        <circle
          cx={130} cy={130} r={RADIUS} fill="none" stroke="var(--color-accent)" strokeWidth={20}
          strokeDasharray={AROUND} strokeDashoffset={AROUND * (1 - Math.min(1, Math.max(0, progress)))}
          transform="rotate(-90 130 130)" opacity={0.92}
        />
        <circle cx={130} cy={130} r={90} fill="#0a0f2a" />
        <motion.text
          key={label}
          x={130} y={130} dy="0.35em" textAnchor="middle" fontSize={size} fontWeight={750} fill="#ffffff"
          initial={{ opacity: 0.2, scale: 0.86 }} animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.16 }} style={{ transformOrigin: '130px 130px' }}
        >
          {label}
        </motion.text>
      </svg>
      {beat >= 0 && (
        <div key={chordKey} aria-hidden className="pointer-events-none absolute inset-x-0 top-6 flex justify-center gap-10 text-3xl text-accent">
          {['♪', '♫', '♩'].map((note, i) => (
            <span
              key={note} className="drifting"
              style={{ '--dx': `${(i - 1) * 46}px`, '--turn': `${(i - 1) * 22}deg`, animationDelay: `${i * 70}ms` } as React.CSSProperties}
            >
              {note}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
