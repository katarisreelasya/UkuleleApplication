/** A range input whose track is filled up to the handle, in every browser */
export function Slider({ className = '', ...props }: Omit<React.ComponentProps<'input'>, 'type' | 'style'> & { min: number; max: number; value: number }) {
  const { min, max, value } = props
  return <input {...props} type="range" className={`slider ${className}`} style={{ '--fill': `${((value - min) / (max - min || 1)) * 100}%` } as React.CSSProperties} />
}
