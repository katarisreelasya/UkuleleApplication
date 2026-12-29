/** A thumbnail of a shape, to recognise it at a glance. The full diagram says it in words. */
export function MiniChord({ frets, leftHanded }: { frets: number[]; leftHanded: boolean }) {
  const first = Math.max(...frets) > 4 ? Math.min(...frets.filter(Boolean)) : 1
  const x = (string: number) => 6 + (leftHanded ? 3 - string : string) * 10
  return (
    <svg viewBox="0 0 42 48" className="h-12 w-auto" aria-hidden>
      {[1, 2, 3, 4].map((row) => <path key={row} d={`M6 ${5 + row * 10}H36`} stroke="var(--color-sky)" strokeWidth={1} />)}
      <path d="M6 5V45M16 5V45M26 5V45M36 5V45" stroke="var(--color-snow)" strokeWidth={1.2} />
      <path d="M5 5H37" stroke="var(--color-snow)" strokeWidth={first === 1 ? 3.5 : 1} />
      {frets.map((fret, s) => fret > 0 && <circle key={s} cx={x(s)} cy={(fret - first) * 10 + 10} r={4} fill="var(--color-accent)" />)}
    </svg>
  )
}
