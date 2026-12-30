import { useEffect, useState } from 'react'
import { Icon } from '../components/Icon'
import { ALL_CHORDS, COUNTS, FREE_CHORDS } from './free'
import { PAY_LINK, PRICE } from './pay'
import { QR_PATH, QR_SIZE } from './qr'
import { loadPremium, sendPayment, usePremium } from './store'

export function PremiumPage() {
  const { active, waiting, unsent, free_uploads } = usePremium()
  useEffect(() => {
    void loadPremium()
    if (!(waiting || unsent) || active) return
    const timer = setInterval(loadPremium, 10_000)
    return () => clearInterval(timer)
  }, [waiting, unsent, active])

  const rows = [
    ['Your own songs', `Up to ${free_uploads} uploads`, 'As many as you like'],
    ['Songs to play', `${COUNTS.freeSongs} whole songs`, `All ${COUNTS.songs}`],
    ['Practice', `${COUNTS.freeDrills} exercises, and today’s set`, `All ${COUNTS.drills}`],
    ['Courses 1 and 2', 'Included', 'Included'],
    ['Courses 3 to 6', 'Unlock with coins', 'All open after Course 2'],
    ['Chord library', `${FREE_CHORDS} chords`, `All ${ALL_CHORDS}`],
    ['Tuner and chords quiz', 'Included', 'Included'],
  ]
  return (
    <main className="space-y-6">
      <section className="hero rounded-3xl p-6 text-white sm:p-8">
        <h2 className="flex items-center gap-3 text-3xl font-bold sm:text-4xl"><Icon name="gem" className="size-9" />UkeSync Premium</h2>
        <p className="mt-2 text-lg">{active ? 'Premium is on. Thank you! Every song and exercise is open.' : `Every song and every exercise, for ₹${PRICE}. You pay once.`}</p>
      </section>

      <section aria-label="What you get" className="panel overflow-x-auto p-5">
        <table className="w-full text-left">
          <thead><tr className="text-lg"><td /><th className="p-2" scope="col">Free</th><th className="p-2 text-accent" scope="col">Premium</th></tr></thead>
          <tbody>
            {rows.map(([what, free, paid]) => (
              <tr key={what} className="border-t border-line"><th className="py-3 pr-2 font-semibold" scope="row">{what}</th><td className="p-2 text-muted">{free}</td><td className="p-2">{paid}</td></tr>
            ))}
          </tbody>
        </table>
      </section>

      {!active && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Pay />
          <section aria-label="After you pay" className="panel space-y-3 p-5 sm:p-6">
            <h3 className="text-xl font-bold">2. Send your payment number</h3>
            {unsent ? (
              <div role="status" className="space-y-2">
                <p className="text-lg font-semibold">Payment {unsent} is saved.</p>
                <p className="text-muted">UkeSync’s server did not take it yet, so it needs a restart. The number is kept here and sent by itself as soon as the server answers. You do not have to pay or type it again.</p>
              </div>
            ) : waiting ? (
              <div role="status" className="space-y-2">
                <p className="text-lg font-semibold">Payment {waiting} is being checked.</p>
                <p className="text-muted">A person looks for it in the bank, so it can take a while. Premium opens here by itself once it is found.</p>
              </div>
            ) : <Reference />}
          </section>
        </div>
      )}
    </main>
  )
}

function Pay() {
  return (
    <section aria-label="Pay with UPI" className="panel space-y-3 p-5 sm:p-6">
      <h3 className="text-xl font-bold">1. Pay ₹{PRICE} with any UPI app</h3>
      <div className="flex flex-wrap items-center gap-5">
        <svg viewBox={`-4 -4 ${QR_SIZE + 8} ${QR_SIZE + 8}`} className="w-52 shrink-0 rounded-2xl bg-white" shapeRendering="crispEdges" role="img" aria-label={`QR code to pay ₹${PRICE}`}><path d={QR_PATH} fill="#000" /></svg>
        <div className="min-w-0 flex-1 basis-52 space-y-3">
          <p className="max-sm:hidden">Scan this with Google Pay, PhonePe, Paytm or your bank’s app.</p>
          <a className="button button-primary h-12 px-6 text-base sm:hidden" href={PAY_LINK}>Pay with a UPI app</a>
        </div>
      </div>
      <p className="text-sm text-muted">Your UPI app shows the name of the account before you pay. UkeSync never asks for your UPI PIN.</p>
    </section>
  )
}

function Reference() {
  const [number, setNumber] = useState('')
  const problem = usePremium((s) => s.problem)
  const [sending, setSending] = useState(false)
  const [sample, setSample] = useState(false)
  async function send(e: React.FormEvent) {
    e.preventDefault()
    setSending(true)
    await sendPayment(number)
    setSending(false)
  }
  return (
    <form className="space-y-3" onSubmit={send}>
      {problem && <p role="alert" className="rounded-2xl bg-alert px-4 py-2 text-white">{problem}</p>}
      <p className="text-muted">Your UPI app shows a 12-digit number for the payment, called UTR, UPI Ref No. or UPI transaction ID.{' '}
        <button type="button" className="min-h-10 cursor-pointer font-semibold text-accent underline" aria-expanded={sample} aria-controls="sample" onClick={() => setSample(!sample)}>{sample ? 'Hide the sample' : 'See a sample'}</button>
      </p>
      {sample && <Sample />}
      <label className="block font-semibold">
        12-digit payment number
        <input
          value={number} onChange={(e) => setNumber(e.target.value.replace(/\D/g, '').slice(0, 12))} inputMode="numeric" autoComplete="off"
          className="mt-1.5 block h-12 w-full max-w-xs rounded-xl border border-line bg-stage px-4 text-lg tracking-wider tabular-nums"
        />
      </label>
      <button className="button button-primary h-12 px-6 text-base" disabled={number.length !== 12 || sending}>I have paid</button>
    </form>
  )
}

/** Where a UPI app shows the number. No app in particular: they all look a little different. */
function Sample() {
  return (
    <figure id="sample" className="max-w-sm rounded-2xl border border-line bg-stage p-4">
      <figcaption className="mb-3 text-sm text-muted">A sample. Open the payment in your UPI app’s history to see yours.</figcaption>
      <p className="flex items-center gap-2 font-semibold"><Icon name="check" className="size-5 text-accent" />₹{PRICE} paid to UkeSync</p>
      <dl className="mt-3 space-y-2">
        <div className="rounded-xl border-2 border-accent p-3">
          <dt className="text-sm text-muted">UTR / UPI Ref No. / UPI transaction ID</dt>
          <dd className="text-lg font-bold tracking-wider tabular-nums">123456789012</dd>
          <dd className="text-sm font-semibold text-accent">Type this one: 12 digits, no letters</dd>
        </div>
        <div className="p-3">
          <dt className="text-sm text-muted">The app’s own transaction ID</dt>
          <dd className="tracking-wider">T26AB12CD34EF</dd>
          <dd className="text-sm text-muted">Not this one: it has letters in it</dd>
        </div>
      </dl>
    </figure>
  )
}
