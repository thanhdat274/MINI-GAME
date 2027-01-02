import React, { useEffect, useRef, useState } from 'react'
import { later } from '../../later'
import ModeButton from '../../ModeButton'
import { errorText, post } from '../../site'
import { holdSeat, joinAny, startCode } from '../../rooms'
import { askUser } from '../../ask'
import { Entering, FindRoom } from '../../RoomLobby'
import Invite from '../ship/Invite'
import Table, { Result, signed } from './Table'
import PhomTable, { PhomResult } from './PhomTable'
import { MODES, TIMES } from './rules.mjs'
import { ROOM_LAWS } from './phom.mjs'

const path = 'tien-len', levels = ['Dễ', 'Vừa', 'Khó']

// Phòng online: máy chủ giữ bài và chia sẵn góc nhìn từng người, ở đây chỉ vẽ và gửi nước đi.
export default function Online({ sound, back }) {
  const [code, room] = useState(() => startCode('tienlen')), [entering, enter] = useState(Boolean(code))
  const [s, set] = useState(null), [error, warn] = useState(''), [busy, wait] = useState(false)
  const state = useRef(null), seq = useRef(0), pending = useRef(false), request = useRef()

  function forget() {
    seq.current++; state.current = null; pending.current = false
    set(null); wait(false); room(''); enter(false); holdSeat('tienlen', '')
    if (location.search.includes('phong=')) history.replaceState(null, '', '/' + path)
  }
  async function send(op, patch = {}) {
    if (pending.current && op !== 'leave') return
    const old = state.current, id = ++seq.current
    if (op !== 'sync') { pending.current = true; wait(true) }
    try {
      const data = { code, ...patch }
      const r = op === 'quick' ? await joinAny('tienlen', data) : await post('tienlen/' + op, data)
      if (id !== seq.current) return
      if (r.left === true) { forget(); return back() }
      if (!old) { room(r.code); holdSeat('tienlen', r.code); history.replaceState(null, '', '/' + path + '?phong=' + r.code) }
      state.current = r; set(r); warn('')
    } catch (e) {
      if (id !== seq.current) return
      if (!old || [403, 404].includes(e.status)) forget()
      warn(errorText(e))
    } finally { if (id === seq.current) { pending.current = false; wait(false) } }
  }
  request.current = send

  useEffect(() => { if (entering) send('join') }, [])
  // Hỏi máy chủ đều đặn, và hỏi ngay khi lượt đang chờ vừa tới hạn.
  useEffect(() => {
    if (!s?.code) return
    let stop = false, timer
    const delay = () => {
      const r = state.current
      if (r?.phase !== 'play') return 1500
      return Math.max(200, Math.min(r.game.turn ? 1000 : 2500, r.left + 80))
    }
    async function poll() {
      await request.current('sync')
      if (!stop) timer = later(poll, delay())
    }
    timer = later(poll, delay())
    return () => { stop = true; timer?.() }
  }, [s?.code, s?.phase, s?.match, s?.game?.move])
  useEffect(() => { if (s) window.scrollTo(0, 0) }, [s?.phase === 'lobby', s?.match])

  if (!s && entering) return <Entering/>
  if (!s) return <main className="tl-room"><h2>Tiến lên online</h2>
    <FindRoom code={code} type={room} busy={busy} request={send} back={back}>{error && <p role="alert" className="tl-alert">{error}</p>}</FindRoom></main>

  const { phase, names, host, me } = s, boss = host === me, law = s.law || 'nam', nam = law === 'nam'
  const leave = async () => {
    if (phase !== 'play' || await askUser('Rời phòng giữa ván sẽ tính là thua. Vẫn rời?')) send('leave')
  }
  const exit = <ModeButton onClick={leave}>Rời phòng</ModeButton>
  if (phase === 'lobby') return <main className="tl-room tl-lobby">
    {error && <p role="alert" className="tl-alert">{error}</p>}
    <h2>Phòng {s.code}</h2>
    <Invite code={s.code} path={path} people={names.map((name, i) => ({ name, tag: s.points[i] !== 0 && signed(s.points[i]) + ' điểm' }))} host={host} me={me} size={s.size} busy={busy}
      change={boss ? v => send('configure', v) : undefined}
      rules={[['Kiểu bài', law, Object.entries(ROOM_LAWS), 'law'], ['Số người', s.size, [2, 3, 4].filter(n => n >= names.length).map(n => [n, n + ' người']), 'size'], nam && ['Tính điểm', s.mode, Object.entries(MODES), 'mode'],
        ['Mỗi lượt', s.time, TIMES.map(n => [n, n + ' giây']), 'time'], ['Máy lấp chỗ', s.level, levels.map((n, i) => [i, n]), 'level'],
        nam && ['Chặt chồng', s.stack, true, 'stack'], (nam || law === 'sam') && [nam ? 'Tới trắng' : 'Ăn trắng', s.instant, true, 'instant']]}
      note="Thiếu người thì máy ngồi vào chỗ trống."/>
    {boss ? <button className="primary" disabled={names.length < 2 || busy} onClick={() => send('start')}>{names.length < 2 ? 'Chờ thêm một người' : 'Chia bài'}</button>
      : <p className="tl-wait">Đợi chủ phòng chia bài.</p>}
    {exit}
  </main>

  const people = names.map((name, i) => ({ name, icon: s.bots[i] && '🤖' }))
  const foot = <>{boss ? <div className="tl-actions"><button disabled={busy} onClick={() => send('lobby')}>Về phòng chờ</button><button className="primary" disabled={busy} onClick={() => send('start')}>Ván tiếp</button></div>
    : <p className="tl-wait">Chờ chủ phòng chia ván mới.</p>}
    <div className="tl-quit">{exit}</div></>
  const turn = { match: s.match, move: s.game.move }, shared = { people, sound, exit, busy, game: s.game, round: 'Ván ' + s.match, alert: error, clock: { limit: s.time * 1000, left: s.left } }
  if (s.game.kind === 'phom') return <PhomTable key={s.match} {...shared} title={'Phỏm · Phòng ' + s.code}
    act={what => send(typeof what === 'number' ? 'play' : what, { ...turn, cards: typeof what === 'number' ? [what] : undefined })}><PhomResult game={s.game} people={people}>{foot}</PhomResult></PhomTable>
  return <Table key={s.match} {...shared} seen={s.thrown} title={(nam ? MODES[s.mode] : ROOM_LAWS[law]) + ' · Phòng ' + s.code}
    act={cards => send(cards === 'sam' ? 'sam' : cards ? 'play' : 'pass', { ...turn, cards: Array.isArray(cards) ? cards : undefined })}>
    <Result game={s.game} people={people}>{foot}</Result>
  </Table>
}
