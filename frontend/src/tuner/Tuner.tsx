import { motion } from 'motion/react'
import { useEffect } from 'react'
import { Banner } from '../components/Banner'
import { usePlayer } from '../store'
import { IN_TUNE, judge, STRINGS, type Verdict } from './pitch'
import { useTuner, type Reading } from './useTuner'

const RANGE = 50 // cents at each end of the dial

const VERDICTS: Record<Verdict, { title: string; advice: (name: string) => string }> = {
  'far-low': { title: 'Much too low', advice: (n) => `Check that you are plucking the ${n} string. If you are, tighten it slowly.` },
  low: { title: 'Too low', advice: (n) => `Tighten the ${n} string a little.` },
  'in-tune': { title: 'In tune', advice: () => 'Hold it there…' },
  high: { title: 'Too high', advice: (n) => `Loosen the ${n} string a little.` },
  'far-high': { title: 'Much too high', advice: (n) => `Check that you are plucking the ${n} string. If you are, loosen it.` },
}

export function Tuner() {
  return (
    <main>
      <Banner icon="tuner" title="Tuner">Get all four strings right before you play</Banner>
      <TunerStage />
    </main>
  )
}

/** The tuner itself. `onDone` hears when all four strings are right. */
export function TunerStage({ onDone }: { onDone?: () => void }) {
  const tuner = useTuner()
  const { listening, error, string, tuned, reading } = tuner
  const leftHanded = usePlayer((s) => s.leftHanded)
  const { name, hertz } = STRINGS[string]
  const finished = tuned.every(Boolean)
  const verdict = reading && judge(reading.cents)
  useEffect(() => { if (finished) onDone?.() }, [finished])

  const title = finished ? 'All four strings are in tune'
    : verdict ? VERDICTS[verdict].title
    : listening ? `Pluck the ${name} string` : 'Tune your ukulele'
  const advice = finished ? 'You are ready to play.'
    : verdict ? VERDICTS[verdict].advice(name)
    : listening ? 'Let it ring, and keep the other strings quiet.'
    : 'Start the tuner, allow the microphone, and pluck one string at a time: G, C, E, then A.'

  return (
    <>
      <section aria-label="Tuner" className="stage @container p-4 text-center sm:p-6">
        {/* The tuner on the left and the instrument on the right, or one above the other where it is narrow */}
        <div className="grid items-center gap-x-8 gap-y-4 @3xl:grid-cols-2">
        <div>
        <Dial reading={reading} verdict={verdict} />
        <div aria-live="polite" className="min-h-24">
          <h2 className={`text-4xl font-bold ${verdict === 'in-tune' || finished ? 'text-accent' : ''}`}>{title}</h2>
          <p className="mt-1 text-lg text-stage-muted">{advice}</p>
        </div>
        {/* Whole numbers only. In tune shows the target itself, so a fraction never looks like a miss. */}
        <p className="mb-4 text-stage-muted tabular-nums">
          {reading ? <><strong className="text-stage-text">{Math.round(verdict === 'in-tune' ? hertz : reading.hertz)} Hz</strong> now, aim for </> : `${name} is `}
          {Math.round(hertz)} Hz
        </p>
        {error && <p role="alert" className="mb-4 rounded-2xl bg-alert px-4 py-2 text-white">{error}</p>}
        <div className="flex flex-wrap justify-center gap-2">
          {finished ? (
            <button className="button button-primary h-12 px-6 text-base" onClick={tuner.restart}>Check again</button>
          ) : (
            <button className="button button-primary h-12 px-6 text-base" onClick={listening ? tuner.stop : tuner.start}>
              {listening ? 'Stop listening' : 'Start tuner'}
            </button>
          )}
          <button className="button h-12 px-6 text-base" onClick={tuner.playNote}>Hear {name}</button>
          {finished && listening && <button className="button h-12 px-6 text-base" onClick={tuner.stop}>Stop listening</button>}
        </div>

        </div>
        <div className="@3xl:border-l @3xl:border-stage-line @3xl:pl-8">
        <Headstock string={finished ? null : string} tuned={tuned} leftHanded={leftHanded} onChoose={tuner.choose} />

        <div role="group" aria-label="Choose a string" className="mx-auto grid max-w-md grid-cols-4 gap-2">
          {STRINGS.map((s, i) => (
            <button
              key={s.name} className="button h-14 rounded-2xl text-2xl font-bold" aria-pressed={!finished && i === string}
              aria-label={`${s.name} string${tuned[i] ? ', in tune' : ''}`} onClick={() => tuner.choose(i)}
            >
              {s.name}{tuned[i] && ' ✓'}
            </button>
          ))}
        </div>
        </div>
        </div>
      </section>
      <p className="mt-3 text-center text-sm text-muted">
        Sound is checked on this computer only. It is never recorded, and the microphone turns off when you leave this page.
      </p>
    </>
  )
}

/** Points left when the string is too low, right when too high, and up when it is in tune. */
export function Dial({ reading, verdict }: { reading: Reading | null; verdict: Verdict | null }) {
  const [cx, cy, r] = [250, 215, 170]
  const angle = (cents: number) => (Math.max(-RANGE, Math.min(RANGE, cents)) / RANGE) * 70
  const point = (degrees: number, radius: number) => {
    const a = ((degrees - 90) * Math.PI) / 180
    return `${cx + radius * Math.cos(a)} ${cy + radius * Math.sin(a)}`
  }
  const arc = (from: number, to: number) => `M${point(from, r)}A${r} ${r} 0 0 1 ${point(to, r)}`
  const middle = angle(IN_TUNE) + 2
  const good = verdict === 'in-tune'

  return (
    <svg viewBox="0 0 500 245" className="mx-auto block w-full max-w-lg" aria-hidden>
      <path d={arc(-72, -middle - 4)} fill="none" stroke="#4fc9c4" strokeWidth={20} strokeLinecap="round" />
      <path d={arc(middle + 4, 72)} fill="none" stroke="var(--color-accent)" strokeWidth={20} strokeLinecap="round" />
      <path d={arc(-middle, middle)} fill="none" stroke={good ? '#ffffff' : '#ffd98a'} strokeWidth={good ? 32 : 26} />
      {Array.from({ length: 11 }, (_, i) => (i - 5) * 10).map((cents) => (
        <path
          key={cents} d={`M${point(angle(cents), r - 20)}L${point(angle(cents), r - (cents % 50 ? 30 : 38))}`}
          stroke="var(--color-stage-muted)" strokeWidth={3} strokeLinecap="round"
        />
      ))}
      <g fill="currentColor" fontSize={20} fontWeight={650} textAnchor="middle">
        <text x={52} y={208}>Too low</text>
        <text x={448} y={208}>Too high</text>
        <text x={cx} y={24}>In tune</text>
      </g>
      <motion.g
        initial={false} animate={{ rotate: reading ? angle(reading.cents) : 0, opacity: reading ? 1 : 0.35 }}
        transition={{ type: 'spring', stiffness: 170, damping: 22 }}
      >
        {/* Motion turns a group about its middle. This unseen circle puts the middle on the pivot. */}
        <circle cx={cx} cy={cy} r={r} fill="none" />
        <path d={`M${cx - 7} ${cy}L${cx} ${cy - r + 34}L${cx + 7} ${cy}Z`} fill={good ? 'var(--color-accent)' : '#ffffff'} />
      </motion.g>
      <circle cx={cx} cy={cy} r={15} fill="#ffd98a" stroke="#1f0b1b" strokeWidth={4} />
    </svg>
  )
}

/** From the front, G and C wind on the left, E and A on the right. Mirrored when left-handed. */
const PEGS = [
  { x: 118, y: 172, nut: 215 },
  { x: 110, y: 88, nut: 238 },
  { x: 390, y: 88, nut: 262 },
  { x: 382, y: 172, nut: 285 },
]

interface HeadstockProps {
  /** The string to tune now, or null when all are done */
  string: number | null
  tuned: boolean[]
  leftHanded: boolean
  onChoose: (string: number) => void
}

function Headstock({ string, tuned, leftHanded, onChoose }: HeadstockProps) {
  const flip = (x: number) => (leftHanded ? 500 - x : x)
  return (
    <svg viewBox="0 0 500 330" className="mx-auto mb-4 block w-full max-w-lg" aria-hidden>
      <path d="M205 232H295V330H205Z" fill="var(--uke-board)" stroke="#1f0b1b" strokeWidth={5} />
      <path d="M205 268H295M205 306H295" stroke="var(--uke-fret)" strokeWidth={4} />
      <path
        d="M205 236L168 196L156 48Q206 58 250 22Q294 58 344 48L332 196L295 236Z"
        fill="var(--uke-head)" stroke="#1f0b1b" strokeWidth={6} strokeLinejoin="round"
      />
      <path d="M180 74Q216 74 250 48" fill="none" stroke="var(--uke-shine)" strokeWidth={6} strokeLinecap="round" />
      <rect x={200} y={229} width={100} height={12} rx={4} fill="var(--uke-nut)" />
      {PEGS.map((peg, i) => {
        const active = i === string
        const left = flip(peg.x) < 250
        const x = flip(peg.x)
        const post = left ? x + 82 : x - 82
        const colour = tuned[i] ? '#4fc9c4' : active ? 'var(--color-accent)' : '#ffd98a'
        return (
          <g key={STRINGS[i].name} className="cursor-pointer" onClick={() => onChoose(i)}>
            <path d={`M${flip(peg.nut)} 330V234L${post} ${peg.y}`} fill="none" stroke={active ? 'var(--color-accent)' : '#faf6fa'} strokeWidth={active ? 4 : 2.5} />
            <rect x={left ? x + 20 : x - 62} y={peg.y - 6} width={42} height={12} fill="#4fc9c4" />
            <circle cx={post} cy={peg.y} r={10} fill="#faf6fa" stroke="#1f0b1b" strokeWidth={4} />
            <ellipse cx={x} cy={peg.y} rx={33} ry={29} fill={colour} stroke="#1f0b1b" strokeWidth={5} />
            <text x={x} y={peg.y} dy="0.36em" textAnchor="middle" fontSize={28} fontWeight={750} fill="var(--color-ink)">
              {STRINGS[i].name}
            </text>
            {tuned[i] && (
              <text x={left ? x - 54 : x + 54} y={peg.y} dy="0.36em" textAnchor="middle" fontSize={32} fontWeight={750} fill="#ffffff">✓</text>
            )}
          </g>
        )
      })}
      {string !== null && (() => {
        const x = flip(PEGS[string].x)
        const left = x < 250
        return (
          // Keyed, so the arrow arrives fresh at each new string
          <g key={`${string}-${leftHanded}`} transform={`translate(${left ? x - 42 : x + 42} ${PEGS[string].y})${left ? '' : ' scale(-1 1)'}`}>
            <motion.path
              d="M0 0L-24 -20V-8H-58V8H-24V20Z" fill="var(--color-accent)" stroke="#1f0b1b" strokeWidth={4} strokeLinejoin="round"
              animate={{ x: [-10, 0, -10] }} transition={{ duration: 1, repeat: Infinity, ease: 'easeInOut' }}
            />
          </g>
        )
      })()}
    </svg>
  )
}
