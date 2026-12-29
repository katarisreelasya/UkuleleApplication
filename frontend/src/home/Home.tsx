import { HeaderStrings } from '../components/HeaderStrings'
import { Icon, type IconName } from '../components/Icon'
import { ALL_LESSONS, CLASSES } from '../learn/classes'
import { loadDone } from '../learn/progress'
import { dayOf } from '../rewards/rules'
import { useRewards } from '../rewards/store'
import type { Chord, Song } from '../types'

interface Props {
  songs: Song[]
  chords: Chord[]
  onTune: () => void
  onLesson: (id: string) => void
  onChord: (name: string) => void
  onSong: (id?: string) => void
}

export function Home({ songs, chords, onTune, onLesson, onChord, onSong }: Props) {
  const done = loadDone()
  const waiting = ALL_LESSONS.filter((l) => !done.includes(l.id))
  const lesson = waiting[0]
  const today = dayOf(new Date())
  const tuned = useRewards((s) => s.rewards.tunedOn) === today
  const ready = songs.find((s) => s.job.status === 'completed')
  const easy = chords.filter((c) => c.beginner)
  const chord = easy[Math.floor(Date.parse(today) / 86_400_000) % easy.length]

  return (
    <main className="space-y-10">
      <NextLesson lesson={lesson} following={waiting.slice(1, 5)} onLesson={onLesson} onSong={() => onSong()} />

      <section aria-label="Your progress" className="panel flex gap-2 overflow-x-auto p-5 sm:justify-around">
        {CLASSES.map((c, i) => {
          const finished = c.lessons.filter((l) => done.includes(l.id)).length
          return (
            <button
              key={c.title} onClick={() => onLesson((c.lessons.find((l) => !done.includes(l.id)) ?? c.lessons[0]).id)}
              className="grid w-32 shrink-0 cursor-pointer justify-items-center gap-2 rounded-2xl p-2 hover:bg-page"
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
          <Card icon="tuner" title="Tune up" detail={tuned ? 'Done today ✓' : 'G, C, E and A'} colour="#87a7d0" onClick={onTune} />
          <Card
            icon="learn" title="Lesson" detail={lesson?.title ?? 'All finished ✓'} colour="#c18db4"
            onClick={() => onLesson((lesson ?? ALL_LESSONS[0]).id)}
          />
          <Card icon="songs" title="Song" detail={ready?.title ?? 'Add your first'} colour="#27425d" onClick={() => onSong(ready?.id)} />
          <Card
            icon="chords" title="Chord of the day" detail={chord?.label ?? '…'} colour="#e2cad8"
            onClick={() => onChord(chord?.name ?? 'C')}
          />
        </div>
        <button
          className="button button-primary mt-3 h-14 w-full text-lg"
          onClick={() => (!tuned ? onTune() : lesson ? onLesson(lesson.id) : onSong(ready?.id))}
        >
          {!tuned ? 'Start by tuning up' : lesson ? `Continue with ${lesson.title}` : 'Play a song'}
        </button>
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
                <Cover title={song.title} />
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
  lesson?: (typeof ALL_LESSONS)[number]
  following: typeof ALL_LESSONS
  onLesson: (id: string) => void
  onSong: () => void
}

/** The lesson to play now, with the ones after it strung along a line */
function NextLesson({ lesson, following, onLesson, onSong }: NextLessonProps) {
  const parent = CLASSES.find((c) => lesson && c.lessons.includes(lesson))
  return (
    <section className="hero overflow-hidden rounded-3xl text-white">
      <div className="px-5 pt-6 sm:px-8 sm:pt-8">
        <h2 className="text-3xl font-bold sm:text-4xl">{parent?.title ?? 'You finished every class'}</h2>
        <p className="mt-1 text-lg">{parent?.about ?? 'Now put it to use on songs of your own.'}</p>
      </div>
      <div className="flex items-center overflow-x-auto px-5 py-6 [scrollbar-width:none] sm:px-8">
        <button
          onClick={() => (lesson ? onLesson(lesson.id) : onSong())}
          className="flex min-h-44 w-full max-w-md shrink-0 cursor-pointer items-center gap-2 rounded-3xl border-4 border-blush bg-panel py-4 pr-2 pl-5 text-left text-ink transition-transform hover:-translate-y-1"
        >
          <span className="flex-1">
            <span className="block text-2xl leading-tight font-bold">{lesson?.title ?? 'Play your own song'}</span>
            <span className="mt-1 block text-muted">{lesson?.goal ?? 'Upload one to get its chords and tab.'}</span>
            <span className="mt-3 inline-block rounded-full bg-brand px-4 py-1.5 font-semibold text-white">
              {lesson ? 'Start lesson' : 'Go to songs'}
            </span>
          </span>
          <img src="/ukulele.svg" alt="" className="w-28 shrink-0 sm:w-36" />
        </button>
        {following.map((l) => (
          <span key={l.id} className="flex shrink-0 items-center">
            <span className="h-1.5 w-8 bg-blush" />
            <button
              onClick={() => onLesson(l.id)}
              className="grid h-28 w-32 cursor-pointer content-center gap-1 rounded-2xl border-4 border-blush bg-panel p-2 text-center text-sm leading-tight font-semibold text-ink transition-transform hover:-translate-y-1"
            >
              <Icon name="learn" className="mx-auto size-6 text-brand" />
              {l.title}
            </button>
          </span>
        ))}
      </div>
      <HeaderStrings />
    </section>
  )
}

const RINGS = ['#e2cad8', '#c18db4', '#87a7d0', '#a9bfde', '#d6b0cb']

function Ring({ part, colour }: { part: number; colour: string }) {
  const around = 2 * Math.PI * 40
  return (
    <svg viewBox="0 0 96 96" className="size-24 -rotate-90" aria-hidden>
      <circle cx={48} cy={48} r={40} fill="none" stroke="var(--color-line)" strokeWidth={9} />
      {part > 0 && (
        <circle
          cx={48} cy={48} r={40} fill="none" stroke="var(--color-brand)" strokeWidth={9} strokeLinecap="round"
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

interface CardProps {
  icon: IconName
  title: string
  detail: string
  colour: string
  onClick: () => void
}

function Card({ icon, title, detail, colour, onClick }: CardProps) {
  return (
    <button
      onClick={onClick} style={{ borderColor: colour }}
      className="grid min-w-0 cursor-pointer justify-items-center gap-1 rounded-2xl border-2 border-t-[14px] bg-panel px-3 py-5 text-center transition-transform hover:-translate-y-1"
    >
      <Icon name={icon} className="size-10 text-brand" />
      <span className="mt-1 text-lg leading-tight font-bold">{title}</span>
      <span className="w-full truncate text-sm text-muted">{detail}</span>
    </button>
  )
}

const COVERS = [['#0e1b48', '#87a7d0'], ['#27425d', '#c18db4'], ['#0e1f2f', '#c18db4'], ['#0e1b48', '#c18db4'], ['#27425d', '#e2cad8']]

/** Cover art drawn from the title, so each song keeps its own look */
function Cover({ title }: { title: string }) {
  const seed = [...title].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7)
  const [from, to] = COVERS[(seed >>> 7) % COVERS.length]
  const id = `cover-${seed}`
  return (
    <svg viewBox="0 0 200 150" className="block w-full rounded-2xl" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop stopColor={from} offset="0.25" /><stop stopColor={to} offset="1" /></linearGradient>
      </defs>
      <path d="M0 0H200V150H0Z" fill={`url(#${id})`} />
      {Array.from({ length: 21 }, (_, i) => {
        const height = 12 + Math.abs(Math.sin(i * (0.45 + (seed % 7) / 9) + seed)) * 74 * Math.sin(((i + 1) / 22) * Math.PI)
        return <rect key={i} x={18 + i * 8} y={75 - height / 2} width={4} height={height} rx={2} fill="#fff" opacity={0.85} />
      })}
    </svg>
  )
}
