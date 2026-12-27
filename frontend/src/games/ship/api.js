export async function shipRequest(action, body) {
  const response = await fetch('/api/ship/'+action, body ? {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body),
    signal:AbortSignal.timeout?.(8000)
  } : {})
  const data = await response.json()
  if (!response.ok) throw Object.assign(new Error(data.error || 'Máy chủ không xử lý được yêu cầu.'),{status:response.status})
  return data
}
