import React, { useEffect, useState } from 'react'
import { DAILY, GAMES, titleOf } from '../progress.mjs'
import { ROOM_GAMES, seatOf } from '../rooms'
import { createGame, play, result } from '../games/chess/rules.mjs'
import { read } from '../storage'
import { buzzOn, canBuzz, setBuzz } from '../feel'
import { errorText, post } from '../site'

// Ván còn dở trên máy này: ghế đang giữ trong phòng và ván đấu máy chưa xong.
function unfinished({ type, name }) {
  const list = ROOM_GAMES.filter(seatOf).map(game => ({ game, note: 'Phòng ' + seatOf(game).code }))
  const parse = key => { try { return JSON.parse(read(JSON.stringify(key))) } catch { return null } }
  const chess = parse(['chess', type, name])
  try {
    if (chess?.moves?.length && !chess.resigned && !result(chess.moves.reduce((g, [from, to, promo]) => play(g, { from, to, promo }), createGame())))
      list.push({ game: 'chess', note: `Đã đi ${chess.moves.length} nước` })
  } catch {}
  if (parse(['ludo', 'match', type, name])?.phase) list.push({ game: 'ludo', note: 'Ván trên máy này' })
  return list.filter((item, i) => list.findIndex(x => x.game === item.game) === i)
}

export default function Live({ player }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [buzz, toggle] = useState(buzzOn)
  const [open] = useState(() => unfinished(player))
  useEffect(() => {
    let active = true, timer
    const load = () => {
      // Tab bị ẩn thì không hỏi máy chủ, vì mỗi lần tốn khoảng 20 câu SQL.
      if (document.hidden) { timer = setTimeout(load, 5000); return }
      post('hub/home').then(next => { if (active) { setData(next); setError('') } }, err => { if (active) setError(errorText(err)) })
        .finally(() => { if (active) timer = setTimeout(load, 20000) })
    }
    load()
    return () => { active = false; clearTimeout(timer) }
  }, [])
  const resume = open.length > 0 && <section className="site-card"><h2>Chơi tiếp ván dở</h2>
    <ul className="site-people">{open.map(({ game, note }) => <li key={game}><i aria-hidden="true">{GAMES[game].icon}</i>
      <div><b>{GAMES[game].name}</b><small>{note}</small></div><a className="site-button" href={'/' + GAMES[game].path}>Chơi tiếp</a></li>)}</ul></section>
  if (!data) return <div className="site-live">{resume}{error && <p role="alert">{error}</p>}</div>
  const { profile, daily, top, friends } = data, title = titleOf(profile.level)
  return <div className="site-live">
    <section className="site-card site-profile">
      <h2><i aria-hidden="true">{title.icon}</i>{player.nick}</h2>
      <p><b>Cấp {profile.level}</b> · {title.name}</p>
      <progress max={profile.need} value={profile.done} aria-label="Tiến độ lên cấp"/>
      <small>{profile.done}/{profile.need} kinh nghiệm</small>
      <p><a href="/ho-so">Xem trang cá nhân</a></p>
      <p>⭐ <b>{profile.stars}</b> sao · 🔥 <b>{profile.streak}</b> ngày liên tiếp{profile.streak > 0 && !profile.playedToday && '. Chơi hôm nay để giữ chuỗi!'}</p>
      {canBuzz && <label><input type="checkbox" checked={buzz} onChange={e => { setBuzz(e.target.checked); toggle(e.target.checked) }}/> Rung khi chơi</label>}
    </section>
    <section className="site-card"><h2>Nhiệm vụ hôm nay</h2>
      <ul className="site-missions">{profile.missions.map(m => <li key={m.key} className={m.done ? 'done' : ''}>
        <span>{m.done ? '✅' : '⭐'}</span>{m.label}<b>{m.value}/{m.goal}</b></li>)}</ul>
      <p>Mỗi nhiệm vụ được 1 sao.</p></section>
    <section className="site-card"><h2>Thử thách mỗi ngày</h2>
      <ul className="site-missions">{daily.map(({ kind, done }) => <li key={kind} className={done ? 'done' : ''}><span>{done ? '✅' : DAILY[kind].icon}</span>{DAILY[kind].name}</li>)}</ul>
      <a className="site-button" href="/thu-thach">{daily.every(d => d.done) ? 'Xem xếp hạng' : 'Vào thử thách'}</a></section>
    {resume}
    <section className="site-card"><h2>Bạn bè và Đêm hội</h2>
      <p>{friends.length ? 'Đang online: ' + friends.map(f => f.name).join(', ') : 'Chưa có bạn nào online.'}</p>
      <div className="row"><a className="site-button" href="/ban-be">Bạn bè</a><a className="site-button" href="/dem-hoi">Đêm hội</a></div></section>
    <section className="site-card"><h2>Top tuần này</h2>
      {top.length ? <ol className="site-rows">{top.map((row, i) => <li key={i} className={row.mine ? 'mine' : ''}><strong>{row.position}</strong><b>{row.name}</b><data>{row.xp} KN</data></li>)}</ol>
        : <p>Tuần này chưa ai chơi.</p>}
      <a href="/bang-xep-hang">Xem bảng xếp hạng đầy đủ</a></section>
    {error && <p role="alert">{error}</p>}
  </div>
}
