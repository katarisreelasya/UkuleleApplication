const PATHS = {
  home: 'M3 11.500 12 4l9 7.500M5.500 9.500V20h13V9.500M10 20v-5.500h4V20',
  tuner: 'M9 21v-6L7 12.500V4l5-1.500L17 4v8.500L15 15v6M12 21v-7M7 6H3.500M7 10.500H3.500M17 6h3.500M17 10.500h3.500',
  learn: 'M12 6.500C10 5 7 4.500 3.500 5v13.500c3.500-.5 6.500 0 8.500 1.500 2-1.500 5-2 8.500-1.500V5C17 4.500 14 5 12 6.500ZM12 6.500V20',
  practice: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9ZM12 11.900v.2',
  strum: 'M8 4v15M4.500 15.500 8 19l3.500-3.500M16 20V5M12.500 8.500 16 5l3.500 3.500',
  pick: 'M3 6h18M3 12h18M3 18h18',
  songs: 'M9 17.500V6l11-2v11.500M9 17.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0ZM20 15.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0ZM9 9.500l11-2',
  chords: 'M4 4h16v16H4ZM9.300 4v16M14.700 4v16M4 9.300h16M4 14.700h16',
  flame: 'M12 2.500c1 4.500 7 6.500 7 12.500a7 7 0 0 1-14 0c0-3 1.700-5 2.800-7.200 1 .8 1.700 1.700 2 3C11.500 9 12.500 6 12 2.500Z',
  calendar: 'M4 5.500h16V20H4ZM4 10h16M8.500 3v4M15.500 3v4M9.300 10v10M14.700 10v10M4 15h16',
  list: 'M4 6h16M4 12h16M4 18h10',
  back: 'M15 5l-7 7 7 7',
  close: 'M6 6l12 12M18 6 6 18',
  heart: 'M12 20C5 15 3 11.500 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500c0 3-2 6.500-9 11.500Z',
  sound: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500ZM15.500 9a4.200 4.200 0 0 1 0 6M18.300 6.300a8 8 0 0 1 0 11.400',
  next: 'M9 5l7 7-7 7',
  add: 'M12 5v14M5 12h14',
}

export type IconName = keyof typeof PATHS

export function Icon({ name, className = 'size-6' }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24" className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth={1.8}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden
    >
      <path d={PATHS[name]} />
      {name === 'chords' && <g fill="currentColor"><circle cx={9.3} cy={12} r={1.6} /><circle cx={14.7} cy={6.7} r={1.6} /></g>}
      {name === 'pick' && <g fill="currentColor"><circle cx={6} cy={18} r={2} /><circle cx={12} cy={12} r={2} /><circle cx={18} cy={6} r={2} /></g>}
    </svg>
  )
}
