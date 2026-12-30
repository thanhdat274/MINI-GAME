// Tiếng bóng lăn và ky đổ tự tạo (WAV 8 bit) nên không cần thêm tệp âm thanh.
import miss from '../memory/audio/miss.mp3'
import win from '../memory/audio/win.mp3'

function wave(seconds, at) {
  const rate = 11025, size = Math.round(rate * seconds)
  const bytes = new Uint8Array(44 + size), view = new DataView(bytes.buffer)
  const text = (from, s) => [...s].forEach((c, i) => { bytes[from + i] = c.charCodeAt(0) })
  text(0, 'RIFF'); view.setUint32(4, 36 + size, true); text(8, 'WAVEfmt ')
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true)
  view.setUint32(24, rate, true); view.setUint32(28, rate, true)
  view.setUint16(32, 1, true); view.setUint16(34, 8, true)
  text(36, 'data'); view.setUint32(40, size, true)
  for (let i = 0; i < size; i++) bytes[44 + i] = 128 + 120 * Math.max(-1, Math.min(1, at(i / rate)))
  let out = ''
  for (const b of bytes) out += String.fromCharCode(b)
  return 'data:audio/wav;base64,' + btoa(out)
}
const hum = (t, f) => Math.sin(2 * Math.PI * f * t), noise = () => Math.random() * 2 - 1
// Tiếng ù trầm: lọc bớt phần cao của tiếng ồn.
function rumble() { let low = 0; return () => low += (noise() - low) * 0.09 }
const knock = (t, at, f) => t < at ? 0 : Math.exp(-(t - at) * 38) * (hum(t - at, f) + 0.5 * hum(t - at, f * 1.62))
const roll = rumble(), drop = rumble()
const pins = [[0, 820], [0.03, 1040], [0.055, 700], [0.09, 930], [0.13, 1180], [0.19, 760], [0.27, 980], [0.36, 640]]

export const files = {
  roll: wave(1.9, t => Math.min(1, t * 8) * Math.min(1, (1.9 - t) * 4) * (roll() * 1.7 + 0.06 * hum(t, 62))),
  crash: wave(0.8, t => pins.reduce((v, [at, f]) => v + 0.32 * knock(t, at, f), 0) + Math.exp(-t * 12) * noise() * 0.4),
  tick: wave(0.2, t => 0.6 * knock(t, 0, 880) + 0.3 * knock(t, 0.05, 1120)),
  gutter: wave(0.5, t => Math.exp(-t * 7) * (0.7 * hum(t, 70) + drop() * 1.6)),
  strike: wave(0.9, t => [523, 659, 784, 1047].reduce((v, f, i) => v + (t < i * 0.09 ? 0 : Math.exp(-(t - i * 0.09) * 6) * 0.24 * hum(t, f)), 0)),
  miss, win
}
