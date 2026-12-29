import React, { useEffect, useRef, useState } from 'react'
import { askUser } from '../ask'
import { GAMES, PARTY_GAMES, PARTY_PRESETS } from '../progress.mjs'
import { closeRoom, enterRoom, openRoom, readLink } from '../rooms'
import Invite from '../games/ship/Invite'
import { errorText, post } from '../site'
import { moment } from '../feel'
import { sharePartyPoster } from './poster'
import { partyCode, setPartyCode } from './partyCode'

const invited = () => (location.pathname+location.search).match(/^\/dem-hoi\?phong=(\d{6})$/)?.[1]

export default function Party() {
  const [code, setCode] = useState(partyCode)
  const [room, setRoom] = useState(null)
  const [typed, setTyped] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const working = useRef(false)
  const receive = next => setRoom(old => old?.code === next.code && old.version > next.version ? old : next)
  const forget = () => { setPartyCode(null); setCode(null); setRoom(null) }

  async function act(action, body) {
    if (working.current) return null
    working.current = true
    setBusy(true)
    setError('')
    try {
      const next = await post('party/' + action, { code, ...body })
      if (next.left) { forget(); return null }
      setPartyCode(next.code)
      setCode(next.code)
      receive(next)
      return next
    } catch (err) { setError(errorText(err)); return null }
    finally { working.current = false; setBusy(false) }
  }
  const accept = useRef(null)
  accept.current = () => {
    const wanted = invited()
    if (!wanted) return
    history.replaceState(null, '', '/dem-hoi')
    if (code && code !== wanted) setError('Bạn đang ở một Đêm hội khác. Hãy rời đi rồi mở lại link mời.')
    else act('join', { code: wanted })
  }
  useEffect(() => {
    const open = () => accept.current()
    open()
    window.addEventListener('popstate', open)
    return () => window.removeEventListener('popstate', open)
  }, [])
  useEffect(() => {
    if (!code) return
    let active = true, timer
    const refresh = async () => {
      try {
        const next = await post('party/state', { code })
        if (active) receive(next)
      } catch (err) {
        if (active && [403, 404].includes(err.status)) { forget(); setError(err.message); return }
      }
      if (active) timer = setTimeout(refresh, 2000)
    }
    refresh()
    return () => { active = false; clearTimeout(timer) }
  }, [code])
  const phase = room?.phase, before = useRef(null)
  useEffect(() => {
    if (phase === 'done' && before.current === 'play') moment({ icon: '🏆', text: 'Vô địch!', burst: '🎉' })
    before.current = phase
  }, [phase])

  if (!room) return <main className="site">
    <h1>Đêm hội</h1>
    <a href="/dau-truong">Cúp loại trực tiếp và bang hội →</a>
    <p>Cả nhóm 2–8 người chơi liền 3 đến 5 trò. Thắng một bàn được 3 điểm, ai nhiều điểm nhất là vô địch.</p>
    {code ? <p role="status">Đang vào…</p> : <div className="site-grid">
      <section className="site-card"><h2>Mở Đêm hội mới</h2><p>Bạn là chủ hội: chọn trò, mời bạn và bấm sang vòng.</p>
        <button className="site-main" disabled={busy} onClick={() => act('create')}>Mở Đêm hội</button></section>
      <section className="site-card"><h2>Vào bằng mã</h2>
        <form onSubmit={e => { e.preventDefault(); act('join', { code: typed }) }}>
          <label>Mã 6 số<input inputMode="numeric" value={typed} onChange={e => setTyped(e.target.value.replace(/\D/g, '').slice(0, 6))}/></label>
          <button className="site-main" disabled={busy || typed.length !== 6}>Vào</button>
        </form></section>
    </div>}
    {error && <p role="alert">{error}</p>}
  </main>

  const host = room.me === room.host
  const leave = async () => { if (phase === 'done' || await askUser('Rời Đêm hội?')) act('leave') }
  return <main className="site">
    <div className="site-bar"><h1>Đêm hội</h1><button disabled={busy} onClick={leave}>Rời đi</button></div>
    {error && <p role="alert">{error}</p>}
    {phase === 'done' && <Podium {...{ room, host, act, busy }}/>}
    <div className="site-grid">
      <Members room={room}/>
      {phase === 'lobby' && <Lobby {...{ room, host, act, busy }}/>}
      {phase === 'play' && <Round {...{ room, host, act, busy, setError }}/>}
      {room.rounds.length > (phase === 'play' ? 1 : 0) && <Past room={room}/>}
    </div>
  </main>
}

function Podium({ room, host, act, busy }) {
  const [copied, setCopied] = useState(false)
  const [saving, setSaving] = useState(false)
  const ranked = room.members.map((m, i) => ({ ...m, i })).sort((a, b) => b.points - a.points || (b.wins || 0) - (a.wins || 0))
  const medals = ['🥇', '🥈', '🥉']
  const mvp = ranked[0], runner = ranked[1]
  const highlight = !mvp ? '' : mvp.wins >= room.rounds.length && room.rounds.length >= 3
    ? `🔥 ${mvp.name} toàn thắng cả ${room.rounds.length} vòng!`
    : runner && mvp.points - runner.points <= 1 && mvp.points > 0
      ? `⚡ Cuộc đua nghẹt thở: ${mvp.name} hơn ${runner.name} đúng ${mvp.points - runner.points} điểm!`
      : mvp.wins > 0 ? `🌟 MVP ${mvp.name} dẫn đầu với ${mvp.wins} vòng thắng và ${mvp.points} điểm.` : ''
  async function share() {
    const lines = [
      `🎉 Tổng kết Đêm hội Chơi Vui (${room.rounds.map(r => GAMES[r.game].name).join(' → ')})`,
      ...ranked.slice(0, 5).map((m, i) => `${medals[i] || (i + 1) + '.'} ${m.name}: ${m.points} điểm (${m.wins || 0} thắng)`)
    ].join('\n')
    try { await navigator.clipboard.writeText(lines); setCopied(true); setTimeout(() => setCopied(false), 2500) } catch {}
  }
  async function downloadImage() {
    setSaving(true)
    try { await sharePartyPoster(room) } catch {} finally { setSaving(false) }
  }
  return <section className="site-card site-podium" aria-label="Tổng kết Đêm hội">
    <h2>🏆 {room.champions.length ? 'Vô địch: ' + room.champions.map(i => room.members[i].name).join(', ') : 'Đêm hội đã kết thúc'}</h2>
    {highlight && <p><b>{highlight}</b></p>}
    <ol className="site-podium-list">{ranked.slice(0, 3).map((m, i) => <li key={m.i} className={'rank-' + (i + 1)}>
      <span>{medals[i]}</span><b>{m.name}</b><small>{m.points} điểm · {m.wins || 0} thắng</small>
    </li>)}</ol>
    <div className="row">
      <button onClick={downloadImage} disabled={saving}>{saving ? 'Đang tạo ảnh…' : '🖼️ Tải ảnh kết quả'}</button>
      <button onClick={share}>{copied ? '✅ Đã chép kết quả' : '📋 Chép bảng tổng kết'}</button>
      {host && <button className="primary" disabled={busy} onClick={() => act('restart')}>🔄 Chơi Đêm hội mới</button>}
    </div>
  </section>
}

function Members({ room }) {
  const rows = room.members.map((m, i) => ({ ...m, i })).sort((a, b) => b.points - a.points)
  return <section className="site-card"><h2>{room.phase === 'lobby' ? `Người chơi (${rows.length}/8)` : 'Bảng điểm'}</h2>
    <ol className="site-rows">{rows.map(m => <li key={m.i} className={m.i === room.me ? 'mine' : ''}>
      <strong>{room.champions.includes(m.i) ? '🏆' : m.points}</strong><b>{m.name}</b>
      <data>{m.left ? 'Đã rời' : m.i === room.host ? 'Chủ hội' : m.away ? 'Vắng mặt' : ''}{room.champions.includes(m.i) && ` ${m.points} điểm`}</data></li>)}</ol>
  </section>
}

function Lobby({ room, host, act, busy }) {
  const { plan } = room
  return <>
    <section className="site-card"><h2>Các trò sẽ chơi</h2>
      {host && <div className="site-presets" role="group" aria-label="Gói gợi ý">{PARTY_PRESETS.map(p =>
        <button key={p.id} disabled={busy} onClick={() => act('plan', { plan: p.plan })}>{p.icon} {p.name}</button>)}</div>}
      <ol className="site-plan">{plan.map((game, i) => <li key={i}>{GAMES[game].icon} {GAMES[game].name}
        {host && plan.length > 3 && <button aria-label={'Bỏ ' + GAMES[game].name} disabled={busy} onClick={() => act('plan', { plan: plan.filter((_, n) => n !== i) })}>×</button>}</li>)}</ol>
      {host && plan.length < 5 && <div className="site-games" role="group" aria-label="Thêm trò">{PARTY_GAMES.map(game =>
        <button key={game} disabled={busy} onClick={() => act('plan', { plan: [...plan, game] })}>+ {GAMES[game].icon} {GAMES[game].name}</button>)}</div>}
      {host && <p>Chọn từ 3 đến 5 trò. Để bỏ một trò, hãy thêm trò khác trước.</p>}
      {host ? <button className="site-main" disabled={busy || room.members.length < 2} onClick={() => act('start')}>{room.members.length < 2 ? 'Chờ thêm người…' : 'Bắt đầu'}</button>
        : <p role="status">Chờ chủ hội bắt đầu…</p>}
    </section>
    <section className="site-card"><h2>Mời bạn</h2><Invite code={room.code} path="dem-hoi"/></section>
  </>
}

function Round({ room, host, act, busy, setError }) {
  const n = room.rounds.length - 1, round = room.rounds[n]
  const mine = round.tables.find(t => t.seats.includes(room.me))
  const [opening, setOpening] = useState(false)
  // Ai bấm trước thì mở phòng; nếu người khác vừa mở thì đóng phòng của mình và sang phòng đó.
  async function sit(replace) {
    setOpening(true)
    try {
      if (mine.path && !replace) return await enterRoom(round.game, readLink(mine.path)[1], true)
      const code = await openRoom(round.game, true)
      if (!code) return
      const next = await act('open', { round: n, room: code, replace })
      const path = next?.rounds[n].tables.find(t => t.seats.includes(room.me)).path
      const real = path && readLink(path)[1]
      if (real !== code) await closeRoom(round.game)
      if (real) await enterRoom(round.game, real, true)
    } catch (err) { setError(errorText(err)) } finally { setOpening(false) }
  }
  const done = round.tables.every(t => t.points), last = room.rounds.length === room.plan.length
  return <section className="site-card"><h2>Vòng {n + 1}/{room.plan.length}: {GAMES[round.game].icon} {GAMES[round.game].name}</h2>
    <Tables room={room} round={round}/>
    {mine && !mine.points && <>
      <button className="site-main" disabled={busy || opening} onClick={() => sit()}>{mine.path ? 'Vào bàn' : 'Mở bàn và vào chơi'}</button>
      {mine.path && <button disabled={busy || opening} onClick={async () => { if (await askUser('Chỉ mở bàn mới khi phòng cũ đã đóng. Mở bàn mới?')) sit(readLink(mine.path)[1]) }}>Phòng cũ đã đóng? Mở bàn mới</button>}
      <p>Chơi xong ván đầu tiên là điểm tự cộng. Bấm “Về Đêm hội” để quay lại đây.</p>
    </>}
    {mine?.points && <p role="status">Bàn của bạn đã xong.</p>}
    {host ? <button className={done ? 'site-main' : ''} disabled={busy} onClick={async () => { if (done || await askUser('Còn bàn chưa xong. Bàn đó có thể không được tính điểm. Vẫn sang tiếp?')) act('next', { round: n }) }}>
      {last ? 'Kết thúc và trao giải' : 'Sang vòng tiếp theo'}</button> : done && <p role="status">Chờ chủ hội sang vòng…</p>}
  </section>
}

const Tables = ({ room, round }) => <ul className="site-tables">{round.tables.map((t, i) => <li key={i}>
  {t.seats.map((seat, k) => <span key={seat}>{room.members[seat].name}{t.points && <b> +{t.points[k]}</b>}</span>)}
  <small>{t.seats.length < 2 ? 'Được nghỉ vòng này' : t.points ? 'Đã xong' : t.path ? 'Đang chơi' : 'Chưa mở bàn'}</small></li>)}</ul>

const Past = ({ room }) => <section className="site-card"><h2>Các vòng đã qua</h2>
  {(room.phase === 'play' ? room.rounds.slice(0, -1) : room.rounds).map((round, i) => <div key={i}><b>{i + 1}. {GAMES[round.game].name}</b><Tables room={room} round={round}/></div>)}
</section>
