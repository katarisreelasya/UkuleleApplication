import { courseOf } from '../learn/locks'
import { dailySet, FAVOURITES_DRILL } from '../practice/exercises'
import { dayOf } from '../rewards/rules'
import { courseItem } from '../rewards/shop'
import { isFree } from './free'
import { useOwned, usePremium } from './store'

/** Whether a song or exercise can be played now. Everything in today's set can, so each day brings a taste of Premium. */
export function useCanPlay(): (id: string) => boolean {
  const { known, active } = usePremium()
  const owned = useOwned()
  if (!known || active) return () => true
  const today = dailySet(dayOf(new Date())).map((d) => d.id)
  return (id) => isFree(id) || id === FAVOURITES_DRILL || today.includes(id) || owned.includes(courseItem(courseOf(id)))
}
