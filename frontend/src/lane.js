// Đường riêng cho /api. Chrome và Edge đôi khi bị treo cả kết nối HTTP/2 tới Vercel khoảng 17 giây: mọi yêu cầu
// dùng chung kết nối với trang đều đứng. Yêu cầu không kèm cookie (credentials: 'omit') đi bằng kết nối khác và không bị,
// nên trang xin một thẻ khách ở /api/me rồi gửi thẻ thay cho cookie.
const KEY = 'cvPass'

export function openLane(real, store) {
  let pass = '', asking = null
  try { pass = store.getItem(KEY) || '' } catch { /* Trình duyệt chặn lưu trữ thì xin thẻ mới mỗi lần mở trang. */ }
  const keep = next => {
    pass = next
    try { next ? store.setItem(KEY, next) : store.removeItem(KEY) } catch { /* Vẫn còn thẻ trong bộ nhớ. */ }
  }
  const take = res => {
    const next = res.headers.get('x-pass')
    if (next && next !== 'stale') keep(next)
    return res
  }
  // Xin thẻ bằng cookie. Nhiều nơi cùng cần thì chỉ hỏi một lần.
  const ask = init => {
    const call = real('/api/me', { signal: AbortSignal.timeout?.(8000), ...init }).then(take)
    const done = call.then(() => {}, () => {})
    asking = done
    done.then(() => { if (asking === done) asking = null })
    return call
  }
  async function send(url, init) {
    const used = pass
    const headers = new Headers(init.headers)
    headers.set('X-Pass', used)
    const res = take(await real(url, { ...init, headers, credentials: 'omit' }))
    if (res.status !== 401 || res.headers.get('x-pass') !== 'stale') return res
    // Máy chủ từ chối trước khi xử lý nên gửi lại không bị làm hai lần.
    if (pass === used) keep('')
    if (url === '/api/me') return ask(init)
    if (!pass) await (asking || ask().catch(() => {}))
    return pass ? real(url, { ...init, headers: (headers.set('X-Pass', pass), headers), credentials: 'omit' }) : real(url, init)
  }
  return (input, init = {}) => {
    if (typeof input !== 'string' || !input.startsWith('/api/')) return real(input, init)
    if (pass) return send(input, init)
    if (input === '/api/me') return ask(init)
    // Lúc mới mở trang thì đợi thẻ một chút. Yêu cầu gửi khi đóng trang thì phải đi ngay.
    if (!asking || init.keepalive) return real(input, init)
    return Promise.race([asking, new Promise(done => setTimeout(done, 1500))]).then(() => pass ? send(input, init) : real(input, init))
  }
}

if (typeof window !== 'undefined' && window.fetch) {
  let store
  try { store = window.sessionStorage } catch { /* Không cho dùng bộ nhớ của trang. */ }
  window.fetch = openLane(window.fetch.bind(window), store)
}
