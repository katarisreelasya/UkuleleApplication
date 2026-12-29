interface Props {
  name: string
  on: boolean
  onChange: (on: boolean) => void
  title?: string
}

/** An on/off button */
export function Switch({ name, on, onChange, title }: Props) {
  return (
    <button
      role="switch" aria-checked={on} title={title} onClick={() => onChange(!on)}
      className="flex min-h-11 cursor-pointer items-center gap-3 rounded-full border border-line bg-panel pr-2.5 pl-5 text-sm font-medium text-snow hover:border-accent"
    >
      {name}
      <span aria-hidden className={`relative flex h-7 w-14 items-center rounded-full p-1 transition-colors ${on ? 'bg-brand' : 'bg-stage-line'}`}>
        <span className={`absolute text-xs font-bold text-white ${on ? 'left-2' : 'right-2'}`}>{on ? 'On' : 'Off'}</span>
        <span className={`size-5 rounded-full bg-white transition-transform ${on ? 'translate-x-7' : ''}`} />
      </span>
    </button>
  )
}
