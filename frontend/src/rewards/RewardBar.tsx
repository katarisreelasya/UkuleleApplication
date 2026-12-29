import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { Icon } from '../components/Icon'
import { currentStreak, dayOf, doneToday, lastWeek, LESSON_COINS, levelOf, PRACTICE_COINS, practisedToday, streakBonus, TUNING_COINS } from './rules'
import { dismissLatest, useRewards } from './store'

const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`

/** Streak and coins in the header. Opens a panel with the week and how to earn more. */
export function RewardBar({ onRewards }: { onRewards: () => void }) {
  const { rewards, latest } = useRewards()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const today = dayOf(new Date())
  const streak = currentStreak(rewards, today)
  const safe = doneToday(rewards, today)
  const { level } = levelOf(rewards.earned)

  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    const escape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      box.current?.querySelector('button')?.focus()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  return (
    <div ref={box} className="ml-auto">
      <button
        aria-expanded={open} aria-label={`${days(streak)} streak, ${rewards.coins} coins, level ${level}`} onClick={() => setOpen(!open)}
        className="flex min-h-10 cursor-pointer items-center gap-4 rounded-full border border-line bg-panel px-4 font-bold tabular-nums hover:border-brand"
      >
        <span className="flex items-center gap-1.5"><Flame lit={safe} />{streak}</span>
        <motion.span
          key={rewards.coins} initial={latest ? { scale: 1.35 } : false} animate={{ scale: 1 }}
          className="flex items-center gap-1.5"
        >
          <Coin />{rewards.coins}
        </motion.span>
        <span className="hidden rounded-full bg-brand px-2.5 py-0.5 text-sm text-white sm:max-lg:inline xl:inline">Level {level}</span>
      </button>

      {open && (
        <section
          aria-label="Streak and coins"
          className="absolute top-full right-4 z-20 mt-2 w-92 max-w-[calc(100%-2rem)] rounded-3xl border border-line bg-panel p-5 text-ink shadow-xl"
        >
          <h2 className="text-2xl font-bold">{streak ? `${days(streak)} in a row` : 'Start a streak today'}</h2>
          <p className="text-muted">
            {safe ? 'Today is done. Come back tomorrow to keep it going.'
              : streak ? 'Practise, finish a lesson or tune up today to keep it.'
              : 'Practise, finish a lesson or tune up to begin.'}
          </p>
          <ol className="my-4 flex justify-between">
            {lastWeek(rewards, today).map(({ day, done }) => {
              const date = new Date(`${day}T12:00`)
              return (
                <li key={day} className="grid justify-items-center gap-1 text-sm">
                  <span
                    className={`grid size-9 place-items-center rounded-full border-2 font-bold ${
                      done ? 'border-accent bg-accent' : day === today ? 'border-dashed border-brand' : 'border-line'
                    }`}
                  >
                    {done && '✓'}
                  </span>
                  <span aria-hidden className={day === today ? 'font-bold' : 'text-muted'}>
                    {date.toLocaleDateString('en', { weekday: 'short' })}
                  </span>
                  <span className="sr-only">
                    {date.toLocaleDateString('en', { weekday: 'long' })}{done ? ', done' : ', not done'}
                  </span>
                </li>
              )
            })}
          </ol>
          <button
            className="button button-primary mb-4 h-12 w-full text-base"
            onClick={() => { setOpen(false); onRewards() }}
          >
            Level {level}: badges and shop
          </button>
          <h3 className="mb-1 font-bold">Earn coins</h3>
          <ul className="space-y-1">
            <Way coins={LESSON_COINS}>Finish a new lesson</Way>
            <Way coins={PRACTICE_COINS} done={practisedToday(rewards, today).length >= 4}>Each of today’s 4 exercises</Way>
            <Way coins={TUNING_COINS} done={rewards.tunedOn === today}>Tune up, once a day</Way>
            <Way coins={streakBonus(safe ? streak : streak + 1)} done={safe}>Streak bonus for today</Way>
          </ul>
          <p className="mt-3 text-sm text-muted">
            The streak bonus grows each day, up to {streakBonus(Infinity)}.
            {rewards.best > 0 && ` Your best streak is ${days(rewards.best)}.`}
          </p>
        </section>
      )}
    </div>
  )
}

function Way({ coins, done, children }: { coins: number; done?: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-2">
      <span className={done ? 'text-muted' : ''}>{children}</span>
      <span className="ml-auto flex items-center gap-1 font-bold tabular-nums">
        {done ? <><span aria-hidden>✓</span> Earned</> : <><Coin />{coins}</>}
      </span>
    </li>
  )
}

/** Says what was just earned, then goes away by itself. */
export function RewardMessage() {
  const latest = useRewards((s) => s.latest)
  useEffect(() => {
    if (!latest) return
    const timer = setTimeout(dismissLatest, latest.badges.length || latest.level ? 8000 : 5000)
    return () => clearTimeout(timer)
  }, [latest])

  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-24 lg:bottom-6 z-30 flex justify-center">
      <AnimatePresence>
        {latest && (
          <motion.div
            key={latest.id} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
            className="stage flex items-center gap-4 border-2 border-accent py-3 pr-6 pl-4 shadow-xl"
          >
            <motion.span initial={{ rotateY: 0 }} animate={{ rotateY: 720 }} transition={{ duration: 1.1, ease: 'easeOut' }}>
              <Coin size={44} />
            </motion.span>
            <div>
              {latest.level && <p className="text-2xl font-bold">Level {latest.level}!</p>}
              {latest.gains.length > 0 && (
                <p className="text-2xl font-bold text-accent">+{latest.gains.reduce((sum, g) => sum + g.coins, 0)} coins</p>
              )}
              {latest.gains.map((g) => <p key={g.reason}>{g.reason}: {g.coins}</p>)}
              {latest.badges.map((b) => (
                <p key={b.id} className="flex items-center gap-2 font-semibold"><Icon name={b.icon} className="size-5" />New badge: {b.name}</p>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Flame({ lit }: { lit: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={`size-6 ${lit ? '' : 'opacity-60 grayscale'}`} aria-hidden>
      <path d="M12 1.500C13 6 19.500 8.500 19.500 15A7.500 7.500 0 0 1 4.500 15C4.500 11.500 6.500 9.500 7.500 7C8.500 8 9.300 9 9.500 10.500C11.500 8.500 12.500 5 12 1.500Z" fill="#ff7a3d" />
      <path d="M12.300 11C13 13.500 15.500 14.500 15.500 17.500A3.600 3.600 0 0 1 8.400 17.500C8.400 15 11.300 14 12.300 11Z" fill="#ffd451" />
    </svg>
  )
}

export function Coin({ size = 22 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className="shrink-0" aria-hidden>
      <circle cx={12} cy={12} r={11} fill="#c98309" />
      <circle cx={12} cy={12} r={9} fill="#ffd451" />
      <path d="M10.500 16V8L15.500 7V14.500" fill="none" stroke="#8a5504" strokeWidth={1.600} strokeLinejoin="round" />
      <ellipse cx={9.200} cy={16} rx={1.900} ry={1.500} fill="#8a5504" />
      <ellipse cx={14.200} cy={14.600} rx={1.900} ry={1.500} fill="#8a5504" />
    </svg>
  )
}
