import { pluck } from '../sound'
import { usePlayer } from '../store'
import type { TabNote } from '../types'
import { fretText } from './TabLane'

const STRINGS = ['G', 'C', 'E', 'A']

/** The whole tune as people write it by hand: the string, then its frets. Click a note to go there and hear it. */
export function WrittenTune({ tab }: { tab: TabNote[] }) {
  const current = usePlayer((s) => s.note)
  const runs: { string: number; first: number; notes: TabNote[] }[] = []
  tab.forEach((note, i) => {
    const last = runs.at(-1)
    if (last?.string === note.string) last.notes.push(note)
    else runs.push({ string: note.string, first: i, notes: [note] })
  })

  return (
    <section aria-label="The whole tune" >
      <h4 className="mb-2 font-semibold">The whole tune</h4>
      <ol className="flex max-h-56 flex-wrap gap-2 overflow-y-auto">
        {runs.map((run) => (
          <li key={run.first} className="flex flex-wrap items-center rounded-2xl bg-stage-line/50 px-2 py-1">
            <span className="px-1 font-bold text-accent">{STRINGS[run.string]}</span>
            {run.notes.map((note, i) => (
              <button
                key={note.start} aria-current={run.first + i === current ? 'true' : undefined}
                aria-label={`${STRINGS[note.string]} string, fret ${fretText(note).replace('/', ' sliding to ')}`}
                onClick={() => {
                  const { seek, playing } = usePlayer.getState()
                  seek(note.start + 0.001)
                  if (!playing) pluck(note.string, note.fret, 0, 0.8, undefined, note.slide)
                }}
                className={`min-h-9 min-w-8 cursor-pointer rounded-full px-1.5 text-lg font-semibold tabular-nums ${
                  run.first + i === current ? 'bg-accent text-ink' : 'hover:bg-stage-line'
                }`}
              >
                {fretText(note)}
              </button>
            ))}
          </li>
        ))}
      </ol>
    </section>
  )
}
