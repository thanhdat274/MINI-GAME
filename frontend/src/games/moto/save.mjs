import { read, save } from '../../storage'
import { BIKES, MAX_UP, STAGES, UPGRADES, upgradeCost } from './rules.mjs'
const keyOf = p => JSON.stringify(['moto', p.type, p.name])
export const emptyGarage = () => ({ coins: 0, bike: 0, own: [0], up: {}, stars: [], best: {} })
export function loadGarage(player) {
  try {
    const g = { ...emptyGarage(), ...JSON.parse(read(keyOf(player))) }
    return Array.isArray(g.own) && Array.isArray(g.stars) && BIKES[g.bike] ? g : emptyGarage()
  } catch { return emptyGarage() }
}
export const saveGarage = (player, g) => save(keyOf(player), JSON.stringify(g))
export const levelsOf = (g, bike = g.bike) => g.up[bike] || UPGRADES.map(() => 0)
export const unlocked = (g, stage) => !stage || g.stars[stage - 1] > 0
export const nextStage = g => Math.max(0, Math.min(STAGES.length - 1, STAGES.findIndex((_, i) => !(g.stars[i] > 0)) < 0 ? STAGES.length - 1 : STAGES.findIndex((_, i) => !(g.stars[i] > 0))))
// Mua xe chưa có hoặc chọn xe đã có. Trả về null khi không đủ xu.
export function takeBike(g, bike) {
  if (g.own.includes(bike)) return { ...g, bike }
  if (g.coins < BIKES[bike].price) return null
  return { ...g, coins: g.coins - BIKES[bike].price, own: [...g.own, bike], bike }
}
export function upgrade(g, part) {
  const levels = levelsOf(g), cost = upgradeCost(levels[part])
  if (levels[part] >= MAX_UP || g.coins < cost) return null
  return { ...g, coins: g.coins - cost, up: { ...g.up, [g.bike]: levels.map((n, i) => n + (i === part)) } }
}
// Kỷ lục từng chế độ: điểm cao hơn thì thay.
export const better = (g, mode, value) => value > (g.best[mode] || 0)
