import React, { useEffect, useRef, useState } from 'react'
import { askUser } from '../../ask'
import { errorText, post } from '../../site'
import { keyOf, seatOf } from '../../rooms'
import Invite from '../ship/Invite'
import { HEROES, THEMES } from './looks.mjs'
import { ally } from './rules.mjs'
import { connect, ticker } from './net'
import { DT, createGuest, createHost } from './online.mjs'
import { Bar, Choice, Hud, LEVELS, Pad, Stage, useControls, usePlay } from './parts'

const TEAM = ['🔵 Đội xanh', '🔴 Đội đỏ']
export const inviteCode = () => (location.pathname+location.search).match(/^\/dat-bom\?phong=(\d{6})$/)?.[1]
// Không tạo sự kiện popstate, nếu không cả trang trò chơi sẽ dựng lại.
const clearLink = () => history.replaceState(null, '', '/dat-bom')

export default function Online({ setup, back, ...shared }) {
  const [seat, setSeat] = useState(() => seatOf('bomb'))
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const key = useRef(keyOf('bomb')).current
  const sit = next => {
    try { next ? sessionStorage.setItem(key, JSON.stringify(next)) : sessionStorage.removeItem(key) } catch {}
    setSeat(next)
  }
  async function enter(action, body) {
    if (busy) return
    setBusy(true); setError('')
    try {
      const { code, token } = await post('bomb/' + action, body)
      sit({ code, token })
    } catch (err) { setError(errorText(err)) }
    clearLink()
    setBusy(false)
  }
  useEffect(() => {
    const invited = inviteCode()
    if (!invited) return
    if (seat?.code === invited) { clearLink(); return }
    if (seat) { post('bomb/leave', seat).catch(() => {}); sit(null) }
    enter('join', { code: invited })
  }, [])
  if (seat) return <Room key={seat.token} {...shared} seat={seat} leave={message => { sit(null); setError(message || '') }}/>
  const settings = { theme: setup.theme, wins: setup.wins, level: setup.level, bots: 0, teams: setup.duel === 'team' }
  return <main className="bomb bomb-setup">
    <div className="bomb-title">
      <div className="bomb-cast" aria-hidden="true">{HEROES.map(h => <i key={h.name} style={{ background: h.color }}>{h.icon}</i>)}</div>
      <h1>Đấu online</h1>
      <p>Mỗi người một máy, tối đa 4 người. Còn thiếu thì thêm máy vào cho đủ.</p>
    </div>
    <div className="bomb-options">
      <button type="button" className="primary bomb-go" disabled={busy} onClick={() => enter('quick', { settings })}>⚡ Tìm trận nhanh</button>
      <button type="button" className="bomb-online" disabled={busy} onClick={() => enter('create', { settings })}>Tạo phòng rủ bạn bè</button>
      <form className="bomb-join" onSubmit={e => { e.preventDefault(); enter('join', { code }) }}>
        <input value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="off" placeholder="Mã phòng 6 số" aria-label="Mã phòng 6 số"/>
        <button disabled={busy || code.length !== 6}>Vào phòng</button>
      </form>
      {error && <p role="alert">{error}</p>}
      <button type="button" className="bomb-back" onClick={back}>⚙ Đổi chế độ</button>
    </div>
  </main>
}

function Room({ seat, leave, mode, setMode, sound }) {
  const net = useRef(null), game = useRef(null), clock = useRef({ last: 0, bank: 0, sent: 0 })
  const [room, setRoom] = useState(null)
  const roomRef = useRef(null)
  const [trouble, setTrouble] = useState(false)
  const [error, setError] = useState('')
  const [failed, setFailed] = useState(false)
  const [, redraw] = useState(0)
  const play = usePlay(sound.enabled)
  const controls = useControls({ solo: true, idle: () => roomRef.current?.phase !== 'play' })

  // Chạy theo thời gian thật; được gọi từ cả khung vẽ và Worker nên đổi thẻ ván vẫn tiếp tục.
  function pump() {
    const g = game.current, c = clock.current, now = performance.now()
    c.bank = Math.min(0.5, c.bank + (now - c.last) / 1000)
    c.last = now
    if (!g) { c.bank = 0; return }
    while (c.bank >= DT) {
      c.bank -= DT
      const count = Math.ceil(g.count)
      g.tick(controls.read()[0])
      if (Math.ceil(g.count) < count) play(g.count > 0 ? 'tick' : 'item')
    }
    if (now - c.sent >= (g.host ? 50 : 33)) { c.sent = now; net.current?.send(g.packet()) }
    if (g.finished && !g.closing) {
      g.closing = true
      net.current.call('finish', { match: g.match, winner: g.result.winner }).catch(() => { g.closing = false })
    }
  }
  useEffect(() => {
    function onRoom(next) {
      const g = game.current
      if (next.phase !== 'play') game.current = null
      else if (g?.match !== next.match || g.host !== (next.host === next.me)) {
        const make = { roster: next.roster, settings: next.settings, match: next.match, me: next.me }
        // Chủ phòng tải lại trang thì ván trên máy đã mất: đưa cả phòng về sảnh.
        if (next.host === next.me && !clock.current.starting) { net.current.call('finish', { match: next.match }).catch(() => {}); return }
        clock.current.starting = false
        controls.release()
        game.current = Object.assign(next.host === next.me ? createHost(make) : createGuest(make), { match: next.match })
      }
      roomRef.current = next
      setRoom(next)
    }
    clock.current.last = performance.now()
    net.current = connect({ seat, onRoom, onTrouble: setTrouble, onGone: leave, onPacket: (pid, d) => game.current?.receive(pid, d) })
    const halt = ticker(pump, 16)
    return () => { halt(); net.current.stop() }
  }, [])

  const act = (action, body) => { setError(''); return net.current.call(action, body).catch(err => { clock.current.starting = false; setError(errorText(err)) }) }
  function start() { clock.current.starting = true; act('start') }
  async function quit(ask) {
    const g = game.current
    if (ask && !await askUser(g?.seat >= 0 ? 'Rời phòng lúc này sẽ tính là thua trận. Vẫn rời?' : 'Rời phòng khi trận đang diễn ra?')) return
    post('bomb/leave', seat).catch(() => {})
    leave()
  }
  function frame(dt) {
    pump()
    const g = game.current, c = clock.current
    if (!g) return { s: c.drawn, events: [], still: true }
    c.drawn = g.show(dt, c.bank / DT) || c.blank
    const events = g.events()
    for (const name of new Set(events.map(e => e.type))) play(name)
    if (g.result && g.cheered !== g.round) { g.cheered = g.round; play(g.result.winner !== null && ally(g.s, g.result.winner, g.seat) ? 'win' : 'lose') }
    c.hud = (c.hud || 0) + dt
    if (c.hud > 0.1) { c.hud = 0; redraw(n => n + 1) }
    return { s: c.drawn, events, still: false }
  }

  if (!room) return <main className="bomb"><p role="status">{trouble ? 'Chưa kết nối được máy chủ. Đang thử lại…' : 'Đang vào phòng…'}</p>
    <button type="button" onClick={() => quit()}>Rời phòng</button></main>
  const g = game.current, host = room.host === room.me
  const notice = <>{trouble && <p role="alert">Mất kết nối máy chủ. Đang thử lại…</p>}{error && <p role="alert">{error}</p>}</>

  if (room.phase === 'play' && g) {
    const s = g.s, winner = g.result && g.result.winner !== null ? s.players[g.result.winner] : null
    const lost = !g.host && g.silent > 1.5, relay = !g.host && !net.current.direct(room.host)
    return <main className="bomb bomb-match">
      {notice}
      {s && <Hud s={s} wins={g.wins} goal={room.settings.wins} me={g.seat}/>}
      <Bar time={s?.time || 0} mode={mode} setMode={setMode} sound={sound}>
        <button type="button" onClick={() => quit(true)}>Rời phòng</button>
      </Bar>
      {failed && mode === '2d' && <p role="status">3D quá nặng với máy này nên game đã chuyển sang 2D.</p>}
      {!s ? <p role="status" className="bomb-wait">Đang nối với chủ phòng…</p> :
        <Stage mode={mode} theme={room.settings.theme} onFail={() => { setFailed(true); setMode('2d'); setTimeout(setFailed, 5000, false) }} frame={frame}>
          {!g.result && g.count > 0 && <div className="bomb-count" key={Math.ceil(g.count)}>{Math.ceil(g.count)}</div>}
          {lost && <div className="bomb-note" role="status">Đang chờ chủ phòng…</div>}
          {!lost && relay && <div className="bomb-note">Đang đi vòng qua máy chủ, có thể trễ hơn</div>}
          {g.seat < 0 && <div className="bomb-note">Bạn đang xem, trận sau sẽ vào chơi</div>}
          {g.result && <div className="bomb-cover" role="status">
            <span aria-hidden="true">{winner ? HEROES[winner.id].icon : '🤝'}</span>
            <h2>{!winner ? 'Hòa ván này' : `${s.teams ? winner.id < 2 ? 'Đội xanh' : 'Đội đỏ' : winner.name} thắng ${g.result.final ? 'cả trận!' : 'ván này!'}`}</h2>
            {winner && <p>Hạ {winner.kills} đối thủ trong ván</p>}
            <p>{g.result.final ? 'Sắp về phòng chờ…' : 'Ván tiếp theo sắp bắt đầu…'}</p></div>}
        </Stage>}
      {g.seat >= 0 && <Pad controls={controls}/>}
    </main>
  }

  const { settings, slots } = room, set = patch => act('settings', { settings: { ...settings, ...patch } })
  const teams = Boolean(settings.teams), free = 4 - slots.length, bots = teams ? free : Math.min(settings.bots, free)
  // Đội xanh ngồi hai chỗ đầu, đội đỏ hai chỗ sau, máy ngồi chỗ còn trống.
  const seats = teams ? [0, 1].flatMap(t => [0, 1].map(i => slots.filter(p => p.team === t)[i])) : slots
  const my = slots.find(p => p.pid === room.me)?.team ?? 0, full = slots.filter(p => p.team !== my).length >= 2
  return <main className="bomb bomb-setup">
    <div className="bomb-title">
      <h1>Phòng {room.code}</h1>
      {room.last && <p role="status">{HEROES[room.last.hero].icon} <b>{room.last.name}</b> vừa thắng trận trước{room.last.left ? ' vì đối thủ rời phòng' : ''}!</p>}
      <ul className="bomb-seats">{HEROES.map((hero, i) => {
        const p = seats[i], bot = !p && (teams || i < slots.length + bots)
        return <li key={hero.name} data-team={teams ? i >> 1 : undefined} className={p || bot ? '' : 'empty'} style={{ '--hero': hero.color }}><i aria-hidden="true">{hero.icon}</i>
          <div><b>{p ? p.name : bot ? 'Máy ' + hero.name : 'Đang chờ…'}</b>
            <small>{!p ? teams ? TEAM[i >> 1] : '' : [teams && TEAM[i >> 1], p.pid === room.host && '👑 Chủ phòng', p.pid === room.me && 'Bạn', !p.online && 'Tạm vắng'].filter(Boolean).join(' · ')}</small></div>
          {host && p && p.pid !== room.me && <button type="button" aria-label={'Mời ' + p.name + ' ra'} onClick={() => act('kick', { pid: p.pid })}>✕</button>}</li>
      })}</ul>
      {teams && <div className="bomb-teams">
        <button type="button" disabled={full} onClick={() => act('team')}>⇄ Sang {TEAM[1 - my]}</button>
        {host && free === 0 && <button type="button" onClick={() => act('shuffle')}>🔀 Xếp lại đội</button>}
        <p className="bomb-keys">{free ? 'Chỗ trống do máy chơi, có người vào thì nhường chỗ.' : 'Bom của bạn không làm đau đồng đội.'}</p>
      </div>}
      <div className="bomb-invite"><Invite code={room.code} path="dat-bom"/></div>
    </div>
    <div className="bomb-options">
      {notice}
      <Choice label="Bản đồ" disabled={!host} value={settings.theme} options={Object.entries(THEMES).map(([id, t]) => [id, t.icon + ' ' + t.name])} onChange={theme => set({ theme })}/>
      <p className="bomb-keys">{THEMES[settings.theme].rule}.</p>
      <Choice label="Kiểu đấu" disabled={!host} value={teams} options={[[false, 'Ai nấy đánh'], [true, 'Đội 2–2']]} onChange={teams => set({ teams })}/>
      <Choice label="Thắng trận khi được" disabled={!host} value={settings.wins} options={[1, 2, 3].map(n => [n, n + ' ván'])} onChange={wins => set({ wins })}/>
      {free > 0 && !teams && <Choice label="Thêm máy" disabled={!host} value={bots} options={[0, 1, 2, 3].filter(n => n <= free).map(n => [n, String(n)])} onChange={bots => set({ bots })}/>}
      <Choice label="Độ khó của máy" disabled={!host} value={settings.level} options={LEVELS} onChange={level => set({ level })}/>
      <Choice label="Ai vào được" disabled={!host} value={room.public} options={[[false, '🔒 Có mã hoặc link'], [true, '🌍 Mọi người']]} onChange={open => act('settings', { settings, public: open })}/>
      <Choice label="Hiển thị trên máy bạn" value={mode} options={[['3d', '3D'], ['2d', '2D']]} onChange={setMode}/>
      {host ? <button type="button" className="primary bomb-go" disabled={slots.length + bots < 2} onClick={start}>
        {slots.length + bots < 2 ? 'Chờ thêm người hoặc thêm máy' : 'Bắt đầu'}</button>
        : <p role="status" className="bomb-wait">Đang chờ chủ phòng bắt đầu…</p>}
      <button type="button" className="bomb-back" onClick={() => quit()}>Rời phòng</button>
      <p className="bomb-keys">Di chuyển: <kbd>W A S D</kbd> hoặc <kbd>← ↑ ↓ →</kbd>. Đặt bom: <kbd>Space</kbd> hoặc <kbd>Enter</kbd>.</p>
    </div>
  </main>
}
