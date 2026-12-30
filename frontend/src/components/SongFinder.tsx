import { useState } from 'react'
import { api } from '../api'
import { COURSE_SONGS } from '../learn/course'
import { BASIC_SONGS } from '../practice/basicSongs'
import { INDIAN_SONGS, LANGUAGES } from '../practice/indianSongs'
import { CLASSICS } from '../practice/tabs'
import { useCanPlay } from '../premium/access'
import { openFirst } from '../premium/free'
import { PremiumStrip, Tag } from '../premium/parts'
import { useRewards } from '../rewards/store'
import type { Song } from '../types'
import { AddSong } from './AddSong'
import { Cover } from './Cover'
import { Icon, type IconName } from './Icon'
import { RenameSong } from './RenameSong'
import { SongHeart, SongStars } from './SongMarks'
import { findSongs, isDemo, levelFor, type Entry, type Filter } from './songSearch'

const FILTERS: { id: Filter; name: string; icon: IconName }[] = [
  { id: 'all', name: 'All', icon: 'grid' },
  { id: 'popular', name: 'Favourites', icon: 'heart' },
  { id: 'beginner', name: 'Beginner', icon: 'star' },
  { id: 'intermediate', name: 'Intermediate', icon: 'bars' },
  { id: 'advanced', name: 'Advanced', icon: 'gem' },
]

// Whole tunes, one note at a time, so they start out as beginner
const BASICS: Entry[] = BASIC_SONGS.map((d) => ({ id: d.id, title: d.title, level: 'beginner', also: 'basic english' }))

const CLASSIC: Entry[] = CLASSICS.map((d) => ({ id: d.id, title: d.title, level: 'intermediate', also: 'classic english' }))

const INDIAN = INDIAN_SONGS.map((s) => ({ ...s, also: `${s.from} ${s.language} indian` }))

interface Props {
  songs: Song[]
  /** The lists are showing, rather than a song */
  listing: boolean
  onList: () => void
  onSong: (id: string) => void
  onChange: (songs: Song[]) => void
}

/** Search and filters, and under them every song: your uploads, then the ones for practice */
export function SongFinder({ songs, listing, onList, onSong, onChange }: Props) {
  const { favouriteSongs, songRatings } = useRewards((s) => s.rewards)
  const canPlay = useCanPlay()
  const [words, setWords] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [error, setError] = useState('')

  const find = <T extends Entry>(entries: T[]) => findSongs(entries, words, filter, favouriteSongs, songRatings)
  const uploads = songs.filter((s) => !isDemo(s))
  const uploaded = find(uploads)
  const demos = find(songs.filter(isDemo))
  const basics = find(BASICS)
  const classics = openFirst(find(CLASSIC), canPlay)
  const indian = openFirst(find(INDIAN), canPlay)
  const lessonSongs = openFirst(find(COURSE_SONGS), canPlay)
  const narrowed = words.trim() !== '' || filter !== 'all'
  const nothing = filter === 'popular' && !words.trim() ? 'Press the heart on a song to keep it here.' : 'Nothing here matches.'

  async function remove(song: Song) {
    if (!window.confirm(`Delete "${song.title}", its audio and your corrections?`)) return
    try {
      await api.remove(song.id)
      onChange(songs.filter((s) => s.id !== song.id))
      setError('')
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const songCard = (song: Song) => {
    const { status, stage } = song.job
    return (
      <Card
        key={song.id} entry={song} onOpen={() => onSong(song.id)} onDelete={() => remove(song)} failed={status === 'failed'}
        onRenamed={isDemo(song) ? undefined : (changed) => onChange(songs.map((s) => (s.id === changed.id ? changed : s)))}
        about={status === 'failed' ? 'Could not analyse' : status === 'completed' ? (levelFor(song, songRatings) ?? 'Ready to play') : stage}
      />
    )
  }

  return (
    <div className="mb-6">
      <section aria-label="Find a song" className="flex flex-wrap items-center gap-x-7 gap-y-3">
        <label className="relative min-w-0 flex-1 basis-64">
          <span className="sr-only">Search songs</span>
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-6 size-5.5 -translate-y-1/2" />
          <input
            type="search" placeholder="Search songs…" value={words} onChange={(e) => { setWords(e.target.value); onList() }}
            className="h-12 w-full rounded-full border border-line bg-panel pr-5 pl-15 placeholder:text-muted"
          />
        </label>
        <div role="group" aria-label="Show" className="flex flex-wrap gap-2 sm:gap-3">
          {FILTERS.map((f) => (
            <button
              key={f.id} className="button h-12 gap-2.5 px-4 sm:px-5" aria-pressed={listing && filter === f.id}
              onClick={() => { setFilter(f.id); if (!listing) setWords(''); onList() }}
            >
              <Icon name={f.icon} className="size-5" />{f.name}
            </button>
          ))}
        </div>
      </section>

      {listing && (
        <main className="mt-6 space-y-8">
          {error && <p role="alert" className="rounded-2xl bg-alert px-4 py-2 text-white">{error}</p>}
          <Group title="Uploaded songs" count={uploaded.length} none={uploads.length || narrowed ? nothing : 'Add a recording to get its chords and tab.'}>
            {uploaded.map(songCard)}
          </Group>
          {!narrowed && <AddSong used={uploads.length} onAdded={(song) => { onChange([song, ...songs]); onSong(song.id) }} />}
          {!narrowed && <PremiumStrip />}
          <Group title="Basic songs" count={basics.length} none={nothing}>
            {basics.map((s) => <Card key={s.id} entry={s} open={canPlay(s.id)} about={`${levelFor(s, songRatings)}, the whole tune`} onOpen={() => onSong(s.id)} />)}
          </Group>
          {LANGUAGES.map((language) => {
            const list = indian.filter((s) => s.language === language)
            if (!list.length && narrowed) return
            return (
              <Group key={language} title={`${language} songs`} count={list.length} none={nothing}>
                {list.map((s) => <Card key={s.id} entry={s} open={canPlay(s.id)} about={`${levelFor(s, songRatings)}, ${s.from}`} onOpen={() => onSong(s.id)} />)}
              </Group>
            )
          })}
          {(classics.length > 0 || !narrowed) && (
            <Group title="Classic tunes" count={classics.length} none={nothing}>
              {classics.map((s) => <Card key={s.id} entry={s} open={canPlay(s.id)} about={`${levelFor(s, songRatings)}, pick the tune`} onOpen={() => onSong(s.id)} />)}
            </Group>
          )}
          {demos.length > 0 && <Group title="More practice songs" count={demos.length} none={nothing}>{demos.map(songCard)}</Group>}
          <Group title="Course songs" count={lessonSongs.length} none={nothing}>
            {lessonSongs.map((s) => <Card key={s.id} entry={s} open={canPlay(s.id)} about={`${levelFor(s, songRatings)}, ${s.about}`} onOpen={() => onSong(s.id)} />)}
          </Group>
          <p className="text-muted">
            Stars set the level: 1 or 2 is Beginner, 3 is Intermediate, 4 or 5 is Advanced. Until you rate a song, its chords decide.
          </p>
        </main>
      )}
    </div>
  )
}

function Group({ title, count, none, children }: { title: string; count: number; none: string; children: React.ReactNode }) {
  return (
    <section aria-label={title}>
      <h3 className="mb-3 flex items-center gap-3 text-2xl font-bold">
        {title}<span className="rounded-full bg-brand-soft px-3 py-0.5 text-base tabular-nums">{count}</span>
      </h3>
      {count ? <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,21rem),1fr))] gap-3">{children}</ul> : <p className="text-muted">{none}</p>}
    </section>
  )
}

interface CardProps {
  entry: Entry
  about: string
  /** For the songs that come with UkeSync: whether it can be played without Premium */
  open?: boolean
  failed?: boolean
  onOpen: () => void
  onDelete?: () => void
  /** Left out for songs that keep their name */
  onRenamed?: (song: Song) => void
}

function Card({ entry, about, open, failed, onOpen, onDelete, onRenamed }: CardProps) {
  const [renaming, setRenaming] = useState(false)
  if (renaming && onRenamed) {
    return <li className="panel p-3"><RenameSong id={entry.id} title={entry.title} onRenamed={onRenamed} onClose={() => setRenaming(false)} /></li>
  }
  return (
    <li className="panel flex items-center gap-1 p-3 pr-2 hover:border-accent">
      <div className="min-w-0 flex-1">
        <button className="flex w-full cursor-pointer items-center gap-3.5 text-left" onClick={onOpen}>
          <Cover id={entry.id} className="size-16 shrink-0 rounded-xl" />
          <span className="min-w-0">
            <span className="block truncate text-lg font-semibold">{entry.title}</span>
            <span className={`block truncate text-sm first-letter:uppercase ${failed ? 'text-danger' : 'text-muted'}`}>{about}</span>
          </span>
        </button>
        <div className="mt-1.5 flex items-center justify-between">
          <SongStars id={entry.id} title={entry.title} />
          <span className="flex">
          {open !== undefined && <Tag id={entry.id} open={open} />}
          {onRenamed && (
            <button className="min-h-9 cursor-pointer px-2 text-sm text-muted hover:text-snow" aria-label={`Rename ${entry.title}`} onClick={() => setRenaming(true)}>
              Rename
            </button>
          )}
          {onDelete && (
            <button className="min-h-9 cursor-pointer px-2 text-sm text-muted hover:text-danger" aria-label={`Delete ${entry.title}`} onClick={onDelete}>
              Delete
            </button>
          )}
          </span>
        </div>
      </div>
      <div className="self-start"><SongHeart id={entry.id} title={entry.title} /></div>
    </li>
  )
}
