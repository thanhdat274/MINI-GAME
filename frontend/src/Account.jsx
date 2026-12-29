import {quality,setQuality} from './quality'
import {volumeOf,setVolume,motionSetting,setReduced} from './feedback.mjs'
import {canBuzz,buzzOn,setBuzz} from './feel'
import React, { useEffect, useRef, useState } from 'react'
import { accountRequest, googleInfo, googleLink, googleLogin, googleUnlink } from './api'
import GoogleButton from './GoogleButton'
import { guestName } from './storage'

export default function Account({ member, nick, onChange, close }) {
  const dialog = useRef(null)
  const [volume,showVolume]=useState(volumeOf)
  const [register, setRegister] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [google, setGoogle] = useState(null) // Tài khoản Google mới, đang chờ chọn tên.
  const [info, setInfo] = useState(null)
  useEffect(() => { dialog.current.showModal() }, [])
  useEffect(() => {
    let live = true
    googleInfo().then(data => live && setInfo(data)).catch(() => {})
    return () => { live = false }
  }, [])

  function submit(event) {
    event.preventDefault()
    const credentials = member ? {} : Object.fromEntries(new FormData(event.currentTarget))
    run(() => accountRequest(member ? 'logout' : register ? 'register' : 'login', credentials))
  }

  const enterGoogle = (credential, name) => run(async () => {
    const result = await googleLogin(credential, name)
    if (result.name) return result.name
    setGoogle({ credential, suggest: result.suggest })
  })

  const linkGoogle = credential => run(async () => setInfo(await googleLink(credential, member)))
  function unlinkGoogle() {
    if (confirm('Hủy liên kết Google? Lần sau bạn phải đăng nhập bằng mật khẩu.')) run(async () => setInfo(await googleUnlink(member)))
  }

  function submitName(event) {
    event.preventDefault()
    enterGoogle(google.credential, new FormData(event.currentTarget).get('name'))
  }

  // action trả tên người chơi, null khi đã đăng xuất, undefined khi còn bước tiếp theo.
  async function run(action) {
    setBusy(true)
    setError('')
    try {
      const name = await action()
      if (name === undefined) return setBusy(false)
      onChange(name)
      close()
    } catch (err) {
      setError(err instanceof SyntaxError || err instanceof TypeError ? 'Không kết nối được máy chủ.' : err.message)
      setBusy(false)
    }
  }

  return <dialog id="account" ref={dialog} aria-labelledby="title" onCancel={e => busy ? e.preventDefault() : close()}>
    <button id="close" disabled={busy} aria-label="Đóng" onClick={close}>×</button>
    <h2 id="title">{member ? nick : 'Tài khoản'}</h2>
    <label className="quality-setting">Đồ họa
      <select defaultValue={quality()} onChange={e=>setQuality(e.target.value)}>
        <option value="auto">Tự động</option><option value="light">Tiết kiệm</option><option value="full">Đầy đủ</option>
      </select>
    </label>
    <div className="feedback-settings">
      <label>Âm lượng chung <span>{volume}%</span>
        <input type="range" aria-label="Âm lượng chung" min="0" max="100" value={volume}
          onChange={e=>{setVolume(e.target.valueAsNumber);showVolume(volumeOf())}}/>
      </label>
      <label><input type="checkbox" defaultChecked={motionSetting()} onChange={e=>setReduced(e.target.checked)}/> Giảm chuyển động</label>
      {canBuzz && <label><input type="checkbox" defaultChecked={buzzOn()} onChange={e=>setBuzz(e.target.checked)}/> Rung khi chơi</label>}
      <small>Áp dụng cho mọi trò trên thiết bị này. Mở lại trò để cập nhật đầy đủ đồ họa và chuyển động.</small>
    </div>
    {member ? <>
      {nick !== member && <p>Tên đăng nhập: <b>{member}</b></p>}
      <a className="account-profile" href="/ho-so" onClick={close}>Trang cá nhân</a>
      {info?.linked ? <>
        <p role="status">✓ Đã liên kết Google. {info.password ? 'Bạn đăng nhập được bằng Google hoặc mật khẩu.' : 'Tài khoản này chỉ đăng nhập bằng Google.'}</p>
        {info.password && <button className="google-unlink" disabled={busy} onClick={unlinkGoogle}>Hủy liên kết Google</button>}
      </> : info?.clientId && window.isSecureContext && <>
        <p>Liên kết Google để lần sau vào nhanh hơn, vẫn giữ tên và thành tích của bạn.</p>
        <GoogleButton clientId={info.clientId} onCredential={linkGoogle} onError={setError}/>
      </>}
      {info?.password!==false&&<details><summary>Đổi mật khẩu</summary>
        <form onSubmit={e=>{e.preventDefault();const fields=Object.fromEntries(new FormData(e.currentTarget));run(()=>accountRequest('password',fields))}}>
          <label>Mật khẩu hiện tại<input type="password" name="current" autoComplete="current-password" required/></label>
          <label>Mật khẩu mới<input type="password" name="next" autoComplete="new-password" minLength={10} maxLength={128} required/></label>
          <p>Đổi mật khẩu sẽ đăng xuất các thiết bị khác.</p>
          <button disabled={busy}>Lưu mật khẩu</button>
        </form>
      </details>}
      <button disabled={busy} onClick={()=>{if(confirm('Đăng xuất tất cả thiết bị, kể cả thiết bị này?'))run(()=>accountRequest('logoutall'))}}>Đăng xuất mọi thiết bị</button>
      <button id="logout" disabled={busy} onClick={submit}>Đăng xuất</button>
    </> : google ? <form onSubmit={submitName}>
      <p>Chọn tên hiển thị trong game. Người chơi khác sẽ thấy tên này. Bạn đổi được sau trong Trang cá nhân.</p>
      <label>Tên người chơi<input name="name" required minLength={3} maxLength={20} autoComplete="nickname" autoFocus defaultValue={google.suggest} placeholder="3–20 ký tự"/></label>
      <button disabled={busy} className="primary">Vào chơi</button>
      <button type="button" className="google-back" disabled={busy} onClick={() => { setGoogle(null); setError('') }}>Quay lại</button>
    </form> : <>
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
      <GoogleButton clientId={info?.clientId} onCredential={enterGoogle} onError={setError}/>
      {import.meta.env.DEV && info && !info.clientId && <p>Nút Google đang ẩn vì <code>GOOGLE_CLIENT_ID</code> trong <code>.env</code> còn trống. Xem mục Đăng nhập bằng Google trong README.</p>}
      <p>Bạn có thể chơi ngay mà không cần tài khoản.</p>
      <button id="guest" disabled={busy} onClick={close}>Chơi với tên {guestName}</button>
    </>}
    <p role="alert" id="error">{error}</p>
  </dialog>
}
