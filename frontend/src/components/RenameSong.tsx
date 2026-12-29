import { useState } from 'react'
import { api } from '../api'
import type { Song } from '../types'

interface Props {
  id: string
  title: string
  onRenamed: (song: Song) => void
  onClose: () => void
}

/** Takes the place of a song's title while it is being renamed. Enter saves, Escape leaves it as it was. */
export function RenameSong({ id, title, onRenamed, onClose }: Props) {
  const [name, setName] = useState(title)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function save() {
    if (name.trim() === title) return onClose()
    setSaving(true)
    try {
      onRenamed(await api.rename(id, name))
      onClose()
    } catch (e) {
      setError((e as Error).message)
      setSaving(false)
    }
  }

  return (
    <form
      className="min-w-0 flex-1 space-y-2" onKeyDown={(e) => e.key === 'Escape' && onClose()}
      onSubmit={(e) => { e.preventDefault(); void save() }}
    >
      <input
        aria-label={`New name for ${title}`} value={name} onChange={(e) => setName(e.target.value)} onFocus={(e) => e.target.select()}
        autoFocus autoComplete="off" required pattern=".*\S.*" title="Type a name" maxLength={200}
        className="h-11 w-full rounded-full border border-stage-line bg-stage px-4 text-base font-semibold"
      />
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <div className="flex gap-2">
        <button className="button button-primary" disabled={saving}>Save</button>
        <button type="button" className="button" onClick={onClose}>Cancel</button>
      </div>
    </form>
  )
}
