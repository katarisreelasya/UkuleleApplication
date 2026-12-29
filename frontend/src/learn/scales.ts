/** Scales to improvise with, and where their notes lie on the first eight frets */
export interface Spot { string: number; fret: number; name: string; root?: boolean }
const OPEN = [67, 60, 64, 69]
interface Scale { name: string; /** 0 is C */ notes: number[]; spots: Spot[] }

const spots = (list: string): Spot[] => list.split(' ').map((s) => {
  const [string, fret, name] = s.split(':')
  return { string: Number(string), fret: Number(fret), name, root: name === 'C' }
})

export const SCALES = {
  'c-major': { name: 'C major scale', notes: [0, 2, 4, 5, 7, 9, 11], spots: spots('1:0:C 1:2:D 2:0:E 2:1:F 2:3:G 3:0:A 3:2:B 3:3:C') },
  'c-blues': { name: 'C blues scale', notes: [0, 3, 5, 6, 7, 10], spots: spots('1:0:C 1:3:Eb 1:5:F 1:6:Gb 1:7:G 2:3:G 2:6:Bb 2:8:C') },
} satisfies Record<string, Scale>
export type ScaleId = keyof typeof SCALES

/** What a note is called in a scale. The blues scale has flats where noteName says sharps. */
export const nameIn = (scale: ScaleId, midi: number) => SCALES[scale].spots.find((s) => (OPEN[s.string] + s.fret - midi) % 12 === 0)?.name
