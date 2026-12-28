import React, { useEffect, useState } from 'react'
import { errorText, post } from '../site'
import './lounge.css'

const colors = ['#ffda50', '#c9baff', '#79ddc5', '#ff9db0', '#9ad6f7', '#ffc79c']
const colorOf = code => colors[Number(code) % colors.length]
const told = { friend: 'Bạn bè', sent: 'Đã gửi lời mời' }

// Ô tìm người chơi và danh sách gợi ý. `stamp` đổi khi danh sách bạn đổi để tải lại.
export default function Suggest({ add, busy, stamp }) {
  const [text, setText] = useState('')
  const [people, setPeople] = useState(null)
  const [error, setError] = useState('')
  const find = text.trim().replace(/^@/, ''), searching = find.length > 1
  useEffect(() => {
    let active = true
    const timer = setTimeout(() => post(searching ? 'lounge/search' : 'lounge/suggest', { text: find })
      .then(data => { if (active) { setPeople(data.people); setError('') } }, err => { if (active) setError(errorText(err)) }), searching ? 300 : 0)
    return () => { active = false; clearTimeout(timer) }
  }, [searching ? find : '', stamp])
  return <section className="suggest" aria-labelledby="suggest-title">
    <h2 id="suggest-title">Kết bạn</h2>
    <input type="search" value={text} maxLength={21} aria-label="Tìm người chơi" placeholder="Tên người chơi hoặc mã 6 số" onChange={e => setText(e.target.value)}/>
    <h3>{searching ? 'Kết quả tìm' : 'Gợi ý kết bạn'}</h3>
    {error && <p role="alert">{error}</p>}
    {!people && !error && <p>Đang tải…</p>}
    {people?.length === 0 && <p>{searching ? 'Không tìm thấy ai. Thử tên khác hoặc nhập mã bạn bè 6 số.' : 'Chưa có gợi ý. Chơi vài ván online, người bạn gặp sẽ hiện ở đây.'}</p>}
    <ul>{people?.map(p => <li key={p.code}>
      <span className="suggest-face" style={{ background: colorOf(p.code) }} aria-hidden="true">{[...p.name][0].toUpperCase()}{p.online && <i/>}</span>
      <div><strong><a href={'#/ho-so/' + p.code}>{p.name}</a></strong><small>{p.reason || (p.guest ? 'Khách' : 'Tài khoản')}{p.online && p.reason !== 'Đang online' && ' · Đang online'}</small></div>
      {told[p.status] ? <span className="lounge-note">{told[p.status]}</span>
        : <button className="primary" disabled={busy} aria-label={(p.status === 'asked' ? 'Đồng ý kết bạn với ' : 'Kết bạn với ') + p.name} onClick={() => add(p.code)}>{p.status === 'asked' ? 'Đồng ý' : 'Kết bạn'}</button>}
    </li>)}</ul>
  </section>
}
