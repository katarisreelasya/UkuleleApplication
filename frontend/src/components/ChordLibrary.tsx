import { useState } from 'react'
import { pluck, strum } from '../sound'
import { usePlayer } from '../store'
import type { Chord } from '../types'
import { FingerKey, Fretboard } from './Fretboard'
import { SoundHole } from './SoundHole'

export function ChordLibrary({ chords, start = 'C' }: { chords: Chord[]; start?: string }) {
  const [selected, setSelected] = useState(start)
  const [plucked, setPlucked] = useState<{ strings: number[]; at: number }>()
  const leftHanded = usePlayer((s) => s.leftHanded)
  const chord = chords.find((c) => c.name === selected) ?? chords[0]
  if (!chord) return <p className="text-muted">Loading chords…</p>

  function play(c: Chord) {
    setSelected(c.name)
    strum(c.frets)
    setPlucked({ strings: [0, 1, 2, 3], at: performance.now() })
  }

  const group = (title: string, beginner: boolean) => (
    <section>
      <h3 className="mb-2 text-lg font-bold">{title}</h3>
      <div className="flex flex-wrap gap-1.5">
        {chords.filter((c) => c.beginner === beginner).map((c) => (
          <button key={c.name} className="button min-w-14 text-base" aria-pressed={c === chord} onClick={() => play(c)}>
            {c.label}
          </button>
        ))}
      </div>
    </section>
  )

  return (
    <div className="space-y-6">
      <section aria-label="Selected chord" className="stage p-4 sm:p-6">
        <div className="mb-6 grid items-center gap-6 md:grid-cols-[15rem_minmax(0,1fr)]">
          <SoundHole label={chord.label} progress={1} beat={-1} chordKey={0} />
          <div className="space-y-4">
            <p className="max-w-prose text-xl">{chord.tip}</p>
            <button className="button button-primary h-12 px-6 text-base" onClick={() => play(chord)}>Strum it</button>
            <p className="text-stage-muted">Or click a string on the neck to hear it alone.</p>
          </div>
        </div>
        <Fretboard
          frets={chord.frets} fingers={chord.fingers} label={chord.label} leftHanded={leftHanded} plucked={plucked}
          onPluck={(string) => {
            pluck(string, chord.frets[string], 0, 0.7)
            setPlucked({ strings: [string], at: performance.now() })
          }}
        />
        <div className="mt-3 text-stage-muted"><FingerKey /></div>
      </section>
      {group('Start with these', true)}
      {group('More chords', false)}
    </div>
  )
}
