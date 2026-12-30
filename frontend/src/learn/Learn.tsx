import { useMemo, useRef, useState } from 'react'
import { Icon, type IconName } from '../components/Icon'
import { FavouriteButton } from '../components/SongMarks'
import { Mascot } from '../components/Mascot'
import { LESSON_COINS } from '../rewards/rules'
import { openPremium } from '../premium/parts'
import { useOwned } from '../premium/store'
import { COURSE_PRICE } from '../rewards/shop'
import { addPlayTime, reward, unlockCourse, useRewards } from '../rewards/store'
import { audioContext, strum } from '../sound'
import type { Chord, PickingPattern } from '../types'
import type { ClassLesson } from './classes'
import { COURSE_SONGS, COURSES, EVERY_LESSON, GROUPS, taught, type CourseLesson } from './course'
import { ChordCheck, checkId } from './ChordCheck'
import { Demo } from './Demo'
import { courseBefore, courseState, lockOf } from './locks'
import { Notes, PracticeMode, Quiz } from './LessonPage'
import { Overview } from './Overview'
import { Practice } from './Practice'
import { loadDone, loadTasks, saveDone, saveTasks } from './progress'

type Lesson = CourseLesson | ClassLesson

/** A lesson of the course has pages of its own for these, at #learn/<lesson>/check, /practice and /quiz */
type Part = 'check' | 'practice' | 'quiz'
const isTest = (lesson: Lesson) => 'tasks' in lesson && lesson.tasks.some((t) => t.kind === 'test')
/** Those that a lesson has, in order. Before a song the chords are checked first. */
function partsOf(lesson: Lesson): { id: Part; name: string }[] {
  if (!('quiz' in lesson)) return []
  const song = lesson.tasks.some((t) => t.kind === 'drill' && t.song)
  const check = lesson.check ? [{ id: 'check' as const, name: 'Chord check' }] : []
  const practice = { id: 'practice' as const, name: isTest(lesson) ? 'Test' : song ? 'Practice song' : 'Practice' }
  if (!lesson.quiz.length) return [practice, ...check]
  return [...(song ? [...check, practice] : [practice, ...check]), { id: 'quiz', name: 'Quiz' }]
}
const PART_ICONS: Record<Part, IconName> = { practice: 'play', check: 'bars', quiz: 'question' }
const QUIZ = 'quiz' // how the quiz is saved among a lesson's finished tasks

interface Props {
  chords: Chord[]
  patterns: PickingPattern[]
  onUpload: () => void
  onTune: () => void
  onChords: () => void
  /** Open a lesson, or the list of all of them */
  onOpen: (id?: string) => void
  /** Lesson to show, or part of one, such as c-major/quiz. Left out, it is the list. */
  start?: string
}

export function Learn({ start, chords: library, ...props }: Props) {
  const chords = useMemo(() => taught(library), [library])
  const [id, page] = (start ?? '').split('/')
  const lesson = EVERY_LESSON.find((l) => l.id === id)
  const part = lesson && partsOf(lesson).find((p) => p.id === page)?.id
  const owned = useOwned()
  const lock = lesson && lockOf(lesson.id, loadDone(), owned)
  if (lesson && lock) return <Closed lesson={lesson} lock={lock} onOpen={props.onOpen} />
  return lesson ? <Lesson key={lesson.id} lesson={lesson} part={part} chords={chords} {...props} /> : <Overview {...props} />
}

/** Shown in place of a lesson that is not open yet */
function Closed({ lesson, lock, onOpen }: { lesson: Lesson; lock: NonNullable<ReturnType<typeof lockOf>>; onOpen: (id?: string) => void }) {
  const coins = useRewards((s) => s.rewards.coins)
  const owned = useOwned()
  const forSale = 'course' in lock && courseState(lock.course, loadDone(), owned) === 'for sale'
  return (
    <main>
      <button className="button mb-4 gap-1.5" onClick={() => onOpen()}><Icon name="back" className="size-5" />All lessons</button>
      <section className="glow grid justify-items-center gap-4 rounded-3xl border border-line px-5 py-12 text-center">
        <span className="tile grid size-24 place-items-center rounded-3xl"><Icon name="lock" className="size-14" /></span>
        <h1 className="text-3xl font-bold sm:text-4xl">{lesson.title}</h1>
        {'lesson' in lock ? (
          <>
            <p className="max-w-prose text-lg text-muted">This lesson opens when you finish “{lock.lesson.title}”.</p>
            <button className="button button-primary h-13 px-7 text-lg" onClick={() => onOpen(lock.lesson.id)}>Go to that lesson</button>
          </>
        ) : forSale ? (
          <>
            <p className="max-w-prose text-lg text-muted">This is part of Course {lock.course + 1}, {COURSES[lock.course].title}. Unlock the whole course for {COURSE_PRICE} coins. You have {coins}.</p>
            <button className="button button-primary h-13 px-7 text-lg" disabled={coins < COURSE_PRICE} onClick={() => unlockCourse(lock.course)}>{coins < COURSE_PRICE ? `${COURSE_PRICE - coins} more coins to go` : `Unlock for ${COURSE_PRICE} coins`}</button>
            <button className="button h-12 px-6 text-base" onClick={openPremium}>Or open them all with Premium</button>
          </>
        ) : <p className="max-w-prose text-lg text-muted">This is part of Course {lock.course + 1}. Finish Course {courseBefore(lock.course) + 1}, {COURSES[courseBefore(lock.course)].title}, first.</p>}
      </section>
    </main>
  )
}

const countDone = (lessons: Lesson[], done: string[]) => lessons.filter((l) => done.includes(l.id)).length

interface RowsProps {
  lessons: Lesson[]
  done: string[]
  /** The lesson being read */
  current?: string
  onOpen: (id: string) => void
  /** Shown under the lesson being read */
  children?: React.ReactNode
}

function Rows({ lessons, done, current, onOpen, children }: RowsProps) {
  const owned = useOwned()
  return (
    <ol className="space-y-0.5">
      {lessons.map((l, i) => {
        const finished = done.includes(l.id)
        const here = l.id === current
        const closed = !!lockOf(l.id, done, owned)
        return (
          <li key={l.id}>
            <button
              aria-current={here ? 'true' : undefined} disabled={closed} onClick={() => onOpen(l.id)}
              className={`flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 text-left disabled:cursor-not-allowed disabled:opacity-60 ${here ? 'bg-linear-to-r from-[#b8175f] to-[#c2410c] text-white' : 'hover:bg-brand-soft'}`}
            >
              <span className={`grid size-7 shrink-0 place-items-center rounded-full border-2 text-sm font-bold ${finished ? 'border-accent bg-accent text-ink' : 'border-current'}`}>
                {finished ? '✓' : i + 1}
              </span>
              <span className="min-w-0 flex-1 leading-snug font-medium">{l.title}{finished && <span className="sr-only">, done</span>}{closed && <span className="sr-only">, locked</span>}</span>
              {closed && <Icon name="lock" className="size-5 text-accent" />}
              {here && <Icon name="next" className="size-5" />}
            </button>
            {here && children}
          </li>
        )
      })}
    </ol>
  )
}

function Lesson({ lesson, part, chords, patterns, onUpload, onOpen }: Omit<Props, 'start' | 'onTune' | 'onChords'> & { lesson: Lesson; part?: Part }) {
  const [done, setDone] = useState(loadDone)
  const [burst, setBurst] = useState(0)
  const [listOpen, setListOpen] = useState(false) // on narrow screens, where the list folds away
  const [notes, setNotes] = useState(false)
  const inCourse = 'quiz' in lesson
  const parts = partsOf(lesson)
  const checks = inCourse ? (lesson.check ?? []).map(checkId) : []
  const practices = inCourse ? lesson.tasks.map((t) => t.id) : []
  const needed = inCourse ? [...practices, ...checks, ...(lesson.quiz.length ? [QUIZ] : [])] : []
  const [tasks, setTasks] = useState(() => (loadTasks()[lesson.id] ?? []).filter((id) => needed.includes(id)))
  const latest = useRef(tasks)

  const next = EVERY_LESSON[EVERY_LESSON.indexOf(lesson) + 1] as Lesson | undefined
  const owned = useOwned()
  const nextLock = next && lockOf(next.id, done, owned)
  const group = GROUPS.find((g) => g.lessons.some((l) => l.id === lesson.id))!
  const course = COURSES.findIndex((c) => c.modules.some((m) => m === group))
  const finished = done.includes(lesson.id)
  const partDone: Record<Part, boolean> = {
    check: checks.every((id) => tasks.includes(id)),
    practice: practices.every((id) => tasks.includes(id)),
    quiz: tasks.includes(QUIZ),
  }

  function mark(finish: boolean) {
    // Read afresh, as another window may have finished something since
    const others = loadDone().filter((id) => id !== lesson.id)
    const updated = finish ? [...others, lesson.id] : others
    saveDone(updated)
    setDone(updated)
    if (!finish) return
    setBurst((n) => n + 1)
    reward({ kind: 'lesson', id: lesson.id })
    strum([0, 0, 0, 3])
    strum([0, 0, 0, 7], audioContext().currentTime + 0.22)
  }

  /** Whichever of the tasks, the chord check and the quiz comes last finishes the lesson */
  function finishTask(id: string) {
    if (latest.current.includes(id)) return
    latest.current = [...latest.current, id]
    saveTasks(lesson.id, latest.current)
    setTasks(latest.current)
    if (needed.every((n) => latest.current.includes(n)) && !loadDone().includes(lesson.id)) mark(true)
  }

  const openPart = (to?: Part) => onOpen(to ? `${lesson.id}/${to}` : lesson.id)
  // What to do after this page: the parts in order, then the next lesson
  const todo = parts.find((p) => p.id !== part && !partDone[p.id])
  const onwards = inCourse && !finished ? todo : undefined
  // The main button is the way on once this page is done, and before that the one to tick the lesson off
  const ahead = !!onwards && (!part || partDone[part])

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <nav aria-label="Lessons" className="space-y-4 lg:sticky lg:top-5">
        <div className="flex flex-wrap gap-2">
          <button className="button gap-1.5" onClick={() => onOpen()}><Icon name="back" className="size-5" />All lessons</button>
          <button className="button lg:hidden" aria-expanded={listOpen} onClick={() => setListOpen(!listOpen)}>
            {listOpen ? 'Hide this module' : 'Show this module'}
          </button>
        </div>
        <div className={`glow rounded-3xl border border-line p-2 pt-4 ${listOpen ? '' : 'max-lg:hidden'}`}>
          <div className="mx-3 mb-3 flex gap-3.5 border-b border-stage-line pb-3">
            <Icon name="songs" className="mt-0.5 size-7 text-accent" />
            <div>
              <h2 className="text-lg leading-snug font-bold">{group.title}</h2>
              <p className="mt-1 text-sm text-muted">{countDone(group.lessons, done)} of {group.lessons.length} done</p>
            </div>
          </div>
          <Rows lessons={group.lessons} done={done} current={lesson.id} onOpen={onOpen}>
            {inCourse && (
              <ol aria-label={`Parts of ${lesson.title}`} className="my-1.5 ml-6.5 space-y-0.5 rounded-r-2xl border-l-2 border-brand bg-brand-soft/50 p-1">
                {parts.map((p) => (
                  <li key={p.id}>
                    <button
                      aria-current={p.id === part ? 'page' : undefined} onClick={() => openPart(p.id)}
                      className={`flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 text-left font-medium ${p.id === part ? 'bg-raised text-white' : 'hover:bg-brand-soft'}`}
                    >
                      <Icon name={partDone[p.id] ? 'check' : PART_ICONS[p.id]} className={`size-5 text-accent ${!partDone[p.id] && p.id !== 'quiz' ? 'fill-current' : ''}`} />
                      {p.name}{partDone[p.id] && <span className="sr-only">, done</span>}
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </Rows>
        </div>
        <div aria-hidden className="glow flex items-center gap-2 rounded-3xl border border-line p-3 max-lg:hidden [@media(max-height:46rem)]:hidden">
          <Mascot className="size-28 shrink-0" />
          <p className="flex-1 text-center"><strong className="block text-lg">{finished ? 'Well done!' : 'Keep going!'}</strong><span className="text-sm text-accent">You’re doing great! ♫</span></p>
        </div>
      </nav>

      <main className="space-y-5">
        <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="min-w-0 flex-1 basis-72">
            <p className="mb-1 flex flex-wrap items-center gap-x-2 text-muted">
              {[course >= 0 && `Course ${course + 1}`, 'number' in group ? `Module ${group.number} - ${group.title}` : group.title, inCourse && `${lesson.kind} - ${lesson.minutes} min`].filter(Boolean).map((words, i) => (
                <span key={i} className="flex items-center gap-2">{i > 0 && <Icon name="next" className="size-4 text-accent" />}{words}</span>
              ))}
            </p>
            <h1 className="text-3xl font-bold sm:text-5xl">{lesson.title}</h1>
            <p className="mt-1 text-lg">Goal: {lesson.goal}</p>
          </div>
          {COURSE_SONGS.some((s) => s.id === lesson.id) && <FavouriteButton id={lesson.id} title={lesson.title} />}
          {inCourse && (
            <button className="button h-13 gap-2.5 px-7 text-lg font-semibold" aria-haspopup="dialog" onClick={() => setNotes(true)}>
              <Icon name="list" className="size-6 text-accent" />Notes
            </button>
          )}
        </header>

        {inCourse && (
          // The side list is folded away here, so its parts get a row of their own
          <div role="group" aria-label="Parts of this lesson" className="grid auto-cols-fr grid-flow-col gap-1.5 lg:hidden">
            {[{ id: undefined, name: 'Lesson' }, ...parts].map((p) => (
              <button key={p.name} className="button h-auto min-h-11 px-1 leading-tight whitespace-normal" aria-pressed={p.id === part} onClick={() => openPart(p.id)}>
                {p.id && partDone[p.id] && '✓ '}{p.name}
              </button>
            ))}
          </div>
        )}

        {!inCourse ? (
          <>
            <ol className="panel space-y-3 p-5 sm:p-6">
              {lesson.steps.map((step, i) => (
                <li key={i} className="flex max-w-prose gap-3">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-bold">{i + 1}</span>
                  <span className="pt-0.5">{step}</span>
                </li>
              ))}
            </ol>
            <Practice exercise={lesson.exercise} chords={chords} patterns={patterns} onPlayed={(s) => addPlayTime(s, false)} />
          </>
        ) : part === 'practice' ? <PracticeMode lesson={lesson} chords={chords} patterns={patterns} done={tasks} onDone={finishTask} />
          : part === 'check' ? <ChordCheck names={lesson.check!} chords={chords} done={tasks} onDone={finishTask} />
          : part === 'quiz' ? <Quiz questions={lesson.quiz} chords={chords} done={partDone.quiz} onDone={() => finishTask(QUIZ)} />
          : <Demo lesson={lesson} chords={chords} patterns={patterns} paused={notes} />}
        {inCourse && notes && <Notes lesson={lesson} chords={chords} onClose={() => setNotes(false)} />}

        <div className="relative flex flex-wrap items-center gap-3">
          {burst > 0 && finished && (
            <span key={burst} aria-hidden className="pointer-events-none absolute -top-2 left-16 flex gap-6 text-3xl text-accent">
              {['♪', '♫', '♩', '♬', '♪'].map((note, i) => (
                <span
                  key={i} className="drifting"
                  style={{ '--dx': `${(i - 2) * 34}px`, '--turn': `${(i - 2) * 18}deg`, animationDelay: `${i * 60}ms` } as React.CSSProperties}
                >
                  {note}
                </span>
              ))}
            </span>
          )}
          {onwards && (
            <button
              className={`button h-13 gap-2.5 px-7 text-base ${ahead ? 'button-primary' : 'border-mauve bg-transparent'}`} onClick={() => openPart(onwards.id)}
            >
              Go to {onwards.name.toLowerCase()}<Icon name="arrow" className="size-5" />
            </button>
          )}
          {!onwards && (next && nextLock ? (
            finished ? <button className="button button-primary h-12 px-6 text-base" onClick={() => onOpen()}>Choose what is next</button>
              : <p className="flex items-center gap-2 text-muted"><Icon name="lock" className="size-5 text-accent" />Finish this lesson to open “{next.title}”.</p>
          ) : next ? (
            <button className={`button h-auto min-h-12 px-6 py-2 text-base whitespace-normal ${finished ? 'button-primary' : ''}`} onClick={() => onOpen(next.id)}>
              Next: {next.title}
            </button>
          ) : (
            <button className="button h-12 px-6 text-base" onClick={onUpload}>Play your own song</button>
          ))}
          {/* A lesson of the course is ticked off by doing its parts, as that opens the next one */}
          {(!inCourse || finished || needed.length === tasks.length) && <button className={`button h-13 gap-2.5 px-7 text-base ${!finished && !ahead ? 'button-primary' : ''}`} onClick={() => mark(!finished)}>
            {!finished && <Icon name="check" className="size-5" />}{finished ? 'Mark as not done' : !inCourse ? 'I can play this' : 'Mark as completed'}
          </button>}
          {inCourse && (
            <p role="status" className="text-muted">
              {finished ? '✓ Lesson finished' : isTest(lesson) ? `Pass the test to earn ${LESSON_COINS} coins and the ${'badge' in group ? group.badge : ''} badge.` : `Finish the ${parts.map((p) => p.name.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' and $1')} to tick off this lesson and earn ${LESSON_COINS} coins.`}
            </p>
          )}
        </div>
      </main>
    </div>
  )
}
