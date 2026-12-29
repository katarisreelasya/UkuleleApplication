import { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import { Icon } from '../components/Icon'
import { Mascot } from '../components/Mascot'
import { enter, useAccount } from './store'

/** The first thing anyone sees who is not signed in */
export function LoginPage() {
  const { known, fresh, google } = useAccount()
  const [joining, setJoining] = useState<boolean>()
  const isNew = joining ?? fresh
  return (
    <div className="grid min-h-dvh place-items-center p-4 sm:p-8">
      <main className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-line bg-panel md:grid-cols-2">
        <section className="hero grid content-center justify-items-center gap-3 p-6 text-center text-white sm:p-10">
          <Mascot className="size-28 md:size-52" />
          <h1 className="text-4xl font-bold sm:text-5xl">UkeSync</h1>
          <p className="max-w-xs text-lg">Learn the ukulele, one song at a time.</p>
          <ul className="mt-3 hidden space-y-2 text-left md:block">
            {['Chords and tab for your own songs', 'Lessons from your first strum', 'Telugu, Hindi and Tamil songs'].map((t) => (
              <li key={t} className="flex items-center gap-2"><Icon name="check" className="size-5" />{t}</li>
            ))}
          </ul>
        </section>
        <section className="space-y-5 p-6 sm:p-10">
          <h2 className="text-3xl font-bold">{isNew ? 'Create your account' : 'Welcome back'}</h2>
          {!known ? <p role="status" className="text-lg text-muted">Waiting for the UkeSync server…</p> : (
            <>
              {fresh && <p className="rounded-2xl bg-brand-soft p-3">The first account keeps the songs, coins and Premium that are already on this computer.</p>}
              {google && (
                <>
                  <GoogleButton client={google} />
                  <p className="flex items-center gap-3 text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">or</p>
                </>
              )}
              <PhoneForm key={String(isNew)} isNew={isNew} />
              <p className="text-muted">
                {isNew ? 'Have an account already?' : 'New to UkeSync?'}{' '}
                <button className="min-h-10 cursor-pointer font-semibold text-accent hover:underline" onClick={() => setJoining(!isNew)}>{isNew ? 'Sign in' : 'Create an account'}</button>
              </p>
            </>
          )}
        </section>
      </main>
    </div>
  )
}

const BOX = 'mt-1.5 block h-12 w-full rounded-xl border border-line bg-stage px-4 text-lg'

function PhoneForm({ isNew }: { isNew: boolean }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [shown, setShown] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function send(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      enter(isNew ? await api.signUp({ phone, password, name }) : await api.signIn({ phone, password }))
    } catch (problem) {
      setError((problem as Error).message)
      setBusy(false)
    }
  }
  return (
    <form className="space-y-4" onSubmit={send}>
      {isNew && <label className="block font-semibold">Your name<input required maxLength={30} autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} className={BOX} /></label>}
      <label className="block font-semibold">Phone number<input required type="tel" autoComplete="username" placeholder="98765 43210" value={phone} onChange={(e) => setPhone(e.target.value)} className={`${BOX} placeholder:text-muted`} /></label>
      <div>
        <label className="block font-semibold" htmlFor="password">Password</label>
        <div className="relative">
          <input id="password" required minLength={isNew ? 8 : undefined} maxLength={200} type={shown ? 'text' : 'password'} autoComplete={isNew ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} className={`${BOX} pr-20`} />
          <button type="button" className="absolute top-1/2 right-2 min-h-10 -translate-y-1/2 cursor-pointer px-3 font-semibold text-accent" aria-label={shown ? 'Hide the password' : 'Show the password'} onClick={() => setShown(!shown)}>{shown ? 'Hide' : 'Show'}</button>
        </div>
        <p className="mt-1.5 text-sm text-muted">{isNew ? 'At least 8 characters. No code is sent to your phone, so check the number.' : 'Forgot it? Ask whoever runs this UkeSync for a new one.'}</p>
      </div>
      {error && <p role="alert" className="rounded-2xl bg-alert px-4 py-2 text-white">{error}</p>}
      <button className="button button-primary h-13 w-full text-lg" disabled={busy}>{isNew ? 'Create account' : 'Sign in'}</button>
    </form>
  )
}

interface GoogleSignIn {
  accounts: { id: {
    initialize: (options: { client_id: string; callback: (reply: { credential: string }) => void }) => void
    renderButton: (parent: HTMLElement, options: Record<string, string | number>) => void
  } }
}

/** Google draws this button itself, from its own script. The script is fetched only on this page, and only if it is set up. */
function GoogleButton({ client }: { client: string }) {
  const place = useRef<HTMLDivElement>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let gone = false
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.onerror = () => setError('Google sign-in needs the internet. Use your phone number instead.')
    script.onload = () => {
      const { google } = window as unknown as { google?: GoogleSignIn }
      if (gone || !place.current || !google) return
      google.accounts.id.initialize({
        client_id: client,
        callback: ({ credential }) => void api.signInWithGoogle(credential).then(enter, (e: Error) => setError(e.message)),
      })
      google.accounts.id.renderButton(place.current, { theme: 'filled_blue', size: 'large', shape: 'pill', text: 'continue_with', width: 300 })
    }
    document.head.append(script)
    return () => {
      gone = true
      script.remove()
    }
  }, [client])
  return (
    <div>
      <div ref={place} className="flex min-h-11 justify-center" />
      {error && <p role="alert" className="text-danger">{error}</p>}
    </div>
  )
}
