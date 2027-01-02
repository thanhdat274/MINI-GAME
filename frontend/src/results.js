import { getPlayer, post } from './site.js'
import { read, save } from './storage.js'

// Hoạt động cả khi chơi qua địa chỉ HTTP trong mạng LAN.
export function gameId() {
  return Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16).padStart(8, '0')).join('')
}

const queueKey = () => {
  const p = getPlayer()
  return JSON.stringify(['pending-results', p.type, p.name])
}
function pending(key) {
  try {
    const rows = JSON.parse(read(key))
    return Array.isArray(rows) ? rows.filter(row => row && typeof row.src === 'string' && row.game != null) : []
  } catch { return [] }
}
const sending = new Set()
let retry
export async function syncResults() {
  const key = queueKey()
  if (sending.has(key)) return
  clearTimeout(retry)
  sending.add(key)
  try {
    while (key === queueKey()) {
      const [item] = pending(key)
      if (!item) break
      try {
        await post('results/finish', item)
      } catch (err) {
        if (err.status !== 400) {
          if (key===queueKey()) retry=setTimeout(syncResults, 15000)
          return
        }
      }
      save(key, JSON.stringify(pending(key).filter(r => r.game !== item.game || r.src !== item.src)))
      if (pending(key).some(r=>r.game===item.game && r.src===item.src)) return
    }
  } finally { sending.delete(key) }
}

export function finishGame(src, res, game = gameId()) {
  const key = queueKey(), item = { src, game, res }
  const rows = pending(key)
  if (rows.some(r => r.game === game && r.src === src)) return
  save(key, JSON.stringify([...rows, item]))
  if (!pending(key).some(r => r.game === game && r.src === src)) {
    post('results/finish', item).catch(() => {})
    return
  }
  syncResults()
}
