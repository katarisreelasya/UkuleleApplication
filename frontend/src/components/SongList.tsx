import { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import type { Song } from '../types'
import { Icon } from './Icon'

interface Props {
  songs: Song[]
  selected: string | null
  open: boolean
  onClose: () => void
  onSelect: (id: string) => void
  onChange: (songs: Song[]) => void
}

/** The sidebar: adding, choosing and deleting songs. On a phone it slides over the page. */
export function SongList({ songs, selected, open, onClose, onSelect, onChange }: Props) {
  const box = useRef<HTMLElement>(null)
  const [uploading, setUploading] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    // Only where it covers the page. Beside the page, it stays until its button is pressed.
    if (!open || matchMedia('(min-width: 64rem)').matches) return
    const before = document.activeElement as HTMLElement | null
    box.current?.querySelector('button')?.focus()
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('keydown', escape)
      before?.focus()
    }
  }, [open])

  async function upload(file: File | undefined) {
    if (!file || uploading) return
    setUploading(true)
    setError('')
    try {
      const song = await api.upload(file)
      onChange([song, ...songs])
      onSelect(song.id)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setUploading(false)
    }
  }

  async function remove(song: Song) {
    if (!window.confirm(`Delete "${song.title}", its audio and your corrections?`)) return
    try {
      await api.remove(song.id)
      onChange(songs.filter((s) => s.id !== song.id))
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <>
    {open && <div aria-hidden onClick={onClose} className="fixed inset-0 z-30 bg-ink/50 lg:hidden" />}
    <aside
      ref={box} id="song-list" aria-label="Your songs"
      className={`space-y-4 max-lg:fixed max-lg:inset-y-0 max-lg:left-0 max-lg:z-40 max-lg:w-80 max-lg:max-w-[85vw] max-lg:overflow-y-auto max-lg:bg-page max-lg:p-4 max-lg:shadow-2xl ${open ? '' : 'hidden'}`}
    >
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Your songs</h2>
        <button className="button size-11 p-0" aria-label="Close the song list" onClick={onClose}><Icon name="close" className="size-5" /></button>
      </div>
      <label
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); void upload(e.dataTransfer.files[0]) }}
        className={`block cursor-pointer rounded-3xl border-2 border-dashed p-5 transition-colors focus-within:border-brand hover:border-brand ${
          dragging ? 'border-brand bg-brand-soft' : 'border-line bg-panel'
        }`}
      >
        <span className="block text-lg font-bold">{uploading ? 'Uploading…' : 'Add a song'}</span>
        <span className="text-sm text-muted">Drop or choose an MP3, WAV, FLAC or M4A, up to 10 minutes</span>
        <input
          type="file"
          className="sr-only"
          accept=".mp3,.wav,.flac,.m4a"
          disabled={uploading}
          onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = '' }}
        />
      </label>
      {error && <p role="alert" className="text-sm text-alert">{error}</p>}

      <ul className="space-y-1">
        {songs.map((song) => (
          <li
            key={song.id}
            className={`flex items-center rounded-2xl ${song.id === selected ? 'bg-brand-soft' : 'hover:bg-panel'}`}
          >
            <button
              className="min-w-0 flex-1 cursor-pointer px-3 py-2 text-left"
              aria-current={song.id === selected ? 'true' : undefined}
              onClick={() => onSelect(song.id)}
            >
              <span className="block truncate font-medium">{song.title}</span>
              {song.job.status !== 'completed' && (
                <span className={`block text-sm ${song.job.status === 'failed' ? 'text-alert' : 'text-muted'}`}>
                  {song.job.status === 'failed' ? 'Could not analyse' : song.job.stage}
                </span>
              )}
            </button>
            <button
              className="min-h-10 cursor-pointer px-3 text-sm text-muted hover:text-alert"
              aria-label={`Delete ${song.title}`}
              onClick={() => remove(song)}
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
    </aside>
    </>
  )
}
