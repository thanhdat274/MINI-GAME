import { getPlayer, post } from './site'
import { read, save } from './storage'

// Hoạt động cả khi chơi qua địa chỉ HTTP trong mạng LAN.
export function gameId() {
  return Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16).padStart(8, '0')).join('')
}

const queueKey = () => {
  const p = getPlayer()
  return JSON.stringify(['pending-results', p.type, p.name])
}
function pending(key) {
  try { return JSON.parse(read(key)) || [] } catch { return [] }
}
const sending = new Set()
export async function syncResults() {
  const key = queueKey()
  if (sending.has(key)) return
  sending.add(key)
  try {
    while (key === queueKey()) {
      const [item] = pending(key)
      if (!item) break
      try {
        await post('results/finish', item)
      } catch (err) {
        if (err.status !== 400) {
          setTimeout(syncResults, 15000)
          return
        }
      }
      save(key, JSON.stringify(pending(key).filter(r => r.game !== item.game)))
    }
  } finally { sending.delete(key) }
}

export function finishGame(src, res, game = gameId()) {
  const key = queueKey(), item = { src, game, res }
  const rows = pending(key)
  if (rows.some(r => r.game === game)) return
  save(key, JSON.stringify([...rows, item]))
  if (!pending(key).some(r => r.game === game)) {
    post('results/finish', item).catch(() => {})
    return
  }
  syncResults()
}
