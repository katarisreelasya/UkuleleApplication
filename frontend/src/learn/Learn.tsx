import { useRef, useState } from 'react'
import { Banner } from '../components/Banner'
import { Icon } from '../components/Icon'
import { LESSON_COINS } from '../rewards/rules'
import { addPlayTime, reward } from '../rewards/store'
import { audioContext, strum } from '../sound'
import type { Chord, PickingPattern } from '../types'
import { ALL_LESSONS, CLASSES, type ClassLesson } from './classes'
import { COURSES, EVERY_LESSON, GROUPS, type Course, type CourseLesson } from './course'
import { ChordCheck, checkId } from './ChordCheck'
import { Demo } from './Demo'
import { Notes, PracticeMode, Quiz } from './LessonPage'
import { Practice } from './Practice'
import { loadDone, loadTasks, saveDone, saveTasks } from './progress'

type Lesson = CourseLesson | ClassLesson

/** A lesson of the course has pages of its own for these, at #learn/<lesson>/check, /practice and /quiz */
type Part = 'check' | 'practice' | 'quiz'
/** Those that a lesson has, in order. Before a song the chords are checked first. */
function partsOf(lesson: Lesson): { id: Part; name: string }[] {
  if (!('quiz' in lesson)) return []
  const song = lesson.tasks.some((t) => t.kind === 'drill' && t.song)
  const check = lesson.check ? [{ id: 'check' as const, name: 'Chord check' }] : []
  const practice = { id: 'practice' as const, name: song ? 'Practice song' : 'Practice' }
  return [...(song ? [...check, practice] : [practice, ...check]), { id: 'quiz', name: 'Quiz' }]
}
const QUIZ = 'quiz' // how the quiz is saved among a lesson's finished tasks

interface Props {
  chords: Chord[]
  patterns: PickingPattern[]
  onUpload: () => void
  /** Open a lesson, or the list of all of them */
  onOpen: (id?: string) => void
  /** Lesson to show, or part of one, such as c-major/quiz. Left out, it is the list. */
  start?: string
}

export function Learn({ start, ...props }: Props) {
  const [id, page] = (start ?? '').split('/')
  const lesson = EVERY_LESSON.find((l) => l.id === id)
  const part = lesson && partsOf(lesson).find((p) => p.id === page)?.id
  return lesson ? <Lesson key={lesson.id} lesson={lesson} part={part} {...props} /> : <Overview onOpen={props.onOpen} />
}

const countDone = (lessons: Lesson[], done: string[]) => lessons.filter((l) => done.includes(l.id)).length

function Overview({ onOpen }: { onOpen: (id: string) => void }) {
  const done = loadDone()
  const next = EVERY_LESSON.find((l) => !done.includes(l.id))
  return (
    <main className="space-y-8">
      <Banner icon="learn" title="Learn">Step by step, from holding your ukulele to playing songs</Banner>
      {COURSES.map((course, i) => (course.modules.length ? (
        <OpenCourse key={course.title} course={course} number={i + 1} done={done} next={next?.id} onOpen={onOpen} />
      ) : null))}

      <section>
        <h2 className="mb-4 text-2xl font-bold sm:text-3xl">Coming next</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {COURSES.map((course, i) => course.soon && (
            <div key={course.title} className="panel p-5">
              <p className="text-sm font-semibold text-muted">Course {i + 1}</p>
              <h3 className="text-xl font-bold">{course.title}</h3>
              <p className="mb-3 text-muted">{course.about}</p>
              <ul className="space-y-1.5">
                {course.soon.map((topic) => <li key={topic} className="flex gap-2.5"><span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-accent" />{topic}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6">
          <h2 className="text-2xl font-bold sm:text-3xl">Extra lessons</h2>
          <p className="text-muted">Short ones to play along with. {countDone(ALL_LESSONS, done)} of {ALL_LESSONS.length} done</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {CLASSES.map((c) => (
            <div key={c.title} className="panel p-3 pt-5">
              <h3 className="px-3 text-xl font-bold">{c.title}</h3>
              <p className="mb-2 px-3 text-muted">{c.about}</p>
              <Rows lessons={c.lessons} done={done} onOpen={onOpen} />
            </div>
          ))}
        </div>
      </section>
    </main>
  )
}

interface CourseProps {
  course: Course
  number: number
  done: string[]
  next?: string
  onOpen: (id: string) => void
}

function OpenCourse({ course, number, done, next, onOpen }: CourseProps) {
  const lessons = course.modules.flatMap((m) => m.lessons)
  const count = countDone(lessons, done)
  const resume = lessons.find((l) => !done.includes(l.id))
  return (
    <section>
      <div className="hero flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-3xl p-5 text-white sm:p-7">
        <div className="min-w-0 flex-1 basis-72">
          <p className="font-semibold">Course {number} · {course.level}</p>
          <h2 className="text-3xl font-bold sm:text-4xl">{course.title}</h2>
          <p className="mt-1 max-w-prose text-lg">{course.about}</p>
          <div className="mt-4 flex max-w-md items-center gap-3">
            <div aria-hidden className="h-3 flex-1 overflow-hidden rounded-full bg-ink/50">
              <div className="h-full rounded-full bg-accent" style={{ width: `${(count / lessons.length) * 100}%` }} />
            </div>
            <p className="font-semibold tabular-nums">{Math.round((count / lessons.length) * 100)}%</p>
          </div>
          <p className="mt-1">{count} of {lessons.length} lessons done</p>
        </div>
        {resume ? (
          <button className="button h-auto min-h-14 border-white bg-white px-6 py-2 text-lg font-bold whitespace-normal text-ink" onClick={() => onOpen(resume.id)}>
            {count ? `Carry on: ${resume.title}` : 'Start the course'}
          </button>
        ) : <p className="text-xl font-bold">✓ Course finished</p>}
      </div>
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        {course.modules.map((m) => (
          <div key={m.id} className="panel p-3 pt-5">
            <div className="flex items-baseline justify-between gap-4 px-3">
              <h3 className="text-xl font-bold">{m.number}. {m.title}</h3>
              <span className="text-sm font-semibold whitespace-nowrap text-muted">{countDone(m.lessons, done)} of {m.lessons.length}</span>
            </div>
            <p className="mb-2 px-3 text-muted">{m.about}</p>
            <Rows lessons={m.lessons} done={done} next={next} onOpen={onOpen} />
          </div>
        ))}
      </div>
    </section>
  )
}

interface RowsProps {
  lessons: Lesson[]
  done: string[]
  /** The lesson being read */
  current?: string
  /** The lesson to do next */
  next?: string
  onOpen: (id: string) => void
  /** Shown under the lesson being read */
  children?: React.ReactNode
}

function Rows({ lessons, done, current, next, onOpen, children }: RowsProps) {
  return (
    <ol className="space-y-0.5">
      {lessons.map((l, i) => {
        const finished = done.includes(l.id)
        const here = l.id === current
        return (
          <li key={l.id}>
            <button
              aria-current={here ? 'true' : undefined} onClick={() => onOpen(l.id)}
              className={`flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 text-left ${here ? 'bg-brand text-white' : l.id === next ? 'bg-brand-soft hover:bg-raised' : 'hover:bg-brand-soft'}`}
            >
              <span className={`grid size-7 shrink-0 place-items-center rounded-full border-2 text-sm font-bold ${finished ? 'border-accent bg-accent text-ink' : 'border-current'}`}>
                {finished ? '✓' : i + 1}
              </span>
              <span className="min-w-0 flex-1 leading-snug font-medium">{l.title}{finished && <span className="sr-only">, done</span>}</span>
              {'minutes' in l && !current && <span className="text-sm whitespace-nowrap text-muted">{l.minutes} min</span>}
            </button>
            {here && children}
          </li>
        )
      })}
    </ol>
  )
}

function Lesson({ lesson, part, chords, patterns, onUpload, onOpen }: Omit<Props, 'start'> & { lesson: Lesson; part?: Part }) {
  const [done, setDone] = useState(loadDone)
  const [burst, setBurst] = useState(0)
  const [listOpen, setListOpen] = useState(false) // on narrow screens, where the list folds away
  const [notes, setNotes] = useState(false)
  const inCourse = 'quiz' in lesson
  const parts = partsOf(lesson)
  const checks = inCourse ? (lesson.check ?? []).map(checkId) : []
  const practices = inCourse ? lesson.tasks.map((t) => t.id) : []
  const needed = inCourse ? [...practices, ...checks, QUIZ] : []
  const [tasks, setTasks] = useState(() => (loadTasks()[lesson.id] ?? []).filter((id) => needed.includes(id)))
  const latest = useRef(tasks)

  const next = EVERY_LESSON[EVERY_LESSON.indexOf(lesson) + 1] as Lesson | undefined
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

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <nav aria-label="Lessons" className="space-y-4 lg:sticky lg:top-5">
        <div className="flex flex-wrap gap-2">
          <button className="button gap-1.5" onClick={() => onOpen()}><Icon name="back" className="size-5" />All lessons</button>
          <button className="button lg:hidden" aria-expanded={listOpen} onClick={() => setListOpen(!listOpen)}>
            {listOpen ? 'Hide this module' : 'Show this module'}
          </button>
        </div>
        <div className={`panel p-2 pt-4 ${listOpen ? '' : 'max-lg:hidden'}`}>
          <h2 className="px-3 text-lg leading-snug font-bold">{group.title}</h2>
          <p className="mb-2 px-3 text-sm text-muted">{countDone(group.lessons, done)} of {group.lessons.length} done</p>
          <Rows lessons={group.lessons} done={done} current={lesson.id} onOpen={onOpen}>
            {inCourse && (
              <ol aria-label={`Parts of ${lesson.title}`} className="my-1 ml-6.5 space-y-0.5 border-l-2 border-line pl-3">
                {parts.map((p, i) => (
                  <li key={p.id}>
                    <button
                      aria-current={p.id === part ? 'page' : undefined} onClick={() => openPart(p.id)}
                      className={`flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 text-left font-medium ${p.id === part ? 'bg-raised text-white' : 'hover:bg-brand-soft'}`}
                    >
                      <span className={`w-5 text-center font-bold ${partDone[p.id] ? 'text-accent' : 'text-muted'}`}>{partDone[p.id] ? '✓' : ['i', 'ii', 'iii'][i]}</span>
                      {p.name}{partDone[p.id] && <span className="sr-only">, done</span>}
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </Rows>
        </div>
      </nav>

      <main className="space-y-5">
        <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="min-w-0 flex-1 basis-72">
            <p className="text-muted">
              {course >= 0 && 'number' in group && `Course ${course + 1} · Module ${group.number} · `}{group.title}{inCourse && ` · ${lesson.kind} · ${lesson.minutes} min`}
            </p>
            <h1 className="text-3xl font-bold sm:text-4xl">{lesson.title}</h1>
            <p className="mt-1 text-lg">Goal: {lesson.goal}</p>
          </div>
          {inCourse && (
            <button className="button h-12 gap-2 px-6 text-base font-semibold" aria-haspopup="dialog" onClick={() => setNotes(true)}>
              <Icon name="list" className="size-5" />Notes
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
              className={`button h-12 px-6 text-base ${!part || partDone[part] ? 'button-primary' : ''}`} onClick={() => openPart(onwards.id)}
            >
              Go to {onwards.name.toLowerCase()}
            </button>
          )}
          {!onwards && (next ? (
            <button className={`button h-auto min-h-12 px-6 py-2 text-base whitespace-normal ${finished ? 'button-primary' : ''}`} onClick={() => onOpen(next.id)}>
              Next: {next.title}
            </button>
          ) : (
            <button className="button h-12 px-6 text-base" onClick={onUpload}>Play your own song</button>
          ))}
          <button className={`button h-12 px-6 text-base ${!inCourse && !finished ? 'button-primary' : ''}`} onClick={() => mark(!finished)}>
            {finished ? 'Mark as not done' : !inCourse ? 'I can play this' : needed.length === tasks.length ? 'Mark as completed' : 'I can already do this'}
          </button>
          {inCourse && (
            <p role="status" className="text-muted">
              {finished ? '✓ Lesson finished' : `Finish the ${parts.map((p) => p.name.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' and $1')} to tick off this lesson and earn ${LESSON_COINS} coins.`}
            </p>
          )}
        </div>
      </main>
    </div>
  )
}
