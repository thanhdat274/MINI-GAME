export async function accountRequest(action, credentials) {
  const response = await fetch('/api/' + action, action === 'me' ? {} : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials || {})
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.error || 'Không thể xử lý yêu cầu.')
  return data.name || null
}
