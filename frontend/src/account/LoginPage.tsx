import { useState } from 'react'
import { api } from '../api'
import { Toran } from '../components/Festive'
import { Icon } from '../components/Icon'
import { Mascot } from '../components/Mascot'
import * as firebase from './firebase'
import { enter, useAccount } from './store'

/** The first thing anyone sees who is not signed in */
export function LoginPage() {
  const { known, fresh, old } = useAccount()
  const [step, setStep] = useState<Step>()
  const now = step ?? (fresh ? 'join' : 'enter')
  return (
    <div className="grid min-h-dvh place-items-center p-4 sm:p-8">
      <main className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-line bg-panel md:grid-cols-2">
        <section className="hero relative grid content-center justify-items-center gap-3 overflow-hidden p-6 pt-14 text-center text-white sm:p-10 sm:pt-14">
          <Toran />
          <Mascot className="size-28 md:size-52" />
          <p className="flex flex-wrap justify-center gap-x-4 text-lg font-semibold text-blush"><span lang="hi">नमस्ते</span><span lang="te">నమస్కారం</span><span lang="ta">வணக்கம்</span></p>
          <h1 className="text-4xl font-bold sm:text-5xl">UkeSync</h1>
          <p className="text-2xl font-bold">Apna ukulele, apne gaane.</p>
          <p className="max-w-sm text-lg">Learn the ukulele with the songs India sings.</p>
          <ul className="mt-3 hidden space-y-2 text-left md:block">
            {['Chords and tab for your own songs', 'Lessons from your first strum', 'Telugu, Hindi and Tamil songs'].map((t) => (
              <li key={t} className="flex items-center gap-2"><Icon name="check" className="size-5" />{t}</li>
            ))}
          </ul>
        </section>
        <section className="space-y-5 p-6 sm:p-10">
          <h2 className="text-3xl font-bold">{TITLES[now]}</h2>
          {!known ? <p role="status" className="text-lg text-muted">Waiting for the UkeSync server…</p> : (
            <>
              {fresh && now === 'join' && <p className="rounded-2xl bg-brand-soft p-3">The first account keeps the songs, coins and Premium that are already on this computer.</p>}
              {(now === 'enter' || now === 'join') && <Entry key={now} isNew={now === 'join'} onStep={setStep} />}
              {now === 'confirm' && <Confirm onStep={setStep} />}
              {now === 'forgot' && <Forgot onStep={setStep} />}
              {now === 'old' && <Old onStep={setStep} />}
              {now === 'enter' && old && <p className="text-muted">Joined with a phone number? <Link onClick={() => setStep('old')}>Use your old password</Link></p>}
            </>
          )}
        </section>
      </main>
    </div>
  )
}

/** What the right side of the page shows */
type Step = 'enter' | 'join' | 'confirm' | 'forgot' | 'old'
const TITLES: Record<Step, string> = {
  enter: 'Namaste! Welcome back', join: 'Create your account', confirm: 'Check your email', forgot: 'Forgot your password?',
  old: 'Sign in the old way',
}
interface StepProps { onStep: (step: Step) => void }

const open = async () => enter(await api.signInWithFirebase(await firebase.proof()))

/** Runs one thing at a time, and keeps what went wrong */
function useWork() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const run = async (work: () => Promise<unknown>) => {
    setBusy(true)
    setError('')
    try {
      await work()
    } catch (problem) {
      setError((problem as Error).message)
    }
    setBusy(false)
  }
  return { busy, run, alert: error && <p role="alert" className="rounded-2xl bg-alert px-4 py-2 text-white">{error}</p> }
}
const submit = (work: () => unknown) => (e: React.FormEvent) => { e.preventDefault(); work() }

/** With Google, or with an email address and a password */
function Entry({ isNew, onStep }: StepProps & { isNew: boolean }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { busy, run, alert } = useWork()
  const go = () => run(async () => {
    if (isNew) {
      await firebase.join(name, email, password)
      onStep('confirm')
    } else {
      await firebase.withEmail(email, password)
      if (await firebase.isConfirmed()) await open()
      else {
        await firebase.sendLink().catch(() => {}) // “Send it again” is there if this one fails
        onStep('confirm')
      }
    }
  })
  return (
    <>
      <button className="button h-13 w-full gap-3 text-lg" disabled={busy} onClick={() => void run(async () => { await firebase.withGoogle(); await open() })}>
        <GoogleMark />Continue with Google
      </button>
      <p className="flex items-center gap-3 text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">or</p>
      <form className="space-y-4" onSubmit={submit(go)}>
        {isNew && <label className="block font-semibold">Your name<input required maxLength={30} autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} className={BOX} /></label>}
        <EmailBox value={email} onChange={setEmail} />
        <div>
          <PasswordBox isNew={isNew} value={password} onChange={setPassword} />
          {isNew ? <p className="mt-1.5 text-sm text-muted">At least 8 characters. We send a link to your email to check that it is yours.</p> : <Link onClick={() => onStep('forgot')}>Forgot your password?</Link>}
        </div>
        {alert}
        <button className="button button-primary h-13 w-full text-lg" disabled={busy}>{isNew ? 'Create account' : 'Sign in'}</button>
      </form>
      <p className="text-muted">{isNew ? 'Have an account already?' : 'New to UkeSync?'} <Link onClick={() => onStep(isNew ? 'enter' : 'join')}>{isNew ? 'Sign in' : 'Create an account'}</Link></p>
    </>
  )
}

function Confirm({ onStep }: StepProps) {
  const { busy, run, alert } = useWork()
  const [sent, setSent] = useState(false)
  return (
    <>
      <p className="text-lg">Open the link in the email we just sent you, then come back here. If you cannot see it, look in your spam folder.</p>
      {alert}
      <button className="button button-primary h-13 w-full text-lg" disabled={busy} onClick={() => void run(async () => {
        if (!await firebase.isConfirmed()) throw new Error('The link has not been opened yet.')
        await open()
      })}>I opened the link</button>
      {sent ? <p role="status" className="text-muted">Sent again.</p> : <Link disabled={busy} onClick={() => void run(async () => { await firebase.sendLink(); setSent(true) })}>Send it again</Link>}
      <div><Link onClick={() => onStep('enter')}>Back</Link></div>
    </>
  )
}

function Forgot({ onStep }: StepProps) {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const { busy, run, alert } = useWork()
  const send = () => run(async () => {
    await firebase.forgot(email, (await api.isOld(email)).old)
    setSent(true)
  })
  return (
    <>
      {sent ? (
        <div role="status" className="space-y-3">
          <p className="text-lg">If <strong className="[overflow-wrap:anywhere]">{email.trim()}</strong> has a UkeSync account, a link to choose a new password is on its way.</p>
          <p>It comes from <strong className="[overflow-wrap:anywhere]">noreply@ukesync.firebaseapp.com</strong>, and can take a few minutes. Look in your spam folder too.</p>
          <p className="text-muted">Still nothing? Then this email may have no account. If you joined with Google, go back and use Continue with Google.</p>
          <Link disabled={busy} onClick={() => setSent(false)}>Try another email</Link>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={submit(send)}>
          <EmailBox value={email} onChange={setEmail} />
          {alert}
          <button className="button button-primary h-13 w-full text-lg" disabled={busy}>Send me a link</button>
        </form>
      )}
      <Link onClick={() => onStep('enter')}>Back</Link>
    </>
  )
}

/** Only for accounts that have not moved yet */
function Old({ onStep }: StepProps) {
  const [who, setWho] = useState('')
  const [password, setPassword] = useState('')
  const { busy, run, alert } = useWork()
  return (
    <>
      <form className="space-y-4" onSubmit={submit(() => run(async () => enter(await api.signIn({ who, password }))))}>
        <OldBox value={who} onChange={setWho} />
        <PasswordBox label="Old password" value={password} onChange={setPassword} />
        {alert}
        <button className="button button-primary h-13 w-full text-lg" disabled={busy}>Sign in</button>
      </form>
      <p className="text-muted">Forgot it, and joined with an email? <Link onClick={() => onStep('forgot')}>Get a new password</Link></p>
      <Link onClick={() => onStep('enter')}>Back</Link>
    </>
  )
}

const BOX = 'mt-1.5 block h-12 w-full rounded-xl border border-line bg-stage px-4 text-lg placeholder:text-muted'
interface BoxProps { value: string; onChange: (value: string) => void }

const EmailBox = ({ value, onChange }: BoxProps) => (
  <label className="block font-semibold">Email<input required type="email" maxLength={254} autoComplete="username" placeholder="name@example.com" value={value} onChange={(e) => onChange(e.target.value)} className={BOX} /></label>
)
const OldBox = ({ value, onChange }: BoxProps) => (
  <label className="block font-semibold">Phone number or old email<input required maxLength={254} autoCapitalize="none" spellCheck={false} placeholder="98765 43210" value={value} onChange={(e) => onChange(e.target.value)} className={BOX} /></label>
)
function PasswordBox({ value, onChange, isNew, label = 'Password' }: BoxProps & { isNew?: boolean; label?: string }) {
  const [shown, setShown] = useState(false)
  return (
    <>
      <label className="block font-semibold" htmlFor="password">{label}</label>
      <div className="relative">
        <input id="password" required minLength={isNew ? 8 : undefined} maxLength={200} type={shown ? 'text' : 'password'} autoComplete={isNew ? 'new-password' : 'current-password'} value={value} onChange={(e) => onChange(e.target.value)} className={`${BOX} pr-20`} />
        <button type="button" className="absolute top-1/2 right-2 min-h-10 -translate-y-1/2 cursor-pointer px-3 font-semibold text-accent" aria-label={shown ? 'Hide the password' : 'Show the password'} onClick={() => setShown(!shown)}>{shown ? 'Hide' : 'Show'}</button>
      </div>
    </>
  )
}

const Link = (props: { onClick: () => void; disabled?: boolean; children: React.ReactNode }) => (
  <button type="button" className="min-h-10 cursor-pointer font-semibold text-accent hover:underline disabled:opacity-60" {...props} />
)

/** Google asks for its own colours on this */
const GoogleMark = () => (
  <span className="grid size-8 place-items-center rounded-full bg-white">
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z" />
      <path fill="#4285F4" d="M46.980 24.550c0-1.570-.15-3.090-.38-4.550H24v9.020h12.940c-.58 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z" />
      <path fill="#FBBC05" d="M10.530 28.590c-.48-1.450-.76-2.990-.76-4.590s.27-3.140.76-4.590l-7.980-6.190C.92 16.460 0 20.120 0 24c0 3.880.92 7.540 2.560 10.780l7.970-6.190z" />
      <path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z" />
    </svg>
  </span>
)
