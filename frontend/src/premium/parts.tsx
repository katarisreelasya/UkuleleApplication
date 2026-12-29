import { Icon } from '../components/Icon'
import { COUNTS, isFree } from './free'
import { PRICE } from './pay'
import { usePremium } from './store'

export const openPremium = () => { location.hash = 'premium' }

/** Says whether a song or exercise is free, or open only now, as part of today's set. With Premium there is nothing to say. */
export function Tag({ id, open }: { id: string; open: boolean }) {
  const { known, active } = usePremium()
  if (!known || active) return null
  return open ? <span className="shrink-0 rounded-full bg-[#7ee2a8] px-2.5 py-0.5 text-sm font-bold text-[#0b2a1a]">{isFree(id) ? 'Free' : 'Open now'}</span>
    : <span className="flex shrink-0 items-center gap-1 rounded-full border border-accent px-2.5 py-0.5 text-sm font-bold text-accent"><Icon name="lock" className="size-3.5" />Premium</span>
}

/** A line about Premium, for the pages with something locked on them */
export function PremiumStrip() {
  const { known, active } = usePremium()
  if (!known || active) return null
  return (
    <section aria-label="Premium" className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-2xl border border-accent/60 bg-brand-soft p-4 sm:px-5">
      <p className="max-w-prose"><strong className="text-lg">Everything marked Free is yours, whole and with no time limit.</strong><br />Premium opens all {COUNTS.songs} songs and {COUNTS.drills} exercises for ₹{PRICE}, once.</p>
      <button className="button button-primary h-12 gap-2 px-6 text-base" onClick={openPremium}><Icon name="gem" className="size-5" />See Premium</button>
    </section>
  )
}

/** Shown in place of a song or exercise that needs Premium */
export function PremiumGate({ title, back, onBack }: { title: string; back: string; onBack: () => void }) {
  return (
    <main>
      <button className="button mb-4 gap-1.5" onClick={onBack}><Icon name="back" className="size-5" />{back}</button>
      <section className="glow grid justify-items-center gap-4 rounded-3xl border border-line px-5 py-12 text-center">
        <span className="tile grid size-24 place-items-center rounded-3xl"><Icon name="lock" className="size-14" /></span>
        <h2 className="text-3xl font-bold sm:text-4xl">{title}</h2>
        <p className="max-w-prose text-lg text-muted">This one is part of Premium. It opens every song, every exercise and as many uploads as you like, for ₹{PRICE}, once.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <button className="button button-primary h-13 px-7 text-lg" onClick={openPremium}>See Premium</button>
          <button className="button h-13 px-7 text-lg" onClick={onBack}>Play something free</button>
        </div>
      </section>
    </main>
  )
}
