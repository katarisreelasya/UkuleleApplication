import { useEffect, useRef, useState } from 'react'
import WaveSurfer from 'wavesurfer.js'
import { api } from '../api'
import { audioContext, pluck, strum, tick } from '../sound'
import { addPlayTime } from '../rewards/store'
import { speak } from '../speech'
import { AT_REST, RATES, usePlayer } from '../store'
import {
  activeEventIndex, beatInBar, createCue, formatTime, lastStarted, moveLoop, strumSlot,
} from '../timeline'
import type { Lesson, Loop, TabNote } from '../types'
import { Cover } from './Cover'
import { Icon } from './Icon'
import { Slider } from './Slider'

const COUNT_IN_BEATS = 4
const soon = (delay: number) => audioContext().currentTime + delay
const BEHIND_VOICE = 0.55 // how far the song is turned down while the frets are called
const LOOP_NUDGE = 0.001 // land just inside the chord, not a rounding error before it
const MAX_BEAT_LINES = 240

/** The recording and its controls. Its children, such as the title, go above the waveform. */
export function Player({ lesson, children }: { lesson: Lesson; children: React.ReactNode }) {
  const container = useRef<HTMLDivElement>(null)
  const surfer = useRef<WaveSurfer | null>(null)
  const latest = useRef(lesson)
  latest.current = lesson
  const countdown = useRef<number[]>([])
  /** When the song will start, on the audio clock, from the count-in until it is playing */
  const startsAt = useRef<number | null>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const { playing, counting, rate, loop, countIn, metronome, guide, songVolume, time, active, calls } = usePlayer()

  const songId = lesson.song_id

  function cancelCountIn() {
    countdown.current.forEach(clearTimeout)
    countdown.current = []
    startsAt.current = null
    usePlayer.setState({ counting: 0 })
  }

  useEffect(() => {
    const ws = WaveSurfer.create({
      container: container.current!,
      url: api.audioUrl(songId),
      height: 64,
      waveColor: '#d3215f',
      progressColor: '#ffc970',
      cursorColor: '#ffffff',
      cursorWidth: 2,
      barWidth: 3,
      barGap: 2,
      barRadius: 3,
      normalize: true,
      dragToSeek: true,
    })
    surfer.current = ws
    ws.on('ready', () => {
      ws.setPlaybackRate(usePlayer.getState().rate, true)
      ws.setVolume(usePlayer.getState().songVolume)
      setReady(true)
      usePlayer.setState({ ready: true })
    })
    ws.on('error', () => setError('This browser cannot play the audio file. The lesson itself still works.'))
    ws.on('play', () => usePlayer.setState({ playing: true }))
    ws.on('pause', () => usePlayer.setState({ playing: false }))
    // The recording can end before a loop that reaches its end is noticed
    ws.on('finish', () => {
      const { loop } = usePlayer.getState()
      if (!loop) return
      ws.setTime(loop.start + LOOP_NUDGE)
      void ws.play()
    })

    usePlayer.setState({
      ...AT_REST,
      toggle: () => toggleRef.current(),
      seek: (to) => ws.setTime(to),
      now: () => ws.getCurrentTime(),
      pause: () => {
        cancelCountIn()
        ws.pause()
      },
    })

    const eventAt = (seconds: number) => latest.current.events[activeEventIndex(latest.current.events, seconds + 0.01)]
    const metronomeCue = createCue<number>(
      (beat) => beat,
      (beat, delay, i) => tick(soon(delay), beatInBar(latest.current.beats, i, eventAt(beat)?.start ?? 0) === 0),
    )
    const tuneCue = createCue<TabNote>(
      (note) => note.start,
      (note, delay) => pluck(note.string, note.fret, soon(delay), 0.6),
    )
    const voiceCue = createCue<(typeof calls)[number]>((call) => call.at, (call, delay) => speak(call.sounds, soon(delay)))
    // Strums fall on beats and half-beats, so follow the beats and add the half
    const strumCue = createCue<number>(
      (beat) => beat,
      (beat, delay, i) => {
        const { beats, strumming } = latest.current
        const event = eventAt(beat)
        if (!event?.frets) return
        const slot = beatInBar(beats, i, event.start) * 2
        const half = ((beats[i + 1] ?? beat + 60 / latest.current.tempo) - beat) / 2 / usePlayer.getState().rate
        const at = soon(delay)
        const [on, off] = [strumming.pattern[slot], strumming.pattern[slot + 1]]
        if (on !== '-') strum(event.frets, at, on)
        if (off !== '-') strum(event.frets, at + half, off)
      },
    )

    let frame = 0
    let previousTime = 0
    let waiting = false
    let previousFrame = performance.now()
    const follow = () => {
      frame = requestAnimationFrame(follow)
      const state = usePlayer.getState()
      const { events, beats } = latest.current
      let now = ws.getCurrentTime()
      const running = ws.isPlaying()
      const frameTime = performance.now()
      // Frames stop while the page is hidden, so that time is left out
      if (running) addPlayTime(Math.min(1, (frameTime - previousFrame) / 1000), true)
      previousFrame = frameTime

      if (running && state.loop && now >= state.loop.end) {
        now = state.loop.start + LOOP_NUDGE
        ws.setTime(now)
      }

      // Read the player's own clock every frame, so nothing can drift out of step.
      const activeIndex = activeEventIndex(events, now)
      const next = {
        active: activeIndex,
        slot: running ? strumSlot(beats, now, events[activeIndex]?.start ?? 0) : -1,
        note: lastStarted(state.tab, (n) => n.start, now),
        time: Math.floor(now * 10) / 10,
      }
      if (
        next.active !== state.active || next.slot !== state.slot ||
        next.note !== state.note || next.time !== state.time
      ) {
        usePlayer.setState(next)
      }

      // A jump, rather than normal playing, restarts sound scheduling from here.
      const jumped = now < previousTime || now > previousTime + 0.5
      previousTime = now
      const strumming = state.mode === 'strum'
      metronomeCue(beats, now, state.rate, running && state.metronome, jumped)
      strumCue(beats, now, state.rate, running && state.guide && strumming, jumped)
      // The first frets are called during the count-in, as if the song were already on its way
      if (running) startsAt.current = null
      const waited = waiting
      waiting = startsAt.current !== null
      const wait = startsAt.current === null ? 0 : Math.max(0, startsAt.current - audioContext().currentTime)
      voiceCue(state.calls, now - wait * state.rate, state.rate, (running || waiting) && !strumming, jumped || (waiting && !waited))
      tuneCue(state.tab, now, state.rate, running && state.guide && !strumming, jumped)
    }
    frame = requestAnimationFrame(follow)

    return () => {
      cancelAnimationFrame(frame)
      cancelCountIn()
      ws.destroy()
      surfer.current = null
      usePlayer.setState(AT_REST)
    }
  }, [songId])

  useEffect(() => {
    if (ready) surfer.current?.setPlaybackRate(rate, true)
  }, [rate, ready])
  useEffect(() => {
    if (ready) surfer.current?.setVolume(songVolume * (calls.length ? BEHIND_VOICE : 1))
  }, [songVolume, ready, calls])

  function start() {
    surfer.current?.play().catch(() => {
      startsAt.current = null
      setError('Playback was blocked. Press Play again.')
    })
  }

  function toggle() {
    const ws = surfer.current
    if (!ws || !ready) return
    if (counting) return cancelCountIn()
    if (ws.isPlaying()) return ws.pause()
    audioContext()
    if (loop && (ws.getCurrentTime() < loop.start || ws.getCurrentTime() >= loop.end)) {
      ws.setTime(loop.start + LOOP_NUDGE)
    }
    if (!countIn) return start()

    const beat = 60 / lesson.tempo / rate
    const first = soon(0.02)
    startsAt.current = first + COUNT_IN_BEATS * beat
    for (let i = 0; i < COUNT_IN_BEATS; i++) {
      tick(first + i * beat, i === 0)
      if (i) countdown.current.push(
        window.setTimeout(() => usePlayer.setState({ counting: COUNT_IN_BEATS - i }), i * beat * 1000),
      )
    }
    usePlayer.setState({ counting: COUNT_IN_BEATS })
    countdown.current.push(
      window.setTimeout(() => {
        const at = startsAt.current
        cancelCountIn()
        startsAt.current = at
        start()
      }, COUNT_IN_BEATS * beat * 1000),
    )
  }

  const loudness = useRef(1)
  function mute() {
    if (songVolume) loudness.current = songVolume
    usePlayer.setState({ songVolume: songVolume ? 0 : loudness.current })
  }

  const toggleRef = useRef(toggle)
  toggleRef.current = toggle
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      if (event.code !== 'Space' || target.closest('button, input, select, textarea, a')) return
      event.preventDefault()
      toggleRef.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const current = lesson.events[active]
  const setLoopEdge = (edge: 'start' | 'end') =>
    current &&
    usePlayer.setState({ loop: moveLoop(loop, edge, edge === 'start' ? current.start : current.end, lesson.duration) })

  return (
    <section aria-label="Player">
      {error && <p role="alert" className="mb-3 rounded-2xl bg-alert px-4 py-2 text-white">{error}</p>}
      <div className="stage flex gap-5 p-4 sm:p-5">
        <Cover id={songId} className="size-32 shrink-0 self-center rounded-2xl max-md:hidden lg:size-40" />
        <div className="min-w-0 flex-1">
          {children}
          <div className="relative my-3">
            <div ref={container} />
            <Marks lesson={lesson} loop={loop} />
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <button
              className="button button-primary size-13 shrink-0 p-0" onClick={toggle} disabled={!ready}
              aria-label={counting ? 'Cancel' : playing ? 'Pause' : 'Play'} title={counting ? 'Cancel' : playing ? 'Pause' : 'Play'}
            >
              <Icon name={counting ? 'close' : playing ? 'pause' : 'play'} className={`size-7 ${playing || counting ? '' : 'fill-current'}`} />
            </button>
            <span className="text-sm tabular-nums">{formatTime(time)} / {formatTime(lesson.duration)}</span>
            <Slider aria-label="Place in the song" min={0} max={lesson.duration} step={0.1} value={Math.min(time, lesson.duration)}
              className="min-w-24 flex-1" disabled={!ready} onChange={(e) => surfer.current?.setTime(Number(e.target.value))}
            />
            <div className="flex items-center gap-1 max-sm:w-full">
              <button
                className="grid size-10 cursor-pointer place-items-center rounded-full hover:bg-brand-soft"
                aria-label="Mute the song" title="Mute the song" aria-pressed={songVolume === 0} onClick={mute}
              >
                <Icon name={songVolume ? 'sound' : 'mute'} className="size-5.5" />
              </button>
              <Slider aria-label="Song volume" title="Song volume" min={0} max={1} step={0.05} value={songVolume}
                className="w-24 max-sm:flex-1" onChange={(e) => usePlayer.setState({ songVolume: Number(e.target.value) })}
              />
              {document.fullscreenEnabled && (
                <button
                  className="grid size-10 cursor-pointer place-items-center rounded-full hover:bg-brand-soft" aria-label="Full screen" title="Full screen"
                  onClick={(e) => void (document.fullscreenElement ? document.exitFullscreen() : e.currentTarget.closest('article')?.requestFullscreen())}
                >
                  <Icon name="full" className="size-5.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 xl:[&_.button]:px-3.5">
        <div role="group" aria-label="Speed" className="flex gap-2">
          {RATES.map((r) => (
            <button key={r} className="button" aria-pressed={rate === r} onClick={() => usePlayer.setState({ rate: r })}>
              {r}x
            </button>
          ))}
        </div>
        <div role="group" aria-label="Loop" className="flex flex-wrap gap-2">
          <button className="button" disabled={!current} onClick={() => setLoopEdge('start')}>Loop from here</button>
          <button className="button" disabled={!current} onClick={() => setLoopEdge('end')}>Loop to here</button>
          {loop && <button className="button" onClick={() => usePlayer.setState({ loop: null })}>Clear loop</button>}
        </div>
        <div role="group" aria-label="Sound" className="flex flex-wrap items-center gap-2">
          <button className="button" aria-pressed={guide} onClick={() => { audioContext(); usePlayer.setState({ guide: !guide }) }}>
            Hear the ukulele part
          </button>
          <button className="button" aria-pressed={metronome} onClick={() => { audioContext(); usePlayer.setState({ metronome: !metronome }) }}>
            Click on beats
          </button>
          <button className="button" aria-pressed={countIn} onClick={() => usePlayer.setState({ countIn: !countIn })}>
            Count-in
          </button>
        </div>
        <div className="ml-auto flex items-center gap-2 text-sm font-medium max-xl:hidden">
          Song volume <Icon name="sound" className="size-5.5" />
          <Slider aria-label="Song volume" min={0} max={1} step={0.05} value={songVolume} className="w-22"
            onChange={(e) => usePlayer.setState({ songVolume: Number(e.target.value) })}
          />
        </div>
      </div>
    </section>
  )
}

/** Loop range and beat lines, drawn over the waveform. */
function Marks({ lesson, loop }: { lesson: Lesson; loop: Loop | null }) {
  const stride = Math.ceil(lesson.beats.length / MAX_BEAT_LINES)
  const percent = (seconds: number) => `${(seconds / lesson.duration) * 100}%`
  return (
    <svg className="pointer-events-none absolute inset-0 z-10 size-full" aria-hidden>
      {loop && (
        <rect
          x={percent(loop.start)} width={percent(loop.end - loop.start)} height="100%"
          fill="var(--color-accent)" opacity={0.3}
        />
      )}
      {lesson.beats.filter((_, i) => i % stride === 0).map((beat) => (
        <line key={beat} x1={percent(beat)} x2={percent(beat)} y1="88%" y2="100%" stroke="var(--color-stage-text)" strokeOpacity={0.4} />
      ))}
    </svg>
  )
}
