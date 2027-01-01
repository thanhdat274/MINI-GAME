import React, { useEffect, useRef, useState } from 'react'
import ModeButton from '../../ModeButton'
import GameSelect from '../../ui/GameSelect'
import { errorText, post } from '../../site'
import { keyOf, seatOf } from '../../rooms'
import { later, retryDelay } from '../../later'
import Invite from '../ship/Invite'
import Board from './Board'
import { simulateShot, winner } from './rules.mjs'

export const inviteCode = () => (location.pathname+location.search).match(/^\/ban-bi\?phong=(\d{6})$/)?.[1]
export const hasSeat = () => Boolean(seatOf('marbles'))
const POLL = 850
const EMOTES = [
  ['🎯', 'Hay quá!'],
  ['🔥', 'Đỉnh!'],
  ['😱', 'Hú hồn!'],
  ['👏', 'Giỏi!'],
  ['😅', 'Trượt rồi'],
  ['🤣', 'Cười xỉu']
]

export default function Room({ sound, skin, quick }) {
  const [seat, setSeat] = useState(() => seatOf('marbles'))
  const [room, setRoom] = useState(null)
  const [shown, setShown] = useState(null) // { round, game }
  const [playback, setPlayback] = useState(null)
  const [code, setCode] = useState(() => inviteCode() || '')
  const [count, setCount] = useState(9)
  const [ringFoul, setRingFoul] = useState(true)
  const [obstacles, setObstacles] = useState(false)
  const [news, setNews] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [offline, setOffline] = useState(false)
  const [slowAt, setSlowAt] = useState(Infinity)
  const [now, setNow] = useState(Date.now)
  const [emotePop, setEmotePop] = useState(null)
  const lastEmoteId = useRef(null)
  const sending = useRef(false)

  const me = room?.seat ?? 0
  const names = room ? [room.names[0] || 'Người 1', room.names[1] || 'Chờ đối thủ'] : []

  function forget() {
    try { sessionStorage.removeItem(keyOf('marbles')) } catch {}
    setSeat(null)
    setRoom(null)
    setShown(null)
    setPlayback(null)
    setOffline(false)
    setNews('')
  }

  function receive(state) {
    setRoom(prev => !prev || prev.version <= state.version ? state : prev)
    setSlowAt(Date.now() + state.slowIn)
    if (state.emote && state.emote.id !== lastEmoteId.current) {
      lastEmoteId.current = state.emote.id
      setEmotePop(state.emote)
    }
  }

  useEffect(() => {
    if (!emotePop) return
    const t = setTimeout(() => setEmotePop(null), 2600)
    return () => clearTimeout(t)
  }, [emotePop])

  // Đồng bộ trạng thái phòng
  useEffect(() => {
    let failures = 0
    if (!seat) return
    let active = true, timer
    async function refresh() {
      if (!sending.current) {
        try {
          const state = await post('marbles/state', seat)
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

  // Diễn lại cú bắn mới từ máy chủ
  useEffect(() => {
    if (!room || playback) return
    const { round, game } = room
    if (!shown || shown.round !== round) {
      setShown({ round, game })
      setNews('')
      return
    }
    const behind = game.turns - shown.game.turns
    if (behind <= 0) return
    const move = room.moves.find(m => m.turns === shown.game.turns + 1)
    if (!move) {
      setShown({ round, game })
      return
    }
    if (!replay(round, shown.game, move.shot, move.turn)) return setShown({ round, game })
    sound.play('shoot', move.shot.power)
  }, [room, shown, playback])

  // Diễn một cú bắn rồi báo kết quả, dùng cho cả hai người
  function replay(round, from, shot, turn) {
    const res = simulateShot(from, shot, { record: true })
    if (!res) return false
    setPlayback({
      frames: res.frames,
      events: res.events,
      foul: res.foul,
      onDone: () => {
        setPlayback(null)
        setShown({ round, game: res.next })
        const shooterName = names[turn]
        if (res.eaten > 0 && res.foul) setNews(`${shooterName} ăn ${res.eaten} bi nhưng chết vòng — đổi lượt!`)
        else if (res.eaten > 0) setNews(`${shooterName} ăn ${res.eaten} bi${res.keepTurn ? ' · Được bắn tiếp!' : '!'}`)
        else if (res.foul) setNews(`${shooterName} bị chết trong vòng!`)
        else setNews(`${shooterName} bắn trượt.`)
        if (res.next.done) {
          const w = winner(res.next)
          if (w === 0) sound.play('draw')
          else sound.play((w === 1) === (me === 0) ? 'victory' : 'loss')
        }
      }
    })
    return true
  }

  // Vào thẳng từ link mời hoặc Tìm trận
  useEffect(() => {
    const invited = inviteCode()
    if (!invited) {
      if (quick && !seat) act('quick', { skin })
      return
    }
    history.replaceState(null, '', '/ban-bi')
    if (!seat) act('join', { code: invited, skin })
    else if (seat.code !== invited) setError('Bạn đang ở phòng ' + seat.code + '. Hãy rời phòng này rồi mở lại link mời.')
  }, [])

  async function act(action, body) {
    if (sending.current) return
    sending.current = true
    setBusy(true)
    setError('')
    try {
      const state = await post('marbles/' + action, { ...seat, ...body })
      if (action === 'leave') return forget()
      if (!seat) {
        const mine = { code: state.code, token: state.token }
        try { sessionStorage.setItem(keyOf('marbles'), JSON.stringify(mine)) } catch {}
        setSeat(mine)
      }
      receive(state)
    } catch (err) {
      if (action === 'leave' && err.status === 404) return forget()
      if (seat && [403, 404].includes(err.status)) forget()
      if (action === 'shoot') { setPlayback(null); setShown(null) }
      setError(errorText(err))
    } finally {
      sending.current = false
      setBusy(false)
    }
  }

  const game = shown?.game
  const waiting = room?.names.length === 1
  const over = Boolean(room) && (room.game.done || room.left !== null)
  const settled = game && !playback && shown.round === room.round && game.turns === room.game.turns
  const myTurn = settled && !waiting && !over && !busy && !offline && game.turn === me

  function handleShoot(shot) {
    if (!myTurn || !replay(room.round, game, shot, me)) return
    act('shoot', { ...shot, version: room.version })
  }

  if (!room) {
    return <section className="mb-lobby">
      <h2>{seat ? 'Đang kết nối lại…' : 'Bắn bi online'}</h2>
      {seat ? <button onClick={forget}>Quay lại chọn phòng</button> : <>
        <button disabled={busy} className="primary" onClick={() => act('quick', { skin })}>
          {busy ? 'Đang ghép trận…' : '🎯 Tìm trận nhanh'}
        </button>
        <p>Ghép ngay với người đang chờ. Chưa có ai thì mở phòng công khai để bạn bè vào.</p>

        <div className="mb-lobby-grid">
          <div className="mb-card">
            <h3>Tạo phòng riêng</h3>
            <div className="mb-opts">
              <GameSelect label="Số bi mục tiêu" value={count} options={[[9,'9 viên (ăn 5 thắng)'],[11,'11 viên (ăn 6 thắng)'],[13,'13 viên Ringer (ăn 7 thắng)']]} onChange={setCount}/>
              <label className="mb-check" hidden={count === 13}>
                <input type="checkbox" checked={ringFoul} onChange={e => setRingFoul(e.target.checked)}/>
                Luật chết trong vòng
              </label>
              <label className="mb-check">
                <input type="checkbox" checked={obstacles} onChange={e => setObstacles(e.target.checked)}/>
                Thêm tường gạch chắn
              </label>
            </div>
            <button disabled={busy} onClick={() => act('create', { count, ringFoul, obstacles, skin })}>
              ＋ Tạo phòng riêng
            </button>
          </div>

          <form className="mb-card" onSubmit={e => { e.preventDefault(); act('join', { code, skin }) }}>
            <h3>Vào bằng mã 6 số</h3>
            <input
              value={code}
              onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="Nhập mã 6 số"
              inputMode="numeric"
              autoComplete="off"
            />
            <button disabled={busy || code.length !== 6}>Vào phòng</button>
          </form>
        </div>
      </>}
      {error && <p className="mb-error" role="alert">{error}</p>}
    </section>
  }

  const w = room.game.done ? winner(room.game) : null
  const resultText = room.left !== null
    ? (room.left === me ? 'Bạn đã rời trận.' : 'Đối thủ đã rời hoặc hết giờ — Bạn thắng! 🏆')
    : w === 0 ? 'Hai bên hòa nhau! 🤝'
    : (w === 1) === (me === 0) ? 'Bạn thắng trận này! 🏆' : `${names[1 - me]} đã thắng!`

  const canClaim = !waiting && !over && game?.turn !== me && now >= slowAt
  const waitSec = Math.max(0, Math.ceil((slowAt - now) / 1000))

  return <section className="mb-online">
    <div className="mb-scoreboard">
      <div className={`mb-player ${game?.turn === 0 && !over ? 'active' : ''}`}>
        <strong>{names[0]}{me === 0 && ' (Bạn)'}</strong>
        <span>{game?.scores[0] ?? 0} / {game?.goal}</span>
        <div className="mb-pouch" aria-hidden="true">
          {Array.from({ length: game?.scores[0] ?? 0 }, (_, i) => <i key={i}/>)}
        </div>
      </div>
      <div className="mb-mid">
        <small>Phòng {room.code}</small>
        <span>{waiting ? 'Đang chờ đối thủ…' : over ? 'Kết thúc' : myTurn ? 'Lượt của bạn!' : `Lượt ${names[game?.turn ?? 0]}`}</span>
      </div>
      <div className={`mb-player ${game?.turn === 1 && !over ? 'active' : ''}`}>
        <strong>{names[1]}{me === 1 && ' (Bạn)'}</strong>
        <span>{game?.scores[1] ?? 0} / {game?.goal}</span>
        <div className="mb-pouch" aria-hidden="true">
          {Array.from({ length: game?.scores[1] ?? 0 }, (_, i) => <i key={i}/>)}
        </div>
      </div>
    </div>

    {emotePop && <div className="mb-emote-pop" role="status">
      <b>{names[emotePop.seat]}:</b> {emotePop.icon} {EMOTES.find(([ic]) => ic === emotePop.icon)?.[1] || ''}
    </div>}

    {waiting && <Invite code={room.code} path="ban-bi" people={room.names} me={me} size={2} rules={[['Số viên', room.settings.count === 13 ? 'Ringer · 13 viên' : room.settings.count + ' viên'], ['Chết vòng', !!room.settings.ringFoul, true], ['Gạch chắn', !!room.settings.obstacles, true]]}/>}
    {offline && <p className="mb-error" role="alert">Mất kết nối tạm thời, đang thử nối lại…</p>}
    {error && <p className="mb-error" role="alert">{error}</p>}
    {news && <p className="mb-news" role="status" aria-live="polite">{news}</p>}

    {game && <Board
      game={game}
      canShoot={myTurn}
      activeSeat={me}
      skins={room.skins || ['jade', 'ruby']}
      aimGuide="short"
      playback={playback}
      onShoot={handleShoot}
      sound={sound}
    />}

    {!waiting && !over && <div className="mb-emotes" role="group" aria-label="Biểu cảm nhanh">
      {EMOTES.map(([icon, label]) => (
        <button key={icon} title={label} aria-label={label} disabled={busy} onClick={() => act('emote', { icon })}>
          {icon}
        </button>
      ))}
    </div>}

    {over && settled && <div className="mb-result" role="status">
      <h3>{resultText}</h3>
      <p>{room.counted ? 'Kết quả đã được tính vào Bảng xếp hạng.' : 'Ván giao hữu (không tính xếp hạng).'}</p>
      <div className="mb-actions">
        {room.left === null && <button className="primary" disabled={busy || room.again.includes(me)} onClick={() => act('again')}>
          {room.again.includes(me) ? 'Đang chờ đối thủ đồng ý…' : '🔄 Chơi lại'}
        </button>}
        <ModeButton disabled={busy} onClick={() => act('leave')}>Rời phòng</ModeButton>
      </div>
    </div>}

    {!over && <div className="mb-room-foot">
      {canClaim && <button onClick={() => act('claim')}>Nhận thắng (đối thủ im lặng)</button>}
      {!waiting && !canClaim && game?.turn !== me && waitSec <= 60 && <small>Có thể nhận thắng sau {waitSec}s nếu đối thủ không bắn.</small>}
      <ModeButton disabled={busy} onClick={() => act('leave')}>Rời phòng</ModeButton>
    </div>}
  </section>
}
