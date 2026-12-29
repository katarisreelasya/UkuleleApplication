import { useReducedMotion } from 'motion/react'
import { useEffect, useRef } from 'react'
import { pluck } from '../sound'
import { usePlayer } from '../store'

const HEIGHT = 76
const ROWS = [14, 30, 46, 62] // A at the top, like tab
const WEIGHT = [1.6, 2.2, 2.7, 1.8]

/** Four ukulele strings across the page. Click or drag across them to play. */
export function HeaderStrings() {
  const svg = useRef<SVGSVGElement>(null)
  const still = useReducedMotion()
  const swing = useRef([0, 0, 0, 0]) // how far each string is moving, in pixels
  const frame = useRef(0)
  const lastY = useRef<number | null>(null)

  const vibrate = (row: number, size: number) => {
    if (still) return
    swing.current[row] = size
    if (frame.current) return
    const began = performance.now()
    const draw = (now: number) => {
      const paths = svg.current?.querySelectorAll('path')
      let moving = false
      swing.current = swing.current.map((s, i) => {
        const next = s * 0.955
        const bend = Math.sin((now - began) / (9 + i * 2)) * next * 2
        paths?.[i].setAttribute('d', `M0 ${ROWS[i]} Q500 ${ROWS[i] + bend} 1000 ${ROWS[i]}`)
        if (next > 0.15) moving = true
        return next > 0.15 ? next : 0
      })
      frame.current = moving ? requestAnimationFrame(draw) : 0
    }
    frame.current = requestAnimationFrame(draw)
  }

  useEffect(() => {
    // Ring along with the lesson
    const stop = usePlayer.subscribe((state, before) => {
      if (state.playing && state.slot !== before.slot && state.slot % 2 === 0) {
        vibrate((state.slot / 2) % 4, 5)
      }
    })
    return () => {
      stop()
      cancelAnimationFrame(frame.current)
      frame.current = 0
    }
  }, [still])

  // Passing over only moves the strings. Sound needs the button held, so it never surprises anyone.
  const brush = (row: number, held: boolean) => {
    vibrate(row, 9)
    if (held) pluck(3 - row, 0, 0, 0.3)
  }

  return (
    <svg
      ref={svg}
      viewBox={`0 0 1000 ${HEIGHT}`}
      preserveAspectRatio="none"
      className="block h-19 w-full touch-pan-y"
      aria-hidden
      onPointerMove={(event) => {
        const y = event.clientY - event.currentTarget.getBoundingClientRect().top
        const from = lastY.current
        lastY.current = y
        if (from === null) return
        ROWS.forEach((row, i) => {
          if ((from < row && y >= row) || (from > row && y <= row)) brush(i, event.buttons === 1)
        })
      }}
      onPointerLeave={() => { lastY.current = null }}
      onPointerDown={(event) => {
        const y = event.clientY - event.currentTarget.getBoundingClientRect().top
        const nearest = ROWS.reduce((best, row, i) => (Math.abs(row - y) < Math.abs(ROWS[best] - y) ? i : best), 0)
        vibrate(nearest, 9)
        pluck(3 - nearest, 0, 0, 0.3)
      }}
    >
      {ROWS.map((y, i) => (
        <path
          key={y} d={`M0 ${y} Q500 ${y} 1000 ${y}`} fill="none"
          stroke={i === 2 ? '#f7d98a' : '#dcebe4'} strokeWidth={WEIGHT[i]} vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  )
}
