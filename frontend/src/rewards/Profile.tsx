import { useEffect, useRef, useState } from 'react'
import { LogOut } from '../account/LogOut'
import { useAccount } from '../account/store'
import { Icon } from '../components/Icon'
import { Mascot } from '../components/Mascot'
import { BADGES, hasBadge } from './badges'
import { Coin, Flame } from './RewardBar'
import {
  currentStreak, dayOf, doneToday, LESSON_COINS, levelOf, longestRun, monthWeeks, NAME_LENGTH, PLAY_COINS, PRACTICE_COINS,
  practisedToday, streakBonus, TUNING_COINS, weeksInARow, type Rewards, minutesToday, TIME_COINS, TIME_LIMIT, TIME_STEP,
} from './rules'
import { SKILL_BARS, skillLevel, titleOf } from './skills'
import { PLAY_GOAL, rename, useRewards } from './store'

interface Props {
  /** 'streak' goes straight to that part */
  start?: string
  onRewards: () => void
  onSongs: () => void
}

export function Profile({ start, onRewards, onSongs }: Props) {
  const streakPart = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (start === 'streak') streakPart.current?.scrollIntoView({ block: 'start' })
  }, [start])

  const user = useAccount((s) => s.user)
  const rewards = useRewards((s) => s.rewards)
  const { level } = levelOf(rewards.earned)
  const skills = SKILL_BARS.map((bar) => ({ ...bar, ...skillLevel(bar.points(rewards)) }))
  const badges = BADGES.filter((b) => hasBadge(rewards, b)).length

  return (
    <main className="space-y-8">
      <section aria-label="You" className="hero grid items-center gap-5 rounded-3xl p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_26rem]">
        <Player name={rewards.name} title={titleOf(level)} onLook={onRewards} />
        <dl className="grid grid-cols-2 gap-3 text-center">
          <Total name="Total stars"><Star colour="var(--color-mauve)" className="size-10" />{skills.reduce((sum, s) => sum + s.stars, 0)}</Total>
          <Total name="Level">{level}</Total>
        </dl>
      </section>

      {user && (
        <section aria-label="Your account" className="panel flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4">
          <p className="mr-auto min-w-0 [overflow-wrap:anywhere]">Signed in with <strong>{user.signed_in_with}</strong></p>
          <LogOut className="button h-11 gap-2 px-6" />
        </section>
      )}

      <button
        onClick={onRewards}
        className="panel flex w-full cursor-pointer items-center gap-4 px-5 py-4 text-left hover:border-brand"
      >
        <Trophy />
        <span className="flex-1">
          <span className="block text-xl font-bold">Badges and shop</span>
          <span className="text-muted">{badges} of {BADGES.length} badges, {rewards.coins} coins to spend</span>
        </span>
        <Icon name="next" />
      </button>

      <div className="grid items-start gap-8 lg:grid-cols-2">
        <section>
          <Heading title="Your progress" help="Each bar fills as you play. Every level you pass gives you a star.">
            {SKILL_BARS.map((s) => <li key={s.name}><strong>{s.name}:</strong> {s.how}</li>)}
          </Heading>
          <ul className="space-y-6">
            {skills.map((s) => (
              <li key={s.name} className="flex items-center gap-4">
                <span className="grid size-16 shrink-0 place-items-center rounded-full text-ink" style={{ background: s.colour }}>
                  <Icon name={s.icon} className="size-8" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-lg font-bold">
                    {s.name}
                    <span className="rounded-full px-3 text-sm text-ink" style={{ background: s.colour }}>Level {s.level}</span>
                  </p>
                  <div className="mt-1.5 h-3.5 overflow-hidden rounded-full bg-line" aria-hidden>
                    <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${(s.into / s.span) * 100}%` }} />
                  </div>
                  <p className="sr-only">{s.into} of {s.span} to the next level</p>
                </div>
                <span className="relative shrink-0">
                  <Star colour={s.colour} className="size-14" />
                  <span className="absolute -right-1 bottom-0 rounded-full bg-brand px-2 text-sm font-bold text-white tabular-nums">
                    {s.stars}<span className="sr-only"> stars</span>
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
        <div ref={streakPart} className="scroll-mt-5"><Streak rewards={rewards} onSongs={onSongs} /></div>
      </div>
    </main>
  )
}

function Player({ name, title, onLook }: { name: string; title: string; onLook: () => void }) {
  const [editing, setEditing] = useState(false)
  return (
    <div className="flex min-w-0 items-center gap-5 text-white">
      <span className="grid size-28 shrink-0 place-items-center rounded-full border-4 border-white bg-brand-soft sm:size-32">
        <Mascot className="size-20 sm:size-24" />
      </span>
      {editing ? (
        <form
          className="min-w-0 space-y-2"
          onSubmit={(e) => {
            e.preventDefault()
            rename(String(new FormData(e.currentTarget).get('name')))
            setEditing(false)
          }}
        >
          <label className="block font-semibold">
            Your name
            <input
              name="name" defaultValue={name} maxLength={NAME_LENGTH} required pattern=".*\S.*" title="Type a name" autoFocus autoComplete="off"
              className="mt-1 block min-h-11 w-full rounded-full border border-line bg-panel px-4 text-snow"
            />
          </label>
          <div className="flex flex-wrap gap-1">
            <button className="button button-primary">Save</button>
            <button type="button" className="button" onClick={() => setEditing(false)}>Cancel</button>
            <button type="button" className="button" onClick={onLook}>Change outfit</button>
          </div>
        </form>
      ) : (
        <div className="min-w-0">
          <h2 className="truncate text-3xl font-bold">{name || 'Ukulele player'}</h2>
          <p className="text-lg">{title}</p>
          <button className="button mt-2" onClick={() => setEditing(true)}>Edit profile</button>
        </div>
      )}
    </div>
  )
}

function Total({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col rounded-2xl bg-panel p-4">
      <dt className="font-semibold">{name}</dt>
      <dd className="flex flex-1 items-center justify-center gap-2 text-4xl font-bold tabular-nums">{children}</dd>
    </div>
  )
}

function Streak({ rewards, onSongs }: { rewards: Rewards; onSongs: () => void }) {
  const playSeconds = useRewards((s) => s.playSeconds)
  const today = dayOf(new Date())
  const minutes = minutesToday(rewards, today)
  const streak = currentStreak(rewards, today)
  const safe = doneToday(rewards, today)

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-center gap-4 rounded-3xl hero p-4">
        <p className="flex items-center gap-2 rounded-2xl bg-panel px-5 py-2 text-4xl font-bold tabular-nums">
          <Flame lit={safe} className="size-11" />{streak}
        </p>
        <div className="min-w-0 flex-1 basis-40">
          <p className="text-xl font-bold">day streak</p>
          <p>
            {safe ? 'Today counts. Keep it up!'
              : `Play for a minute today to ${streak ? 'keep it' : 'start one'}${playSeconds ? `: ${playSeconds} of ${PLAY_GOAL} seconds so far` : ''}.`}
          </p>
        </div>
        {!safe && <button className="button button-primary h-11" onClick={onSongs}>Play a song</button>}
      </div>

      <Heading title="Your streak" help="A day counts once you do any one of these. Miss a whole day and the streak starts again.">
        <Way coins={PLAY_COINS} done={rewards.playedOn === today}>Play along with songs or lessons for a minute</Way>
        <Way coins={PRACTICE_COINS} done={practisedToday(rewards, today).length >= 4}>Finish one of today’s 4 exercises</Way>
        <Way coins={LESSON_COINS}>Finish a new lesson</Way>
        <Way coins={TUNING_COINS} done={rewards.tunedOn === today}>Tune all four strings</Way>
        <Way coins={streakBonus(safe ? streak : streak + 1)} done={safe}>Streak bonus, more each day up to {streakBonus(Infinity)}</Way>
        <Way coins={TIME_COINS} done={minutes >= TIME_LIMIT}>
          Every {TIME_STEP} minutes in UkeSync, up to {TIME_LIMIT} minutes a day. Today: {minutes}. This one does not count for the streak.
        </Way>
      </Heading>
      <Calendar played={rewards.days} today={today} />
      <dl className="mt-4 grid grid-cols-3 gap-3 text-center text-ink">
        <Stat name="Weeks in a row" value={weeksInARow(rewards, today)} unit="week" colour="var(--color-sky)"><Icon name="calendar" className="size-7" /></Stat>
        <Stat name="Longest streak" value={rewards.best} unit="day" colour="var(--color-blush)"><Flame lit className="size-7" /></Stat>
        <Stat name="Longest perfect streak" value={longestRun(rewards.fullDays)} unit="day" colour="var(--color-mauve)"><Star colour="#ffd451" className="size-7" /></Stat>
      </dl>
      <p className="mt-2 text-sm text-muted">A perfect day is one with all four exercises finished.</p>
    </section>
  )
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function Calendar({ played, today }: { played: string[]; today: string }) {
  const [back, setBack] = useState(0) // months before this one
  const [open, setOpen] = useState(true)
  const [year, month] = today.split('-').map(Number)
  const shown = dayOf(new Date(year, month - 1 - back, 1)).slice(0, 7)
  const title = new Date(`${shown}-01T12:00`).toLocaleDateString('en', { month: 'long', year: 'numeric' })
  const weeks = monthWeeks(`${shown}-01`).filter((week) => open || week.includes(today))

  return (
    <div className="rounded-3xl border-2 border-line bg-panel p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between">
        <button className="button size-11 p-0" aria-label="Month before" disabled={!open} onClick={() => setBack(back + 1)}><Icon name="back" className="size-5" /></button>
        <h3 className="text-xl font-semibold" aria-live="polite">{title}</h3>
        <button className="button size-11 p-0" aria-label="Month after" disabled={!open || back === 0} onClick={() => setBack(back - 1)}><Icon name="next" className="size-5" /></button>
      </div>
      <table className="w-full table-fixed text-center tabular-nums">
        <thead><tr>{WEEKDAYS.map((d) => <th key={d} scope="col" className="pb-2 font-semibold">{d}</th>)}</tr></thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week[0]}>
              {week.map((day, i) => {
                const done = played.includes(day)
                return (
                  <td key={day} className="py-1" aria-current={day === today ? 'date' : undefined}>
                    <span className={`grid h-8 place-items-center bg-brand-soft ${i === 0 ? 'rounded-l-full' : i === 6 ? 'rounded-r-full' : ''}`}>
                      <span
                        className={`grid size-9 place-items-center rounded-full ${done ? 'bg-brand font-bold text-white' : day.slice(0, 7) === shown ? '' : 'text-muted/70'} ${
                          day === today ? 'ring-3 ring-mauve' : ''
                        }`}
                      >
                        {Number(day.slice(8))}{done && <span className="sr-only">, played</span>}
                      </span>
                    </span>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <button className="button mt-3 w-full" aria-expanded={open} onClick={() => { setOpen(!open); setBack(0) }}>
        {open ? 'Collapse calendar' : 'Show the whole month'}
      </button>
    </div>
  )
}

function Stat({ name, value, unit, colour, children }: { name: string; value: number; unit: string; colour: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-2xl p-3" style={{ background: colour }}>
      <span aria-hidden>{children}</span>
      <dt className="flex-1 text-sm leading-tight font-semibold">{name}</dt>
      <dd className="font-semibold"><span className="text-3xl font-bold tabular-nums">{value}</span> {value === 1 ? unit : `${unit}s`}</dd>
    </div>
  )
}

/** A title with a question mark that explains the section */
function Heading({ title, help, children }: { title: string; help: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="mb-5">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold">{title}</h2>
        <button
          className="button size-11 border-2 p-0 text-lg font-bold" aria-expanded={open} aria-label={`About ${title.toLowerCase()}`}
          onClick={() => setOpen(!open)}
        >
          ?
        </button>
      </div>
      {open && (
        <div className="panel mt-3 space-y-2 p-4">
          <p>{help}</p>
          <ul className="space-y-1">{children}</ul>
        </div>
      )}
    </div>
  )
}

function Way({ coins, done, children }: { coins: number; done?: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-2">
      <span className={done ? 'text-muted' : ''}>{children}</span>
      <span className="ml-auto flex shrink-0 items-center gap-1 font-bold tabular-nums">
        {done ? <><span aria-hidden>✓</span> Earned</> : <><Coin />{coins}</>}
      </span>
    </li>
  )
}

function Star({ colour, className }: { colour: string; className: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} aria-hidden>
      <path d="M12 2.500l2.900 6 6.600.900-4.800 4.600 1.200 6.500L12 17.400l-5.900 3.100 1.200-6.500L2.500 9.400l6.600-.900Z" fill={colour} stroke="var(--color-brand)" strokeWidth={1.200} strokeLinejoin="round" />
    </svg>
  )
}

function Trophy() {
  return (
    <svg viewBox="0 0 48 48" className="size-12 shrink-0" fill="#ffd451" stroke="#8a5504" strokeWidth={2} strokeLinejoin="round" aria-hidden>
      <path d="M13 11H6q0 11 9 12M35 11h7q0 11-9 12" fill="none" strokeWidth={3} />
      <path d="M12 6h24v12q0 12-12 12T12 18ZM21 30h6v6h-6ZM14 36h20v6H14Z" />
    </svg>
  )
}
