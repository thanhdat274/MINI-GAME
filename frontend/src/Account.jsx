import React, { useEffect, useRef, useState } from 'react'
import { accountRequest } from './api'
import { guestName } from './storage'

export default function Account({ member, onChange, close }) {
  const dialog = useRef(null)
  const [register, setRegister] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { dialog.current.showModal() }, [])

  async function submit(event) {
    event.preventDefault()
    const credentials = member ? {} : Object.fromEntries(new FormData(event.currentTarget))
    setBusy(true)
    try {
      onChange(await accountRequest(member ? 'logout' : register ? 'register' : 'login', credentials))
      close()
    } catch (err) {
      setError(err instanceof SyntaxError || err instanceof TypeError ? 'Không kết nối được máy chủ.' : err.message)
      setBusy(false)
    }
  }

  return <dialog id="account" ref={dialog} aria-labelledby="title" onCancel={e => busy ? e.preventDefault() : close()}>
    <button id="close" disabled={busy} aria-label="Đóng" onClick={close}>×</button>
    <h2 id="title">{member || 'Tài khoản'}</h2>
    {member ? <button id="logout" disabled={busy} onClick={submit}>Đăng xuất</button> : <>
      <div className="row">
        {['Đăng nhập','Đăng ký'].map((label,i) =>
          <button key={label} id={i ? 'register' : 'login'} disabled={busy}
            className={register === Boolean(i) ? 'active' : ''}
            onClick={() => { setRegister(Boolean(i)); setError('') }}>{label}</button>)}
      </div>
      <form onSubmit={submit}>
        <label>Tên đăng nhập<input id="nickname" name="name" required minLength={3} maxLength={20} autoComplete="username" placeholder="3–20 ký tự"/></label>
        <label>Mật khẩu<input key={String(register)} id="password" name="password" required minLength={8} maxLength={128} type="password" autoComplete={register ? 'new-password' : 'current-password'} placeholder="Ít nhất 8 ký tự"/></label>
        <button id="submit" disabled={busy} className="primary">{register ? 'Đăng ký' : 'Đăng nhập'}</button>
      </form>
      <p>Bạn có thể chơi ngay mà không cần tài khoản.</p>
      <button id="guest" disabled={busy} onClick={close}>Chơi với tên {guestName}</button>
    </>}
    <p role="alert" id="error">{error}</p>
  </dialog>
}
