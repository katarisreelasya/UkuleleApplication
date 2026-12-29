import { useRewards } from '../rewards/store'

// Drawn upright, then tilted with the ukulele of public/ukulele.svg: its eyes are at y 390, its head ends at y 22
const OUTFITS: Record<string, React.ReactNode> = {
  bow: (
    <g fill="#c18db4" stroke="#0e1b48" strokeWidth={6}>
      <path d="M256 238L198 208Q188 238 198 270ZM256 238L314 208Q324 238 314 270Z" />
      <rect x={243} y={222} width={26} height={33} rx={9} />
    </g>
  ),
  shades: (
    <g stroke="#0e1b48" strokeWidth={9}>
      <path d="M164 372L148 362M348 372L364 362M240 380Q256 370 272 380" fill="none" />
      <path d="M160 366H242V392Q236 424 202 424Q166 424 160 392ZM270 366H352V392Q346 424 310 424Q276 424 270 392Z" fill="#27425d" />
      <path d="M176 380L196 408M286 380L306 408" stroke="#87a7d0" strokeWidth={7} />
    </g>
  ),
  hat: (
    <g stroke="#7a4c14" strokeWidth={6}>
      <path d="M194 40Q196 -34 256 -34Q316 -34 318 40Z" fill="#f3cf7d" />
      <path d="M193 40L195 14Q256 26 317 14L319 40Z" fill="#c18db4" />
      <ellipse cx={256} cy={42} rx={104} ry={18} fill="#f3cf7d" />
    </g>
  ),
  crown: (
    <g stroke="#8a5504" strokeWidth={6}>
      <path d="M196 40L186 -30L224 2L256 -44L288 2L326 -30L316 40Q256 54 196 40Z" fill="#ffd451" />
      <g fill="#c18db4" strokeWidth={4}><circle cx={222} cy={24} r={8} /><circle cx={256} cy={26} r={8} /><circle cx={290} cy={24} r={8} /></g>
    </g>
  ),
}

/** The smiling ukulele, wearing whatever was chosen in the shop */
export function Mascot({ className, outfit }: { className?: string; outfit?: string }) {
  const chosen = useRewards((s) => s.rewards.using.outfit)
  return (
    <svg viewBox="0 0 512 512" className={`overflow-visible ${className ?? ''}`} aria-hidden>
      <image href="/ukulele.svg" width={512} height={512} />
      <g transform="rotate(-26 256 280)" strokeLinejoin="round" strokeLinecap="round">{OUTFITS[outfit ?? chosen]}</g>
    </svg>
  )
}
