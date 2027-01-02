import React, { useEffect, useRef, useState } from 'react'
import { later } from './later'
import { Entering, FindRoom } from './RoomLobby'
import ModeButton from './ModeButton'
import Invite from './games/ship/Invite'
import { errorText, post } from './site'
import { holdSeat, joinAny, startCode } from './rooms'
import { askUser } from './ask'

// Phòng online dùng chung cho các trò chạy trên backend/site/table.js: tìm phòng, phòng chờ, đồng bộ ván.
// rules: [[nhãn, khóa, [[giá trị, chữ]]]], values: lựa chọn ở màn hình bắt đầu, back: quay về màn hình đó.
// children nhận { g, play, leave, replay, busy, now } khi ván đang chạy.
export default function OnlineRoom({ game, path, seats, least = 2, rules, values, back, note, children }) {
  const [code, setCode] = useState(() => startCode(game))
  const [entering, setEntering] = useState(Boolean(code))
  const [g, setG] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false)
  const serial = useRef(0), offset = useRef(0), acting = useRef(false), waiting = useRef(null), latest = useRef()

  const clear = () => {
    serial.current++
    setG(null); setCode(''); setBusy(false); setEntering(false)
    holdSeat(game, '')
    history.replaceState(null, '', '/' + path)
  }
  const exit = () => { clear(); back() }

  async function send(op, patch = {}) {
    if (busy) return
    if (op !== 'sync' && op !== 'play') setBusy(true)
    const id = ++serial.current, sent = Date.now()
    try {
      const data = { ...(g ? {} : values), code: g?.code || code, match: g?.match, round: g?.round, ...patch }
      const r = op === 'quick' ? await joinAny(game, data) : await post(game + '/' + op, data)
      if (id !== serial.current) return
      if (r.left) return exit()
      if (!g) {
        setCode(r.code); holdSeat(game, r.code)
        history.replaceState(null, '', '/' + path + '?phong=' + r.code)
      }
      offset.current = r.now - (sent + Date.now()) / 2
      setG(r); setError(''); setEntering(false)
    } catch (err) {
      if (id !== serial.current) return
      if (!g || [403, 404].includes(err.status)) clear()
      setError(errorText(err))
    } finally { if (id === serial.current) setBusy(false) }
  }
  // Các nước đi gửi lần lượt; bấm dồn dập thì chỉ giữ nước mới nhất.
  async function play(data) {
    if (acting.current) { waiting.current = data; return }
    acting.current = true
    try {
      for (let next = data; next; ) { waiting.current = null; await latest.current('play', next); next = waiting.current }
    } finally { acting.current = false }
  }
  latest.current = send

  useEffect(() => { if (entering) send('join') }, [])
  useEffect(() => {
    if (!g) return
    let stop = false, timer
    const poll = async () => {
      if (!acting.current) await latest.current('sync')
      if (!stop) timer = later(poll, g.phase === 'lobby' || g.phase === 'end' ? 1200 : 800)
    }
    timer = later(poll, 600)
    return () => { stop = true; timer?.() }
  }, [g?.code, g?.phase, g?.match])

  if (entering) return <Entering/>
  const leave = async () => { if (!g || g.phase === 'lobby' || g.phase === 'end' || await askUser('Rời ván đang chơi? Ván này sẽ tính thua.')) send('leave') }
  const warn = error && <p role="alert" className="room-error">{error}</p>
  if (!g) return <main className="room-page">{warn}<FindRoom code={code} type={setCode} busy={busy} request={send} back={exit}/></main>
  const isHost = g.host === g.me
  if (g.phase === 'lobby') return <main className="room-page">
    {warn}
    <h2>Phòng {g.code}</h2>
    <Invite code={g.code} path={path} people={g.names.map(name => ({ name }))} host={g.host} me={g.me} size={seats} busy={busy}
      change={isHost ? patch => send('configure', patch) : undefined} note={note}
      rules={rules.map(([label, key, options]) => [label, g[key], options, key])}/>
    {isHost ? <button className="primary" disabled={busy || g.names.length < least} onClick={() => send('start')}>
      {g.names.length < least ? `Cần thêm ${least - g.names.length} người` : 'Bắt đầu ván'}</button>
      : <p role="status">Chờ chủ phòng bắt đầu…</p>}
    <ModeButton onClick={leave}>Rời phòng</ModeButton>
  </main>
  return <>
    {warn}
    <ModeButton onClick={leave}>Rời phòng</ModeButton>
    {children({ g, play, leave, busy, isHost, replay: () => send('start'), now: () => Date.now() + offset.current })}
  </>
}

// Số giây còn lại tới mốc giờ của máy chủ.
export function useSeconds(until, now) {
  const [, tick] = useState(0)
  useEffect(() => {
    if (!until) return
    const timer = setInterval(() => tick(n => n + 1), 250)
    return () => clearInterval(timer)
  }, [until])
  return until ? Math.max(0, Math.ceil((until - now()) / 1000)) : 0
}
