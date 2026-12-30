// Mirrors ukulele_engine/lesson.py and backend/main.py. Change both together.

export interface LessonEvent {
  id: number
  start: number
  end: number
  chord: string
  label: string
  /** G-C-E-A order; null when no chord is sounding */
  frets: number[] | null
  fingers: number[] | null
  tip: string
  confidence: number | null
  source: 'detected' | 'manual'
}

export type Stroke = 'D' | 'U' | '-'
/** In lessons a downstroke can also be strong (A, for accent), soft (s) or muted (X) */
export type Beat = Stroke | 'A' | 's' | 'X'

export interface TabNote {
  start: number
  end: number
  /** 0-3 in G-C-E-A order */
  string: number
  fret: number
  /** Fret to slide to on the same string */
  slide?: number | null
}

export interface PickingPattern {
  id: string
  name: string
  about: string
  /** Eight half-beat slots, each listing the strings to pluck */
  slots: number[][]
}

export interface Lesson {
  song_id: string
  title: string
  duration: number
  tempo: number
  key: string
  beats: number[]
  strumming: { name: string; pattern: Stroke[]; label: 'suggested' }
  /** null when this recording has not been checked for notes */
  tune: TabNote[] | null
  tune_note: string
  /** The singer, one picked line, or the clearest of several notes at once */
  tune_from: 'singing' | 'picking' | 'notes'
  /** The recording is a tune on its own, and these chords were chosen to fit it */
  chords_suggested: boolean
  transposed_by: number
  pitch_note: string
  events: LessonEvent[]
}

export interface Job {
  id: string
  song_id: string
  status: 'queued' | 'running' | 'completed' | 'failed'
  stage: string
  error: string | null
}

export interface Song {
  id: string
  title: string
  /** How hard its chords are; null until it has been analysed */
  level: 'beginner' | 'intermediate' | 'advanced' | null
  job: Job
}

export interface Chord {
  name: string
  label: string
  /** The note it is built on, spelled with a sharp, and the rest of its name: D# and m7 */
  root: string
  quality: string
  /** One of the 36 that songs are written with. The others are for the library. */
  in_songs: boolean
  frets: number[]
  fingers: number[]
  tip: string
  beginner: boolean
}

export interface Loop {
  start: number
  end: number
}

/** Whether Premium is on, from the server */
export interface PremiumState {
  active: boolean
  /** The number of a payment still to be checked */
  waiting: string | null
  free_uploads: number
}

/** Whoever is signed in */
export interface Person {
  id: number
  name: string
  /** Their email address, or the phone number of an old account */
  signed_in_with: string
  /** It still has a password of its own, from before Firebase */
  old: boolean
}
