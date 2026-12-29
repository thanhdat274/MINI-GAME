import React, { useEffect, useState } from 'react'
import { askUser } from '../ask'
import { GAMES } from '../progress.mjs'
import { ROOM_GAMES, enterRoom, openRoom } from '../rooms'
import { errorText, post } from '../site'
import Suggest from '../lounge/Suggest'

const placeText = place => GAMES[place] ? 'Đang chơi ' + GAMES[place].name : place === 'dem-hoi' ? 'Đang ở Đêm hội' : 'Đang online'

export default function Friends() {
  const [data, setData] = useState(null)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [asking, setAsking] = useState('')
  useEffect(() => {
    let active = true, timer
    const load = () => post('hub/friends').then(next => { if (active) { setData(next); setError('') } }, err => { if (active) setError(errorText(err)) })
      .finally(() => { if (active) timer = setTimeout(load, 15000) })
    load()
    return () => { active = false; clearTimeout(timer) }
  }, [])
  async function run(task) {
    setBusy(true)
    setError('')
    setNotice('')
    try { await task() } catch (err) { setError(errorText(err)) } finally { setBusy(false) }
  }
  const act = (action, code) => run(async () => {
    const next = await post('hub/' + action, { friend: code })
    setData(next)
    setNotice(next.notice || '')
  })
  const invite = (person, game) => run(async () => {
    const room = await openRoom(game)
    if (!room) return
    await post('hub/invite', { friend: person.code, game, room })
    await enterRoom(game, room)
  })
  const friends = data?.friends.filter(f => f.ok) || [], waiting = data?.friends.filter(f => !f.ok) || []
  return <main className="site">
    <h1>Bạn bè</h1>
    <label className="friend-toggle"><input type="checkbox" defaultChecked={localStorage.getItem('friend-alerts')!=='off'}
      onChange={e=>{localStorage.setItem('friend-alerts',e.target.checked?'on':'off');window.dispatchEvent(new Event('friend-alerts'))}}/> Báo trong game khi bạn bè online</label>
    <div className="site-grid">
      <section className="site-card">
        <h2>Mã của bạn</h2>
        <strong className="site-code">{data?.code || '······'}</strong>
        <p>Đọc mã này cho bạn bè để họ kết bạn với bạn.</p>
      </section>
    </div>
    {notice && <p role="status">{notice}</p>}
    {error && <p role="alert">{error}</p>}
    {waiting.length > 0 && <><h2>Đang chờ</h2><ul className="site-people">{waiting.map(f => <li key={f.code}>
      <div><b><a href={'/ho-so/' + f.code}>{f.name}</a></b><small>{f.sent ? 'Chờ đồng ý' : 'Muốn kết bạn với bạn'}</small></div>
      {!f.sent && <button className="primary" disabled={busy} onClick={() => act('accept', f.code)}>Đồng ý</button>}
      <button disabled={busy} onClick={() => act('remove', f.code)}>{f.sent ? 'Thu hồi' : 'Từ chối'}</button>
    </li>)}</ul></>}
    <h2>Danh sách bạn</h2>
    {!data && !error && <p role="status">Đang tải…</p>}
    {data && !friends.length && <p>Chưa có ai. Hãy trao đổi mã với một người bạn.</p>}
    <ul className="site-people">{friends.map(f => <li key={f.code}>
      <span className={'site-dot' + (f.online ? ' on' : '')} aria-hidden="true"/>
      <div><b><a href={'/ho-so/' + f.code}>{f.name}</a></b><small>Cấp {f.level} · {f.online ? placeText(f.place) : 'Không online'}</small></div>
      <div className="site-versus" title="Các ván online đã đấu với nhau">Bạn <b>{f.versus.won} – {f.versus.lost}</b> {f.name}{f.versus.even > 0 && <small>{f.versus.even} hòa</small>}</div>
      <button className="primary" aria-expanded={asking === f.code} onClick={() => setAsking(asking === f.code ? '' : f.code)}>Rủ chơi</button>
      <button disabled={busy} onClick={async () => { if (await askUser(`Xóa ${f.name} khỏi danh sách bạn bè?`)) act('remove', f.code) }}>Xóa</button>
      {asking === f.code && <div className="site-games" role="group" aria-label="Chọn trò">{ROOM_GAMES.map(game =>
        <button key={game} disabled={busy} onClick={() => invite(f, game)}>{GAMES[game].icon} {GAMES[game].name}</button>)}</div>}
    </li>)}</ul>
    <Suggest add={code => act('add', code)} busy={busy} stamp={data?.friends.length}/>
  </main>
}
