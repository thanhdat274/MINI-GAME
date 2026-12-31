import React, { useEffect, useMemo, useRef, useState } from 'react'
import SoundButton from '../../SoundButton'
import Invite from '../ship/Invite'
import EmotePicker, { Reaction } from '../ship/Emotes'
import { chessRequest as request } from './api'
import Table, { REASONS } from './Table'
import Review from './Review.jsx'
import Ranking from './Ranking'
import { createGame, current, play, WHITE, BLACK } from './rules.mjs'
import { later, retryDelay } from '../../later'

const MINUTES = { 5: 3, 10: 5, 30: 10 }
const seatKey = player => JSON.stringify(['chessRoom', player.type, player.name])
function readSeat(player) {
  try { return JSON.parse(sessionStorage.getItem(seatKey(player))) } catch { return null }
}
export const hasSeat = player => !!readSeat(player)
export const inviteCode = () => (location.pathname+location.search).match(/^\/co-vua(?:-[23]d)?\?phong=(\d{6})$/)?.[1]

// Chỉ đi thêm các nước mới để quân cờ trượt từ thế cũ, dựng lại từ đầu khi ván đã khác.
const same = (m, [from, to, promo]) => m.from === from && m.to === to && m.promo === promo
function follow(game, moves, back) {
  if (!game || game.back !== back || game.moves.length > moves.length || !game.moves.every((m, i) => same(m, moves[i]))) game = { ...createGame(undefined, back), back }
  for (const [from, to, promo] of moves.slice(game.moves.length)) game = play(game, { from, to, promo })
  return game
}

function Clock({ left, since, running }) {
  const [, tick] = useState(0)
  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => tick(n => n + 1), 200)
    return () => clearInterval(timer)
  }, [running])
  const seconds = Math.ceil(Math.max(0, left - (running ? performance.now() - since : 0)) / 1000)
  return <time className={'chess-clock' + (seconds < 30 ? ' low' : '')}>{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</time>
}

export default function Room({ player, fischer, sound, view, setView, look, looks, onFinish, children }) {
  const key = seatKey(player)
  const [seat, setSeat] = useState(() => readSeat(player))
  const [room, setRoom] = useState(null)
  const [pending, setPending] = useState(null)
  const [code, setCode] = useState('')
  const [minutes, setMinutes] = useState(10)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [offline, setOffline] = useState(false)
  const [turned, setTurned] = useState(false)
  const [confirm, setConfirm] = useState('')
  const [review, setReview] = useState(null)
  const inFlight = useRef(false)
  const shown = useRef(null)
  const heard = useRef(null)

  const receive = state => setRoom(prev => prev && prev.code === state.code && prev.version >= state.version ? prev : { ...state, at: performance.now() })
  function forget() {
    try { sessionStorage.removeItem(key) } catch {}
    setSeat(null)
    setRoom(null)
    setPending(null)
    setOffline(false)
    setTurned(false)
    setConfirm('')
    setReview(null)
    heard.current = null
  }

  useEffect(() => {
    let failures = 0
    if (!seat) return
    let active = true, timer
    async function refresh() {
      if (!inFlight.current) {
        try {
          const state = await request('state', seat)
          failures = 0
          if (!active) return
          setOffline(false)
          receive(state)
        } catch (err) {
          if (!active) return
          if ([403, 404].includes(err.status)) {
            forget()
            setError('Phòng đã đóng. Bạn có thể tạo hoặc vào phòng khác.')
            return
          }
          failures++
          setOffline(true)
        }
      }
      if (active) timer = later(refresh, retryDelay(850, failures))
    }
    refresh()
    return () => { active = false; timer?.() }
  }, [seat])

  async function act(action, extra) {
    if (inFlight.current) return
    inFlight.current = true
    sound.prepare()
    setBusy(true)
    setError('')
    setConfirm('')
    try {
      const state = await request(action, seat ? { ...seat, round: room?.round, ...extra } : { ...player, ...extra })
      if (action === 'leave') return forget()
      if (!seat) {
        const auth = { code: state.code, token: state.token }
        try { sessionStorage.setItem(key, JSON.stringify(auth)) } catch {}
        setSeat(auth)
      }
      receive(state)
    } catch (err) {
      if (seat && [403, 404].includes(err.status)) forget()
      setError(err.status ? err.message : 'Không kết nối được máy chủ. Hãy thử lại.')
    } finally {
      setPending(null)
      setBusy(false)
      inFlight.current = false
    }
  }

  // Gửi riêng để không khóa bàn cờ khi đang đến lượt.
  const emote = emote => request('emote', { ...seat, emote }).then(receive, err => setError(err.status ? err.message : 'Không gửi được biểu cảm.'))

  // Link mời: vào thẳng phòng, trừ khi đang ngồi ở phòng khác.
  const accept = useRef(null)
  accept.current = () => {
    const invited = inviteCode()
    if (!invited) return
    history.replaceState(null, '', (location.pathname+location.search).split('?')[0])
    if (!seat) { setCode(invited); act('join', { code: invited }) }
    else if (seat.code !== invited) setError('Bạn đang ở phòng ' + seat.code + '. Hãy rời phòng này rồi mở lại link mời.')
  }
  useEffect(() => {
    const open = () => accept.current()
    open()
    window.addEventListener('popstate', open)
    return () => window.removeEventListener('popstate', open)
  }, [])

  // Nước vừa đi hiện ngay, không chờ máy chủ trả lời.
  const early = pending && room && pending.round === room.round && pending.ply === room.moves.length
  const game = useMemo(() => {
    if (!room) return null
    return shown.current = follow(shown.current, early ? [...room.moves, pending.move] : room.moves, room.back || undefined)
  }, [room?.round, room?.moves.length, early])
  const over = room?.over

  useEffect(() => {
    if (!room) return
    const before = heard.current
    heard.current = { round: room.round, count: game.moves.length, over: !!over }
    if (!before || before.round !== room.round) return
    if (over && !before.over) sound.play(!over.winner ? 'draw' : over.winner === room.color ? 'win' : 'loss', 0.15)
    if (game.moves.length > before.count) sound.play('move')
  }, [game, over])
  useEffect(() => { if (over) onFinish?.() }, [!!over, room?.round])

  if (!room) return <main className="chess-page">
    <section className="chess-setup">
      <h1>{fischer ? 'Cờ vua 960' : 'Cờ vua'}</h1>
      {seat ? <>
        <p role="status">{offline ? 'Chưa kết nối được máy chủ. Đang thử lại…' : 'Đang vào lại phòng ' + seat.code + '…'}</p>
        <button type="button" onClick={forget}>Bỏ phòng này</button>
      </> : <>
        {children}
        <h2>Thời gian mỗi bên</h2>
        <div className="chess-options" role="group" aria-label="Thời gian mỗi bên">
          {Object.entries(MINUTES).map(([value, bonus]) => <button type="button" key={value} aria-pressed={minutes === Number(value)}
            onClick={() => setMinutes(Number(value))}>{value} phút<small>+{bonus} giây mỗi nước</small></button>)}
        </div>
        <button type="button" className="chess-start" disabled={busy} onClick={() => act('quick', { minutes, fischer })}>Chơi nhanh</button>
        <p>Ghép ngay với người đang chờ. Chưa có ai thì bạn vào hàng chờ. Có thể gặp người chọn thời gian khác.</p>
        <button type="button" className="chess-wide" disabled={busy} onClick={() => act('create', { minutes, fischer })}>Tạo phòng riêng</button>
        <form className="chess-join" onSubmit={e => { e.preventDefault(); act('join', { code }) }}>
          <label htmlFor="chess-code">Đã có mã phòng?</label>
          <div>
            <input id="chess-code" required inputMode="numeric" pattern="[0-9]{6}" autoComplete="off" placeholder="6 chữ số"
              value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}/>
            <button disabled={busy || code.length !== 6}>Vào phòng</button>
          </div>
        </form>
        <div className="chess-actions"><Ranking/>{looks}</div>
      </>}
      {error && <p className="chess-alert" role="alert">{error}</p>}
    </section>
  </main>

  if (!room.names[0] || !room.names[1]) return <main className="chess-page">
    <section className="chess-setup">
      <h1>{room.open ? 'Chơi nhanh' : room.back ? 'Phòng Cờ 960' : 'Phòng cờ vua'}</h1>
      <p role="status">{offline ? 'Mất kết nối. Đang thử lại…' : room.open ? 'Đang tìm đối thủ… Giữ trang này mở để được ghép.' : 'Đang chờ đối thủ vào phòng…'}</p>
      {room.open && <p>Bạn cũng có thể mời thẳng một người bằng mã này:</p>}
      <Invite code={room.code} path="co-vua" people={room.names.filter(Boolean)} me={0} size={2} rules={[['Kiểu bàn', room.back ? 'Cờ 960' : 'Cờ vua thường'], ['Mỗi bên', room.minutes + ' phút'], ['Cộng mỗi nước', room.bonus + ' giây'], ['Màu quân', 'Bốc ngẫu nhiên']]}/>
      <p>Đồng hồ chạy ngay khi đối thủ vào.</p>
      <button type="button" disabled={busy} onClick={() => act('leave')}>{room.open ? 'Thôi tìm' : 'Hủy phòng'}</button>
      {error && <p className="chess-alert" role="alert">{error}</p>}
    </section>
  </main>

  const { color, again, offer } = room
  const nameOf = side => room.names[side === WHITE ? 0 : 1] + (side === color ? ' (bạn)' : '')
  const at = side => side === WHITE ? 0 : 1
  const turn = current(game).turn
  const status = over ? (over.reason === 'cancel' ? 'Ván đã hủy' : !over.winner ? 'Hòa cờ' : over.winner === color ? 'Bạn thắng' : 'Bạn thua')
    : turn === color ? 'Đến lượt bạn' : 'Đối thủ đang nghĩ…'
  const scored = over && over.reason !== 'cancel' &&
    (room.ranked ? 'Đã tính Elo.' : room.back ? 'Ván Cờ 960 không tính Elo.' : 'Ván giao hữu, không tính điểm vì hai bên dùng chung hồ sơ.')
  const detail = offline ? 'Mất kết nối. Đang thử lại…'
    : over ? [REASONS[over.reason] + '.', scored, room.left && over.reason !== 'left' && 'Đối thủ đã rời phòng.'].filter(Boolean).join(' ')
    : offer === color ? 'Đã gửi lời xin hòa.' : ''
  const sure = (action, label) => <button type="button" disabled={busy || action === 'resign' && !!over}
    className={confirm === action ? 'danger' : ''}
    onClick={() => confirm === action || action === 'leave' && over ? act(action) : setConfirm(action)}>
    {confirm === action ? 'Chắc chắn?' : label}</button>

  if (review) return <Review {...review} nameOf={side => review.names[at(side)]} view={view} setView={setView} look={look} onClose={() => setReview(null)}/>

  return <Table look={look} game={game} over={over} view={view} setView={setView} flipped={color === BLACK !== turned}
    active={!over && !busy && !offline && turn === color} nameOf={nameOf} status={status} detail={detail}
    noteOf={side => <small className="chess-elo">{room.ratings[at(side)] + (over ? room.gains[at(side)] || 0 : 0)}{over && room.gains[at(side)] !== null &&
      <b>{room.gains[at(side)] >= 0 ? '+' : ''}{room.gains[at(side)]}</b>}</small>}
    bubbleOf={side => { const e = room.emotes[at(side)]; return e && <Reaction key={e.id} emote={e.emote}/> }}
    clockOf={side => <Clock left={room.clock[side === WHITE ? 0 : 1]} since={room.at} running={!over && turn === side}/>}
    onMove={({ from, to, promo = 0 }) => {
      const ply = room.moves.length
      setPending({ round: room.round, ply, move: [from, to, promo] })
      act('move', { ply, from, to, promo })
    }}
    lead={<>
      {error && <p className="chess-alert" role="alert">{error}</p>}
      {over && !room.left && <button type="button" className="chess-start" disabled={busy || again.includes(color)} onClick={() => act('again')}>
        {again.includes(color) ? 'Đang chờ đối thủ…' : again.length ? 'Đối thủ mời đấu lại: Đồng ý' : 'Đấu lại, đổi màu quân'}</button>}
      {over && game.moves.length > 0 && <button type="button" className="chess-better" onClick={() =>
        setReview({ game, over, flipped: color === BLACK, names: room.names })}>Xem lại ván và nước sai</button>}
      {!over && offer === -color && <div className="chess-resume">
        <p>Đối thủ xin hòa. Đi tiếp nếu bạn không đồng ý.</p>
        <button type="button" disabled={busy} onClick={() => act('draw')}>Đồng ý hòa</button>
      </div>}
    </>}>
    <button type="button" disabled={busy || !!over || offer !== 0 || game.moves.length < 2} onClick={() => act('draw')}>Xin hòa</button>
    {sure('resign', 'Đầu hàng')}
    <button type="button" onClick={() => setTurned(!turned)}>Xoay bàn</button>
    <SoundButton sound={sound}/>
    <Ranking/>
    {!room.left && <EmotePicker send={emote}/>}
    {sure('leave', 'Rời phòng')}
  </Table>
}
