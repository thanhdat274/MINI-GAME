import React, { useEffect, useRef, useState } from 'react'
import { later } from '../../later'
import ModeButton from '../../ModeButton'
import { post, errorText } from '../../site'
import { holdSeat, joinAny } from '../../rooms'
import { askUser } from '../../ask'
import { Entering, FindRoom } from '../../RoomLobby'
import Invite from '../ship/Invite'
import Studio from './Studio'
import { Scores } from './Party'
import { FREEZE, colorAt, count, inLevel, levels, painted, picture, styles, total } from './rules.mjs'
import { clock } from './store'

const path = 'to-mau-theo-so'
// Phòng 2–4 người. Ô vừa tô hiện ngay trên máy mình rồi gửi theo từng đợt, máy chủ quyết định ai tô trước.
export default function Online({ code: given, settings, sound, exit }) {
  const [code, type] = useState(given), [state, set] = useState(null), [entering, enter] = useState(Boolean(given))
  const [error, warn] = useState(''), [busy, wait] = useState(false), [now, time] = useState(Date.now()), [, repaint] = useState(0)
  const room = useRef(null), queue = useRef([]), offset = useRef(0), seq = useRef(0), sending = useRef(false), frozen = useRef(0)

  function out() {
    seq.current++
    holdSeat('color', '')
    room.current = null
    queue.current = []
    sending.current = false
    set(null); enter(false); wait(false)
    if (location.search.includes('phong=')) history.replaceState(null, '', '/' + path)
  }
  async function send(op, patch) {
    if (sending.current) return
    const id = ++seq.current, old = room.current, ops = op === 'sync' ? queue.current.slice(0, 80) : []
    sending.current = true
    if (op !== 'sync') wait(true)
    try {
      const r = op === 'quick' ? await joinAny('color', settings)
        : await post('color/' + op, { ...op === 'create' && settings, ...patch, code: old?.code || code, match: old?.match, ops: ops.map(o => [o.cell, o.color]) })
      if (id !== seq.current) return
      if (r.left) { out(); return }
      if (!old) { holdSeat('color', r.code); type(r.code) }
      offset.current = r.now - Date.now()
      if (r.match !== old?.match || r.phase !== 'play') { queue.current = []; frozen.current = 0 }
      // Ô gửi rồi mà bàn chưa nhận thì thử lại một lần, sau đó bỏ.
      else queue.current = [...ops.filter(o => o.good && r.board[o.cell] === '.' && ++o.tries < 3), ...queue.current.slice(ops.length)]
      room.current = r
      set(r); time(r.now); warn('')
    } catch (err) {
      if (id !== seq.current) return
      if ([403, 404].includes(err.status)) out()
      if (!old) enter(false)
      if (op !== 'sync' || err.status) warn(errorText(err))
    } finally {
      if (id === seq.current) { sending.current = false; wait(false) }
    }
  }
  useEffect(() => { if (given) send('join') }, [])
  const sender = useRef(send)
  sender.current = send
  const phase = state?.phase, playing = phase === 'play'
  useEffect(() => {
    if (!state?.code) return
    let stopped = false, t
    async function poll() {
      await sender.current('sync')
      if (!stopped) t = later(poll, playing ? 450 : 1100)
    }
    t = later(poll, playing ? 450 : 1100)
    const timer = setInterval(() => time(Date.now() + offset.current), 200)
    return () => { stopped = true; t?.(); clearInterval(timer) }
  }, [state?.code, phase, state?.match])
  const won = phase === 'end' && (state.style === 'coop' ? state.done : state.winner === state.me)
  useEffect(() => {
    if (phase !== 'end') return
    sound.play(won ? 'win' : 'miss')
    window.scrollTo(0, 0)
  }, [phase, state?.match])

  if (!state) {
    if (entering) return <Entering/>
    const [, name, about] = styles.find(s => s[0] === settings.style)
    return <main className="tm-room"><h1>Tô màu theo số</h1>
      <FindRoom code={code} type={type} busy={busy} request={send} back={exit}>
        <p>Phòng bạn tạo: <b>{name}</b>, {about.toLowerCase()}. Tranh {settings.pic ? picture(settings.pic).name : 'ngẫu nhiên cỡ ' + levels.find(l => l.id === settings.level).name.toLowerCase()}.</p>
        {error && <p role="alert">{error}</p>}</FindRoom></main>
  }
  const { me, host, names, style } = state, [, styleName, about] = styles.find(s => s[0] === style)
  async function leave() {
    if (!playing || await askUser(style === 'coop' ? 'Rời phòng khi đang tô chung?' : 'Rời trận đấu? Bạn sẽ bị tính thua.')) send('leave')
  }
  if (phase === 'lobby') return <main className="tm-room">
    <h1>Phòng {state.code}</h1>
    <Invite code={state.code} path={path} people={names} host={host} me={me} size={4} busy={busy} change={host === me ? v => send('configure', v) : undefined}
      rules={[['Cách chơi', style, styles.map(s => [s[0], s[1]]), 'style'], ['Cỡ tranh', state.level, [['auto', 'Tự động theo số người'], ...levels.map(l => [l.id, l.name + ' · ' + l.size + '×' + l.size])], 'level'],
        state.level !== 'auto' && ['Tranh', state.pic || '', [['', 'Ngẫu nhiên'], ...inLevel(state.level).map(p => [p.id, p.name])], 'pic']]} note={about + '.'}/>
    {error && <p role="alert">{error}</p>}
    {host === me ? <button className="primary" disabled={names.length < 2 || busy} onClick={() => send('start')}>{names.length < 2 ? 'Chờ thêm người vào phòng…' : 'Bắt đầu trận · ' + names.length + ' người'}</button>
      : <p role="status">Chờ chủ phòng bắt đầu…</p>}
    <ModeButton disabled={busy} onClick={leave}>Rời phòng</ModeButton>
  </main>

  const pic = picture(state.pic), cells = [...state.board]
  for (const o of queue.current) if (o.good && cells[o.cell] === '.') cells[o.cell] = String(me)
  const board = cells.join(''), before = Math.ceil((state.start - now) / 1000), stuck = frozen.current > now
  function onPaint([i], color) {
    const clockNow = Date.now() + offset.current, r = room.current
    if (r.phase !== 'play' || clockNow < r.start || clockNow >= r.until || clockNow < frozen.current) return 'stop'
    if (pic.cells[i] === '.' || r.board[i] !== '.' || queue.current.some(o => o.cell === i && o.good)) return 'skip'
    const good = colorAt(pic, i) === color
    queue.current.push({ cell: i, color, good, tries: 0 })
    if (!good) frozen.current = clockNow + FREEZE
    repaint(k => k + 1)
    return good ? 'ok' : 'miss'
  }
  // Điểm của mình tính cả ô đang chờ gửi để thanh điểm không bị trễ.
  const scores = state.scores.map((s, i) => i === me ? Math.max(s, count(board, me)) : s)
  const labels = names.map((name, i) => name + (i === me ? ' (bạn)' : '') + (state.gone[i] ? ' · đã rời' : ''))
  const end = phase === 'end', left = Math.max(0, state.until - Math.max(now, state.start))
  return <Studio {...{ pic, board, sound, onPaint }} owners={style !== 'race'} locked={before > 0 || stuck}
    top={<><div className={left < 10000 ? 'tm-hot' : ''}>Giờ<b>{clock(left + 999)}</b></div>
      <div>{style === 'coop' ? 'Cả nhóm' : 'Của bạn'}<b>{Math.floor((style === 'claim' ? scores[me] : painted(board)) / total(pic) * 100)}%</b></div></>}
    cover={before > 0 && <div><p>{styleName} · {about}</p><h2 className="tm-count">{before}</h2></div>}
    note={<>{stuck ? <b className="tm-stuck">Tô sai! Chờ một chút…</b> : error && <b className="tm-stuck">{error}</b>}<Scores names={labels} scores={scores}/></>}
    exit={['Rời phòng', leave]}
    result={end && <><h2>{style === 'coop' ? state.done ? '🎨 Cả nhóm đã tô xong!' : '⏰ Hết giờ, còn thiếu một chút' : state.winner < 0 ? '🤝 Hòa nhau!' : won ? '🏆 Bạn thắng!' : '🏆 ' + names[state.winner] + ' thắng!'}</h2>
      <Scores names={labels} scores={state.scores} winner={state.winner}/>
      {error && <p role="alert">{error}</p>}
      {me === host ? <button className="primary" disabled={busy} onClick={() => send('start')}>Chơi lại</button> : <p>Chờ chủ phòng mở ván mới…</p>}</>}/>
}
