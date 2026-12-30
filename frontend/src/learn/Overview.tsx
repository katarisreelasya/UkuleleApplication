import { useState } from 'react'
import { BannerPhoto } from '../components/Banner'
import { Icon, type IconName } from '../components/Icon'
import { Metronome } from '../components/Metronome'
import { openPremium } from '../premium/parts'
import { useOwned } from '../premium/store'
import { COURSE_PRICE } from '../rewards/shop'
import { unlockCourse, useRewards } from '../rewards/store'
import { CLASSES } from './classes'
import { COURSES, EVERY_LESSON, GROUPS } from './course'
import { courseBefore, courseState, IN_ORDER, lockOf, nextOpen, type CourseState } from './locks'
import { loadDone } from './progress'

type Group = (typeof GROUPS)[number]

/** One colour, and one name for its level, per course */
const LOOKS = [
  { level: 'Beginner', badge: '#5fe0a4', tick: '#4fd6a0' },
  { level: 'Beginner+', badge: '#4fc9c4', tick: '#4fd6a0' },
  { level: 'Intermediate', badge: '#ff9fc2', tick: '#ffb84d' },
  { level: 'Intermediate+', badge: '#ff8fb8', tick: '#ffb84d' },
  { level: 'Intermediate', badge: '#4fc9c4', tick: '#4fc9c4' },
  { level: 'Creative', badge: '#ffb067', tick: '#5fdcc0' },
]
const EXTRA = { level: 'Extra', badge: '#ffdcae', tick: '#ffdcae' }
/** Modules shown before the rest are asked for */
const FIRST = 3

interface Props {
  onOpen: (id: string) => void
  onTune: () => void
  onChords: () => void
}

/** The front page of the Learn tab */
export function Overview({ onOpen, onTune, onChords }: Props) {
  const done = loadDone()
  const [metronome, setMetronome] = useState(false)
  const coins = useRewards((s) => s.rewards.coins)
  const owned = useOwned()
  const next = nextOpen(done, owned)
  return (
    <main className="space-y-7">
      <section className="glow relative overflow-hidden rounded-3xl border border-stage-line">
        <BannerPhoto />
        <div className="relative px-5 py-7 sm:px-9 sm:py-8">
          <p className="mb-4 inline-flex items-center gap-2.5 rounded-full border border-stage-line bg-brand-soft/80 py-1.5 pr-4 pl-3 text-sm font-medium"><Icon name="star" className="size-5 fill-[#ffc53d] text-[#ffc53d]" />Your Learning Journey</p>
          <h2 className="text-4xl font-bold sm:text-6xl">Learn <span className="bg-linear-to-r from-[#ffb84d] to-[#ff7fb0] bg-clip-text text-transparent">Ukulele</span></h2>
          <p className="mt-2 flex items-center gap-3 text-lg sm:text-xl">Small instrument. Big possibilities.<Icon name="heart" className="size-8 text-mauve" /></p>
          <button className="button button-primary mt-5 h-13 gap-2.5 px-7 text-lg" onClick={() => onOpen((next ?? EVERY_LESSON[0]).id)}>
            <Icon name="play" className="size-6 fill-current" />{done.length ? 'Continue Learning' : 'Start Learning'}
          </button>
        </div>
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
          <h2 className="flex items-center gap-3 text-2xl font-bold sm:text-3xl"><span aria-hidden className="h-8 w-1.5 rounded-full bg-linear-to-b from-mauve to-brand" />Explore Our Courses</h2>
          <p className="flex items-center gap-2.5 text-muted">Build skills, play songs and express yourself!<Icon name="songs" className="size-6 text-mauve" /></p>
        </div>
        <div className="space-y-4">
          {COURSES.map((c, i) => (
            <CourseCard key={c.title} name={`Course ${i + 1} – ${c.title}`} about={c.about} groups={c.modules} picture={`/pictures/course-${i + 1}.webp`} look={LOOKS[i]} state={courseState(i, done, owned)} coins={coins} index={i} done={done} onOpen={onOpen} />
          ))}
          <CourseCard name="Extra lessons" about="Short ones to play along with, whenever you like." groups={CLASSES} look={EXTRA} done={done} onOpen={onOpen} />
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <ComingNext lesson={next} onOpen={onOpen} />
        <section className="glow rounded-3xl border border-line p-4 sm:p-5">
          <h2 className="mb-4 flex items-center gap-3 text-xl font-bold"><Icon name="star" className="size-7 fill-[#ffc53d] text-[#ffc53d]" />Quick Tools</h2>
          <div className="grid grid-cols-3 gap-3">
            <Tool icon="dial" name="Tuner" about="Stay in tune" onClick={onTune} />
            <Tool icon="chords" name="Chord Library" about="Explore chords" onClick={onChords} />
            <Tool icon="metronome" name="Metronome" about="Play in rhythm" onClick={() => setMetronome(true)} />
          </div>
        </section>
      </div>

      <div className="relative flex min-h-24 items-center gap-5 overflow-hidden rounded-3xl border border-stage-line bg-linear-to-r from-[#8a1548] to-[#3b1336] px-5 sm:px-8">
        <img src="/pictures/footer.webp" alt="" className="absolute inset-y-0 right-0 h-full w-52 [mask-image:linear-gradient(to_right,transparent,#000_35%)] object-cover max-sm:opacity-40" />
        <Icon name="heart" className="relative size-10 text-mauve" />
        <p className="relative text-lg font-medium italic">Keep practising — you’re doing great!</p>
      </div>
      {metronome && <Metronome onClose={() => setMetronome(false)} />}
    </main>
  )
}

interface CardProps {
  name: string
  about: string
  groups: readonly Group[]
  picture?: string
  look: typeof EXTRA
  done: string[]
  onOpen: (id: string) => void
  state?: CourseState
  coins?: number
  /** Which course it is, from 0 */
  index?: number
}

/** Rounded to half an hour */
function time(groups: readonly Group[]) {
  const minutes = groups.flatMap((g) => [...g.lessons]).reduce((sum, l) => sum + ('minutes' in l ? l.minutes : 5), 0)
  const hours = Math.max(1, Math.round(minutes / 30)) / 2
  return `~ ${hours} ${hours > 1 ? 'hrs' : 'hr'}`
}

function CourseCard({ name, about, groups, picture, look, done, onOpen, state = 'open', coins = 0, index = 0 }: CardProps) {
  const owned = useOwned()
  const [all, setAll] = useState(false)
  const finished = (g: Group) => g.lessons.filter((l) => done.includes(l.id)).length
  const lessons = groups.flatMap((g) => [...g.lessons])
  const count = lessons.filter((l) => done.includes(l.id)).length
  const percent = Math.round((count / lessons.length) * 100)
  const resume = (list: readonly { id: string }[]) => (list.find((l) => !done.includes(l.id)) ?? list[0]).id
  // Closed, the list starts at the module being worked on
  const now = Math.max(0, groups.findIndex((g) => finished(g) < g.lessons.length))
  const from = all ? 0 : Math.max(0, Math.min(now, groups.length - FIRST))
  const shown = all ? groups : groups.slice(from, from + FIRST)
  const isExtra = !picture
  return (
    <article className="glow grid grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-4 rounded-3xl border border-line p-2 max-xl:pb-4 sm:grid-cols-[12rem_minmax(0,1fr)] xl:grid-cols-[13rem_minmax(0,1fr)_minmax(0,1.6fr)]">
      <div className="relative min-h-40 overflow-hidden rounded-2xl xl:min-h-44">
        {picture ? <img src={picture} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
          : <div className="absolute inset-0 grid place-items-center bg-linear-to-br from-[#b8175f] to-[#e8602c]"><Icon name="songs" className="size-20 text-white" /></div>}
      </div>
      <div className="flex flex-col items-start justify-center px-3 sm:px-0">
        <span className="rounded-full px-3.5 py-0.5 text-sm font-semibold text-ink" style={{ background: look.badge }}>{look.level}</span>
        <h3 className="mt-2 text-xl font-bold sm:text-2xl">{name}</h3>
        <p className="mt-1 text-muted">{about}</p>
        <p className="mt-2.5 flex flex-wrap items-center gap-x-3 text-sm">
          <span className="flex items-center gap-1.5"><Icon name="clock" className="size-5 text-accent" />{time(groups)}</span>
          <span aria-hidden className="h-4 w-px bg-stage-line" />
          <span className="flex items-center gap-1.5"><Icon name="layers" className="size-5 text-accent" />{groups.length} {isExtra ? 'classes' : 'modules'}</span>
        </p>
      </div>
      <div className="flex flex-col justify-center gap-3 px-3 sm:col-span-2 xl:col-span-1 xl:my-2 xl:border-l xl:border-stage-line xl:pl-5">
        <div className="flex items-center gap-4 max-sm:flex-col max-sm:items-stretch">
          <div className="min-w-0 flex-1 rounded-2xl border border-line/70 p-1.5">
            <ul>
              {shown.map((g) => {
                const n = finished(g)
                const whole = n === g.lessons.length
                const closed = !!lockOf(resume(g.lessons), done, owned)
                return (
                  <li key={g.title}>
                    <button className="flex min-h-10 w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 py-1 text-left enabled:hover:bg-brand-soft disabled:cursor-not-allowed disabled:opacity-60" disabled={closed} onClick={() => onOpen(resume(g.lessons))}>
                      <span className="grid size-6 shrink-0 place-items-center rounded-full border-2 text-ink" style={{ borderColor: look.tick, background: whole ? look.tick : undefined }}>
                        {whole && <Icon name="check" className="size-4" />}
                      </span>
                      <span className="min-w-0 flex-1 leading-snug font-medium">{g.title}</span>
                      <span className="text-sm whitespace-nowrap text-muted tabular-nums">{n}/{g.lessons.length}<span className="sr-only"> lessons done</span></span>
                      {closed && <span className="sr-only">Locked</span>}<Icon name={closed ? 'lock' : 'next'} className="size-4.5" />
                    </button>
                  </li>
                )
              })}
            </ul>
            {groups.length > FIRST && (
              <button className="flex min-h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl text-sm font-semibold text-accent hover:bg-brand-soft" aria-expanded={all} onClick={() => setAll(!all)}>
                {all ? 'Show fewer' : `Show all ${groups.length}`}<Icon name="next" className={`size-4 ${all ? '-rotate-90' : 'rotate-90'}`} />
              </button>
            )}
          </div>
          {state !== 'open' && count === 0 ? (
            <div className="shrink-0 text-center sm:w-40">
              {state === 'for sale' ? (
                <>
                  <button className="button button-primary h-12 w-full gap-2 px-3 text-base" disabled={coins < COURSE_PRICE} aria-label={`Unlock ${name} for ${COURSE_PRICE} coins`} onClick={() => unlockCourse(index)}><Icon name="lock" className="size-5" />Unlock</button>
                  <p className="mt-1.5 text-sm text-muted">{COURSE_PRICE} coins. {coins < COURSE_PRICE ? `You need ${COURSE_PRICE - coins} more.` : `You have ${coins}.`}</p>
                  <button className="min-h-9 cursor-pointer text-sm font-semibold text-accent hover:underline" onClick={openPremium}>Or get Premium</button>
                </>
              ) : (
                <>
                  <p className="flex items-center justify-center gap-2 font-semibold"><Icon name="lock" className="size-5 text-accent" />Locked</p>
                  <p className="mt-1 text-sm text-muted">Finish Course {courseBefore(index) + 1} first{index >= IN_ORDER ? `, then unlock it for ${COURSE_PRICE} coins` : ''}</p>
                </>
              )}
            </div>
          ) : <button className="button button-primary h-12 shrink-0 gap-2 px-6 text-base sm:w-40" aria-label={`${count === lessons.length ? 'Review' : count ? 'Continue' : 'Start'} ${name}`} onClick={() => onOpen(resume(lessons))}>
            {count === lessons.length ? 'Review' : count ? 'Continue' : isExtra ? 'Start' : 'Start Course'}<Icon name="arrow" className="size-5" />
          </button>}
        </div>
        <div className="flex items-center gap-4">
          <div aria-hidden className="h-2 flex-1 overflow-hidden rounded-full bg-stage-line">
            <div className="h-full rounded-full bg-linear-to-r from-brand to-mauve" style={{ width: `${percent}%` }} />
          </div>
          <p className="w-11 text-right font-semibold text-muted tabular-nums">{percent}%<span className="sr-only"> done</span></p>
        </div>
      </div>
    </article>
  )
}

function ComingNext({ lesson, onOpen }: { lesson?: (typeof EVERY_LESSON)[number]; onOpen: (id: string) => void }) {
  const group = GROUPS.find((g) => g.lessons.some((l) => l.id === lesson?.id))
  const course = COURSES.findIndex((c) => c.modules.some((m) => m === group))
  return (
    <section className="glow rounded-3xl border border-line p-4 sm:p-5">
      <h2 className="mb-4 flex items-center gap-3 text-xl font-bold"><Icon name="trophy" className="size-7 text-[#ffc53d]" />Coming Next</h2>
      <div className="flex items-center gap-5">
        <img src="/pictures/coming.webp" alt="" className="size-28 rounded-2xl object-cover sm:size-36" />
        <div className="min-w-0">
          {lesson && group ? (
            <>
              <p className="inline-block rounded-full border border-stage-line bg-brand-soft px-3 py-0.5 text-sm">{course >= 0 && 'number' in group ? `Course ${course + 1} · Module ${group.number}` : group.title}</p>
              <h3 className="mt-1.5 text-xl leading-tight font-bold">{lesson.title}</h3>
              <p className="mt-1 text-muted">{lesson.goal}</p>
              <button className="button button-primary mt-3 h-11 gap-2 px-5 text-base" onClick={() => onOpen(lesson.id)}>Continue Learning<Icon name="arrow" className="size-5" /></button>
            </>
          ) : <p className="text-lg">You finished every lesson. Well played!</p>}
        </div>
      </div>
    </section>
  )
}

function Tool({ icon, name, about, onClick }: { icon: IconName; name: string; about: string; onClick: () => void }) {
  return (
    <button className="flex min-h-36 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-stage-line bg-brand-soft/60 p-2 text-center hover:border-accent hover:bg-brand-soft" onClick={onClick}>
      <Icon name={icon} className="mb-1 size-11 text-accent" />
      <span className="leading-tight font-semibold">{name}</span>
      <span className="text-sm text-muted">{about}</span>
    </button>
  )
}
