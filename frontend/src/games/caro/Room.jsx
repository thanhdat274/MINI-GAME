import React, { useEffect, useRef, useState } from 'react'
import ModeButton from '../../ModeButton'
import { askUser } from '../../ask'
import { Board, Players, Result } from './Table'
import { place } from './rules.mjs'
import Ranking from './Ranking'
import Invite from '../ship/Invite'
import { later, retryDelay } from '../../later'

async function request(action, body) {
  const res = await fetch('/api/caro/' + action, {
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

export const inviteCode = () => (location.pathname+location.search).match(/^\/co-caro\?phong=(\d{6})$/)?.[1]

export function seatKey(player) {
  return JSON.stringify(['caro',player.type,player.name])
}

export function hasSeat(player) {
  return Boolean(readSeat(seatKey(player)))
}

export default function Room({player, exit, sound, block, renju}) {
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
    history.replaceState(null,'','/co-caro')
    if (!seat) act('join')
    else if (seat.code !== invited) setError('Bạn đang ở phòng '+seat.code+'. Hãy rời phòng này rồi mở lại link mời.')
  }, [])

  async function act(action, index) {
    if (inFlight.current) return
    inFlight.current = true
    setBusy(true)
    setError('')
    if (action === 'move') setPending(place(room.game,index))
    try {
      const state = await request(action, seat ? {...seat,index,version:room?.version} : {code,block,renju,...player})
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
    if (room.names.length === 2 && !room.game.done && !room.left && !await askUser(room.game.cells.filter(Boolean).length > 1 ? 'Rời phòng bây giờ sẽ bị tính thua. Rời phòng?' : 'Rời phòng khi ván chưa xong?')) return
    act('leave')
  }

  if (!room) return <div className="room-entry">
    <h2>{seat ? 'Đang kết nối lại…' : 'Chơi cùng bạn'}</h2>
    {seat ? <button onClick={forget}>Quay lại chọn phòng</button> : <>
      <p>Hai người mở cùng trang Chơi Vui. Một người tạo phòng và gửi mã cho người còn lại.</p>
      <button disabled={busy} className="primary" onClick={()=>act('create')}>{busy ? 'Đang kết nối…' : '＋ Tạo phòng mới'}</button>
      <form onSubmit={e=>{e.preventDefault();act('join')}}>
        <label htmlFor="room-code">Hoặc nhập mã phòng</label>
        <div className="row">
          <input type="text" id="room-code" required inputMode="numeric" pattern="[0-9]{6}" placeholder="6 chữ số"
            value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,'').slice(0,6))}/>
          <button disabled={busy || code.length !== 6}>Vào phòng</button>
        </div>
      </form>
    </>}
    {error && <p role="alert">{error}</p>}
    {offline && <p>Đang thử kết nối lại…</p>}
    <Ranking mode="room"/>
  </div>

  const {names,mark,again,left} = room
  const game = pending || room.game
  const waiting = names.length < 2
  const mine = game.turn === mark
  const slow = canWait && !offline && Date.now() >= slowAt
  const message = offline ? 'Đang kết nối lại…' : waiting ? 'Đang chờ người thứ hai…' :
    left && !game.done ? (left === mark ? 'Bạn thua vì đi quá lâu.' : 'Đối thủ đã bỏ ván.'+(room.forfeit ? ' Bạn thắng!' : '')) :
    game.done ? (!game.line.length ? 'Hòa cờ!' : game.cells[game.last] === mark ? 'Bạn thắng!' : 'Đối thủ thắng!') :
    mine ? 'Đến lượt bạn · ' + mark : 'Chờ đối thủ đi quân ' + game.turn

  const rematch = <button className="primary" disabled={busy || again.includes(mark)} onClick={()=>act('again')}>
    {again.includes(mark) ? 'Chờ đối thủ đồng ý…' : again.length ? 'Đồng ý chơi lại' : 'Mời chơi lại'}
  </button>
  return <>
    <aside>
      {waiting ? <Invite code={room.code} path="co-caro" people={names.filter(Boolean)} me={0} size={2} rules={[['Luật thắng', game.renju ? 'Renju' : game.block ? 'Chặn hai đầu' : '5 quân liền'], ['Lượt đầu', 'Đổi sau mỗi ván']]}/> : <div className="room-id">Mã phòng <strong>{room.code}</strong></div>}
      <Players game={game} names={[names[0],names[1] || 'Chờ đối thủ']} mark={mark}/>
      <p className="turn" role="status">{message}</p>
      {game.block && <p>Luật chặn hai đầu: đúng 5 quân mà bị chặn cả hai đầu thì chưa thắng.</p>}
      {game.renju && <p>Luật Renju: X phải đúng 5 quân và không được đi vào ô cấm, O từ 5 quân là thắng.</p>}
      {error && <p role="alert">{error}</p>}
      {game.done && !left && !pending && rematch}
      {slow && <><p>Đối thủ đã hơn 2 phút chưa đi.</p><button className="primary claim" disabled={busy} onClick={()=>act('claim')}>{game.cells.filter(Boolean).length > 1 ? 'Nhận thắng' : 'Kết thúc ván'}</button></>}
      {!waiting && !room.ranked && <p>Ván giao hữu. Cần hai hồ sơ khác nhau trong phòng mới để tính điểm.</p>}
      <Ranking mode="room"/>
      <ModeButton disabled={busy} onClick={leave}>Rời phòng</ModeButton>
    </aside>
    <Board game={game} sound={sound} mark={mark} disabled={busy || offline || waiting || !mine || Boolean(left)} onMove={index=>act('move',index)}/>
    {left && room.forfeit && <Result sound={sound} game={game} title={left === mark ? 'Bạn thua!' : 'Bạn thắng!'} winner={left === 'X' ? 'O' : 'X'} mode={'Phòng '+room.code} error={error}>
      <p>{left === mark ? 'Bạn đi quá lâu nên đối thủ đã nhận thắng.' : 'Đối thủ đã bỏ ván.'}{room.ranked ? ' Đã lưu kết quả.' : ''}</p>
      <button className="primary" disabled={busy} onClick={leave}>Rời phòng</button></Result>}
    {game.done && !pending && <Result sound={sound} game={game} title={game.line.length && !mine ? 'Bạn thắng!' : game.line.length ? 'Bạn thua!' : 'Hòa cờ!'}
      mode={'Phòng '+room.code} error={error}>
      <p>{room.ranked ? 'Đã lưu kết quả cho cả hai người.' : 'Ván giao hữu · Không tính điểm'}</p>
      <Ranking mode="room"/>
      {left ? <p>Đối thủ đã rời phòng.</p> : rematch}</Result>}
  </>
}
