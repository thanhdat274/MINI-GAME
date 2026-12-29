// Rung và hiệu ứng lớn, móc vào tên âm thanh nên trò nào cũng dùng chung.
import { read, save } from './storage'
import { WIN_EFFECTS } from './progress.mjs'

export const canBuzz = 'vibrate' in navigator && matchMedia('(pointer:coarse)').matches
export const buzzOn = () => read('buzz') !== 'off'
let lastBuzz=-Infinity
export function buzz(pattern) {
  if (!canBuzz || document.hidden || !pattern || !buzzOn()) return
  const now=performance.now()
  if (now-lastBuzz<75 && !Array.isArray(pattern) && pattern<80) return
  lastBuzz=now
  try { navigator.vibrate(pattern) } catch {}
}
export function setBuzz(on) {
  save('buzz', on ? 'on' : 'off')
  if (on) buzz(40)
  else if (canBuzz) try { navigator.vibrate(0) } catch {}
  window.dispatchEvent(new Event('cv-buzz'))
}
export function winEffectOf(stars = Infinity) {
  const saved = read('win-effect')
  const found = WIN_EFFECTS.find(e => e.id === saved && stars >= e.stars)
  return found || WIN_EFFECTS[0]
}
export const setWinEffect = id => { if (WIN_EFFECTS.some(e => e.id === id)) save('win-effect', id) }
export function previewWinEffect(id) {
  const eff = WIN_EFFECTS.find(e => e.id === id) || WIN_EFFECTS[0]
  moment({ icon: eff.icon, text: eff.name, burst: eff.burst })
}
const buzzes = {
  X: 12, O: 12, move: 12, flip: 8, roll: 20, match: 25, matchTone: 18, miss: 35, home: 45, bonus: 45, hit: 40, shield: 30,
  kick: [40, 30, 90], sunk: [60, 40, 140], win: [50, 40, 50, 40, 160], victory: [50, 40, 50, 40, 160], loss: 200, draw: 80, check: [30, 40, 60]
}
const moments = {
  kick: { icon: '🐴', text: 'Đá ngựa!', burst: '💥' },
  sunk: { icon: '🚢', text: 'Chìm tàu!', burst: '💦' },
  win: { burst: '🎉' }, victory: { burst: '🎉' }
}
export const moment = detail => window.dispatchEvent(new CustomEvent('moment', { detail }))

export function feel(name, delay = 0, key = '') {
  const act = () => {
    if (document.hidden) return
    buzz(buzzes[name])
    // Cá ngựa phát tiếng thắng cả khi máy về nhất, nên trò đó tự gọi pháo giấy.
    if (moments[name] && !(key.startsWith('ludo') && name === 'win')) {
      const detail = (name === 'win' || name === 'victory') ? { burst: winEffectOf().burst } : moments[name]
      moment(detail)
    }
  }
  if (delay) setTimeout(act, delay * 1000)
  else act()
}
