import { animate, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { STRINGS } from '../components/Fretboard'
import { usePlayer } from '../store'
import type { Stroke } from '../types'
import { PARTS, type HoldFocus, type PartId } from './demos'

const INK = '#0a0f2a'
const SKIN = '#dfa27c'
const BODY = 'M0-92C40-92 62-74 62-46C62-22 50-14 50 0C50 16 84 28 84 74C84 116 48 136 0 136C-48 136-84 116-84 74C-84 28-50 16-50 0C-50-14-62-22-62-46C-62-74-40-92 0-92Z'

const PART_IDS = Object.keys(PARTS) as PartId[]

const NUT = 160
const BRIDGE = 842
const wire = (fret: number) => NUT + (BRIDGE - NUT) * (1 - 2 ** (-fret / 12))

interface PartsProps {
  /** Lit up */
  part?: PartId
  /** Parts with their names showing */
  named: PartId[]
  /** Makes the pins pressable */
  onPin?: (part: PartId) => void
}

/** A whole ukulele lying down, with a pin on each part */
export function PartsPicture({ part, named, onPin }: PartsProps) {
  const [over, setOver] = useState<PartId | null>(null)
  const lit = (id: PartId) => id === part || id === over
  const paint = (id: PartId, usual: string) => (lit(id) ? 'var(--color-accent)' : usual)
  return (
    <svg viewBox="0 0 1000 400" className="block w-full select-none" role={onPin ? 'group' : 'img'} aria-label={part ? `A ukulele, showing the ${PARTS[part].name.toLowerCase()}` : 'A ukulele'}>
      <defs>
        <linearGradient id="course-wood" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#e0a678" /><stop offset="1" stopColor="#a4603f" /></linearGradient>
      </defs>
      <path d={BODY} transform="translate(711 200) rotate(-90) scale(1.75)" fill="url(#course-wood)" stroke="#f0c8a0" strokeWidth={2} />
      <circle cx={687} cy={200} r={54} fill="none" stroke="#6d3b28" strokeWidth={5} strokeDasharray="7 5" />
      <circle cx={687} cy={200} r={43} fill="#1c1020" stroke={paint('hole', '#1c1020')} strokeWidth={9} />
      <rect x={828} y={148} width={28} height={104} rx={7} fill={paint('bridge', '#3a2230')} />

      {/* The pegs sit behind the headstock */}
      {[[72, 1], [124, 1], [72, -1], [124, -1]].map(([x, side]) => (
        <g key={`${x} ${side}`} fill={paint('pegs', '#ecd0f7')} stroke={INK} strokeWidth={3}>
          <rect x={x - 5} y={side > 0 ? 238 : 122} width={10} height={40} />
          <ellipse cx={x} cy={200 + side * 92} rx={19} ry={15} />
        </g>
      ))}
      <path d="M164 172L132 142H38L26 170V230L38 258H132L164 228Z" fill={paint('headstock', '#8a4f36')} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <path d="M160 172H640V228H160Z" fill={paint('neck', '#3a2230')} />
      {Array.from({ length: 14 }, (_, i) => (
        <path key={i} d={`M${wire(i + 1)} 173V227`} stroke={paint('frets', '#d9b7a0')} strokeWidth={lit('frets') ? 6 : 3.5} />
      ))}
      <rect x={156} y={168} width={11} height={64} rx={3} fill={paint('nut', '#fff4ea')} />
      {STRINGS.map((name, i) => {
        const y = 182 + i * 12
        const post = [[72, 166], [124, 170], [124, 230], [72, 234]][i]
        return <path key={name} d={`M842 ${y}H162L${post[0]} ${post[1]}`} fill="none" stroke="#fff" strokeWidth={1.8} />
      })}

      {PART_IDS.map((id) => {
        const { name, pin: [x, y], at } = PARTS[id]
        const shown = named.includes(id)
        if (!shown && !onPin) return null
        const up = y < 200
        return (
          <g
            key={id}
            {...(onPin && !shown ? {
              role: 'button', tabIndex: 0, 'aria-label': `Pin ${PART_IDS.indexOf(id) + 1}`, className: 'cursor-pointer',
              onClick: () => onPin(id),
              onKeyDown: (e: React.KeyboardEvent) => {
                if (e.key !== 'Enter' && e.key !== ' ') return
                e.preventDefault()
                onPin(id)
              },
              onPointerEnter: () => setOver(id), onPointerLeave: () => setOver(null), onFocus: () => setOver(id), onBlur: () => setOver(null),
            } : {})}
          >
            <path d={`M${x} ${y}L${at[0]} ${at[1]}`} stroke="var(--color-snow)" strokeWidth={3} />
            <circle cx={at[0]} cy={at[1]} r={6} fill="var(--color-snow)" stroke={INK} strokeWidth={2} />
            {shown ? (
              <text x={Math.max(x, 90)} y={up ? y - 12 : y + 32} textAnchor="middle" fontSize={32} fontWeight={700} fill="var(--color-snow)" stroke="var(--color-stage)" strokeWidth={6} paintOrder="stroke">{name}</text>
            ) : (
              <>
                <circle cx={x} cy={y} r={60} fill="transparent" />
                <circle cx={x} cy={y} r={34} fill="var(--color-brand)" stroke="#fff" strokeWidth={4} />
                <text x={x} y={y} dy="0.36em" textAnchor="middle" fontSize={34} fontWeight={750} fill="#fff">{PART_IDS.indexOf(id) + 1}</text>
              </>
            )}
          </g>
        )
      })}
    </svg>
  )
}

/** Someone holding a ukulele, as you would see yourself on a video call. `wrong` lets it all slump. */
export function HoldPicture({ focus, wrong = false, tick, cross }: { focus?: HoldFocus; wrong?: boolean; tick?: boolean; cross?: boolean }) {
  const leftHanded = usePlayer((s) => s.leftHanded)
  const [slump, setSlump] = useState(wrong ? 1 : 0)
  const latest = useRef(slump)
  latest.current = slump
  useEffect(() => {
    const moving = animate(latest.current, wrong ? 1 : 0, { duration: 0.8, ease: 'easeInOut', onUpdate: setSlump })
    return () => moving.stop()
  }, [wrong])

  const angle = ((-22 + slump * 48) * Math.PI) / 180 // of the neck, below level when slumped
  const middle = [226, 262 + slump * 8]
  const along = (distance: number, across = 0) => [
    middle[0] + distance * Math.cos(angle) - across * Math.sin(angle), middle[1] + distance * Math.sin(angle) + across * Math.cos(angle),
  ]
  const shoulder = 188 - slump * 12
  const lean = slump * 16
  const hand = along(152, 6)
  const strummer = along(18, -4)
  const spots: Record<HoldFocus, number[][]> = {
    sit: [[250, 225, 105]], body: [[...middle, 92]], forearm: [[165, 262, 48]], neck: [[...hand, 42]], shoulders: [[180, shoulder, 34], [320, shoulder, 34]],
  }
  return (
    <svg viewBox="0 0 500 420" className="mx-auto block w-full max-w-md" role="img" aria-label={wrong ? 'Leaning over, with the neck of the ukulele dropping' : 'Sitting straight, with the ukulele held against the chest'}>
      <g transform={leftHanded ? 'translate(500 0) scale(-1 1)' : undefined} strokeLinecap="round" strokeLinejoin="round">
        <rect x={150} y={352} width={200} height={26} rx={13} fill="#5a4b9c" />
        <path d="M222 338L176 366V420M278 338L324 366V420" fill="none" stroke="#34449a" strokeWidth={46} />
        <path d={`M${190 + lean} ${shoulder - 14}Q${250 + lean} ${shoulder - 30} ${310 + lean} ${shoulder - 14}Q332 ${shoulder} 324 ${shoulder + 30}L304 350H196L176 ${shoulder + 30}Q168 ${shoulder} ${190 + lean} ${shoulder - 14}Z`} fill="#8a50ea" />
        <path d={`M${250 + lean} ${shoulder - 14}V${shoulder - 46}`} stroke={SKIN} strokeWidth={32} />
        <g transform={`translate(${250 + lean * 1.6} ${98 + slump * 14}) rotate(${slump * 16})`}>
          <circle r={46} fill={SKIN} />
          <path d="M-48 6C-56-44-24-62 4-60C38-60 58-34 48 6C42-10 34-20 22-26C2-16-26-16-38-20C-44-12-46-2-48 6Z" fill="#2b1b2e" />
          <circle cx={-15} cy={6} r={4} fill={INK} /><circle cx={17} cy={6} r={4} fill={INK} />
          <path d={slump > 0.5 ? 'M-12 28Q2 18 15 28' : 'M-13 20Q2 34 17 20'} fill="none" stroke={INK} strokeWidth={4} />
        </g>
        <path d={`M322 ${shoulder + 14}L398 ${300 + slump * 14}`} stroke="#7440cf" strokeWidth={36} />
        <path d={`M398 ${300 + slump * 14}L${hand[0]} ${hand[1] + 6}`} stroke={SKIN} strokeWidth={24} />
        <circle cx={hand[0]} cy={hand[1] + 4} r={17} fill={SKIN} />

        <g transform={`translate(${middle[0]} ${middle[1]}) rotate(${(angle * 180) / Math.PI + 90}) scale(.72)`}>
          <path d={BODY} fill="#c98a5f" stroke="#f0c8a0" strokeWidth={3} />
          <circle cy={-14} r={26} fill="#1c1020" stroke="#6d3b28" strokeWidth={5} />
          <path d="M-13-52H13V-256H-13Z" fill="#3a2230" />
          <path d="M-13-256L-22-306H22L13-256Z" fill="#8a4f36" />
          <rect x={-30} y={74} width={60} height={13} rx={4} fill="#3a2230" />
          <path d="M-8 78V-256M-3 78V-256M3 78V-256M8 78V-256" stroke="#fff4ea" strokeWidth={1.4} />
        </g>
        {/* Fingertips come round to the front of the neck. The thumb stays behind it. */}
        {[-16, -5, 6, 17].map((d) => {
          const [from, to] = [along(152 + d, 13), along(150 + d, -2)]
          return <path key={d} d={`M${from}L${to}`} stroke={SKIN} strokeWidth={9} />
        })}
        <path d={`M178 ${shoulder + 14}L112 ${290 + slump * 8}`} stroke="#7440cf" strokeWidth={36} />
        <path d={`M112 ${290 + slump * 8}L${strummer}`} stroke={SKIN} strokeWidth={26} />
        <circle cx={strummer[0]} cy={strummer[1]} r={18} fill={SKIN} />
        {focus && spots[focus].map(([x, y, r]) => (
          <motion.circle
            key={`${focus} ${x > 250}`} cx={x} cy={y} r={r} fill="none" stroke="#fff" strokeWidth={6} strokeDasharray="14 12"
            initial={{ opacity: 0 }} animate={{ opacity: [0.35, 1, 0.35] }} transition={{ duration: 1.6, repeat: Infinity }}
          />
        ))}
      </g>
      {(tick || cross) && (
        <g transform="translate(440 60)">
          <circle r={34} fill={cross ? 'var(--color-alert)' : 'var(--color-brand)'} stroke="#fff" strokeWidth={4} />
          <path d={cross ? 'M-12-12L12 12M12-12L-12 12' : 'M-15 1L-4 13L16-12'} fill="none" stroke="#fff" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </svg>
  )
}

/**
 * The strumming hand. It swings down on each number and up on each "and", and lifts away from the strings
 * where the pattern rests, so the swing never stops.
 */
export function StrumHand({ position, stroke, muted = false, next, seconds }: { position: number; stroke: Stroke | null; muted?: boolean; next?: Stroke | null; seconds: number }) {
  // Just before a stroke, the hand swings to the side it starts from
  const down = position >= 0 && (stroke ? stroke === 'D' : next ? next === 'U' : position % 2 === 0)
  const away = position >= 0 && !stroke
  return (
    <svg viewBox="0 0 600 310" className="mx-auto block w-full max-w-2xl overflow-hidden" role="img" aria-label={stroke ? `Strum ${stroke === 'D' ? 'down' : 'up'}` : 'A hand over the four strings'}>
      <rect width={600} height={310} rx={24} fill="#b8754c" />
      <circle cx={250} cy={155} r={128} fill="none" stroke="#6d3b28" strokeWidth={9} strokeDasharray="10 7" />
      <circle cx={250} cy={155} r={112} fill="#1c1020" />
      {STRINGS.map((name, i) => {
        const y = 92 + i * 42
        return (
          <g key={name}>
            <line key={stroke ? position : 'still'} className={stroke && !muted ? 'ringing' : undefined} x1={0} x2={600} y1={y} y2={y} stroke={stroke ? '#f7d9ef' : '#fff4ea'} strokeWidth={[4, 6, 5, 3.5][i]} />
            <circle cx={36} cy={y} r={18} fill={INK} />
            <text x={36} y={y} dy="0.36em" textAnchor="middle" fontSize={22} fontWeight={700} fill="#fff">{name}</text>
          </g>
        )
      })}
      <g fontSize={22} fontWeight={650} fill="#fff" stroke="#5c3226" strokeWidth={5} paintOrder="stroke">
        <text x={18} y={38}>↑ your chin</text>
        <text x={18} y={292}>↓ the floor</text>
      </g>
      <motion.g
        initial={false} animate={{ x: away ? 330 : 270, y: down ? 262 : 48, opacity: away ? 0.55 : 1 }}
        transition={{ duration: position < 0 ? 0.3 : seconds * 0.75, ease: 'easeOut' }}
      >
        <path d="M92-26L330-96" stroke={INK} strokeWidth={64} strokeLinecap="round" />
        <path d="M92-26L330-96" stroke={SKIN} strokeWidth={56} strokeLinecap="round" />
        <path d="M0 0L64-24" stroke={INK} strokeWidth={34} strokeLinecap="round" />
        <rect x={52} y={-62} width={78} height={74} rx={30} fill={SKIN} stroke={INK} strokeWidth={4} />
        <path d="M0 0L70-24" stroke={SKIN} strokeWidth={26} strokeLinecap="round" />
        <path d="M78 0Q92 6 104-2M84-18Q98-12 112-20" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      </motion.g>
      {stroke && (
        <text key={position} x={540} y={175} textAnchor="middle" fontSize={110} fontWeight={800} fill="#fff" stroke={INK} strokeWidth={10} paintOrder="stroke">
          {muted ? '×' : stroke === 'D' ? '↓' : '↑'}
        </text>
      )}
    </svg>
  )
}
