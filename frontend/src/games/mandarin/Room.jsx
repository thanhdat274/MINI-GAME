import React, { useEffect, useRef, useState } from 'react'
import ModeButton from '../../ModeButton'
import { askUser } from '../../ask'
import { errorText, post } from '../../site'
import { keyOf, seatOf } from '../../rooms'
import Invite from '../ship/Invite'
import GameSelect from '../../ui/GameSelect'
import { Hint, Speed, Table, Ways, tell, useFilm, wayOf } from './Table'
import { SEATS, moves, turned, winner } from './rules.mjs'
import { standing } from './standing.mjs'
import { later, retryDelay } from '../../later'

export const inviteCode = () => (location.pathname+location.search).match(/^\/o-an-quan\?phong=(\d{6})$/)?.[1]
export const hasSeat = () => Boolean(seatOf('mandarin'))
const POLL = 850

export default function Room({ sound, speed, setSpeed, earn }) {
  const [seat, setSeat] = useState(() => seatOf('mandarin'))
  const [room, setRoom] = useState(null)
  const [board, setBoard] = useState(null) // Ván đang vẽ, có thể chậm hơn `room` khi còn diễn: { round, game }
  const [code, setCode] = useState(() => inviteCode() || '')
  const [protect, setProtect] = useState(true)
  const [size, setSize] = useState(2)
  const [chosen, setChosen] = useState(0)
  const [news, setNews] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [offline, setOffline] = useState(false)
  const [slowAt, setSlowAt] = useState(Infinity)
  const [now, setNow] = useState(Date.now)
  const sending = useRef(false), result = useRef(null)

  const me = room?.seat ?? 0
  const seats = room?.size || 2, order = Array.from({ length: seats }, (_, i) => (me + i) % seats) // Mình luôn ngồi dưới.
  const names = room ? order.map(i => room.names[i] || (seats > 2 ? 'Chờ người' : 'Chờ đối thủ')) : []
  const out = order.flatMap((from, i) => room?.out?.includes(from) ? [i] : [])
  const film = useFilm(sound, speed, (next, frames) => {
    setNews(tell(names, Math.max(0, Math.floor((frames[0].at) / 6)), next, frames))
    setBoard(b => ({ ...b, game: next }))
    if (next.done) { const won = winner(next); sound.play(!won ? 'draw' : won < 0 ? 'loss' : 'victory') }
  })

  function forget() {
    try { sessionStorage.removeItem(keyOf('mandarin')) } catch {}
    setSeat(null)
    setRoom(null)
    setBoard(null)
    setOffline(false)
    setNews('')
    film.stop()
  }
  function receive(state) {
    setRoom(prev => !prev || prev.version <= state.version ? state : prev)
    setSlowAt(Date.now() + state.slowIn)
  }

  useEffect(() => {
    let failures = 0
    if (!seat) return
    let active = true, timer
    async function refresh() {
      if (!sending.current) {
        try {
          const state = await post('mandarin/state', seat)
          failures = 0
          if (!active) return
          setOffline(false)
          if (!sending.current) receive(state)
        } catch (err) {
          if (!active) return
          if ([403, 404].includes(err.status)) {
            forget()
            return setError('Phòng đã đóng. Bạn có thể tạo hoặc vào phòng khác.')
          }
          failures++
          setOffline(true)
        }
        setNow(Date.now())
      }
      if (active) timer = later(refresh, retryDelay(POLL, failures))
    }
    refresh()
    return () => { active = false; timer?.() }
  }, [seat])

  // Đuổi theo máy chủ: diễn lại từng nước còn thiếu, thiếu quá nhiều hoặc sang ván mới thì nhảy thẳng tới.
  useEffect(() => {
    if (!room || film.frame) return
    const { round, game, seat: side } = room, jump = () => { setBoard({ round, game: turned(game, side) }); setChosen(0) }
    if (!board || board.round !== round) { setNews(''); return jump() }
    const behind = game.turns - board.game.turns
    if (behind <= 0) return
    const [from, dir] = room.moves.at(-behind) || []
    if (from === undefined || !film.roll(board.game, turned.at(from, side, room.size || 2), dir)) return jump()
    setChosen(0)
  }, [room, board, film.frame])

  // Link mời: vào thẳng phòng, trừ khi đang ngồi ở phòng khác.
  useEffect(() => {
    const invited = inviteCode()
    if (!invited) return
    history.replaceState(null, '', '/o-an-quan')
    if (!seat) act('join', { code: invited })
    else if (seat.code !== invited) setError('Bạn đang ở phòng ' + seat.code + '. Hãy rời phòng này rồi mở lại link mời.')
  }, [])

  async function act(action, body) {
    if (sending.current) return
    sending.current = true
    setBusy(true)
    setError('')
    try {
      const state = await post('mandarin/' + action, { ...seat, ...body })
      if (action === 'leave') return forget()
      if (!seat) {
        const mine = { code: state.code, token: state.token }
        try { sessionStorage.setItem(keyOf('mandarin'), JSON.stringify(mine)) } catch {}
        setSeat(mine)
      }
      receive(state)
    } catch (err) {
      if (action === 'leave' && err.status === 404) return forget()
      if (seat && [403, 404].includes(err.status)) forget()
      // Nước đi chưa tới máy chủ thì trả bàn về như cũ.
      if (action === 'move') { film.stop(); setBoard(null) }
      setError(errorText(err))
    } finally {
      sending.current = false
      setBusy(false)
    }
  }

  const game = board?.game
  const over = Boolean(room) && (room.game.done || room.left !== null)
  const waiting = Boolean(room) && room.names.length < seats
  const settled = game && !film.frame && board.round === room.round && game.turns === room.game.turns
  const open = settled && !waiting && !over && !busy && !offline && game.turn === 0 && !out.includes(0) ? [...new Set(moves(game).map(([at]) => at))] : []
  function go(at, way) {
    if (!open.includes(at)) return
    const dir = wayOf(at, way)
    film.roll(game, at, dir) // Rải ngay, không chờ mạng.
    setChosen(0)
    setNews('')
    act('move', { from: turned.back(at, me, seats), dir, version: room.version })
  }
  const show = settled && over
  useEffect(() => {
    if (show && room.game.done && room.counted) earn('online', undefined, room.round)
  }, [show, room?.round, room?.counted])
  useEffect(() => { if (show) result.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [show])

  if (!room) return <section className="oaq-lobby">
    <h2>{seat ? 'Đang kết nối lại…' : 'Chơi cùng bạn'}</h2>
    {seat ? <button onClick={forget}>Quay lại chọn phòng</button> : <>
      <button disabled={busy} className="primary" onClick={() => act('quick')}>{busy ? 'Đang kết nối…' : 'Tìm trận'}</button>
      <p>Ghép với người đang chờ. Chưa có ai thì mở phòng công khai để người khác vào.</p>
      <div className="oaq-private">
        <button disabled={busy} onClick={() => act('create', { protect, size })}>＋ Tạo phòng riêng</button>
        <GameSelect label="Số người" value={size} options={SEATS.map(n => [n, n + ' người'])} onChange={setSize}/>
        <label><input type="checkbox" checked={protect} onChange={e => setProtect(e.target.checked)}/> Cấm ăn quan non</label>
      </div>
      <form onSubmit={e => { e.preventDefault(); act('join', { code }) }}>
        <label htmlFor="oaq-code">Hoặc nhập mã phòng</label>
        <input type="text" id="oaq-code" required inputMode="numeric" autoComplete="off" pattern="[0-9]{6}" placeholder="6 chữ số" value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}/>
        <button disabled={busy || code.length !== 6}>Vào phòng</button>
      </form>
    </>}
    {error && <p role="alert">{error}</p>}
    {offline && <p role="status">Đang thử kết nối lại…</p>}
  </section>
  if (!game) return <p role="status">Đang vào phòng…</p>

  const gone = room.left !== null && !room.game.done
  const won = room.results ? room.results[me] : winner(game)
  const title = gone ? (room.left === me ? 'Bạn thua!' : room.counted ? 'Bạn thắng!' : 'Ván đã dừng') : !won ? 'Hòa rồi!' : won > 0 ? 'Bạn thắng!' : 'Bạn thua!'
  const status = offline ? 'Đang kết nối lại…' : out.includes(0) ? 'Bạn đi quá lâu nên máy đang đi thay.' : waiting ? (seats > 2 ? `Đang chờ thêm ${seats - room.names.length} người…` : 'Đang chờ người thứ hai…') : film.frame ? `${names[game.turn]} đang rải quân…` :
    chosen ? 'Chọn hướng rải' : game.turn === 0 ? 'Đến lượt bạn: chọn một ô có dân' : `Đang chờ ${names[game.turn]} đi…`
  const slow = !waiting && !over && settled && game.turn > 0 && !out.includes(0) && now >= slowAt
  const agreed = room.again.includes(me)
  const leave = async () => {
    const costly = !over && !waiting && !out.includes(0) && (seats > 2 || room.game.turns > 1) && room.ranked
    if (!costly || await askUser('Rời phòng giữa ván sẽ tính là thua. Bạn vẫn muốn rời?')) act('leave')
  }

  return <>
    {waiting ? <div className="oaq-invite"><Invite code={room.code} path="o-an-quan" people={room.names.filter(Boolean)} me={me} size={seats} busy={busy} change={me ? undefined : next => act('configure', next)}
      rules={[['Số người', seats, SEATS.filter(n => n >= room.names.length).map(n => [n, n + ' người']), 'size'],
        ['Quan non', room.game.protect, [[true, 'Không được ăn'], [false, 'Được ăn']], 'protect'], ['Tính điểm', new Set(room.names).size === room.names.length ? 'Có' : 'Ván giao hữu']]}/></div>
      : <p className="oaq-code">Phòng <strong>{room.code}</strong>{!room.ranked && ' · Ván giao hữu, không tính điểm'}{!room.game.protect && ' · Được ăn quan non'}</p>}
    <Table game={game} frame={film.frame} names={names} out={out} over={waiting || (settled && over)} active={open} chosen={chosen}
      onChoose={at => setChosen(chosen === at ? 0 : at)} onPlay={go}/>
    {show ? <section className="oaq-result" ref={result}>
      <h2>{title}</h2>
      <p>{standing(game, names)}</p>
      {gone && <p>{seats > 2 ? 'Những người khác đã rời ván.' : room.left === me ? 'Bạn đi quá lâu nên đối thủ đã nhận thắng.' : names[1] + ' đã rời ván.'}</p>}
      <p>{room.counted ? seats > 2 ? 'Đã lưu kết quả cho mọi người.' : 'Đã lưu kết quả cho cả hai người.' : 'Ván này không tính điểm.'}</p>
      {room.left === null ? <button className="primary" disabled={busy || agreed || out.includes(0)} onClick={() => act('again')}>
        {agreed ? (seats > 2 ? `Đã đồng ý ${room.again.length}/${seats - out.length}` : 'Chờ đối thủ đồng ý…') : room.again.length ? 'Đồng ý chơi lại' : 'Mời chơi lại'}</button>
        : room.game.done && <p>{names[1]} đã rời phòng.</p>}
    </section> : !waiting && <Ways seats={seats} chosen={open.includes(chosen) ? chosen : 0} go={go}/>}
    {!show && <p className="oaq-status" role="status">{status}{news && !film.frame && <small>{news}</small>}</p>}
    {error && <p role="alert">{error}</p>}
    {slow && <div className="oaq-slow"><p>{names[game.turn]} đã hơn 2 phút chưa đi.</p><button disabled={busy} onClick={() => act('claim')}>{seats > 2 ? 'Cho máy đi thay' : 'Nhận thắng'}</button></div>}
    {!show && !waiting && <Hint seats={seats}/>}
    <div className="oaq-tools"><Speed value={speed} onChange={setSpeed}/><ModeButton disabled={busy} onClick={leave}>Rời phòng</ModeButton></div>
  </>
}
