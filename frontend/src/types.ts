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

export interface TabNote {
  start: number
  end: number
  /** 0-3 in G-C-E-A order */
  string: number
  fret: number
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
  /** id of the suggested PickingPattern */
  picking: string
  /** null when this recording has not been checked for notes */
  tune: TabNote[] | null
  tune_note: string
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
  job: Job
}

export interface Chord {
  name: string
  label: string
  frets: number[]
  fingers: number[]
  tip: string
  beginner: boolean
}

export interface Loop {
  start: number
  end: number
}
