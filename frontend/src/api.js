async function request(action, credentials) {
  const response = await fetch('/api/' + action, !credentials ? { signal: AbortSignal.timeout?.(8000) } : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials)
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.error || 'Không thể xử lý yêu cầu.')
  return data
}
export const accountRequest = async (action, credentials = {}) =>
  (await request(action, action === 'me' ? null : credentials)).name || null
// { name, nick, avatar }. nick chỉ có khi tên hiển thị khác tên đăng nhập.
export const accountInfo = () => request('me')
// { clientId }, thêm { linked, password } khi đã đăng nhập.
export const googleInfo = () => request('google')
export const googleLink = (credential, name) => request('google/link', { credential, name })
export const googleUnlink = name => request('google/unlink', { name })
// Trả { name } khi đã đăng nhập, hoặc { needName, suggest } khi tài khoản Google này chưa có tên trong game.
export const googleLogin = (credential, name) => request('google', { credential, name })
