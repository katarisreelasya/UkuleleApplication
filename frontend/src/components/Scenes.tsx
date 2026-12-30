/** A picture of its own for the banner of each page, drawn so that it stays sharp at any size */
const NOTE = 'M0 0V-34L24 -40V-6M0 0A7 5.500 -15 1 1 -13 0A7 5.500 -15 1 1 0 0ZM24 -6A7 5.500 -15 1 1 11 -6A7 5.500 -15 1 1 24 -6Z'
const BODY = 'M0-92C40-92 62-74 62-46C62-22 50-14 50 0C50 16 84 28 84 74C84 116 48 136 0 136C-48 136-84 116-84 74C-84 28-50 16-50 0C-50-14-62-22-62-46C-62-74-40-92 0-92Z'

const Notes = ({ at, colour }: { at: [number, number, number][]; colour: string }) => (
  <g fill={colour} stroke={colour} strokeWidth={4} strokeLinejoin="round">
    {at.map(([x, y, size]) => <path key={x} d={NOTE} transform={`translate(${x} ${y}) scale(${size}) rotate(-6)`} opacity={0.5 + size / 3} />)}
  </g>
)

/** Home: evening on the beach, with a ukulele leaning on a palm */
function Evening() {
  return (
    <>
      <defs>
        <linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#6d1550" /><stop offset=".45" stopColor="#d2405a" /><stop offset=".75" stopColor="#ffa94f" /></linearGradient>
        <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#e8704a" /><stop offset="1" stopColor="#4a1040" /></linearGradient>
        <radialGradient id="sun"><stop stopColor="#fff3cf" /><stop offset=".4" stopColor="#ffd98a" /><stop offset="1" stopColor="#ffb06b" stopOpacity="0" /></radialGradient>
      </defs>
      <path d="M0 0H640V200H0Z" fill="url(#dusk)" />
      <circle cx={370} cy={122} r={92} fill="url(#sun)" /><circle cx={370} cy={122} r={27} fill="#fff1c9" />
      <path d="M60 136Q150 92 235 124T420 116T640 98V150H60Z" fill="#8a2a55" opacity={0.65} />
      <path d="M0 138H640V200H0Z" fill="url(#sea)" />
      <path d="M322 148H418M334 157H404M346 166H394M356 175H384" stroke="#ffe0a3" strokeWidth={3} strokeLinecap="round" opacity={0.75} />
      <g fill="none" stroke="#3f0f35" strokeWidth={2.500} strokeLinecap="round"><path d="M236 50q8-8 14 0q6-8 14 0M280 34q6-6 11 0q5-6 11 0" /></g>
      <g fill="#35092b">
        <path d="M410 200Q520 156 640 170V200Z" />
        {[[556, 38, 1.15], [612, 74, 0.8]].map(([x, y, size]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${size})`}>
            <path d="M-4 0Q12 60-6 130H8Q24 60 4 0Z" />
            {[[-62, 14], [-52, -16], [-24, -36], [14, -38], [48, -20], [62, 12], [36, 30], [-36, 32]].map(([a, b]) => <path key={a} d={`M0 0Q${a * 0.5} ${b - 18} ${a} ${b + 10}Q${a * 0.5} ${b + 2} 0 0Z`} />)}
          </g>
        ))}
      </g>
      <g transform="translate(496 146) rotate(18) scale(.42)">
        <path d={BODY} fill="#8a4a2c" stroke="#ffb98a" strokeWidth={5} /><circle cy={-14} r={26} fill="#1c1020" />
        <path d="M-12-60H12V-226H-12ZM-20-226H20L15-272H-15ZM-26 78H26V88H-26Z" fill="#2c1530" />
      </g>
    </>
  )
}

/** Songs: a pair of tabla, the drums behind much of the music here */
function Tabla() {
  const drum = (x: number, y: number, rx: number, ry: number, eye: number) => (
    <g transform={`translate(${x} ${y})`}>
      <ellipse rx={rx} ry={ry} fill="#8f5a32" />
      <ellipse rx={rx - 3} ry={ry - 2} fill="#f3e3c6" /><ellipse rx={rx - 13} ry={ry - 6} fill="#fdf5e4" stroke="#d9c19a" strokeWidth={1.500} />
      <ellipse cx={eye} rx={rx * 0.42} ry={ry * 0.44} fill="#17121f" /><ellipse cx={eye - rx * 0.1} cy={-ry * 0.12} rx={rx * 0.2} ry={ry * 0.13} fill="#5d5670" opacity={0.7} />
    </g>
  )
  const straps = (from: number, to: number, top: number, bottom: number, inset: number, n: number) => Array.from({ length: n }, (_, i) => {
    const step = (to - from) / n
    const x = from + i * step
    const low = (v: number) => (from + to) / 2 + (v - (from + to) / 2) * inset
    const dip = (v: number) => top + 17 * Math.sqrt(Math.max(0, 1 - ((v - (from + to) / 2) / ((to - from) / 2)) ** 2))
    return `M${x} ${dip(x)}L${low(x + step / 2)} ${bottom}L${x + step} ${dip(x + step)}`
  }).join('')
  return (
    <>
      <defs>
        <linearGradient id="fest" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#6d1550" /><stop offset=".6" stopColor="#b8245f" /><stop offset="1" stopColor="#e0673f" /></linearGradient>
        <linearGradient id="sheesham"><stop stopColor="#4f2414" /><stop offset=".35" stopColor="#b0643a" /><stop offset=".6" stopColor="#8a4826" /><stop offset="1" stopColor="#3a180e" /></linearGradient>
        <linearGradient id="copper"><stop stopColor="#6d3a24" /><stop offset=".3" stopColor="#ffd2a6" /><stop offset=".5" stopColor="#d98a55" /><stop offset="1" stopColor="#5b2a1c" /></linearGradient>
      </defs>
      <path d="M0 0H640V200H0Z" fill="url(#fest)" />
      <g fill="none" stroke="#ffd58a" opacity={0.28} strokeWidth={2}>
        {/* A rangoli behind the drums */}
        {Array.from({ length: 16 }, (_, i) => <path key={i} d="M0-60Q17-92 0-126Q-17-92 0-60M0-126V-138" transform={`translate(470 104) rotate(${i * 22.5})`} />)}
        <circle cx={470} cy={104} r={56} /><circle cx={470} cy={104} r={148} strokeDasharray="2 9" strokeWidth={5} strokeLinecap="round" />
      </g>
      <ellipse cx={476} cy={186} rx={170} ry={13} fill="#2a0c22" opacity={0.55} />
      <path d="M326 82C312 124 338 180 392 184C446 180 472 124 458 82Z" fill="url(#copper)" />
      <path d={straps(328, 456, 82, 158, 0.72, 7)} fill="none" stroke="#f7e6c8" strokeWidth={3} strokeLinejoin="round" />
      {drum(392, 80, 68, 23, 13)}
      <path d="M496 72C492 112 484 150 482 180Q540 194 598 180C596 150 588 112 584 72Z" fill="url(#sheesham)" />
      <path d={straps(496, 584, 72, 168, 1.18, 7)} fill="none" stroke="#f7e6c8" strokeWidth={3} strokeLinejoin="round" />
      {[506, 530, 553, 575].map((x) => <rect key={x} x={x - 7} y={122} width={14} height={18} rx={4} fill="#c98a4f" stroke="#4f2414" strokeWidth={1.500} />)}
      {drum(540, 70, 47, 17, 0)}
      <Notes at={[[210, 90, 0.9], [268, 156, 0.6], [292, 58, 0.7], [616, 46, 0.6]]} colour="#ffd9a0" />
    </>
  )
}

/** Tuner: the head of a ukulele, with the sound of a string running past */
function Head() {
  const wave = (height: number, length: number) => `M60 100${Array.from({ length: 12 }, (_, i) => `q${length / 4} ${height * (i % 2 ? 1 : -1)} ${length / 2} 0`).join('')}`
  return (
    <>
      <defs>
        <linearGradient id="deep" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#0b4a55" /><stop offset="1" stopColor="#0f8f80" /></linearGradient>
        <linearGradient id="head" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#e2a873" /><stop offset=".5" stopColor="#b8733f" /><stop offset="1" stopColor="#824524" /></linearGradient>
        <linearGradient id="chrome" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff" /><stop offset=".5" stopColor="#b7c6d8" /><stop offset="1" stopColor="#6c7f97" /></linearGradient>
      </defs>
      <path d="M0 0H640V200H0Z" fill="url(#deep)" />
      <g fill="none" strokeLinecap="round" strokeWidth={3}>
        <path d={wave(64, 96)} stroke="#7ff0dc" opacity={0.75} /><path d={wave(40, 96)} stroke="#9fe8d8" opacity={0.5} /><path d={wave(94, 96)} stroke="#c7fff2" opacity={0.2} />
      </g>
      <g transform="translate(468 100) rotate(68)">
        <path d="M-25 60H25V220H-25Z" fill="#33202a" /><path d="M-25 92H25M-25 128H25M-25 168H25" stroke="#e5cfa8" strokeWidth={3} />
        {[[-1, -52], [-1, 6], [1, -52], [1, 6]].map(([side, y]) => (
          <g key={`${side}${y}`}><rect x={side * 66 - 14} y={y - 4} width={28} height={8} fill="url(#chrome)" /><ellipse cx={side * 92} cy={y} rx={17} ry={13} fill="url(#chrome)" stroke="#50637a" strokeWidth={1.500} /></g>
        ))}
        <path d="M-27 62L-56 34L-62-86Q-30-78 0-100Q30-78 62-86L56 34L27 62Z" fill="url(#head)" stroke="#f3cb9f" strokeWidth={2.500} />
        <path d="M-40 26Q-20-20-44-74M22 40Q34-10 18-78" fill="none" stroke="#7a4122" strokeWidth={1.500} opacity={0.45} />
        <rect x={-28} y={57} width={56} height={8} rx={2} fill="#fbf3e2" />
        <path d="M-17 220V60L-36 6M-6 220V60L-34-52M6 220V60L34-52M17 220V60L36 6" fill="none" stroke="#fffaf0" strokeWidth={1.800} />
        {[[-36, 6], [-34, -52], [34, -52], [36, 6]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={7} fill="url(#chrome)" stroke="#50637a" strokeWidth={1.500} />)}
      </g>
      <Notes at={[[236, 46, 0.7], [312, 40, 0.55]]} colour="#bffff0" />
    </>
  )
}

/** Chords: a neck going off into the distance, with fingers glowing on it */
function Neck() {
  const dots: [number, number, string, string][] = [[262, 142, 'var(--color-index)', '1'], [340, 108, 'var(--color-middle)', '2'], [406, 84, 'var(--color-ring)', '3'], [398, 132, 'var(--color-little)', '4']]
  return (
    <>
      <defs>
        <linearGradient id="ink" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#6d1243" /><stop offset="1" stopColor="#c2410c" /></linearGradient>
        <linearGradient id="rosewood" x1="0" y1="1" x2="1" y2="0"><stop stopColor="#5b3030" /><stop offset="1" stopColor="#24131f" /></linearGradient>
        <radialGradient id="lamp"><stop stopColor="#ffb84d" stopOpacity=".7" /><stop offset="1" stopColor="#ffb84d" stopOpacity="0" /></radialGradient>
      </defs>
      <path d="M0 0H640V200H0Z" fill="url(#ink)" /><ellipse cx={350} cy={110} rx={260} ry={130} fill="url(#lamp)" />
      <path d="M70 232L70 142L640 4V84Z" fill="#c98d5b" /><path d="M70 224L70 148L640 10V78Z" fill="url(#rosewood)" />
      <g stroke="#ecd9b4" strokeWidth={4}>{[[140, 131, 206], [222, 111, 185], [300, 92, 165], [372, 75, 146.500], [438, 59, 130], [498, 44, 114.500], [552, 31, 101], [600, 20, 88.500]].map(([x, a, b]) => <path key={x} d={`M${x} ${a}V${b}`} />)}</g>
      <g fill="#f4ecff" opacity={0.8}><circle cx={468} cy={86} r={5} /><circle cx={577} cy={59} r={4} /></g>
      <g stroke="#fff" strokeWidth={2}><path d="M70 162L640 20M70 179L640 36M70 196L640 52M70 212L640 68" /></g>
      {dots.map(([x, y, colour, finger]) => (
        <g key={finger}><circle cx={x} cy={y} r={25} fill={colour} opacity={0.3} /><circle cx={x} cy={y} r={16} fill={colour} stroke="#fff" strokeWidth={2.500} /><text x={x} y={y} dy=".36em" textAnchor="middle" fontSize={18} fontWeight={750} fill={finger === '4' ? '#fff' : 'var(--color-ink)'}>{finger}</text></g>
      ))}
      <Notes at={[[200, 66, 0.8], [292, 48, 0.6]]} colour="#ffe0a8" />
    </>
  )
}

/** Practice: a wooden metronome, swinging */
function Beat() {
  return (
    <>
      <defs>
        <linearGradient id="ember" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#6a1a45" /><stop offset=".6" stopColor="#a8374f" /><stop offset="1" stopColor="#ee8a3c" /></linearGradient>
        <linearGradient id="walnut"><stop stopColor="#5a2b18" /><stop offset=".4" stopColor="#bd7440" /><stop offset="1" stopColor="#4a2012" /></linearGradient>
        <linearGradient id="brass" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff0b8" /><stop offset=".5" stopColor="#e3ad45" /><stop offset="1" stopColor="#94621a" /></linearGradient>
      </defs>
      <path d="M0 0H640V200H0Z" fill="url(#ember)" />
      <g fill="none" stroke="#ffe0a8" strokeWidth={3} strokeLinecap="round">
        {[82, 116, 150, 184].map((r, i) => <path key={r} d={`M${484 - r * 0.8} ${168 - r * 0.72}A${r} ${r} 0 0 0 ${484 - r} 168M${484 + r * 0.8} ${168 - r * 0.72}A${r} ${r} 0 0 1 ${484 + r} 168`} opacity={0.6 - i * 0.13} />)}
      </g>
      <ellipse cx={484} cy={189} rx={92} ry={8} fill="#2d0c25" opacity={0.6} />
      <path d="M452 18H516L552 182H416Z" fill="url(#walnut)" stroke="#e7a56d" strokeWidth={2} />
      <path d="M461 34H507L530 142H438Z" fill="#2b1220" />
      <path d="M484 40V136" stroke="#e3ad45" strokeWidth={5} opacity={0.45} /><path d="M476 52H492M476 66H492M475 80H493M475 94H493M474 108H494M474 122H494" stroke="#ffe9b0" strokeWidth={1.800} />
      <g transform="rotate(24 484 144)"><path d="M484 148V6" stroke="#f4f0ea" strokeWidth={4} strokeLinecap="round" /><path d="M471 46H497L492 70H476Z" fill="url(#brass)" /></g>
      <path d="M430 144H538L546 182H422Z" fill="url(#walnut)" /><circle cx={484} cy={163} r={9} fill="url(#brass)" />
      <Notes at={[[226, 84, 0.9], [286, 150, 0.65], [336, 50, 0.6], [606, 60, 0.6]]} colour="#ffe0a8" />
    </>
  )
}

const SCENES = { home: Evening, songs: Tabla, tuner: Head, chords: Neck, practice: Beat }
export type SceneId = keyof typeof SCENES

export function Scene({ of }: { of: SceneId }) {
  const Drawing = SCENES[of]
  return (
    <svg viewBox="0 0 640 200" preserveAspectRatio="xMaxYMid slice" aria-hidden className="absolute inset-y-0 right-0 aspect-[16/5] h-full [mask-image:linear-gradient(to_right,transparent,#000_38%)] max-sm:opacity-35">
      <Drawing />
    </svg>
  )
}
