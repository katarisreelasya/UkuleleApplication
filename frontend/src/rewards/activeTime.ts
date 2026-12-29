import { usePlayer } from '../store'
import { reward } from './store'

const IDLE = 5 * 60_000 // hands are on the ukulele, not the mouse, so allow a good while without a touch
const SIGNS = ['pointerdown', 'pointermove', 'keydown', 'wheel'] as const

/** Counts the time UkeSync is on screen and in use. Returns a function that stops counting. */
export function countActiveTime() {
  let touched = Date.now()
  let previous = Date.now()
  let counted = 0
  const touch = () => { touched = Date.now() }
  const timer = setInterval(() => {
    const now = Date.now()
    const passed = Math.min(2000, Math.max(0, now - previous)) // a computer that slept was not in use
    previous = now
    if (document.hidden || (now - touched > IDLE && !usePlayer.getState().playing)) return
    counted += passed
    if (counted < 60_000) return
    counted -= 60_000
    reward({ kind: 'time' })
  }, 1000)
  SIGNS.forEach((s) => window.addEventListener(s, touch, { passive: true }))
  return () => {
    clearInterval(timer)
    SIGNS.forEach((s) => window.removeEventListener(s, touch))
  }
}
