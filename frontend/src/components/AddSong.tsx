import { useState } from 'react'
import { api } from '../api'
import type { Song } from '../types'
import { openPremium } from '../premium/parts'
import { usePremium } from '../premium/store'
import { Icon } from './Icon'

/** Drop a recording here, or press it to choose one */
export function AddSong({ used, onAdded }: { /** Songs added so far */ used: number; onAdded: (song: Song) => void }) {
  const { known, active, free_uploads } = usePremium()
  const limited = known && !active
  const [uploading, setUploading] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')

  async function upload(file: File | undefined) {
    if (!file || uploading) return
    setUploading(true)
    setError('')
    try {
      onAdded(await api.upload(file))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setUploading(false)
    }
  }

  if (limited && used >= free_uploads) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-2xl border-2 border-dashed border-stage-line p-4">
        <p><strong className="block">You have added {used} songs, and the free version keeps {free_uploads}.</strong><span className="text-muted">Delete one to make room, or get Premium for as many as you like.</span></p>
        <button className="button button-primary h-12 px-6 text-base" onClick={openPremium}>See Premium</button>
      </div>
    )
  }
  return (
    <div>
      <label
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); void upload(e.dataTransfer.files[0]) }}
        className={`flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed p-3 transition-colors focus-within:border-accent hover:border-accent ${
          dragging ? 'border-accent bg-brand-soft' : 'border-stage-line'
        }`}
      >
        <span className="tile grid size-12 shrink-0 place-items-center rounded-xl text-white"><Icon name="add" /></span>
        <span>
          <span className="block font-bold">{uploading ? 'Uploading…' : 'Add a song'}</span>
          <span className="block text-sm text-muted">Drop or choose an MP3, WAV, FLAC or M4A, up to 10 minutes{limited && `. ${used} of ${free_uploads} free songs used`}</span>
        </span>
        <input
          type="file" className="sr-only" accept=".mp3,.wav,.flac,.m4a" disabled={uploading}
          onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = '' }}
        />
      </label>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  )
}
