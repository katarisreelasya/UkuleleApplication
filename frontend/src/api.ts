import type { Chord, Job, Lesson, PickingPattern, PremiumState, Song } from './types'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, init)
  } catch {
    throw new Error('Cannot reach the UkeSync API. Is it running?')
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new Error(
      typeof body?.detail === 'string' ? body.detail : `The API returned an error (${response.status}).`,
    )
  }
  return response.status === 204 ? (undefined as T) : response.json()
}

const send = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

export const api = {
  /** Streak, coins and the rest, kept by UkeSync so that every browser shows the same */
  progress: () => request<object>('/progress'),
  saveProgress: (progress: object) => request<void>('/progress', send('PUT', progress)),
  premium: () => request<PremiumState>('/premium'),
  payPremium: (reference: string) => request<PremiumState>('/premium', send('POST', { reference })),
  health: () => request<{ status: string }>('/health'),
  chords: () => request<Chord[]>('/chords'),
  picking: () => request<PickingPattern[]>('/picking'),
  songs: () => request<Song[]>('/songs'),
  job: (id: string) => request<Job>(`/jobs/${id}`),
  lesson: (songId: string, simplify: boolean) =>
    request<Lesson>(`/songs/${songId}/lesson?simplify=${simplify}`),
  upload: (file: File) => {
    const body = new FormData()
    body.append('file', file)
    return request<Song>('/songs', { method: 'POST', body })
  },
  rename: (songId: string, title: string) => request<Song>(`/songs/${songId}`, send('PATCH', { title })),
  remove: (songId: string) => request<void>(`/songs/${songId}`, { method: 'DELETE' }),
  correct: (songId: string, eventId: number, chord: string) =>
    request<Lesson>(`/songs/${songId}/events/${eventId}`, send('PATCH', { chord })),
  changeTempo: (songId: string, change: 'half' | 'double') =>
    request<Lesson>(`/songs/${songId}/tempo`, send('POST', { change })),
  findTune: (songId: string) => request<Song>(`/songs/${songId}/tune`, { method: 'POST' }),
  audioUrl: (songId: string) => `/api/songs/${songId}/audio`,
}
