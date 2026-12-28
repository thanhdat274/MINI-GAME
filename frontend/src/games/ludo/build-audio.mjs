// Creates the original dice, hop, kick and bonus sounds. Run: node build-audio.mjs
import { mkdirSync, writeFileSync } from 'node:fs'
const rate = 16000
let seed = 11
const noise = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 2147483648 - 1
}
mkdirSync(new URL('./audio/', import.meta.url), { recursive: true })

function write(name, seconds, sample) {
  const count = Math.floor(rate * seconds)
  const file = Buffer.alloc(44 + count * 2)
  file.write('RIFF'); file.writeUInt32LE(36 + count * 2, 4); file.write('WAVEfmt ', 8)
  file.writeUInt32LE(16, 16); file.writeUInt16LE(1, 20); file.writeUInt16LE(1, 22)
  file.writeUInt32LE(rate, 24); file.writeUInt32LE(rate * 2, 28)
  file.writeUInt16LE(2, 32); file.writeUInt16LE(16, 34)
  file.write('data', 36); file.writeUInt32LE(count * 2, 40)
  for (let i = 0; i < count; i++) {
    const t = i / rate
    const fade = Math.min(1, t * 400, (seconds - t) * 40)
    file.writeInt16LE(Math.round(Math.max(-1, Math.min(1, sample(t) * fade)) * 30000), 44 + i * 2)
  }
  writeFileSync(new URL('./audio/' + name + '.wav', import.meta.url), file)
}

const tone = (f, t) => Math.sin(2 * Math.PI * f * t)
// A short decaying hit that starts at time `at`
const from = (t, at, decay) => (t < at ? 0 : Math.exp(-(t - at) * decay))
const notes = (t, list, gap, decay) =>
  list.reduce((sum, f, i) => sum + tone(f, t) * from(t, i * gap, decay), 0)

const knocks = [0, 0.09, 0.17, 0.27, 0.36, 0.43, 0.48]
write('roll', 0.6, t => knocks.reduce((sum, at, i) =>
  sum + (noise() * 0.35 + tone(640 + i * 70, t) * 0.3) * from(t, at, 75), 0))
write('hop', 0.12, t => (tone(330, t) * 0.4 + tone(660, t) * 0.12 + noise() * 0.1) * Math.exp(-t * 45))
write('kick', 0.5, t => noise() * 0.45 * Math.exp(-t * 22) + tone(420 - 520 * t, t) * 0.4 * Math.exp(-t * 6))
write('bonus', 0.45, t => notes(t, [784, 1175], 0.09, 9) * 0.25)
write('home', 0.6, t => notes(t, [523, 659, 784], 0.1, 7) * 0.24)
write('win', 1.4, t => notes(t, [523, 659, 784, 1047, 1319], 0.14, 3.5) * 0.17)
