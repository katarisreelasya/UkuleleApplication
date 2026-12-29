import { useEffect, useMemo, useRef, useState } from 'react'
import { Banner } from '../components/Banner'
import { DrillCard } from '../components/Card'
import { Practice } from '../learn/Practice'
import { currentStreak, dayOf, practisedToday, PRACTICE_COINS, SET_COINS } from '../rewards/rules'
import { addPlayTime, reward, useRewards } from '../rewards/store'
import type { Chord, PickingPattern } from '../types'
import { dailySet, DRILLS, favouritesDrill, GOAL, SKILLS, type Skill } from './exercises'

interface Props {
  chords: Chord[]
  patterns: PickingPattern[]
  /** Exercise to show. Left out, it is the first of today's still to do. */
  open?: string
  onOpen: (id: string) => void
}

export function PracticePage({ chords, patterns, open, onOpen }: Props) {
  const today = dayOf(new Date())
  const set = dailySet(today)
  const rewards = useRewards((s) => s.rewards)
  const done = practisedToday(rewards, today)
  const finished = set.filter((d) => done.includes(d.id)).length
  const next = set.find((d) => !done.includes(d.id))

  // Held once chosen, so finishing an exercise does not swap it for the next while it is still playing
  const [first] = useState(() => next ?? set[0])
  // Held on to, because a new exercise object would start the practice loop's steps again
  const favourites = useMemo(() => favouritesDrill(rewards.favourites), [rewards.favourites])
  const all = favourites ? [favourites, ...DRILLS] : DRILLS
  const drill = all.find((d) => d.id === open) ?? first
  const inSet = set.some((d) => d.id === drill.id)
  const drillDone = done.includes(drill.id)

  // Seconds played of each exercise since this page was opened
  const played = useRef<Record<string, number>>({})
  const [, redraw] = useState(0)
  const seconds = Math.min(GOAL, played.current[drill.id] ?? 0)

  const player = useRef<HTMLElement>(null)
  useEffect(() => {
    if (open) player.current?.scrollIntoView({ block: 'start' })
  }, [open])

  function addTime(more: number) {
    const before = played.current[drill.id] ?? 0
    played.current[drill.id] = before + more
    redraw((n) => n + 1)
    if (!inSet || drillDone) addPlayTime(more, false)
    else if (before + more >= GOAL) {
      reward({ kind: 'practice', id: drill.id, setSize: set.length, changes: drill.skill === 'changes' })
    }
  }

  const streak = currentStreak(rewards, today)

  return (
    <main className="space-y-8">
      <Banner icon="practice" title="Practice">A few minutes every day beats an hour once a week</Banner>
      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">Today’s practice</h2>
            <p className="mt-1 text-lg text-muted">
              {next
                ? `Four exercises, one minute each. ${PRACTICE_COINS} coins apiece, and ${SET_COINS} more for all four.`
                : `All done for today${streak > 1 ? `, ${streak} days in a row` : ''}. A new set arrives tomorrow.`}
            </p>
          </div>
          <div className="w-52">
            <p className="mb-1 font-semibold">{finished} of {set.length} done</p>
            <Bar part={finished / set.length} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {set.map((d) => (
            <DrillCard key={d.id} drill={d} done={done.includes(d.id)} selected={d.id === drill.id} onClick={() => onOpen(d.id)} />
          ))}
        </div>
      </section>

      <section ref={player} className="scroll-mt-5 space-y-4">
        <div className="panel flex flex-wrap items-center justify-between gap-x-8 gap-y-3 p-5">
          <div className="max-w-prose">
            <h3 className="text-2xl font-bold">{drill.title}</h3>
            <p className="text-muted">{SKILLS[drill.skill].about}</p>
          </div>
          {inSet ? (
            drillDone ? (
              <div className="flex flex-wrap items-center gap-3">
                <p className="font-semibold">✓ Done today</p>
                {next && <button className="button button-primary h-12 px-6 text-base" onClick={() => onOpen(next.id)}>Next: {next.title}</button>}
              </div>
            ) : (
              <div className="w-52">
                <p className="mb-1 font-semibold tabular-nums">{Math.floor(seconds)} of {GOAL} seconds played</p>
                <Bar part={seconds / GOAL} />
              </div>
            )
          ) : (
            <p className="text-muted">Extra practice. Coins come from today’s four.</p>
          )}
        </div>
        <Practice key={drill.id} exercise={drill.exercise} chords={chords} patterns={patterns} onPlayed={addTime} />
      </section>

      <section>
        <h2 className="text-2xl font-bold">Practise anything</h2>
        <p className="mb-4 text-muted">Every exercise, whenever you like, for as long as you like.</p>
        <div className="grid gap-x-8 gap-y-5 md:grid-cols-2">
          {(Object.keys(SKILLS) as Skill[]).map((skill) => (
            <div key={skill}>
              <h3 className="mb-2 font-bold">{SKILLS[skill].name}</h3>
              <div className="flex flex-wrap gap-1.5">
                {all.filter((d) => d.skill === skill).map((d) => (
                  <button key={d.id} className="button" aria-pressed={d.id === drill.id} onClick={() => onOpen(d.id)}>
                    {d.title}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  )
}

function Bar({ part }: { part: number }) {
  return (
    <div className="h-3 overflow-hidden rounded-full bg-line" aria-hidden>
      <div className="h-full rounded-full bg-mauve transition-[width] duration-300" style={{ width: `${part * 100}%` }} />
    </div>
  )
}
