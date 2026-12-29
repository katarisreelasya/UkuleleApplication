import { Banner } from '../components/Banner'
import { DrillCard } from '../components/Card'
import { Cover } from '../components/Cover'
import { HeaderStrings } from '../components/HeaderStrings'
import { Icon } from '../components/Icon'
import { Mascot } from '../components/Mascot'
import { COURSES, EVERY_LESSON, GROUPS } from '../learn/course'
import { lockOf, nextOpen } from '../learn/locks'
import { useOwned } from '../premium/store'
import { loadDone } from '../learn/progress'
import { dailySet } from '../practice/exercises'
import { dayOf, practisedToday } from '../rewards/rules'
import { BADGES, hasBadge } from '../rewards/badges'
import { LevelBar } from '../rewards/RewardsPage'
import { useRewards } from '../rewards/store'
import type { Chord, Song } from '../types'

interface Props {
  songs: Song[]
  chords: Chord[]
  onTune: () => void
  onRewards: () => void
  onPractice: (id?: string) => void
  onLesson: (id: string) => void
  onChord: (name: string) => void
  onSong: (id?: string) => void
}

export function Home({ songs, chords, onTune, onRewards, onPractice, onLesson, onChord, onSong }: Props) {
  const done = loadDone()
  const waiting = EVERY_LESSON.filter((l) => !done.includes(l.id))
  const today = dayOf(new Date())
  const rewards = useRewards((s) => s.rewards)
  const owned = useOwned()
  const lesson = nextOpen(done, owned)
  const tuned = rewards.tunedOn === today
  const set = dailySet(today)
  const practised = practisedToday(rewards, today)
  const easy = chords.filter((c) => c.beginner)
  const chord = easy[Math.floor(Date.parse(today) / 86_400_000) % easy.length]

  return (
    <main className="space-y-10">
      <Banner icon="home" title={rewards.name ? `Hello, ${rewards.name}!` : 'Welcome!'}>Small instrument. Big possibilities.</Banner>
      <NextLesson lesson={lesson} owned={owned} done={done} following={lesson ? waiting.slice(waiting.indexOf(lesson) + 1).slice(0, 4) : []} onLesson={onLesson} onSong={() => onSong()} />

      <section aria-label="Your progress" className="panel flex gap-1 overflow-x-auto p-4 [scrollbar-color:var(--color-stage-line)_transparent] [scrollbar-width:thin]">
        {COURSES.flatMap((course) => course.modules).map((c, i) => {
          const finished = c.lessons.map((l) => l.id).filter((id) => done.includes(id)).length
          return (
            <button
              key={c.title} onClick={() => onLesson((c.lessons.map((l) => l.id).find((id) => !done.includes(id)) ?? c.lessons[0].id))}
              className="grid w-28 grow shrink-0 cursor-pointer grid-rows-[auto_1fr_auto] justify-items-center gap-2 rounded-2xl p-2 hover:bg-brand-soft"
            >
              <Ring part={finished / c.lessons.length} colour={RINGS[i % RINGS.length]} />
              <span className="grid min-h-10 place-content-center text-center leading-tight font-semibold">{c.title}</span>
              <span className="rounded-full bg-brand-soft px-3 py-0.5 text-sm font-semibold">
                {finished} of {c.lessons.length}
              </span>
            </button>
          )
        })}
      </section>

      <section>
        <Heading title="Today’s practice" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {set.map((d) => <DrillCard key={d.id} drill={d} done={practised.includes(d.id)} onClick={() => onPractice(d.id)} />)}
        </div>
        <button className="button button-primary mt-3 h-14 w-full text-lg" onClick={() => onPractice()}>
          {practised.length ? `Go to practice, ${set.filter((d) => practised.includes(d.id)).length} of ${set.length} done` : 'Go to practice'}
        </button>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <button className="button h-12 gap-2 text-base" onClick={onTune}>
            <Icon name="tuner" className="size-5" />{tuned ? 'Tuned today ✓' : 'Tune up first'}
          </button>
          <button className="button h-12 gap-2 text-base" onClick={() => onChord(chord?.name ?? 'C')}>
            <Icon name="chords" className="size-5" />Chord of the day: {chord?.label ?? '…'}
          </button>
        </div>
      </section>

      <section aria-label="Your level" className="panel flex flex-wrap items-center gap-x-8 gap-y-4 p-5 sm:p-6">
        <div className="min-w-0 flex-1 basis-64"><LevelBar earned={rewards.earned} /></div>
        <div>
          <p className="mb-2 text-muted">{BADGES.filter((b) => hasBadge(rewards, b)).length} of {BADGES.length} badges earned</p>
          <button className="button button-primary h-12 px-6 text-base" onClick={onRewards}>Badges and shop</button>
        </div>
      </section>

      <section>
        <Heading title="Your songs">
          <button className="flex min-h-10 cursor-pointer items-center gap-1 font-semibold hover:underline" onClick={() => onSong()}>
            All songs <Icon name="next" className="size-5" />
          </button>
        </Heading>
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {songs.slice(0, 3).map((song) => (
            <li key={song.id}>
              <button className="group block w-full cursor-pointer text-left" onClick={() => onSong(song.id)}>
                <Cover id={song.id} className="aspect-[4/3] w-full rounded-2xl" />
                <span className="mt-2 block truncate font-semibold group-hover:underline">{song.title}</span>
                <span className="text-sm text-muted">
                  {song.job.status === 'completed' ? 'Ready to play' : song.job.status === 'failed' ? 'Could not analyse' : 'Analysing…'}
                </span>
              </button>
            </li>
          ))}
          <li>
            <button
              onClick={() => onSong()}
              className="grid aspect-[4/3] w-full cursor-pointer place-content-center justify-items-center gap-1 rounded-2xl border-2 border-dashed border-sky bg-panel font-semibold hover:border-brand"
            >
              <Icon name="add" className="size-8" />
              Add a song
            </button>
          </li>
        </ul>
      </section>
    </main>
  )
}

interface NextLessonProps {
  lesson?: (typeof EVERY_LESSON)[number]
  following: typeof EVERY_LESSON
  done: string[]
  owned: string[]
  onLesson: (id: string) => void
  onSong: () => void
}

/** The lesson to play now, with the ones after it strung along a line */
function NextLesson({ lesson, following, done, owned, onLesson, onSong }: NextLessonProps) {
  const parent = GROUPS.find((c) => c.lessons.some((l) => l.id === lesson?.id))
  return (
    <section className="hero overflow-hidden rounded-3xl text-white">
      <div className="px-5 pt-6 sm:px-8 sm:pt-8">
        <h2 className="text-3xl font-bold sm:text-4xl">{parent?.title ?? 'You finished every lesson'}</h2>
        <p className="mt-1 text-lg">{parent?.about ?? 'Now put it to use on songs of your own.'}</p>
      </div>
      <div className="flex items-center overflow-x-auto px-5 py-6 [scrollbar-width:none] sm:px-8">
        <button
          onClick={() => (lesson ? onLesson(lesson.id) : onSong())}
          className="flex min-h-44 w-full max-w-md shrink-0 cursor-pointer items-center gap-2 rounded-3xl border-4 border-accent/60 bg-panel py-4 pr-2 pl-5 text-left text-snow transition-transform hover:-translate-y-1"
        >
          <span className="flex-1">
            <span className="block text-2xl leading-tight font-bold">{lesson?.title ?? 'Play your own song'}</span>
            <span className="mt-1 block text-muted">{lesson?.goal ?? 'Upload one to get its chords and tab.'}</span>
            <span className="mt-3 inline-block rounded-full bg-brand px-4 py-1.5 font-semibold text-white">
              {lesson ? 'Start lesson' : 'Go to songs'}
            </span>
          </span>
          <Mascot className="w-28 shrink-0 sm:w-36" />
        </button>
        {following.map((l) => (
          <span key={l.id} className="flex shrink-0 items-center">
            <span className="h-1.5 w-8 bg-accent/60" />
            <button
              onClick={() => onLesson(l.id)} disabled={!!lockOf(l.id, done, owned)}
              className="grid h-28 w-32 cursor-pointer content-center gap-1 rounded-2xl border-4 border-accent/60 bg-panel p-2 text-center text-sm leading-tight font-semibold text-snow transition-transform enabled:hover:-translate-y-1 disabled:cursor-not-allowed disabled:text-muted"
            >
              <Icon name={lockOf(l.id, done, owned) ? 'lock' : 'learn'} className="mx-auto size-6 text-accent" />
              {l.title}
            </button>
          </span>
        ))}
      </div>
      <HeaderStrings />
    </section>
  )
}

const RINGS = ['#ecc9f2', '#c58cf0', '#86a5f5', '#a9c6ff', '#f0a6dc']

function Ring({ part, colour }: { part: number; colour: string }) {
  const around = 2 * Math.PI * 40
  return (
    <svg viewBox="0 0 96 96" className="size-24 -rotate-90" aria-hidden>
      <circle cx={48} cy={48} r={40} fill="none" stroke="var(--color-line)" strokeWidth={9} />
      {part > 0 && (
        <circle
          cx={48} cy={48} r={40} fill="none" stroke="var(--color-accent)" strokeWidth={9} strokeLinecap="round"
          strokeDasharray={`${around * part} ${around}`}
        />
      )}
      <circle cx={48} cy={48} r={31} fill={colour} />
      <text
        x={48} y={48} dy="0.36em" textAnchor="middle" fontSize={20} fontWeight={750} fill="var(--color-ink)"
        transform="rotate(90 48 48)"
      >
        {Math.round(part * 100)}%
      </text>
    </svg>
  )
}

function Heading({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-center gap-4">
      <h2 className="text-2xl font-bold sm:text-3xl">{title}</h2>
      <span aria-hidden className="h-0.5 flex-1 rounded bg-sky/60" />
      {children}
    </div>
  )
}
