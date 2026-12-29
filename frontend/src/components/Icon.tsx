const PATHS = {
  home: 'M3 11.500 12 4l9 7.500M5.500 9.500V20h13V9.500M10 20v-5.500h4V20',
  tuner: 'M9 21v-6L7 12.500V4l5-1.500L17 4v8.500L15 15v6M12 21v-7M7 6H3.500M7 10.500H3.500M17 6h3.500M17 10.500h3.500',
  learn: 'M12 6.500C10 5 7 4.500 3.500 5v13.500c3.500-.5 6.500 0 8.500 1.500 2-1.500 5-2 8.500-1.500V5C17 4.500 14 5 12 6.500ZM12 6.500V20',
  songs: 'M9 17.500V6l11-2v11.500M9 17.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0ZM20 15.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0ZM9 9.500l11-2',
  chords: 'M4 4h16v16H4ZM9.300 4v16M14.700 4v16M4 9.300h16M4 14.700h16',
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
    </svg>
  )
}
