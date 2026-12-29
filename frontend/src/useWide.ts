import { useEffect, useState } from 'react'

export function useMinWidth(rem: number) {
  const [wide, setWide] = useState(() => matchMedia(`(min-width: ${rem}rem)`).matches)
  useEffect(() => {
    const query = matchMedia(`(min-width: ${rem}rem)`)
    const update = () => setWide(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [rem])
  return wide
}

/** True when there is room for the full menus, rather than the slim one */
export const useWide = () => useMinWidth(72)
