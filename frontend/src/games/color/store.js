import { read, save } from '../../storage'
import { validPhoto, validSave } from './rules.mjs'

const keyOf = (player, ...rest) => JSON.stringify(['color-v1', player.type, player.name, ...rest])
export function load(player, ...rest) {
  try { return JSON.parse(read(keyOf(player, ...rest))) } catch { return null }
}
export const store = (player, value, ...rest) => save(keyOf(player, ...rest), JSON.stringify(value))

export const loadPhoto = player => {
  const pic = load(player, 'photo')
  return validPhoto(pic) ? { ...pic, id: 'photo', name: 'Ảnh của bạn', level: 'photo' } : null
}
// Tranh thư giãn đang tô dở. Tranh đã xong hoặc chưa tô ô nào thì coi như không có.
export function loadSave(player, pic) {
  const saved = pic && load(player, 'save', pic.id)
  return validSave(saved, pic) && saved.board.includes('0') ? saved : null
}
export const clock = ms => Math.floor(ms / 60000) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0')
