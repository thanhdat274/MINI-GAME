import React, { useEffect, useRef, useState } from 'react'
import ModeButton from '../../ModeButton'
import { askUser } from '../../ask'
import { Board, PIECES, Players, Result } from './Table'
import { SIZES, place, sizeOf, turnsOf } from './rules.mjs'
import Ranking from './Ranking'
import Invite from '../ship/Invite'
import { later, retryDelay } from '../../later'

async function request(action, body) {
  const res = await fetch('/api/reversi/' + action, {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body),
    signal:AbortSignal.timeout?.(8000)
  })
  const data = await res.json()
  if (res.status === 404 && !data.error) throw Object.assign(new Error('Máy chủ chưa hỗ trợ phòng. Hãy mở địa chỉ của phiên yarn dev mới nhất.'),{status:503})
  if (!res.ok) throw Object.assign(new Error(data.error || 'Không thể vào phòng.'), {status:res.status})
  return data
}

function readSeat(key) {
  try { return JSON.parse(sessionStorage.getItem(key)) } catch { return null }
}

export const inviteCode = () => (location.pathname+location.search).match(/^\/co-lat\?phong=(\d{6})$/)?.[1]

export function seatKey(player) {
  return JSON.stringify(['reversi',player.type,player.name])
}

export function hasSeat(player) {
  return Boolean(readSeat(seatKey(player)))
}

export default function Room({player, exit, sound, marks}) {
  const key = seatKey(player)
  const [seat,setSeat] = useState(() => readSeat(key))
  const [room,setRoom] = useState(null)
  const [code,setCode] = useState(() => inviteCode() || '')
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  const [offline,setOffline] = useState(false)
  const [pending,setPending] = useState(null) // quân mình vừa đặt, hiện ngay trong lúc chờ máy chủ
  const inFlight = useRef(false)
  const [slowAt,setSlowAt] = useState(Infinity) // lúc được nhận thắng vì đối thủ không đi
  const [,tick] = useState(0)

  function forget() {
    try { sessionStorage.removeItem(key) } catch {}
    setSeat(null)
    setRoom(null)
    setOffline(false)
  }

  useEffect(() => {
    let failures = 0
    if (!seat) return
    let active = true, timer
    async function refresh() {
      if (!inFlight.current) {
        try {
          const state = await request('state',seat)
          failures = 0
          if (!active) return
          setOffline(false)
          setSlowAt(Date.now()+state.slowIn)
          setRoom(prev => !prev || prev.version < state.version ? state : prev)
        } catch (err) {
          if (!active) return
          if ([403,404].includes(err.status)) {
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

  // Link mời: vào thẳng phòng, trừ khi đang ngồi ở phòng khác.
  useEffect(() => {
    const invited = inviteCode()
    if (!invited) return
    history.replaceState(null,'','/co-lat')
    if (!seat) act('join')
    else if (seat.code !== invited) setError('Bạn đang ở phòng '+seat.code+'. Hãy rời phòng này rồi mở lại link mời.')
  }, [])

  async function act(action, index, size) {
    if (inFlight.current) return
    inFlight.current = true
    setBusy(true)
    setError('')
    if (action === 'move') setPending(place(room.game,index))
    try {
      const state = await request(action, seat ? {...seat,index,size,version:room?.version} : {code,...player})
      if (action === 'leave') {
        forget()
        exit()
        return
      }
      if (!seat) {
        const auth = {code:state.code,token:state.token}
        try { sessionStorage.setItem(key,JSON.stringify(auth)) } catch {}
        setSeat(auth)
      }
      setSlowAt(Date.now()+state.slowIn)
      setRoom(prev => !prev || prev.version <= state.version ? state : prev)
    } catch (err) {
      if (seat && [403,404].includes(err.status)) forget()
      setError(err.status ? err.message : 'Không kết nối được máy chủ. Hãy thử lại.')
    } finally {
      setPending(null)
      setBusy(false)
      inFlight.current = false
    }
  }

  const canWait = Boolean(room) && room.names.length === 2 && !room.game.done && !room.left && room.game.turn !== room.mark
  useEffect(() => {
    if (!canWait) return
    const timer = setInterval(()=>tick(n=>n+1),5000)
    return ()=>clearInterval(timer)
  }, [canWait])
  async function leave() {
    if (room.names.length === 2 && !room.game.done && !room.left && !await askUser(turnsOf(room.game) > 1 ? 'Rời phòng bây giờ sẽ bị tính thua. Rời phòng?' : 'Rời phòng khi ván chưa xong?')) return
    act('leave')
  }

  if (!room) return <div className="rv-entry">
    <h2>{seat || busy ? 'Đang vào phòng…' : 'Chơi online'}</h2>
    {seat ? <button onClick={forget}>Quay lại chọn phòng</button> : <>
      <p>Tìm một người đang chờ, hoặc tạo phòng riêng rồi gửi mã cho bạn bè.</p>
      <button disabled={busy} className="primary" onClick={()=>act('quick')}>⚡ Tìm trận nhanh</button>
      <button disabled={busy} onClick={()=>act('create')}>＋ Tạo phòng riêng</button>
      <form onSubmit={e=>{e.preventDefault();act('join')}}>
        <label htmlFor="rv-code">Hoặc nhập mã phòng</label>
        <div>
          <input type="text" id="rv-code" required inputMode="numeric" autoComplete="off" pattern="[0-9]{6}" placeholder="6 chữ số"
            value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,'').slice(0,6))}/>
          <button disabled={busy || code.length !== 6}>Vào phòng</button>
        </div>
      </form>
    </>}
    {error && <p role="alert">{error}</p>}
    {offline && <p>Đang thử kết nối lại…</p>}
    <Ranking mode="room"/>
  </div>

  const {mark,again,left} = room
  const game = pending || room.game
  const waiting = room.names.length < 2, size = sizeOf(game.cells), board = size+' × '+size
  const names = room.names.map(name => name || 'Chờ đối thủ')
  if (waiting) names.push('Chờ đối thủ')
  const mine = game.turn === mark
  const slow = canWait && !offline && Date.now() >= slowAt
  const passed = game.passed && (game.passed === mark ? 'Bạn hết nước đi nên mất lượt. ' : 'Đối thủ hết nước đi. ')
  const title = !game.winner ? 'Hòa cờ!' : game.winner === mark ? 'Bạn thắng!' : 'Bạn thua!'
  const message = offline ? 'Đang kết nối lại…' : waiting ? 'Đang chờ người thứ hai…' :
    left && !game.done ? (left === mark ? 'Bạn thua vì đi quá lâu.' : 'Đối thủ đã bỏ ván.'+(room.forfeit ? ' Bạn thắng!' : '')) :
    game.done ? title : passed + (mine ? 'Đến lượt bạn · Quân ' : 'Chờ đối thủ · Quân ') + PIECES[game.turn].toLowerCase()

  const rematch = <button className="primary" disabled={busy || again.includes(mark)} onClick={()=>act('again')}>
    {again.includes(mark) ? 'Chờ đối thủ đồng ý…' : again.length ? 'Đồng ý chơi lại' : 'Mời chơi lại · Đổi màu quân'}
  </button>
  return <>
    <div className="rv-top">
      {waiting && <Invite code={room.code} path="co-lat" people={room.names.filter(Boolean)} me={0} size={2} busy={busy} change={room.open ? undefined : v=>act('board',undefined,v.size)}
        rules={[room.open ? ['Cỡ bàn', board] : ['Cỡ bàn', size, SIZES.map(n=>[n,n+' × '+n]), 'size'], ['Màu quân', 'Đổi sau mỗi ván']]}/>}
      <Players game={game} names={names} mark={mark}/>
      <p className="rv-turn" role="status">{message}</p>
      {slow && <div className="rv-slow"><p>Đối thủ đã hơn 2 phút chưa đi.</p><button className="primary" disabled={busy} onClick={()=>act('claim')}>{turnsOf(game) > 1 ? 'Nhận thắng' : 'Kết thúc ván'}</button></div>}
      {error && <p role="alert">{error}</p>}
    </div>
    <Board game={game} sound={sound} mark={mark} marks={marks} disabled={busy || offline || waiting || !mine || Boolean(left)} onMove={index=>act('move',index)}/>
    <div className="rv-side">
      {game.done && !left && !pending && rematch}
      {!waiting && <p className="rv-code">Bàn {board} · Mã phòng <strong>{room.code}</strong></p>}
      {!waiting && !room.ranked && <p>Ván giao hữu. Cần hai người khác nhau để tính điểm.</p>}
      <Ranking mode="room" size={size}/>
      <ModeButton disabled={busy} onClick={leave}>Rời phòng</ModeButton>
    </div>
    {left && room.forfeit && !game.done && <Result sound={sound} game={game} names={names} title={left === mark ? 'Bạn thua!' : 'Bạn thắng!'} bad={left === mark}
      winner={left === 'B' ? 'W' : 'B'} mode={'Phòng '+room.code+' · '+board} error={error}>
      <p>{left === mark ? 'Bạn đi quá lâu nên đối thủ đã nhận thắng.' : 'Đối thủ đã bỏ ván.'}{room.ranked ? ' Đã lưu kết quả.' : ''}</p>
      <button className="primary" disabled={busy} onClick={leave}>Rời phòng</button></Result>}
    {game.done && !pending && <Result sound={sound} game={game} names={names} title={title} bad={game.winner !== mark} mode={'Phòng '+room.code+' · '+board} error={error}>
      <p>{room.ranked ? 'Đã lưu kết quả cho cả hai người.' : 'Ván giao hữu · Không tính điểm'}</p>
      {left ? <p>Đối thủ đã rời phòng.</p> : rematch}</Result>}
  </>
}
