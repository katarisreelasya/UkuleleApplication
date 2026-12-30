import type { Chord, Job, Lesson, Person, PickingPattern, PremiumState, Song } from './types'

/** What the server said no to. Its status tells a mistake in what was sent from a server that is away. */
export class Refused extends Error {
  constructor(message: string, readonly status: number) { super(message) }
}

let signedOut = () => {}
/** Called when the server no longer knows who is asking */
export const onSignedOut = (then: () => void) => { signedOut = then }

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, init)
  } catch {
    throw new Error('Cannot reach the UkeSync API. Is it running?')
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    if (response.status === 401) signedOut()
    throw new Refused(
      typeof body?.detail === 'string' ? body.detail : `The API returned an error (${response.status}).`, response.status,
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
  session: () => request<{ user: Person | null; fresh: boolean; old: boolean }>('/session'),
  /** For accounts from before Firebase. `who` is a phone number or an email address. */
  signIn: (account: { who: string; password: string }) => request<Person>('/session', send('POST', account)),
  /** Whether this email has an account from before Firebase */
  isOld: (email: string) => request<{ old: boolean }>('/session/forgot', send('POST', { email })),
  signInWithFirebase: (token: string) => request<Person>('/session/firebase', send('POST', { token })),
  signOut: () => request<void>('/session', { method: 'DELETE' }),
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
