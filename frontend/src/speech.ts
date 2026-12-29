import { audioContext } from './sound'
import type { Speed } from './calls'

// Reads clips without the sound card, so they can be ready before the first click allows sound
const reader = new OfflineAudioContext(1, 1, 44100)
const clips = new Map<string, Promise<AudioBuffer>>()

/** A clip recorded by scripts/make_voice.py: a fret, or a line of a lesson. Fails where they have not been made. */
export function clip(word: string, folder: Speed | 'lessons') {
  const path = `/voice/${folder}/${word}.wav`
  let sound = clips.get(path)
  if (!sound) {
    sound = fetch(path).then((r) => r.arrayBuffer()).then((data) => reader.decodeAudioData(data))
    sound.catch(() => clips.delete(path)) // try again next time
    clips.set(path, sound)
  }
  return sound
}

/** Plays clips one after another, from a time on the audio clock */
export function speak(sounds: AudioBuffer[], at = 0) {
  const ctx = audioContext()
  let next = Math.max(ctx.currentTime, at)
  return sounds.map((sound) => {
    const source = ctx.createBufferSource()
    source.buffer = sound
    source.connect(ctx.destination)
    source.start(next)
    next += sound.duration
    return source
  })
}

/** Says the words, then calls `done`; at once if there is no voice. Returns a function that stops both. */
export function say(words: string[], done: () => void): () => void {
  let playing: AudioBufferSourceNode[] = []
  let over = false
  const finish = () => {
    if (over) return
    over = true
    done()
  }
  Promise.all(words.map((w) => clip(w, 'clear'))).then((sounds) => {
    if (over) return
    playing = speak(sounds)
    playing[playing.length - 1].onended = finish
  }, finish)
  return () => {
    over = true
    playing.forEach((source) => source.stop())
  }
}
