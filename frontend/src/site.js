// Lời gọi máy chủ cho phần chung của trang. Người chơi hiện tại do main.jsx đặt.
let player = null
export const setPlayer = next => { player = next }
export const getPlayer = () => player

export async function post(path, body, options) {
  const res = await fetch('/api/' + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...player, ...body }),
    signal: AbortSignal.timeout?.(8000), ...options
  })
  const data = await res.json()
  if (!res.ok) throw Object.assign(new Error(data.error || 'Máy chủ không xử lý được yêu cầu.'), { status: res.status })
  return data
}
export const errorText = err => err.status ? err.message : 'Không kết nối được máy chủ. Hãy thử lại.'
