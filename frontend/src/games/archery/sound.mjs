// Tiếng cung tự tạo (WAV 8 bit) nên không cần thêm tệp âm thanh.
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

export const files = {
  loose: wave(0.35, t => Math.exp(-t * 14) * (0.6 * hum(t, 150 - t * 120) + 0.25 * hum(t, 310)) + Math.exp(-t * 30) * noise() * 0.5),
  thud: wave(0.22, t => Math.exp(-t * 26) * (0.8 * hum(t, 95) + 0.35 * noise())),
  click: wave(0.04, t => Math.exp(-t * 160) * noise() * 0.7),
  ten: wave(0.5, t => Math.exp(-t * 7) * (0.35 * hum(t, 880) + 0.3 * hum(t, 1320))),
  miss, win
}
