/** How a bar is counted. Every exercise is spelled out in half-beats, or in eighths for 6/8. */
export const METERS = {
  '4/4': { slots: 8, counts: ['1', '&', '2', '&', '3', '&', '4', '&'], beats: [0, 2, 4, 6], strong: [0] },
  '3/4': { slots: 6, counts: ['1', '&', '2', '&', '3', '&'], beats: [0, 2, 4], strong: [0] },
  /** Four beats, each split into three */
  triplets: { slots: 12, counts: ['1', 'trip', 'let', '2', 'trip', 'let', '3', 'trip', 'let', '4', 'trip', 'let'], beats: [0, 3, 6, 9], strong: [0] },
  '6/8': { slots: 6, counts: ['1', '2', '3', '4', '5', '6'], beats: [0, 1, 2, 3, 4, 5], strong: [0, 3] },
} satisfies Record<string, { slots: number; counts: string[]; beats: number[]; strong: number[] }>
export type Meter = keyof typeof METERS

/** Seconds that a slot lasts. Swing splits a beat into long and short, two to one. */
export const slotSeconds = (slot: number, bpm: number, swing = false, meter: Meter = '4/4') =>
  (meter === 'triplets' ? 20 : swing ? (slot % 2 ? 20 : 40) : 30) / bpm

export const barSeconds = (bpm: number, meter: Meter = '4/4') => METERS[meter].slots * slotSeconds(0, bpm, false, meter)
