// Rung và hiệu ứng lớn, móc vào tên âm thanh nên trò nào cũng dùng chung.
import { read, save } from './storage'

export const canBuzz = 'vibrate' in navigator && matchMedia('(pointer:coarse)').matches
export const buzzOn = () => read('buzz') !== 'off'
export function setBuzz(on) {
  save('buzz', on ? 'on' : 'off')
  if (on) navigator.vibrate(40)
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
    if (canBuzz && buzzOn() && buzzes[name]) navigator.vibrate(buzzes[name])
    // Cá ngựa phát tiếng thắng cả khi máy về nhất, nên trò đó tự gọi pháo giấy.
    if (moments[name] && !(key.startsWith('ludo') && name === 'win')) moment(moments[name])
  }
  if (delay) setTimeout(act, delay * 1000)
  else act()
}
