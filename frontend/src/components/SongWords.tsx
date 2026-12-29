import { useState } from 'react'
import { usePlayer } from '../store'
import { lineAt, lineInBar, linesOf, saveWords, useWords } from '../words'
import { Icon } from './Icon'

const EACH = [1, 2, 4, 8]

interface Props {
  id: string
  title: string
  /** The bar that is playing, for a practice song. Left out, the words follow a recording. */
  bar?: number
}

/** The words of a song: paste them once, and they follow the music. UkeSync brings none of its own. */
export function SongWords({ id, title, bar }: Props) {
  const words = useWords((s) => s.words[id])
  const [draft, setDraft] = useState<string | null>(null)
  const recording = bar === undefined

  if (draft !== null || !words) {
    const open = draft !== null
    return (
      <section aria-label="Lyrics" className="panel p-5">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div className="max-w-prose">
            <h3 className="text-xl font-bold">Lyrics</h3>
            <p className="text-muted">Write or paste them in English letters, one line for each line you sing. They stay in this browser.</p>
          </div>
          {!open && <button className="button h-12 gap-2 px-6 text-base" onClick={() => setDraft('')}><Icon name="add" className="size-5" />Add the lyrics</button>}
        </div>
        {open && (
          <form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); saveWords(id, { bars: words?.bars ?? 2, text: draft, times: draft === words?.text ? words.times : undefined }); setDraft(null) }}>
            <textarea
              autoFocus aria-label={`Lyrics of ${title}`} rows={8} placeholder="Write your lyrics" maxLength={8000} value={draft} onChange={(e) => setDraft(e.target.value)}
              className="w-full rounded-2xl border border-line bg-stage p-4 text-lg"
            />
            <div className="flex gap-3">
              <button className="button button-primary h-12 px-7 text-base">Save the lyrics</button>
              <button type="button" className="button h-12 px-6 text-base" onClick={() => setDraft(null)}>Cancel</button>
            </div>
          </form>
        )}
      </section>
    )
  }

  const lines = linesOf(words.text)
  return (
    <section aria-label="Lyrics" className="panel space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h3 className="text-xl font-bold">Lyrics</h3>
        <div className="flex flex-wrap items-center gap-2">
          {!recording && (
            <label className="flex items-center gap-2">
              Next line after
              <select className="h-11 rounded-full border border-line bg-stage px-4" value={words.bars} onChange={(e) => saveWords(id, { ...words, bars: Number(e.target.value) })}>
                {EACH.map((n) => <option key={n} value={n}>{n} {n === 1 ? 'bar' : 'bars'}</option>)}
              </select>
            </label>
          )}
          <button className="button h-11 px-5" onClick={() => setDraft(words.text)}>Edit</button>
        </div>
      </div>
      {recording
        ? <Timed key={words.text} lines={lines} times={words.times} onTimes={(times) => saveWords(id, { ...words, times })} />
        : <Lines lines={lines} now={lineInBar(bar, words.bars, lines.length)} />}
    </section>
  )
}

/** The line to sing and the next ones while it plays, or every line while it rests */
function Lines({ lines, now }: { lines: string[]; now: number }) {
  if (now < 0) return <div className="max-h-72 space-y-1 overflow-y-auto text-lg">{lines.map((line, i) => <p key={i}>{line}</p>)}</div>
  return (
    <div className="min-h-28 space-y-1.5">
      <p aria-live="off" className="text-2xl font-bold sm:text-3xl">{lines[now]}</p>
      {lines.slice(now + 1, now + 3).map((line, i) => <p key={i} className="text-lg text-muted">{line}</p>)}
    </div>
  )
}

/** Along with a recording, each line starts when the player tapped it in */
function Timed({ lines, times, onTimes }: { lines: string[]; times?: number[]; onTimes: (times: number[] | undefined) => void }) {
  const now = usePlayer((s) => lineAt(s.time, times))
  const playing = usePlayer((s) => s.playing)
  const ready = usePlayer((s) => s.ready)
  /** Starts tapped so far, or null while not tapping */
  const [taps, setTaps] = useState<number[] | null>(null)

  function begin() {
    const { seek, toggle } = usePlayer.getState()
    setTaps([])
    seek(0)
    if (!usePlayer.getState().playing) toggle()
  }
  function tap() {
    const next = [...taps!, usePlayer.getState().now()]
    if (next.length < lines.length) return setTaps(next)
    onTimes(next)
    setTaps(null)
  }

  if (taps) {
    return (
      <div className="space-y-4">
        <Lines lines={lines} now={taps.length} />
        <div className="flex flex-wrap items-center gap-3">
          <button className="button button-primary h-14 px-8 text-lg" disabled={!playing} onClick={tap}>This line starts now</button>
          <button className="button h-12 px-6 text-base" onClick={() => setTaps(null)}>Cancel</button>
          <p className="text-muted">{taps.length} of {lines.length} lines set</p>
        </div>
      </div>
    )
  }
  return (
    <div className="space-y-4">
      <Lines lines={lines} now={playing ? now : -1} />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button className="button h-11 px-5" disabled={!ready} onClick={begin}>{times ? 'Set the timing again' : 'Set the timing'}</button>
        {!times && <p className="text-muted">Play the song once and press a button as each line starts. After that the lyrics follow the singer.</p>}
      </div>
    </div>
  )
}
