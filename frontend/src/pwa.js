// Đăng ký service worker, theo dõi bản mới và sự kiện cài ứng dụng.
import { useSyncExternalStore } from 'react'

let state = { prompt: null, fresh: false, offline: !navigator.onLine }
const listeners = new Set()
function set(next) {
  state = { ...state, ...next }
  listeners.forEach(call => call())
}
const subscribe = call => { listeners.add(call); return () => listeners.delete(call) }
// navigator.onLine vẫn là true khi có Wi-Fi mà không ra được Internet, nên main.jsx báo thêm khi không gọi được máy chủ.
export const setOffline = offline => {
  const retry=state.offline&&!offline&&state.library==='partial'
  set({offline})
  if(retry&&!navigator.connection?.saveData)navigator.serviceWorker?.controller?.postMessage('fill')
}
export const isOffline = () => state.offline
// Có bản mới thì chuyển trang bằng cách tải hẳn trang, người chơi nhận bản mới mà không phải bấm gì.
export const hasUpdate = () => state.fresh && !state.offline
export const usePwa = () => useSyncExternalStore(subscribe, () => state)

export const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
// iPad mới tự nhận là máy Mac nên phải xem thêm màn hình cảm ứng.
export const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1

export async function install() {
  const { prompt } = state
  set({ prompt: null })
  await prompt?.prompt()
}

window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); set({ prompt: event }) })
window.addEventListener('appinstalled', () => set({ prompt: null }))
window.addEventListener('online', () => set({ offline: false }))
window.addEventListener('offline', () => set({ offline: true }))

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const worker = navigator.serviceWorker
  // Vite có thể đặt mã PWA vào gói dùng chung. So sánh đúng tệp khởi động của trang.
  const entry = new URL(document.querySelector('script[type="module"][src^="/assets/"]')?.src || import.meta.url).pathname
  worker.addEventListener('message', ({ data }) => {
    if(data?.type==='library') set({library:data.status})
    if (data?.type !== 'version') return
    if (!data.files.includes(entry)) set({ fresh: true })
    fill()
  })
  const fill = () => {
    if (navigator.connection?.saveData) return
    setTimeout(() => worker.controller?.postMessage('fill'), 4000)
  }
  window.addEventListener('online',fill)
  worker.register('/sw.js', { updateViaCache: 'none' }).then(reg => {
    if (worker.controller) fill()
    let checked = Date.now()
    const check = () => {
      if (document.hidden || Date.now() - checked < 5 * 60e3) return
      checked = Date.now()
      reg.update().catch(() => {})
    }
    document.addEventListener('visibilitychange', check)
    setInterval(check, 60e3)
  }).catch(() => {})
}
