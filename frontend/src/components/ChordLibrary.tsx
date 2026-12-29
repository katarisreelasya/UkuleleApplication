import { useRef, useState } from 'react'
import { FREE_CHORDS, isFreeChord } from '../premium/free'
import { openPremium } from '../premium/parts'
import { usePremium } from '../premium/store'
import { toggleFavourite, useRewards } from '../rewards/store'
import { pluck, strum } from '../sound'
import { usePlayer } from '../store'
import type { Chord } from '../types'
import { ChordDiagram } from './ChordDiagram'
import { FingerKey, Fretboard } from './Fretboard'
import { Icon } from './Icon'
import { MiniChord } from './MiniChord'
import { Banner } from './Banner'

const ROOTS = [
  ['C', 'C'], ['C#', 'C♯/D♭'], ['D', 'D'], ['D#', 'D♯/E♭'], ['E', 'E'], ['F', 'F'],
  ['F#', 'F♯/G♭'], ['G', 'G'], ['G#', 'G♯/A♭'], ['A', 'A'], ['A#', 'A♯/B♭'], ['B', 'B'],
]
// A list, because an object would put the kinds that are numbers, 6 and 7, first
const ORDER = ['', 'm', '6', '7', 'm6', 'm7', 'maj7', 'dim', 'dim7', 'm7b5', 'aug', 'sus2', 'sus4']
const KINDS: Record<string, string> = {
  '': 'major', m: 'minor', '6': 'sixth', '7': 'seventh', m6: 'minor sixth', m7: 'minor seventh', maj7: 'major seventh', dim: 'diminished',
  dim7: 'diminished seventh', m7b5: 'half-diminished', aug: 'augmented', sus2: 'suspended second', sus4: 'suspended fourth',
}

/** A root note, or one of the two lists that cut across them */
type Group = string
const FAVOURITES = 'favourites'
const BEGINNER = 'beginner'

interface Props {
  chords: Chord[]
  start?: string
  /** Opens the exercise made of the favourites */
  onPractise: () => void
}

export function ChordLibrary({ chords, start = 'C', onPractise }: Props) {
  const favourites = useRewards((s) => s.rewards.favourites)
  const leftHanded = usePlayer((s) => s.leftHanded)
  const limited = usePremium((s) => s.known && !s.active)
  // One marked with a heart stays open
  const isOpen = (c: Chord) => !limited || isFreeChord(c) || favourites.includes(c.name)
  const [selected, setSelected] = useState(start)
  const [group, setGroup] = useState<Group>()
  const [flat, setFlat] = useState(false)
  const [plucked, setPlucked] = useState<{ strings: number[]; at: number }>()
  const fade = useRef(0)

  const chord = chords.find((c) => c.name === selected) ?? chords[0]
  if (!chord) return <p className="text-muted">Loading chords…</p>
  const shown = group ?? chord.root
  const listIn = (g: Group) =>
    g === FAVOURITES ? favourites.flatMap((name) => chords.find((c) => c.name === name) ?? [])
      : g === BEGINNER ? chords.filter((c) => c.beginner)
      : ORDER.flatMap((quality) => chords.find((c) => c.root === g && c.quality === quality) ?? [])
  const list = listIn(shown)
  const across = shown === FAVOURITES || shown === BEGINNER
  const openOnes = list.filter(isOpen)
  const place = openOnes.indexOf(chord)
  const step = (by: number) => play(openOnes[(place + by + openOnes.length) % openOnes.length])
  const liked = favourites.includes(chord.name)

  function ring(strings: number[]) {
    setPlucked({ strings, at: performance.now() })
    clearTimeout(fade.current)
    fade.current = window.setTimeout(() => setPlucked(undefined), 500)
  }
  function play(c: Chord) {
    setSelected(c.name)
    if (!isOpen(c)) return
    strum(c.frets)
    ring([0, 1, 2, 3])
  }
  function open(g: Group) {
    setGroup(g)
    const [first] = listIn(g)
    if (first) play(first)
  }
  function pluckOne(string: number) {
    pluck(string, chord.frets[string], 0, 0.7)
    ring([string])
  }

  const tile = (key: string, name: string, on: boolean, onClick: () => void, wide = false, shape?: Chord) => (
    <button
      key={key} aria-pressed={on} onClick={onClick}
      className={`grid min-h-12 cursor-pointer place-items-center content-center gap-1 rounded-2xl leading-tight sm:min-h-14 border-3 px-1 text-lg font-semibold hover:border-sky ${wide ? 'col-span-2' : ''} ${
        on ? 'border-accent bg-brand-soft' : 'border-transparent bg-raised'
      }`}
    >
      {name}
      {shape && <MiniChord frets={shape.frets} leftHanded={leftHanded} />}
    </button>
  )

  return (
    <main>
      <Banner icon="chords" title="Chord library">Every shape, how it sounds, and your favourites</Banner>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 md:grid-cols-2">
        <div className="space-y-4 sm:space-y-5">
          <section aria-label="Chord" className="panel p-4 sm:p-5">
            <div className="mb-3 flex min-h-10 items-center justify-between gap-3">
              <h3 className="text-xl font-bold">Chord</h3>
              {across && (
                <button className="button gap-1" onClick={() => setGroup(chord.root)}>
                  <Icon name="back" className="size-4" />All notes
                </button>
              )}
            </div>
            <div className="grid grid-cols-4 gap-2.5">
              {tile(FAVOURITES, 'Favourites', shown === FAVOURITES, () => open(FAVOURITES), true)}
              {tile(BEGINNER, 'Beginner chords', shown === BEGINNER, () => open(BEGINNER), true)}
              {across
                ? list.map((c) => tile(c.name, c.label, c === chord, () => play(c), false, c))
                : ROOTS.map(([root, name]) => tile(root, name, shown === root, () => open(root)))}
            </div>
            {shown === FAVOURITES && (
              <>
                {!list.length && <p className="mt-3">No favourites yet. Press the heart beside a chord to keep it here.</p>}
                {list.length === 1 && <p className="mt-3">Add one more favourite to practise changing between them.</p>}
                {list.length > 1 && (
                  <button className="button button-primary mt-3 h-12 w-full gap-2 text-base" onClick={onPractise}>
                    <Icon name="practice" className="size-5" />Practise favourites
                  </button>
                )}
              </>
            )}
          </section>

          {list.length > 0 && <section aria-label="Type" className="panel p-4 sm:p-5">
            <label className="text-xl font-bold">
              {shown === FAVOURITES ? 'Your favourites' : shown === BEGINNER ? 'Beginner chord' : 'Type'}
                <span className="relative mt-3 block">
                  <select
                    value={list.includes(chord) ? chord.name : ''} onChange={(e) => play(chords.find((c) => c.name === e.target.value)!)}
                    className="min-h-14 w-full cursor-pointer appearance-none rounded-2xl border-2 border-sky bg-raised px-12 text-center text-lg font-semibold"
                  >
                    {!list.includes(chord) && <option value="" disabled>Choose a chord</option>}
                    {list.map((c) => <option key={c.name} value={c.name}>{c.label} ({KINDS[c.quality]}){isOpen(c) ? '' : ', Premium'}</option>)}
                  </select>
                  <Icon name="next" className="pointer-events-none absolute top-1/2 right-4 size-6 -translate-y-1/2 rotate-90" />
                </span>
            </label>
            {limited && <p className="mt-3 text-muted">Major, minor and seventh chords are free, {FREE_CHORDS} in all. The other kinds are part of Premium.</p>}
          </section>}
        </div>

        {!isOpen(chord) ? (
          <section aria-label="Selected chord" className="panel grid justify-items-center gap-4 p-6 py-12 text-center md:sticky md:top-5">
            <span className="tile grid size-20 place-items-center rounded-3xl"><Icon name="lock" className="size-12" /></span>
            <h3 className="text-4xl font-bold">{chord.label}</h3>
            <p className="max-w-sm text-lg text-muted">This {KINDS[chord.quality]} chord is part of Premium, with every other chord in the library.</p>
            <button className="button button-primary h-12 px-6 text-base" onClick={openPremium}>See Premium</button>
          </section>
        ) : <section aria-label="Selected chord" className="panel p-4 sm:p-6 md:sticky md:top-5">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-3">
                <h3 className="text-4xl font-bold">{chord.label}</h3>
                <button
                  className="button button-primary size-12 p-0" aria-label={`Hear ${chord.label}`} title={`Hear ${chord.label}`}
                  onClick={() => play(chord)}
                >
                  <Icon name="sound" className="size-6" />
                </button>
              </div>
              <p className="mt-1 text-muted">{chord.label.slice(0, chord.root.length)} {KINDS[chord.quality]}</p>
            </div>
            <button
              className="grid size-12 cursor-pointer place-items-center rounded-full text-danger hover:bg-brand-soft"
              aria-pressed={liked} aria-label={`${chord.label} is a favourite`} onClick={() => toggleFavourite(chord.name)}
            >
              <Icon name="heart" className={`size-8 ${liked ? 'fill-current' : ''}`} />
            </button>
          </div>

          <div className="my-4 flex flex-wrap items-center gap-1">
            <button className="button h-11" aria-pressed={!flat} onClick={() => setFlat(false)}>Diagram</button>
            <button className="button h-11" aria-pressed={flat} onClick={() => setFlat(true)}>On the neck</button>
            {place >= 0 && openOnes.length > 1 && (
              <div className="ml-auto flex items-center gap-1">
                <button className="button size-11 p-0" aria-label="Chord before" onClick={() => step(-1)}><Icon name="back" className="size-5" /></button>
                <span className="min-w-14 text-center text-sm text-muted tabular-nums">{place + 1} of {openOnes.length}</span>
                <button className="button size-11 p-0" aria-label="Next chord" onClick={() => step(1)}><Icon name="next" className="size-5" /></button>
              </div>
            )}
          </div>

          {flat ? (
            <div className="stage p-4">
              <Fretboard
                frets={chord.frets} fingers={chord.fingers} label={chord.label} leftHanded={leftHanded} plucked={plucked}
                onPluck={pluckOne} width={620} fretCount={8}
              />
            </div>
          ) : (
            <div className="rounded-3xl border border-line bg-stage px-4 pt-5 pb-3">
              <ChordDiagram
                frets={chord.frets} fingers={chord.fingers} label={chord.label} leftHanded={leftHanded}
                plucked={plucked?.strings ?? []} onPluck={pluckOne}
              />
            </div>
          )}

          <div className="mt-4 text-muted"><FingerKey /></div>
          <p className="mt-4 text-lg">{chord.tip}</p>
        </section>}
      </div>
    </main>
  )
}
