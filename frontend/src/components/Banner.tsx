import { Icon, type IconName } from './Icon'

/** The top of a page: what it is, on a strip of evening sky with a ukulele leaning in */
export function Banner({ icon, title, children }: { icon: IconName; title: string; children: React.ReactNode }) {
  return (
    <section className="hero relative mb-6 flex sm:min-h-35 items-center gap-4 overflow-hidden rounded-3xl p-4 text-white sm:gap-7 sm:px-7">
      <span className="tile grid size-16 shrink-0 place-items-center rounded-2xl sm:size-24"><Icon name={icon} className="size-9 sm:size-14" /></span>
      <div className="relative z-1 min-w-0 lg:max-w-[55%]">
        <h2 className="text-3xl font-bold sm:text-4xl">{title}</h2>
        <p className="mt-1 sm:text-lg">{children}</p>
      </div>
      <Scene />
    </section>
  )
}

const BODY = 'M0-92C40-92 62-74 62-46C62-22 50-14 50 0C50 16 84 28 84 74C84 116 48 136 0 136C-48 136-84 116-84 74C-84 28-50 16-50 0C-50-14-62-22-62-46C-62-74-40-92 0-92Z'

function Scene() {
  return (
    <svg viewBox="0 0 460 140" preserveAspectRatio="xMaxYMid slice" className="absolute inset-y-0 right-0 h-full w-1/2 max-lg:hidden" aria-hidden>
      <defs>
        <linearGradient id="wood" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#e0a678" /><stop offset="1" stopColor="#a4603f" /></linearGradient>
      </defs>
      <path d="M0 140C70 70 130 130 210 84S350 30 460 60V140Z" fill="#fff" opacity={0.06} />
      <g fill="#a98bf5" fontSize={40}><text x={70} y={74}>♪</text><text x={122} y={106} opacity={0.8}>♫</text><text x={176} y={56} fill="#d58be0">♫</text></g>
      <g transform="translate(318 104) rotate(52)">
        <path d={BODY} fill="#5c3226" transform="translate(9 7)" />
        <path d={BODY} fill="url(#wood)" stroke="#f0c8a0" strokeWidth={2.5} />
        <circle cy={-14} r={31} fill="none" stroke="#6d3b28" strokeWidth={3} strokeDasharray="4 3" />
        <circle cy={-14} r={25} fill="#1c1020" />
        <path d="M-15-52H15V-260H-15Z" fill="#3a2230" />
        <path d="M-15-84H15M-15-106H15M-15-130H15M-15-156H15M-15-184H15" stroke="#d9b7a0" strokeWidth={2} />
        <rect x={-32} y={74} width={64} height={13} rx={4} fill="#3a2230" />
        <path d="M-10 80V-260M-3.500 80V-260M3.500 80V-260M10 80V-260" stroke="#fff4ea" strokeWidth={1.300} />
      </g>
    </svg>
  )
}

/** Line drawing for the foot of the side menu */
export function UkuleleOutline({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <g transform="translate(48 74) rotate(38) scale(.33)" strokeWidth={8}>
        <path d={BODY} />
        <circle cy={-14} r={24} />
        <path d="M-13-92V-190H13V-92M-24-190H24L18-240H-18ZM-26 82H26M-5-38V-190M5-38V-190" />
      </g>
      <path d="M20 26v10M15 31h10M100 78v8M96 82h8M34 10v6M31 13h6" strokeWidth={2} />
    </svg>
  )
}
