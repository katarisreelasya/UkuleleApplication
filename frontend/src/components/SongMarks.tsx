import { rateSong, toggleFavouriteSong, useRewards } from '../rewards/store'
import { Icon } from './Icon'

/** Heart for a song. Popular lists the songs that have one. */
export function SongHeart({ id, title }: { id: string; title: string }) {
  const liked = useRewards((s) => s.rewards.favouriteSongs.includes(id))
  return (
    <button
      className={`grid size-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-raised ${liked ? 'text-danger' : ''}`}
      aria-pressed={liked} aria-label={`${title} is a favourite`} title="Favourite" onClick={() => toggleFavouriteSong(id)}
    >
      <Icon name="heart" className={`size-6 ${liked ? 'fill-current' : ''}`} />
    </button>
  )
}

/** Five stars. They set the level, and pressing the last one again takes the rating away. */
export function SongStars({ id, title }: { id: string; title: string }) {
  const stars = useRewards((s) => s.rewards.songRatings[id] ?? 0)
  return (
    <div role="group" aria-label={`Rating of ${title}: ${stars ? `${stars} of 5` : 'none yet'}`} className="flex">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n} className={`grid h-9 w-7.5 cursor-pointer place-items-center ${n <= stars ? 'text-[#ffd451]' : 'text-stage-muted/70'} hover:text-[#ffd451]`}
          aria-pressed={n === stars} aria-label={`${n} ${n === 1 ? 'star' : 'stars'}`} title={n === stars ? 'Take the rating away' : `${n} of 5`}
          onClick={() => rateSong(id, n === stars ? 0 : n)}
        >
          <Icon name="star" className={`size-5.5 ${n <= stars ? 'fill-current' : ''}`} />
        </button>
      ))}
    </div>
  )
}
