import {fault} from './monitor'
import React, { useEffect, useState } from 'react'
import { hasUpdate, install, installed, isIos, usePwa } from './pwa'
import { reloadWhen } from './navigation.js'
import { read, save } from './storage'

export default function Install() {
  const { prompt, offline, library } = usePwa()
  const [closed, setClosed] = useState(() => read('cvInstall') === 'off')
  const close = () => { save('cvInstall', 'off'); setClosed(true) }
  const guide = isIos() && !installed()
  return <>
    {navigator.serviceWorker?.controller&&<div className="pwa-library">
      {library==='ready'?<span>✓ Đã tải kho trò chơi trên máy</span>:library==='loading'?<span>Đang tải tài nguyên ngoại tuyến…</span>:
      !offline&&<button onClick={()=>navigator.serviceWorker.controller.postMessage('fill')}>{library==='partial'?'Tải tiếp':'Tải trò chơi ngoại tuyến'}</button>}
    </div>}
    {offline && <p className="pwa-note" role="status">📴 Đang ngoại tuyến. Vẫn chơi được một mình, đấu máy và cùng máy với các trò đã tải.</p>}
    {!offline && !closed && (prompt || guide) && <div className="pwa-note">
      <p>{prompt ? '📲 Cài Chơi Vui để mở nhanh và chơi cả khi mất mạng.'
        : <>📲 Cài lên màn hình chính: bấm nút <b>Chia sẻ</b> của trình duyệt, rồi chọn <b>Thêm vào MH chính</b>.</>}</p>
      {prompt && <button className="primary" onClick={install}>Cài Chơi Vui</button>}
      <button onClick={close}>{prompt ? 'Để sau' : 'Đã hiểu'}</button>
    </div>}
  </>
}

reloadWhen(hasUpdate)

// Chỉ tự tải lại ở kho game, khi không mở hộp thoại hay gõ dở. Mỗi 5 phút tối đa một lần để không lặp mãi nếu bản mới lỗi.
function renew() {
  const field = document.activeElement?.matches('input,textarea,select,[contenteditable]')
  const typed = [...document.querySelectorAll('input:not([type=checkbox],[type=radio],[type=range]),textarea')].some(box => box.value)
  if (!hasUpdate() || !/^\/(the-loai\/|$)/.test(location.pathname) || field || typed || document.querySelector('dialog[open],[role=dialog]')) return
  try {
    if (Date.now() - sessionStorage.cvRenew < 5 * 60e3) return
    sessionStorage.cvRenew = Date.now()
  } catch { return }
  location.reload()
}

// Chỉ đặt ngoài ván chơi, vì tải lại sẽ làm mất ván đang dở.
export function Update() {
  const { fresh } = usePwa()
  const [closed, setClosed] = useState(false)
  useEffect(() => {
    if (!fresh || closed) return
    // Tab đang ẩn thì tải lại ngay, đang xem thì đợi người chơi ngừng tay vài giây.
    let timer
    const wait = () => { clearTimeout(timer); timer = setTimeout(renew, document.hidden ? 0 : 4000) }
    const signs = ['pointerdown', 'pointermove', 'keydown', 'scroll', 'visibilitychange']
    signs.forEach(sign => document.addEventListener(sign, wait, { passive: true, capture: true }))
    wait()
    return () => { clearTimeout(timer); signs.forEach(sign => document.removeEventListener(sign, wait, { capture: true })) }
  }, [fresh, closed])
  if (!fresh || closed) return null
  return <div className="pwa-note pwa-update" role="status">
    <p>✨ Chơi Vui có bản mới.</p>
    <button className="primary" onClick={() => location.reload()}>Tải lại</button>
    <button onClick={() => setClosed(true)}>Để sau</button>
  </div>
}

// Mất mạng khi chưa tải xong một trò thì báo rõ, không để trang trắng.
export class LoadGuard extends React.Component {
  state = { error: null }
  componentDidCatch(){fault('render')}
  static getDerivedStateFromError(error) { return { error } }
  componentDidUpdate(old) { if (this.state.error && old.at !== this.props.at) this.setState({ error: null }) }
  render() {
    const { error } = this.state
    if (!error) return this.props.children
    if (!/import|module|preload|chunk|fetch/i.test(error.message)) throw error
    return <main className="pwa-failed" role="alert">
      <p>Chưa tải được trang này. Hãy kiểm tra mạng rồi thử lại.</p>
      <button className="primary" onClick={() => location.reload()}>Thử lại</button>
    </main>
  }
}
