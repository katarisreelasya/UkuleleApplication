import { SKILLS, type Drill, type Skill } from '../practice/exercises'
import { Icon, type IconName } from './Icon'

const LOOK: Record<Skill, { icon: IconName; colour: string }> = {
  changes: { icon: 'chords', colour: 'var(--color-sky)' },
  strumming: { icon: 'strum', colour: 'var(--color-mauve)' },
  picking: { icon: 'pick', colour: 'var(--color-brand)' },
  tune: { icon: 'songs', colour: 'var(--color-blush)' },
}

interface Props {
  drill: Drill
  done: boolean
  selected?: boolean
  onClick: () => void
}

/** One exercise of the day */
export function DrillCard({ drill, done, selected, onClick }: Props) {
  const { icon, colour } = LOOK[drill.skill]
  return (
    <button
      onClick={onClick} style={{ borderColor: colour }} aria-current={selected ? 'true' : undefined}
      className={`relative grid min-w-0 cursor-pointer content-start justify-items-center gap-1 rounded-2xl border-2 border-t-[14px] px-3 py-5 text-center transition-transform hover:-translate-y-1 ${
        selected ? 'bg-brand-soft ring-3 ring-brand' : 'bg-panel'
      }`}
    >
      {done && (
        <span className="absolute top-2 right-2 grid size-7 place-items-center rounded-full bg-brand text-sm font-bold text-white">
          <span aria-hidden>✓</span><span className="sr-only">Done</span>
        </span>
      )}
      <Icon name={icon} className="size-10 text-accent" />
      <span className="mt-1 text-lg leading-tight font-bold">{SKILLS[drill.skill].name}</span>
      <span className="text-sm text-muted">{drill.title}</span>
    </button>
  )
}
