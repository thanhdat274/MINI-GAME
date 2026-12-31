import { points } from './rules.mjs'

// Thứ hạng khi tàn ván. Bàn hai người ghi tỉ số, bàn đông người xếp từ cao xuống thấp.
export const ordered = game => [...game.taken.keys()].sort((a, b) => points(game.taken[b]) - points(game.taken[a]))
export const standing = (game, names) => game.taken.length === 2
  ? `${names[0]} ${points(game.taken[0])} – ${points(game.taken[1])} ${names[1]}`
  : ordered(game).map(i => `${names[i]} ${points(game.taken[i])}`).join(' · ')
