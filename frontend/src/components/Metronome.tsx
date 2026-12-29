import { useEffect, useRef, useState } from 'react'
import { audioContext, tick } from '../sound'
import { Icon } from './Icon'
import { Slider } from './Slider'

const LOOKAHEAD = 0.12
const BEATS = [2, 3, 4, 6]

/** A steady click over the page. The first beat of each bar is higher. */
export function Metronome({ onClose }: { onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null)
  const [bpm, setBpm] = useState(80)
  const [beats, setBeats] = useState(4)
  const [running, setRunning] = useState(false)
  const [beat, setBeat] = useState(-1)
  const latest = useRef({ bpm, beats })
  latest.current = { bpm, beats }
  useEffect(() => box.current?.showModal(), [])
  useEffect(() => {
    if (!running) return
    const ctx = audioContext()
    let at = ctx.currentTime + 0.1
    let next = 0
    const due: { beat: number; at: number }[] = []
    const run = () => {
      const now = ctx.currentTime
      // After a pause, such as a sleeping tab, carry on from here rather than catch up
      if (at < now - 0.5) at = now + 0.05
      while (at < now + LOOKAHEAD) {
        next %= latest.current.beats
        tick(at, next === 0)
        due.push({ beat: next++, at })
        at += 60 / latest.current.bpm
      }
      while (due.length && due[0].at <= now) setBeat(due.shift()!.beat)
    }
    const timer = setInterval(run, 20)
    return () => {
      clearInterval(timer)
      setBeat(-1)
    }
  }, [running])
  const change = (to: number) => setBpm(Math.max(40, Math.min(208, to)))

  return (
    <dialog
      ref={box} aria-labelledby="metronome-title" onClose={onClose}
      onClick={(e) => { if (e.target === box.current) box.current.close() }}
      className="stage m-auto w-[calc(100%-1.5rem)] max-w-md backdrop:bg-ink/80"
    >
      <div className="p-5 text-center sm:p-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 id="metronome-title" className="flex items-center gap-2.5 text-2xl font-bold"><Icon name="metronome" className="size-7 text-accent" />Metronome</h2>
          <button className="button size-11 px-0" aria-label="Close the metronome" onClick={() => box.current?.close()}><Icon name="close" className="size-5" /></button>
        </div>
        <div aria-hidden className="flex min-h-12 items-center justify-center gap-3">
          {Array.from({ length: beats }, (_, i) => (
            <span key={i} className={`rounded-full ${i ? 'size-6' : 'size-8'} ${i === beat ? 'bg-accent shadow-[0_0_18px_var(--color-accent)]' : 'bg-stage-line'}`} />
          ))}
        </div>
        <p className="mt-3 text-6xl font-bold tabular-nums">{bpm}</p>
        <p className="mb-4 text-stage-muted">beats per minute</p>
        <div className="flex items-center gap-3">
          <button className="button size-11 px-0 text-xl" aria-label="Slower" onClick={() => change(bpm - 1)}>−</button>
          <Slider aria-label="Tempo" min={40} max={208} value={bpm} className="min-w-0 flex-1" onChange={(e) => change(Number(e.target.value))} />
          <button className="button size-11 px-0 text-xl" aria-label="Faster" onClick={() => change(bpm + 1)}>+</button>
        </div>
        <div role="group" aria-label="Beats in a bar" className="my-5 flex items-center justify-center gap-2">
          {BEATS.map((n) => <button key={n} className="button size-11 px-0 text-base" aria-pressed={n === beats} onClick={() => setBeats(n)}>{n}</button>)}
          <span className="ml-1 text-stage-muted">beats in a bar</span>
        </div>
        <button className="button button-primary h-12 w-full gap-2 text-base" onClick={() => setRunning(!running)}>
          <Icon name={running ? 'pause' : 'play'} className="size-5" />{running ? 'Stop' : 'Start'}
        </button>
      </div>
    </dialog>
  )
}
