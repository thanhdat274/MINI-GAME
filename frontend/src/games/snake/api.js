const DEFAULT_TIMEOUT_MS = 8000

async function post(action, payload = {}, { timeout = DEFAULT_TIMEOUT_MS, keepalive = false } = {}) {
  const init = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    keepalive
  }
  if (!keepalive && AbortSignal.timeout) {
    init.signal = AbortSignal.timeout(timeout)
  }
  const res = await fetch('/api/snake/' + action, init)
  let data = {}
  try {
    data = await res.json()
  } catch {
    data = {}
  }
  if (res.status === 404 && !data.error) {
    throw Object.assign(new Error('Máy chủ chưa bật API Rắn săn mồi.'), { status: 503 })
  }
  if (!res.ok) {
    throw Object.assign(new Error(data.error || 'Không thể xử lý yêu cầu.'), { status: res.status, data })
  }
  return data
}

export function createRoom(options) {
  return post('create', options)
}

export function joinRoom(options) {
  return post('join', options)
}

export function quickMatch(options) {
  return post('quick', options)
}

export function syncRoom(payload) {
  return post('sync', payload, { timeout: 5000 })
}

export function startRoom(payload) {
  return post('start', payload)
}

export function switchTeam(payload) {
  return post('team', payload)
}

export function changeMap(payload) {
  return post('map', payload)
}

export function respawnInRoom(payload) {
  return post('respawn', payload)
}

export function leaveRoom(payload) {
  return post('leave', payload, { keepalive: true })
}

export function finishMatch(payload) {
  return post('finish', payload, { keepalive: true })
}

export async function fetchRanking(mode = 'endless', signal) {
  const res = await fetch('/api/snake/ranking/' + encodeURIComponent(mode), { signal })
  let data = {}
  try {
    data = await res.json()
  } catch {
    data = {}
  }
  if (!res.ok) {
    throw Object.assign(new Error(data.error || 'Không tải được bảng xếp hạng.'), { status: res.status })
  }
  return data
}
