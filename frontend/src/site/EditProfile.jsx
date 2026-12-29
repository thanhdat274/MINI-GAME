import React, { useEffect, useState } from 'react'
import { askUser } from '../ask'
import { errorText, post } from '../site'
import { makeName, read, save } from '../storage'
import { COLORS, FACES, FRAMES, SLOTS, parseAvatar, validPixels, writeAvatar } from './avatars.mjs'
import { Avatar, Pixels } from './Avatar'
import DrawAvatar from './DrawAvatar'

const BIO = 120
// Tranh đã lưu nằm trên trình duyệt này, mỗi ô là 256 ký tự màu hoặc rỗng.
function readSlots() {
  let list = []
  try { list = JSON.parse(read('cvAvatars')) } catch {}
  return Array.from({ length: SLOTS }, (_, i) => validPixels(list?.[i]) ? list[i] : '')
}

export default function EditProfile({ data, onSaved, close }) {
  const [avatar, setAvatar] = useState(() => parseAvatar(data.avatar, data.code))
  const [name, setName] = useState(data.name)
  const [bio, setBio] = useState(data.bio)
  const [slots, setSlots] = useState(readSlots)
  const [drawing, setDrawing] = useState(null) // Ô sẽ lưu tranh, -1 là chưa chọn ô.
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const value = writeAvatar(avatar)
  const change = next => setAvatar(old => ({ ...old, ...next }))
  useEffect(() => { scrollTo(0, 0) }, [])

  function keep(next) {
    setSlots(next)
    save('cvAvatars', JSON.stringify(next))
  }
  function drawn(pixels) {
    const known = slots.includes(pixels), at = drawing >= 0 ? drawing : slots.indexOf('')
    if (!known && at >= 0) keep(slots.map((old, i) => i === at ? pixels : old))
    setNote(known || at >= 0 ? '' : 'Đã đủ 3 ô nên tranh này chưa được cất. Xóa bớt một ô nếu muốn giữ thêm.')
    change({ pixels })
    setDrawing(null)
  }
  async function drop(i) {
    if (!await askUser(`Xóa tranh ở ô ${i + 1}?`)) return
    keep(slots.map((old, at) => at === i ? '' : old))
    setNote('')
  }
  async function leave() {
    const same = value === writeAvatar(parseAvatar(data.avatar, data.code)) && name === data.name && bio === data.bio
    if (same || await askUser('Bỏ các thay đổi chưa lưu?')) close()
  }
  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      onSaved(await post('profile/save', { newName: name, bio, avatar: value }))
      close()
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }

  return <main className="site pf">
    <h1 className="pf-edit-title">Chỉnh sửa hồ sơ</h1>
    <form className="pf-edit" onSubmit={submit}>
      <div>
        <section className="site-card">
          <h2>Avatar</h2>
          <div className="pf-now">
            <Avatar value={value}/>
            <button type="button" className="pf-draw-open" onClick={() => setDrawing(-1)}>{avatar.pixels ? '✏️ Vẽ tiếp' : '✏️ Vẽ avatar'}</button>
          </div>
          <div className="pf-saved">
            <h3>Avatar đã lưu</h3>
            <p>Lưu trên trình duyệt này. Bấm vào tranh để dùng.</p>
            <ul>{slots.map((pixels, i) => <li key={i}>
              {pixels ? <>
                <button type="button" className="pf-slot full" aria-label={`Dùng tranh ở ô ${i + 1}`} aria-pressed={avatar.pixels === pixels} onClick={() => change({ pixels })}><Pixels value={pixels}/></button>
                <button type="button" className="pf-drop" aria-label={`Xóa tranh ở ô ${i + 1}`} onClick={() => drop(i)}>×</button>
              </> : <button type="button" className="pf-slot" aria-label={`Vẽ vào ô ${i + 1}`} onClick={() => setDrawing(i)}>+</button>}
              <small>Ô {i + 1}</small>
            </li>)}</ul>
            {note && <p role="status">{note}</p>}
          </div>
          <details className="pf-ready">
            <summary>Hoặc chọn hình có sẵn</summary>
            <fieldset><legend>Hình</legend><div className="pf-pick">{FACES.map((icon, i) =>
              <button type="button" key={icon} aria-label={'Hình ' + (i + 1)} aria-pressed={!avatar.pixels && avatar.face === i} onClick={() => change({ face: i, pixels: '' })}>{icon}</button>)}</div></fieldset>
            <fieldset><legend>Màu nền</legend><div className="pf-pick">{COLORS.map((hex, i) =>
              <button type="button" key={hex} aria-label={'Màu ' + (i + 1)} aria-pressed={!avatar.pixels && avatar.color === i} style={{ background: hex }} onClick={() => change({ color: i, pixels: '' })}/>)}</div></fieldset>
          </details>
        </section>
        <section className="site-card">
          <h2>Khung <small>Bạn có ⭐ {data.stars} sao</small></h2>
          <div className="pf-frames">{FRAMES.map(f => {
            const locked = data.stars < f.stars
            return <button type="button" key={f.id} disabled={locked} aria-pressed={avatar.frame === f.id} onClick={() => change({ frame: f.id })}>
              <span>{locked ? '🔒' : f.icon}</span><b>{f.name}</b><small>{f.stars ? (locked ? `Cần ${f.stars}⭐` : `${f.stars}⭐`) : 'Mặc định'}</small>
            </button>
          })}</div>
        </section>
        <section className="site-card">
          <h2>Thông tin</h2>
          <label htmlFor="pf-new-name">Tên hiển thị</label>
          <div className="pf-name-row"><input id="pf-new-name" name="newName" required minLength={3} maxLength={20} autoComplete="nickname" value={name} onChange={e => setName(e.target.value)}/>
            <button type="button" onClick={() => setName(makeName())}>🎲 Tên ngẫu nhiên</button></div>
          <p>Đổi tên không làm mất điểm và thành tích.</p>
          <label>Tiểu sử<textarea name="bio" rows={3} maxLength={BIO} value={bio} placeholder="Giới thiệu đôi chút về bạn" onChange={e => setBio(e.target.value.replace(/\n/g, ' '))}/></label>
          <p className="pf-count">{bio.length}/{BIO}</p>
        </section>
      </div>
      <aside className="pf-seen" aria-label="Người khác thấy bạn thế này">
        <h2>Người khác thấy bạn thế này</h2>
        <div className="pf-seen-card">
          <div className="pf-seen-banner"/>
          <Avatar value={value}/>
          <strong>{name.trim() || 'Chưa có tên'}</strong>
          {data.wearing && <span className="profile-charm" data-item={data.wearing.id}>{data.wearing.icon} {data.wearing.name}</span>}
          {bio.trim() && <p>{bio.trim()}</p>}
        </div>
      </aside>
      <div className="pf-save">
        {error && <p role="alert">{error}</p>}
        <div className="row"><button type="button" disabled={busy} onClick={leave}>Hủy</button><button className="primary" disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu'}</button></div>
      </div>
    </form>
    {drawing !== null && <DrawAvatar start={drawing < 0 ? avatar.pixels : ''} onDone={drawn} close={() => setDrawing(null)}/>}
  </main>
}
