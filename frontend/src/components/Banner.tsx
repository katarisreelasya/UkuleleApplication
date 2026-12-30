import { Icon, type IconName } from './Icon'
import { Scene, type SceneId } from './Scenes'

/** The ukulele at the right end of a banner, fading into it */
export const BannerPhoto = () => (
  <img src="/pictures/hero.webp" alt="" className="absolute inset-y-0 right-0 h-full w-3/5 [mask-image:linear-gradient(to_right,transparent,#000_30%)] object-cover object-[70%_50%] max-sm:w-full max-sm:opacity-35 lg:w-1/2" />
)

/** Each page has colours to go with its picture */
const SHADES: Record<SceneId, string> = { home: '#6d1550', songs: '#6d1550', tuner: '#0b4a55', chords: '#6d1243', practice: '#6a1a45' }

/** The top of a page: what it is, and a picture of its own */
export function Banner({ icon, title, children }: { icon: SceneId; title: string; children: React.ReactNode }) {
  return (
    <section style={{ background: `linear-gradient(100deg, #3a1030, ${SHADES[icon]} 60%)` }} className="relative mb-6 flex items-center gap-4 overflow-hidden rounded-3xl border border-stage-line p-4 text-white sm:min-h-44 sm:gap-7 sm:px-8">
      <Scene of={icon} />
      <span className="tile relative grid size-16 shrink-0 place-items-center rounded-2xl sm:size-24"><Icon name={icon} className="size-9 sm:size-14" /></span>
      <div className="relative min-w-0 sm:max-w-[50%]">
        <h2 className="text-3xl font-bold sm:text-5xl">{title}</h2>
        <p className="mt-1.5 sm:text-lg">{children}</p>
      </div>
    </section>
  )
}

const BODY = 'M0-92C40-92 62-74 62-46C62-22 50-14 50 0C50 16 84 28 84 74C84 116 48 136 0 136C-48 136-84 116-84 74C-84 28-50 16-50 0C-50-14-62-22-62-46C-62-74-40-92 0-92Z'

/** Line drawing, for the cards of a lesson */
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

/** The top card of a part of a lesson: what to do there */
export function TaskCard({ icon, title, children }: { icon: IconName; title: string; children: React.ReactNode }) {
  return (
    <div className="glow relative overflow-hidden rounded-3xl border border-stage-line p-5 sm:p-6">
      <UkuleleOutline className="absolute top-1/2 right-6 w-32 -translate-y-1/2 text-accent/80 max-xl:hidden" />
      <div className="flex gap-5 xl:pr-40">
        <span className="grid size-16 shrink-0 place-items-center rounded-full bg-linear-to-br from-[#b8175f] to-[#c2410c] text-white max-sm:hidden"><Icon name={icon} className="size-9" /></span>
        <div className="min-w-0 flex-1">
          <h3 className="text-2xl font-bold">{title}</h3>
          {children}
        </div>
      </div>
    </div>
  )
}
