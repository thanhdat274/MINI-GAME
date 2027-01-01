import React, { useEffect, useRef, useState } from 'react'
import ModeButton from '../../ModeButton'
import { askUser } from '../../ask'
import { errorText, post } from '../../site'
import { keyOf, seatOf } from '../../rooms'
import Invite from '../ship/Invite'
import { Answer, Board, Confetti, Picture, useStage } from './Play'
import { DEFAULT_ROOM, ROOM, levels } from './rules.mjs'
import { later, retryDelay } from '../../later'

export const inviteCode = () => (location.pathname+location.search).match(/^\/duoi-hinh-bat-chu\?phong=(\d{6})$/)?.[1]
const POLL = 1000
const levelNames = [['mix', 'Trộn'], ...levels.map(l => [l.id, l.name])]

function Settings({ value, onChange, disabled }) {
  const row = (key, label, options) => <div><b>{label}</b><div className="rebus-chips" role="group" aria-label={label}>{options.map(([v, text]) =>
    <button key={v} type="button" disabled={disabled} aria-pressed={value[key] === v} onClick={() => value[key] !== v && onChange({ ...value, [key]: v })}>{text}</button>)}</div></div>
  return <div className="rebus-settings">
    {row('rounds', 'Số câu', ROOM.rounds.map(n => [n, String(n)]))}
    {row('seconds', 'Mỗi câu', ROOM.seconds.map(n => [n, n + ' giây']))}
    {row('level', 'Độ khó', levelNames)}
    {row('open', 'Phòng', [[false, 'Riêng tư'], [true, 'Công khai']])}
  </div>
}

function Players({ room }) {
  const list = room.phase === 'lobby' ? room.players : [...room.players].sort((a, b) => b.points - a.points)
  return <ol className="rebus-players">{list.map(p => <li key={p.name} className={(p.me ? 'me' : '') + (p.left || p.away ? ' away' : '')}>
    <span>{p.host && '👑 '}{p.name}{p.me && ' (bạn)'}{p.left ? ' · đã rời' : p.away ? ' · mất mạng' : ''}</span>
    {room.phase !== 'lobby' && <b>{p.got !== null && ['play', 'show'].includes(room.phase) && <em>+{p.got}</em>}{p.points}</b>}</li>)}</ol>
}

export default function Room({ sound }) {
  const [seat, setSeat] = useState(() => seatOf('rebus'))
  const [room, setRoom] = useState(null)
  const [endAt, setEndAt] = useState(0)
  const [now, setNow] = useState(Date.now)
  const [code, setCode] = useState(() => inviteCode() || '')
  const [settings, setSettings] = useState(DEFAULT_ROOM)
  const [misses, setMisses] = useState(0)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [offline, setOffline] = useState(false)
  const turn = useRef(0) // Tăng khi gửi hành động, để bỏ câu trả lời cũ của lần hỏi phòng trước đó.
  const sending = useRef(false)

  function receive(state) {
    setRoom(state)
    setEndAt(Date.now() + state.left)
    setNow(Date.now())
    setOffline(false)
  }
  function forget() {
    try { sessionStorage.removeItem(keyOf('rebus')) } catch {}
    setSeat(null)
    setRoom(null)
    setOffline(false)
  }
  useEffect(() => {
    let failures = 0
    if (!seat) return
    let active = true, timer
    async function refresh() {
      const mine = turn.current
      if (!sending.current) try {
        const state = await post('rebus/state', { code: seat.code })
        failures = 0
        if (active && mine === turn.current) receive(state)
      } catch (err) {
        if (!active) return
        if ([403, 404].includes(err.status)) { forget(); return setError('Phòng đã đóng hoặc bạn đã rời phòng.') }
        failures++
        setOffline(true)
      }
      if (active) timer = later(refresh, retryDelay(POLL, failures))
    }
    refresh()
    const clock = setInterval(() => setNow(Date.now()), 250)
    return () => { active = false; timer?.(); clearInterval(clock) }
  }, [seat])
  useEffect(() => {
    const invited = inviteCode()
    if (!invited) return
    history.replaceState(null, '', '/duoi-hinh-bat-chu')
    if (!seat) act('join', { code: invited })
    else if (seat.code !== invited) setError('Bạn đang ở phòng ' + seat.code + '. Hãy rời phòng này rồi mở lại link mời.')
  }, [])
  const question = room && room.match + ':' + room.round
  const stage = useStage(room?.phase === 'play' ? question : null)
  useEffect(() => { setMisses(0) }, [question])
  useEffect(() => {
    if (room?.phase === 'over') sound.play(room.players.find(p => p.me)?.points === Math.max(...room.players.map(p => p.points)) ? 'win' : 'miss')
    else if (room?.phase === 'play') sound.play('flip')
  }, [question, room?.phase])

  async function act(action, body) {
    if (sending.current) return
    sending.current = true
    turn.current++
    setBusy(true)
    setError('')
    try {
      const state = await post('rebus/' + action, { code: seat?.code, ...body })
      if (action === 'leave') return forget()
      if (!seat) {
        const mine = { code: state.code, token: state.token }
        try { sessionStorage.setItem(keyOf('rebus'), JSON.stringify(mine)) } catch {}
        setSeat(mine)
      }
      if (action === 'answer') {
        if (state.wrong) { setMisses(n => n + 1); sound.play('miss') }
        else if (state.late) setError('Đáp án gửi tới sau khi câu này kết thúc.')
        else sound.play('match')
      }
      receive(state)
    } catch (err) {
      if (seat && [403, 404].includes(err.status)) forget()
      setMisses(n => n + 1) // Trả lại các mảnh để gửi lại khi mất mạng.
      setError(errorText(err))
    } finally {
      sending.current = false
      setBusy(false)
    }
  }

  if (!room) return <section className="rebus-card">
    <h2>{seat ? 'Đang vào phòng…' : 'Đua cùng bạn bè'}</h2>
    {seat ? <button onClick={forget}>Quay lại</button> : <>
      <p>2–{ROOM.capacity} người cùng nhìn một hình. Đúng càng sớm càng nhiều điểm.</p>
      <button className="primary" disabled={busy} onClick={() => act('quick')}>{busy ? 'Đang kết nối…' : 'Tìm trận'}</button>
      <form className="rebus-join" onSubmit={e => { e.preventDefault(); act('join', { code }) }}>
        <label htmlFor="rebus-code">Có mã phòng?</label>
        <input type="text" id="rebus-code" inputMode="numeric" autoComplete="off" placeholder="6 chữ số" value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}/>
        <button disabled={busy || code.length !== 6}>Vào phòng</button>
      </form>
      <h3>Tạo phòng mới</h3>
      <Settings value={settings} onChange={setSettings} disabled={busy}/>
      <button disabled={busy} onClick={() => act('create', { settings })}>＋ Tạo phòng</button>
    </>}
    {error && <p role="alert">{error}</p>}
    {offline && <p role="status">Đang thử kết nối lại…</p>}
  </section>

  const { phase, host } = room, seconds = Math.max(0, Math.ceil((endAt - now) / 1000))
  const total = phase === 'show' ? ROOM.reveal : room.settings.seconds
  const others = room.players.filter(p => !p.left && !p.away).length
  const leave = async () => {
    if (!['play', 'show'].includes(phase) || await askUser('Rời phòng giữa ván sẽ tính là thua. Bạn vẫn muốn rời?')) act('leave')
  }
  const begin = label => host ? <button className="primary" disabled={busy || others < 2} onClick={() => act('start')}>{others < 2 ? 'Chờ thêm người…' : label}</button>
    : <p role="status">Chờ chủ phòng bắt đầu…</p>
  const top = Math.max(...room.players.filter(p => !p.left).map(p => p.points))
  const winners = room.players.filter(p => !p.left && top && p.points === top)

  return <div className="rebus-climb">
    <section className="rebus-stage" ref={stage}>
      {phase === 'lobby' && <div className="rebus-card"><Invite code={room.code} path="duoi-hinh-bat-chu" people={room.players.filter(p => !p.left).map(p => ({ name: p.name, off: p.away }))} host={room.players.filter(p => !p.left).findIndex(p => p.host)} me={room.players.filter(p => !p.left).findIndex(p => p.me)} size={ROOM.capacity}/>
        <Settings value={room.settings} disabled={busy || !host} onChange={next => act('settings', { settings: next })}/>{begin('▶ Bắt đầu')}</div>}
      {phase === 'over' && <div className="rebus-card">{winners.some(p => p.me) && <Confetti many/>}<h2>{!winners.length ? 'Chưa ai ghi điểm' : winners.length > 1 ? 'Hòa nhau!' : winners[0].me ? '🏆 Bạn thắng!' : `🏆 ${winners[0].name} thắng!`}</h2>
        <p>{winners.map(p => p.name).join(', ')}{winners.length > 0 && ` · ${top} điểm`}</p>{begin('Chơi lại')}
        {host && <button disabled={busy} onClick={() => act('lobby')}>Về phòng chờ</button>}</div>}
      {(phase === 'play' || phase === 'show') && <>
        <div className="rebus-top"><b>Câu {room.round + 1}/{room.settings.rounds}</b><b className={phase === 'play' && seconds <= 5 ? 'low' : ''}>{phase === 'show' ? 'Tiếp theo sau ' : '⏱ '}{seconds}</b></div>
        <progress max={total} value={Math.max(0, (endAt - now) / 1000)} aria-label="Thời gian còn lại"/>
        <Picture key={question} {...room.picture} words={room.words}/>
        {room.answer ? <div className="rebus-answer" role="status">{room.solved && <Confetti/>}<small>{room.solved ? 'Chính xác!' : 'Hết giờ! Đáp án là'}</small><Answer text={room.answer}/><p>{room.hint}.</p>
          {phase === 'play' && <p>Đang chờ những người còn lại…</p>}</div>
          : <p className="rebus-clue" role="status">{room.hint ? '💡 ' + room.hint + '.' : `Đáp án gồm ${room.board.sizes.length} tiếng. Gợi ý sẽ tự hiện dần.`}</p>}
        <Board id={question} board={room.board} open={room.open} waiting={Boolean(room.answer)} misses={misses} disabled={busy || offline} onAnswer={value => act('answer', { value, match: room.match, round: room.round })}/>
      </>}
      {error && <p role="alert">{error}</p>}
      {offline && <p role="status">Đang kết nối lại…</p>}
    </section>
    <aside className="rebus-map"><p>Phòng <b>{room.code}</b> · {room.players.filter(p => !p.left).length}/{ROOM.capacity} người</p>
      <Players room={room}/><ModeButton disabled={busy} onClick={leave}>Rời phòng</ModeButton></aside>
  </div>
}
