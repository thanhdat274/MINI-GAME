import React, { useEffect, useMemo, useRef, useState } from 'react'
import SoundButton from '../../SoundButton'
import { Choices } from '../../StartScreen'
import Invite from '../ship/Invite'
import EmotePicker, { Reaction } from '../ship/Emotes'
import { xiangqiRequest as request } from './api'
import Table, { REASONS, moveSounds } from './Table'
import Ranking from './Ranking'
import Review from './Review.jsx'
import { RED, BLACK, createGame, current, play } from './rules.mjs'
import { later, retryDelay } from '../../later'

const MINUTES = [[5, '5 phút', '+3 giây mỗi nước'], [10, '10 phút', '+5 giây mỗi nước'], [20, '20 phút', '+10 giây mỗi nước']]
const seatKey = player => JSON.stringify(['xiangqi-room', player.type, player.name])
function readSeat(player) {
  try { return JSON.parse(sessionStorage.getItem(seatKey(player))) } catch { return null }
}
export const hasSeat = player => !!readSeat(player)
export const inviteCode = () => (location.pathname + location.search).match(/^\/co-tuong\?phong=(\d{6})$/)?.[1]

// Chỉ đi thêm các nước mới để quân trượt từ thế cũ, dựng lại từ đầu khi ván đã khác.
function follow(game, moves, deal) {
  // Cờ úp: máy chủ chỉ báo mặt quân đã lật, nên mỗi lần có tin mới thì dựng lại.
  if (deal || game?.deal || !game || game.moves.length > moves.length || !game.moves.every((m, i) => m.from === moves[i][0] && m.to === moves[i][1])) game = createGame({ deal })
  for (const [from, to] of moves.slice(game.moves.length)) game = play(game, { from, to })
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
  return <time className={'xq-clock' + (seconds < 30 ? ' low' : '')}>{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</time>
}

export default function Room({ player, dark, sound, face, faceButton }) {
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
  const [review, setReview] = useState(null)
  const [confirm, setConfirm] = useState('')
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
    setReview(null)
    setConfirm('')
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
    history.replaceState(null, '', location.pathname)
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
  const game = useMemo(() => room && (shown.current = follow(shown.current, early ? [...room.moves, pending.move] : room.moves, room.deal)),
    [room?.round, room?.moves.length, room?.moves.at(-1)?.join(), room?.deal?.join(), early])
  const over = room?.over

  useEffect(() => {
    if (!room) return
    const before = heard.current
    heard.current = { round: room.round, count: game.moves.length, over: !!over }
    if (!before || before.round !== room.round) return
    if (over && !before.over) sound.play(!over.winner ? 'draw' : over.winner === room.color ? 'win' : 'loss', 0.15)
    if (game.moves.length > before.count) moveSounds(sound, game, over)
  }, [game, over])

  const alert = error && <p className="xq-alert" role="alert">{error}</p>
  if (!room) return <section className="xq-setup">
    {seat ? <>
      <p role="status">{offline ? 'Chưa kết nối được máy chủ. Đang thử lại…' : 'Đang vào lại phòng ' + seat.code + '…'}</p>
      <button type="button" onClick={forget}>Bỏ phòng này</button>
    </> : <>
      <h2 className="xq-lobby-title">Phòng online{dark ? ' · Cờ úp' : ''}</h2>
      <Choices title="Thời gian mỗi bên" options={MINUTES} value={minutes} onChange={setMinutes}/>
      <button type="button" className="primary xq-wide" disabled={busy} onClick={() => act('quick', { minutes, dark })}>⚡ Tìm trận</button>
      <p>Ghép ngay với người đang chờ. Chưa có ai thì bạn vào hàng chờ. Có thể gặp người chọn thời gian khác.</p>
      <button type="button" className="xq-wide" disabled={busy} onClick={() => act('create', { minutes, dark })}>Tạo phòng riêng</button>
      <form className="xq-join" onSubmit={e => { e.preventDefault(); act('join', { code }) }}>
        <label htmlFor="xq-code">Đã có mã phòng?</label>
        <div>
          <input id="xq-code" required inputMode="numeric" pattern="[0-9]{6}" autoComplete="off" placeholder="6 chữ số"
            value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}/>
          <button disabled={busy || code.length !== 6}>Vào phòng</button>
        </div>
      </form>
      <div className="xq-actions"><Ranking/><SoundButton sound={sound}/></div>
    </>}
    {alert}
  </section>

  if (!room.names[0] || !room.names[1]) return <section className="xq-setup">
    <h2 className="xq-lobby-title">{room.open ? 'Đang tìm trận' : 'Phòng riêng'}</h2>
    <p role="status">{offline ? 'Mất kết nối. Đang thử lại…' : room.open ? 'Đang tìm đối thủ… Giữ trang này mở để được ghép.' : 'Đang chờ đối thủ vào phòng…'}</p>
    {room.open && <p>Bạn cũng có thể mời thẳng một người bằng mã này:</p>}
    <Invite code={room.code} path="co-tuong" people={room.names.filter(Boolean)} me={0} size={2} rules={[['Kiểu bàn', room.deal ? 'Cờ úp' : 'Cờ tướng thường'], ['Mỗi bên', room.minutes + ' phút'], ['Cộng mỗi nước', room.bonus + ' giây'], ['Bên Đỏ', 'Bốc ngẫu nhiên']]}/>
    <p>Đồng hồ chạy ngay khi đối thủ vào.</p>
    <button type="button" disabled={busy} onClick={() => act('leave')}>{room.open ? 'Thôi tìm' : 'Hủy phòng'}</button>
    {alert}
  </section>

  const { color, again, offer, back } = room
  const at = side => side === RED ? 0 : 1
  const turn = current(game).turn
  const status = over ? (over.reason === 'cancel' ? 'Ván đã hủy' : !over.winner ? 'Hòa cờ' : over.winner === color ? 'Bạn thắng!' : 'Bạn thua')
    : turn === color ? 'Đến lượt bạn' : 'Đối thủ đang nghĩ…'
  const scored = over && over.reason !== 'cancel' &&
    (room.ranked ? 'Đã tính Elo.' : room.deal ? 'Cờ úp có phần may rủi nên không tính Elo.' : 'Ván giao hữu, không tính điểm vì hai bên dùng chung hồ sơ.')
  const detail = offline ? 'Mất kết nối. Đang thử lại…'
    : over ? [REASONS[over.reason] + '.', scored, room.left && over.reason !== 'left' && 'Đối thủ đã rời phòng.'].filter(Boolean).join(' ')
    : [offer === color && 'Đã gửi lời xin hòa.', back === color && 'Đã xin đi lại, chờ đối thủ đồng ý.'].filter(Boolean).join(' ')
  const sure = (action, label) => <button type="button" disabled={busy || action === 'resign' && !!over}
    className={confirm === action ? 'danger' : ''}
    onClick={() => confirm === action || action === 'leave' && over ? act(action) : setConfirm(action)}>
    {confirm === action ? 'Chắc chắn?' : label}</button>
  const ask = (text, action, label) => <div className="xq-ask" role="alert">
    <p><b>{text}</b> Không đồng ý thì cứ đi tiếp.</p>
    <button type="button" disabled={busy} onClick={() => act(action)}>{label}</button>
  </div>

  if (review) return <Review {...review} me={review.color} nameOf={side => review.names[at(side)]} flipped={review.color === BLACK} face={face} faceButton={faceButton} onClose={() => setReview(null)}/>
  return <Table game={game} me={color} over={over} face={face} flipped={color === BLACK !== turned}
    active={!over && !busy && !offline && turn === color} status={status} detail={detail}
    nameOf={side => room.names[at(side)] + (side === color ? ' (bạn)' : '')}
    noteOf={side => <small className="xq-elo">{room.ratings[at(side)] + (over ? room.gains[at(side)] || 0 : 0)}{over && room.gains[at(side)] !== null &&
      <b>{room.gains[at(side)] >= 0 ? '+' : ''}{room.gains[at(side)]}</b>}</small>}
    bubbleOf={side => { const e = room.emotes[at(side)]; return e && <Reaction key={e.id} emote={e.emote}/> }}
    clockOf={side => <Clock left={room.clock[at(side)]} since={room.at} running={!over && turn === side}/>}
    onMove={({ from, to }) => {
      const ply = room.moves.length
      setPending({ round: room.round, ply, move: [from, to] })
      act('move', { ply, from, to })
    }}
    notice={<>
      {alert}
      {!over && offer === -color && ask('Đối thủ xin hòa.', 'draw', 'Đồng ý hòa')}
      {!over && back === -color && ask('Đối thủ xin đi lại nước vừa rồi.', 'back', 'Cho đi lại')}
    </>}
    lead={<>
      {over && !room.left && <button type="button" className="primary xq-wide" disabled={busy || again.includes(color)} onClick={() => act('again')}>
        {again.includes(color) ? 'Đang chờ đối thủ…' : again.length ? 'Đối thủ mời đấu lại: Đồng ý' : '↻ Đấu lại, đổi bên'}</button>}
      {over && !room.deal && game.moves.length > 1 && <button type="button" className="xq-better" onClick={() => setReview({ game, over, color, names: room.names })}>Xem lại ván và nước sai</button>}
    </>}>
    {!room.ranked && !room.deal && <button type="button" disabled={busy || !!over || back !== 0 || game.moves.length < (color === RED ? 1 : 2)} onClick={() => act('back')}>Xin đi lại</button>}
    <button type="button" disabled={busy || !!over || offer !== 0 || game.moves.length < 2} onClick={() => act('draw')}>Xin hòa</button>
    {sure('resign', 'Đầu hàng')}
    <button type="button" onClick={() => setTurned(!turned)}>Xoay bàn</button>
    {faceButton}
    <SoundButton sound={sound}/>
    <Ranking/>
    {!room.left && <EmotePicker send={emote}/>}
    {sure('leave', 'Rời phòng')}
  </Table>
}
