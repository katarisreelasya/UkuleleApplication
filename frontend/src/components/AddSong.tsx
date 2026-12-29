import { useState } from 'react'
import { api } from '../api'
import type { Song } from '../types'
import { Icon } from './Icon'

/** Drop a recording here, or press it to choose one */
export function AddSong({ onAdded }: { onAdded: (song: Song) => void }) {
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
          <span className="block text-sm text-muted">Drop or choose an MP3, WAV, FLAC or M4A, up to 10 minutes</span>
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
