import React, { useEffect, useState } from 'react'
import { DAILY, titleOf } from '../progress.mjs'
import { buzzOn, canBuzz, setBuzz } from '../feel'
import { errorText, post } from '../site'
import BotSay from './BotSay'

export function useHomeProgress(enabled) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!enabled) return
    let active = true, timer
    const load = () => {
      // Tab bị ẩn thì không hỏi máy chủ, vì mỗi lần tốn khoảng 20 câu SQL.
      if (document.hidden) { timer = setTimeout(load, 5000); return }
      post('hub/home').then(next => { if (active) { setData(next); setError('') } }, err => { if (active) setError(errorText(err)) })
        .finally(() => { if (active) timer = setTimeout(load, 20000) })
    }
    load()
    return () => { active = false; clearTimeout(timer) }
  }, [enabled])
  return {data,error}
}

export function MissionLink({profile}) {
  const tasks = profile?.missions || []
  const count = tasks.filter(t=>t.done).length
  const ready = tasks.length>0 && count===tasks.length
  return <a className="mission-link" href="/ho-so?muc=badges">
    <span className="mission-medal" aria-hidden="true">🏅</span>
    <span><b>Nhiệm vụ & huy hiệu</b>
      {profile && <small>{ready?'Đã xong hôm nay':count+'/3 nhiệm vụ hôm nay'} · {profile.achievements.done} huy hiệu</small>}
    </span>
    <strong>{profile && '⭐ '+profile.stars} →</strong>
  </a>
}

export default function Live({ player, data, error }) {
  const [buzz, toggle] = useState(buzzOn)
  if (!data) return <div className="site-live">{error && <p role="alert">{error}</p>}</div>
  const { profile, daily, top, friends } = data, title = titleOf(profile.level)
  return <div className="site-live">
    <section className="site-card site-profile">
      <h2><i aria-hidden="true">{title.icon}</i>{player.nick}</h2>
      <p><b>Cấp {profile.level}</b> · {title.name}</p>
      <progress max={profile.need} value={profile.done} aria-label="Tiến độ lên cấp"/>
      <small>{profile.done}/{profile.need} kinh nghiệm</small>
      <p><a href="/ho-so">Xem trang cá nhân</a></p>
      <p>⭐ <b>{profile.stars}</b> sao · 🔥 <b>{profile.streak}</b> ngày liên tiếp{profile.streak > 0 && !profile.playedToday && '. Chơi hôm nay để giữ chuỗi!'}</p>
      {profile.season && <p>{profile.season.tier.icon} <b>{profile.season.tier.name}</b> · {profile.season.rp} RP <small>({profile.season.label})</small> · <a href="/cua-hang">Quà mùa</a></p>}
      {profile.achievements && <p>🏅 <b>{profile.achievements.done}/{profile.achievements.total}</b> thành tích xuyên game</p>}
      <BotSay companion mood={profile.playedToday ? 'good' : 'start'} beat={profile.streak}/>
      {canBuzz && <label><input type="checkbox" checked={buzz} onChange={e => { setBuzz(e.target.checked); toggle(e.target.checked) }}/> Rung khi chơi</label>}
    </section>
    <section className="site-card"><h2>Nhiệm vụ hôm nay</h2>
      <ul className="site-missions">{profile.missions.map(m => <li key={m.key} className={m.done ? 'done' : ''}>
        <span>{m.done ? '✅' : '⭐'}</span>{m.label}<b>{m.value}/{m.goal}</b></li>)}</ul>
      <a href="/ho-so?muc=badges">Xem nhiệm vụ tuần và phần thưởng →</a></section>
    <section className="site-card"><h2>Thử thách mỗi ngày</h2>
      <ul className="site-missions">{daily.map(({ kind, done }) => <li key={kind} className={done ? 'done' : ''}><span>{done ? '✅' : DAILY[kind].icon}</span>{DAILY[kind].name}</li>)}</ul>
      <a className="site-button" href="/thu-thach">{daily.every(d => d.done) ? 'Xem xếp hạng' : 'Vào thử thách'}</a></section>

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
