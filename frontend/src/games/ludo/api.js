export async function ludoRequest(action, body) {
  const response = await fetch('/api/ludo/' + action, body ? {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    signal: AbortSignal.timeout?.(8000)
  } : {})
  const data = await response.json()
  if (!response.ok) throw Object.assign(new Error(data.error || 'Máy chủ không xử lý được yêu cầu.'), { status: response.status })
  return data
}

export const errorText = err => (err.status ? err.message : 'Không kết nối được máy chủ. Hãy thử lại.')

export const inviteCode = () => (location.pathname+location.search).match(/^\/ca-ngua(?:-[23]d)?\?phong=(\d{6})$/)?.[1]

// The seat survives a reload of this tab
const seatKey = player => JSON.stringify(['ludo-room', player.type, player.name])
export function storedSeat(player) {
  try { return JSON.parse(sessionStorage.getItem(seatKey(player))) } catch { return null }
}
export function storeSeat(player, seat) {
  try {
    if (seat) sessionStorage.setItem(seatKey(player), JSON.stringify(seat))
    else sessionStorage.removeItem(seatKey(player))
  } catch { /* private browsing: the seat lasts until reload */ }
}
