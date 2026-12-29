import type { Backing } from '../band'
import demos from './demos.json'
import type { Meter } from './meter'
import type { ScaleId } from './scales'

/** The parts of a ukulele: where the pin stands in the picture, and what it points at */
export const PARTS = {
  headstock: { name: 'Headstock', pin: [45, 352], at: [66, 212] },
  pegs: { name: 'Tuning pegs', pin: [150, 48], at: [124, 104] },
  nut: { name: 'Nut', pin: [215, 352], at: [166, 226] },
  neck: { name: 'Neck', pin: [345, 352], at: [310, 226] },
  frets: { name: 'Frets', pin: [360, 48], at: [300, 184] },
  hole: { name: 'Sound hole', pin: [610, 48], at: [676, 176] },
  bridge: { name: 'Bridge', pin: [900, 48], at: [846, 168] },
} as const
export type PartId = keyof typeof PARTS

export type HoldFocus = 'sit' | 'body' | 'forearm' | 'neck' | 'shoulders'

export type Picture =
  | { kind: 'parts'; part?: PartId }
  | { kind: 'hold'; focus?: HoldFocus; wrong?: boolean; right?: boolean }
  /** `from` is how far out the string starts, in cents. Null shows the needle at rest. */
  | { kind: 'tune'; string: number; from: number | null }
  | { kind: 'strum' }
  /** `fingers` are those already down. Left out, it is the whole chord. `string` rings to show which one it is. */
  | { kind: 'chord'; chord: string; fingers?: number[]; string?: number }
  /** The notes of a scale on the neck */
  | { kind: 'scale'; scale: ScaleId }

export interface Shot {
  say: string
  show: Picture
  /** Played once the words are over. One bar of each chord, with an audible beat. */
  play?: { chords: string[]; pattern: string; bpm: number; meter?: Meter; swing?: boolean; backing?: Backing; /** Plucked with this picking pattern instead */ pick?: string; /** A melody instead, one note on each beat */ tune?: ([number, number] | null)[] }
  /** A string to pluck out of tune, and again once it is right */
  pluck?: number
  /** Extra seconds before the next shot */
  wait?: number
}

export type DemoName = keyof typeof demos

/** What each demonstration says and shows. scripts/make_voice.py records the words. */
export const DEMOS = demos as unknown as Record<DemoName, Shot[]>
