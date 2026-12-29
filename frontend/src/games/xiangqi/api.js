export async function xiangqiRequest(action, body = {}) {
  const res = await fetch('/api/xiangqi/' + action, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    signal: AbortSignal.timeout?.(8000)
  })
  const data = await res.json()
  if (res.status === 404 && !data.error) throw Object.assign(new Error('Máy chủ chưa có phòng Cờ tướng. Hãy khởi động lại máy chủ.'), { status: 503 })
  if (!res.ok) throw Object.assign(new Error(data.error || 'Không thể vào phòng.'), { status: res.status })
  return data
}
