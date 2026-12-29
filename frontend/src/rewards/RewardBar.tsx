import { AnimatePresence, motion } from 'motion/react'
import { useEffect } from 'react'
import { Icon } from '../components/Icon'
import { Mascot } from '../components/Mascot'
import { currentStreak, dayOf, doneToday, levelOf } from './rules'
import { dismissLatest, useRewards } from './store'

const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`

/** Streak and coins in the header. Opens the profile. */
export function RewardBar({ current, onProfile }: { current: boolean; onProfile: () => void }) {
  const { rewards, latest } = useRewards()
  const today = dayOf(new Date())
  const streak = currentStreak(rewards, today)
  return (
    <button
      aria-current={current ? 'page' : undefined} onClick={onProfile}
      aria-label={`Profile: ${days(streak)} streak, ${rewards.coins} coins, level ${levelOf(rewards.earned).level}`}
      className={`ml-auto flex min-h-11 cursor-pointer items-center gap-3 rounded-full border bg-panel py-0.5 pr-1 pl-4 font-bold tabular-nums hover:border-brand ${current ? 'border-brand' : 'border-line'}`}
    >
      <span className="flex items-center gap-1.5"><Flame lit={doneToday(rewards, today)} />{streak}</span>
      <motion.span
        key={rewards.coins} initial={latest ? { scale: 1.35 } : false} animate={{ scale: 1 }}
        className="flex items-center gap-1.5"
      >
        <Coin />{rewards.coins}
      </motion.span>
      <span className="grid size-9 place-items-center rounded-full bg-brand-soft"><Mascot className="size-7" /></span>
    </button>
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

export function Flame({ lit, className = 'size-6' }: { lit: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} ${lit ? '' : 'opacity-60 grayscale'}`} aria-hidden>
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
