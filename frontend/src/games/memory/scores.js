export function clock(seconds) {
  return [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':')
}

export async function memoryRequest(path, body) {
  let response, data
  try {
    response = await fetch('/api/memory/' + path, {
      ...body && {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)},
      signal:AbortSignal.timeout?.(6000)
    })
    data = await response.json()
  } catch {
    throw new Error('Không kết nối được máy chủ.')
  }
  if (!response.ok) throw new Error(data.error || 'Không thể xử lý yêu cầu.')
  return data
}
