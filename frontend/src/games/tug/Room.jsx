import React, { useEffect, useRef, useState } from 'react'
import { askUser } from '../../ask'
import { errorText, post } from '../../site'
import { keyOf, seatOf } from '../../rooms'
import SoundButton from '../../SoundButton'
import { Choices } from '../../StartScreen'
import Invite from '../ship/Invite'
import { Arena, PullButton, groundOptions, shrink, teams, tones, track, useFit, words } from './parts'
import { beatAt, cleanGround, grounds, levels } from './rules.mjs'
import { TEAM, WAIT, fill, hitName, replay, streakOf, tap } from './online.mjs'
import { later, retryDelay } from '../../later'

export const inviteCode = () => (location.pathname+location.search).match(/^\/keo-co\?phong=(\d{6})$/)?.[1]
export const hasSeat = () => Boolean(seatOf('tug'))
// Không tạo sự kiện popstate, nếu không cả trang trò chơi sẽ dựng lại.
const clearLink = () => history.replaceState(null, '', '/keo-co')

export default function Online({ sound, back }) {
  const [seat, setSeat] = useState(() => seatOf('tug'))
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const key = useRef(keyOf('tug')).current
  const joined = useRef(false)
  const sit = next => {
    try { next ? sessionStorage.setItem(key, JSON.stringify(next)) : sessionStorage.removeItem(key) } catch {}
    setSeat(next)
  }
  async function enter(action, body) {
    if (busy) return
    sound.prepare()
    setBusy(true); setError('')
    try {
      const { code, token } = await post('tug/' + action, body)
      sit({ code, token })
    } catch (err) { setError(errorText(err)) }
    clearLink()
    setBusy(false)
  }
  useEffect(() => {
    const invited = inviteCode()
    if (!invited || joined.current) return
    joined.current = true
    if (seat?.code === invited) return clearLink()
    if (seat) { post('tug/leave', seat).catch(() => {}); sit(null) }
    enter('join', { code: invited })
  }, [])

  if (seat) return <Room key={seat.token} seat={seat} sound={sound} gone={message => { sit(null); setError(message) }}
    leave={() => { post('tug/leave', seat).catch(() => {}); sit(null); back() }}/>
  return <main className="tug">
    <div className="tug-bar"><button className="mode-switch" onClick={back}>⚙ Đổi chế độ</button></div>
    <section className="tug-card tug-lobby">
      <h1>Kéo co online</h1>
      <p>Mỗi người một máy, tối đa 8 người chia hai đội. Đội thiếu người thì máy vào kéo cho đủ.</p>
      {error && <p role="alert">{error}</p>}
      <button className="primary" disabled={busy} onClick={() => enter('quick', {})}>⚡ Tìm trận nhanh</button>
      <button disabled={busy} onClick={() => enter('create', {})}>Tạo phòng rủ bạn bè</button>
      <form onSubmit={e => { e.preventDefault(); enter('join', { code }) }}>
        <input value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="off" placeholder="Mã phòng 6 số" aria-label="Mã phòng 6 số"/>
        <button disabled={busy || code.length !== 6}>Vào phòng</button>
      </form>
      {busy && <p role="status">Đang vào phòng…</p>}
    </section>
  </main>
}

function Room({ seat, sound, gone, leave }) {
  const speaker = useRef(sound) // vòng hỏi máy chủ sống lâu, phải theo đúng nút tắt tiếng
  speaker.current = sound
  const [room, setRoom] = useState(null)
  const [trouble, setTrouble] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [, redraw] = useState(0)
  const live = useRef(null)                       // Phòng mới nhất.
  const mine = useRef({ turn: '', hits: '' })     // Nhịp mình đã bấm trong hiệp này.
  const clock = useRef(null)                      // Giờ máy chủ trừ performance.now(), lấy từ lần hỏi nhanh nhất.
  const origin = useRef(0)                        // Mốc performance.now() ứng với giây 0 của hiệp.
  const area = useRef(null)
  const pace = useRef({ ready: true, left: 60 })
  const turnOf = r => r.match + ':' + r.round

  function receive(next, sent, got) {
    const rtt = got - sent, offset = next.now - (sent + got) / 2, old = clock.current
    const jump = old && Math.abs(offset - old.offset) > (rtt + old.rtt) / 2 + 50 // Máy vừa ngủ dậy hoặc đổi giờ.
    if (!old || jump || rtt < old.rtt) clock.current = { rtt, offset }
    const before = live.current
    if (before && next.version < before.version) return
    live.current = next
    if (next.phase === 'play') {
      const turn = turnOf(next), hits = next.hits[next.me] || ''
      const start = next.start - clock.current.offset
      if (mine.current.turn !== turn) { mine.current = { turn, hits }; origin.current = start }
      else {
        if (hits.length > mine.current.hits.length) mine.current.hits = hits
        // Đang đấu thì giữ nguyên mốc để nhịp không bị giật.
        if (jump || performance.now() < origin.current) origin.current = start
      }
    }
    if (before?.phase === 'play') {
      const team = before.roster.find(p => p.pid === before.me)?.team
      const winner = next.phase === 'lobby' ? next.last?.winner : next.round !== before.round ? next.prev : undefined
      if (winner !== undefined && winner !== null) speaker.current.play(winner !== (team ?? winner) || winner === 'draw' ? 'miss' : next.phase === 'lobby' ? 'win' : 'match')
    }
    setRoom(next)
  }
  async function call(action, body) {
    const sent = performance.now()
    receive(await post('tug/' + action, { ...seat, ...body }), sent, performance.now())
  }
  async function act(action, body) {
    if (busy) return
    sound.prepare()
    setBusy(true); setError('')
    try { await call(action, body) } catch (err) { setError(errorText(err)) }
    setBusy(false)
  }

  // Hỏi máy chủ đều đặn, xong lần này mới tới lần sau.
  useEffect(() => {
    let failures = 0
    let timer, stopped = false
    async function loop() {
      const r = live.current
      if (r?.phase === 'play' && playing(r)) mine.current.hits = fill(mine.current.hits, performance.now() - origin.current)
      try {
        await call('sync', mine.current)
        failures = 0
        if (stopped) return
        setTrouble(false)
      } catch (err) {
        if (stopped) return
        if ([403, 404].includes(err.status)) return gone(err.message)
        failures++
        setTrouble(true)
      }
      timer = later(loop, retryDelay(live.current?.phase === 'play' ? 700 : 1500, failures))
    }
    loop()
    return () => { stopped = true; timer?.() }
  }, [])

  const fighting = room?.phase === 'play'
  useEffect(() => { if (room) window.scrollTo(0, 0) }, [fighting])
  useFit(fighting)
  useEffect(() => {
    if (!fighting) return
    let frame, drummed = -1, turn = '', drawn = 0
    function loop(now) {
      if (turn !== mine.current.turn) { turn = mine.current.turn; drummed = -1 }
      const time = performance.now() - origin.current
      if (time >= 0) ({ drummed, ...pace.current } = track(area.current, time, drummed, sound))
      else { pace.current = { ready: true, left: 60 }; shrink(area.current, 1) }
      if (now - drawn > 100) { drawn = now; redraw(n => n + 1) }
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [fighting, sound.enabled])

  function pull(at) {
    const r = live.current
    if (r?.phase !== 'play' || !playing(r) || view(r).status !== 'play') return
    const time = at - origin.current, filled = fill(mine.current.hits, time), next = tap(filled, time)
    mine.current.hits = next
    if (next === filled) return
    sound.play(tones[hitName(next.at(-1))])
    redraw(n => n + 1)
  }
  useEffect(() => {
    if (!fighting) return
    function down(event) {
      if (event.code !== 'Space' || document.querySelector('dialog[open]') || event.ctrlKey || event.metaKey || event.altKey) return
      event.preventDefault()
      if (!event.repeat) pull(event.timeStamp)
    }
    window.addEventListener('keydown', down)
    return () => window.removeEventListener('keydown', down)
  }, [fighting, sound.enabled])

  const quit = async () => { if (await askUser(fighting && playing(room) ? 'Rời trận đang đấu? Bạn sẽ bị tính thua nếu trận có tính điểm.' : 'Rời phòng để chọn chế độ khác?')) leave() }
  const bar = <div className="tug-bar">
    <button className="mode-switch" onClick={quit}>⚙ Đổi chế độ</button>
    <SoundButton sound={sound}/>
  </div>
  const notice = <>{trouble && <p role="alert">Mất kết nối máy chủ. Đang thử lại…</p>}{error && <p role="alert">{error}</p>}</>
  if (!room) return <main className="tug">{bar}<p role="status">Đang vào phòng…</p>{notice}</main>
  if (!fighting) return <main className="tug">{bar}<Waiting room={room} act={act} busy={busy} notice={notice}/></main>

  const game = view(room), time = performance.now() - origin.current
  const sides = [0, 1].map(team => room.roster.filter(p => p.team === team))
  const self = room.roster.find(p => p.pid === room.me), team = self?.team ?? 0
  const you = self && [team, sides[team].indexOf(self)]
  const active = playing(room), away = self && !active
  // Mình bấm thì hiện ngay, người khác hiện khi nhịp được chốt.
  const n = mine.current.hits.length - 1, own = active && n >= 0 && n >= beatAt(time) - 2 ? hitName(mine.current.hits[n]) : null
  const shown = (t, i) => you && you[0] === t && you[1] === i && own || game.last[t][i]
  const rest = time < 0 && room.round > 1, running = active && game.status === 'play' && time >= 0
  const streak = streakOf(mine.current.hits)
  const cover = game.status !== 'play' ? game.winner : rest ? room.prev : undefined
  return <main className="tug tug-online">
    {bar}
    <div className="tug-score">
      {[0, 1].map(t => <div key={t} className={'tug-team' + t}>Đội {teams[t]}{self?.team === t && ' (bạn)'}
        <b aria-label={'thắng ' + room.wins[t] + ' hiệp'}>{'●'.repeat(room.wins[t]) + '○'.repeat(2 - room.wins[t])}</b></div>)}
      <div className="tug-time">Hiệp {room.round}<b>{pace.current.left || 'Hiệp phụ'}</b></div>
    </div>
    <div className="tug-arena">
      <Arena game={game} shown={shown} you={you} side={t => 'đội ' + teams[t]}/>
      {cover !== undefined && <div className="tug-end" role="status">
        <h2>{cover === null || cover === 'draw' ? 'Hiệp này hòa' : `Đội ${teams[cover]} thắng hiệp!`}</h2>
        <p>{rest ? `Hiệp ${room.round} sắp bắt đầu…` : 'Đang chốt kết quả…'}</p></div>}
    </div>
    <div className="tug-names">{sides.map((list, t) => <ul key={t} className={'tug-team' + t} aria-label={'Đội ' + teams[t]}>{list.map((p, i) =>
      <li key={i}>{p.pid && p.gone === null ? '' : '🤖 '}{p.name}{p.pid === room.me && ' (bạn)'}</li>)}</ul>)}</div>
    {notice}
    {!self && <p className="tug-note" role="status">Bạn đang xem. Trận sau bạn sẽ vào kéo.</p>}
    {away && <p className="tug-note" role="status">Bạn vừa mất kết nối nên máy đang kéo thay. Hiệp sau bạn kéo tiếp.</p>}
    <div className="tug-pad" ref={area}>{self && <PullButton team={team} disabled={!running} label="Kéo" hint="Phím cách" pull={pull} hit={own}
      word={pace.current.ready ? 'Chuẩn bị…' : own ? words[own] + (streak > 1 ? ' ×' + streak : '') : 'Bấm khi vòng chạm nút'}/>}</div>
  </main>

  function playing(r) { return r.roster.some(p => p.pid === r.me && p.gone === null) }
  // Chờ máy chủ lâu hơn một chút rồi mới tự coi là lỡ, để khăn không nhảy tới nhảy lui.
  function view(r) { return replay({ ...r, ...r.settings }, r.hits, performance.now() - origin.current, WAIT + 1000) }
}

function Waiting({ room, act, busy, notice }) {
  const { slots, last, settings } = room, host = room.host === room.me, me = slots.find(p => p.pid === room.me)
  const count = [0, 1].map(team => slots.filter(p => p.team === team).length), here = slots.filter(p => p.online || p === me).length
  const bots = Math.abs(count[0] - count[1]), place = grounds[cleanGround(settings.ground)]
  return <section className="tug-card">
    {last && <div className="tug-result" role="status"><h2>{last.winner === null ? 'Trận hòa' : `🏆 Đội ${teams[last.winner]} thắng trận!`}</h2>
      <p>{last.forfeit ? 'Đội kia đã rời trận.' : `Tỉ số ${last.wins[0]} – ${last.wins[1]}`}{!last.scored && ' Trận này không tính bảng xếp hạng.'}</p></div>}
    <h1>Phòng {room.code}</h1>
    {notice}
    <div className="tug-teams">{[0, 1].map(team => <div key={team} className={'tug-team' + team}>
      <h2>Đội {teams[team]} <small>{count[team]}/{TEAM}</small></h2>
      <ul>{slots.filter(p => p.team === team).map(p => <li key={p.pid}><div><b>{p.name}</b>
        <small>{[p.pid === room.host && '👑 Chủ phòng', p === me && 'Bạn', !p.online && p !== me && 'Tạm vắng'].filter(Boolean).join(' · ')}</small></div>
        {host && p !== me && <button aria-label={'Mời ' + p.name + ' ra'} disabled={busy} onClick={() => act('kick', { pid: p.pid })}>✕</button>}</li>)}
        {!count[team] && <li className="tug-empty">Chưa có ai</li>}</ul>
      {me.team !== team && <button disabled={busy || count[team] >= TEAM} onClick={() => act('team', { team })}>Sang đội {teams[team]}</button>}
    </div>)}</div>
    {host ? <button className="primary tug-go" disabled={busy || here < 2} onClick={() => act('start')}>{here < 2 ? 'Chờ thêm người…' : last ? 'Chơi lại' : '▶ Bắt đầu'}</button>
      : <p className="tug-note" role="status">Đang chờ chủ phòng bắt đầu…</p>}
    {here > 1 && bots > 0 && <p className="tug-note">🤖 Máy sẽ vào kéo cho đội ít người hơn ({bots}).{count.includes(0) && ' Trận chỉ đấu với máy không tính bảng xếp hạng.'}</p>}
    {!host && <p className="tug-note">{place.icon} {place.name}: {place.note.toLowerCase()} · Máy bù mức {levels.find(l => l.id === settings.level).name}</p>}
    {host && <>
      <Choices title="Sân kéo" value={cleanGround(settings.ground)} columns={2} onChange={ground => act('settings', { settings: { ground } })} options={groundOptions}/>
      <Choices title="Máy bù người" value={settings.level} onChange={level => act('settings', { settings: { level } })} options={levels.map(l => [l.id, l.name])}/>
      <Choices title="Ai vào được" value={room.public} onChange={open => act('settings', { public: open })} options={[[false, '🔒 Có mã hoặc link'], [true, '🌍 Mọi người']]}/>
    </>}
    <Invite code={room.code} path="keo-co"/>
  </section>
}
