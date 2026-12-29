import { useEffect, useRef, useState } from 'react'
import { reward } from '../rewards/store'
import { audioContext, pluck, tick } from '../sound'
import { centsFrom, detectPitch, judge, median, STRINGS } from './pitch'

const STEADY_FOR = 700 // ms a string must stay in tune before it counts
const FORGET_AFTER = 1200 // ms of silence before the needle rests
const RINGING_ON = 1300 // ms to ignore after moving on, while the last string dies away
const REFERENCE = 2000 // ms to ignore while the app plays a note itself
const READINGS = 5

export interface Reading {
  hertz: number
  cents: number
}

/** Why a microphone could not be opened, in plain words */
export function micProblem(e: unknown) {
  if (!navigator.mediaDevices) return 'This browser cannot use a microphone here.'
  const { name } = e as DOMException
  return name === 'NotAllowedError' ? 'The microphone is blocked. Allow it in the browser’s site settings, then try again.'
    : name === 'NotFoundError' ? 'No microphone was found. Plug one in, then try again.'
    : 'The microphone could not be started. Another app may be using it.'
}

export function useTuner() {
  const [listening, setListening] = useState(false)
  const [error, setError] = useState('')
  const [string, setString] = useState(0)
  const [tuned, setTuned] = useState([false, false, false, false])
  const [reading, setReading] = useState<Reading | null>(null)
  const stream = useRef<MediaStream | null>(null)
  const alive = useRef(true)
  const deafUntil = useRef(0)
  // Read inside the listening loop, which outlives any one render
  const latest = useRef({ string, tuned })
  latest.current = { string, tuned }

  function aim(next: number, ignoreFor = 0) {
    deafUntil.current = Math.max(deafUntil.current, performance.now() + ignoreFor)
    setString(next)
    setReading(null)
  }

  function stop() {
    stream.current?.getTracks().forEach((track) => track.stop())
    stream.current = null
    setListening(false)
    setReading(null)
  }

  async function start() {
    setError('')
    const ctx = audioContext()
    try {
      // The usual call-quality clean-up mangles a ringing string
      const mic = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      })
      if (!alive.current) return mic.getTracks().forEach((track) => track.stop())
      await ctx.resume()
      stream.current = mic
      setListening(true)
    } catch (e) {
      setError(micProblem(e))
    }
  }

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      stream.current?.getTracks().forEach((track) => track.stop())
    }
  }, [])

  useEffect(() => {
    if (!listening || !stream.current) return
    const ctx = audioContext()
    const source = ctx.createMediaStreamSource(stream.current)
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 4096
    source.connect(analyser)
    const samples = new Float32Array(analyser.fftSize)

    let frame = 0
    let recent: number[] = []
    let heardAt = 0
    let steadySince = 0
    let aimedAt = latest.current.string
    const listen = () => {
      frame = requestAnimationFrame(listen)
      const now = performance.now()
      const { string, tuned } = latest.current
      if (string !== aimedAt || now < deafUntil.current) {
        aimedAt = string
        recent = []
        steadySince = 0
        return
      }
      analyser.getFloatTimeDomainData(samples)
      const hertz = detectPitch(samples, ctx.sampleRate)
      if (hertz === null) {
        if (now - heardAt > FORGET_AFTER) {
          if (recent.length) setReading(null)
          recent = []
          steadySince = 0
        }
        return
      }
      heardAt = now
      recent = [...recent, hertz].slice(-READINGS)
      if (recent.length < READINGS) return
      const steady = median(recent)
      const cents = centsFrom(steady, STRINGS[string].hertz)
      setReading({ hertz: steady, cents })

      if (judge(cents) !== 'in-tune') steadySince = 0
      else if (!steadySince) steadySince = now
      else if (now - steadySince > STEADY_FOR && !tuned[string]) {
        const updated = tuned.map((t, i) => t || i === string)
        setTuned(updated)
        tick(0, true)
        // On to the next string still waiting: G, C, E, then A
        const next = [1, 2, 3].map((n) => (string + n) % 4).find((i) => !updated[i])
        if (next !== undefined) aim(next, RINGING_ON)
        else reward({ kind: 'tuning' })
      }
    }
    frame = requestAnimationFrame(listen)
    return () => {
      cancelAnimationFrame(frame)
      source.disconnect()
    }
  }, [listening])

  return {
    listening, error, string, tuned, reading, start, stop,
    choose: (next: number) => {
      setTuned((all) => all.map((t, i) => t && i !== next)) // choosing a string checks it afresh
      aim(next, 200)
    },
    playNote: () => {
      aim(string, REFERENCE)
      pluck(string, 0, 0, 0.8)
    },
    restart: () => {
      setTuned([false, false, false, false])
      aim(0)
    },
  }
}
