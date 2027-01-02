import React, { useEffect, useRef, useState } from 'react'
import ModeButton from '../../ModeButton'
import { askUser } from '../../ask'
import { post } from '../../site'
import { roomLoop } from '../../live3d.mjs'
import { keyOf, seatOf } from '../../rooms'
import Invite from '../ship/Invite'
import Table from './Table'
import Strip from './Strip.jsx'
import { CaromInfo } from './Bida'
import { isCarom, railsName } from './carom.mjs'
import { playPoolSound } from './sound.mjs'
import { BALL_COLORS, CHOICE_LABELS, createShotEvents, getBall, groupName, isMoving, isNine, isStripe, lowestBall, needsCall, remainingInGroup, stepPhysics } from './rules.mjs'

export const inviteCode = () => new URLSearchParams(location.search).get('phong')
export const hasSeat = () => Boolean(seatOf('bida'))

function BallBadges({ balls, group }) {
  if (!group) return <span className="bida-group-tag">Bàn mở</span>
  const rem = remainingInGroup(balls, group)
  return (
    <div className="bida-badges" aria-label={`${groupName(group)}, còn ${rem.length} bi`}>
      <span className="bida-group-tag">{groupName(group)}</span>
      <div className="bida-badge-row">
        {rem.map(b => (
          <span
            key={b.id}
            className={`bida-mini-ball ${isStripe(b.id) ? 'stripe' : ''}`}
            style={{ '--ball-c': BALL_COLORS[b.id] }}
          >
            {b.id}
          </span>
        ))}
        {rem.length === 0 && <span className="bida-mini-ball eight">8</span>}
      </div>
    </div>
  )
}

// Bida 9 bóng: bi phải chạm trước và số lỗi liên tiếp.
function NineInfo({ game, seat }) {
  const next = lowestBall(game.balls)
  return (
    <div className="bida-badges">
      {game.turn === seat && game.winner === null && Number.isFinite(next) && (
        <span className="bida-group-tag">Chạm trước
          <span className={`bida-mini-ball ${isStripe(next) ? 'stripe' : ''} ${[2, 4, 6, 7, 8].includes(next) ? 'dark' : ''}`} style={{ '--ball-c': BALL_COLORS[next] }}>{next}</span>
        </span>
      )}
      {game.fouls[seat] > 0 && <span className="bida-group-tag warn">{game.fouls[seat]}/3 lỗi</span>}
    </div>
  )
}

export default function Room({ view, onFail, kind, rails, target, callPocket, onExit, onFinish }) {
  const [room, setRoom] = useState(null)
  const [codeInput, setCodeInput] = useState(() => inviteCode() || '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const [aimAngle, setAimAngle] = useState(0)
  const [power, setPower] = useState(0)
  const [spin, setSpin] = useState({ x: 0, y: 0 })
  const [placeCue, setPlaceCue] = useState(null)
  const [calledPocket, setCalledPocket] = useState(null)
  const [push, setPush] = useState(false)
  const counted = useRef(null) // Ván đã cộng vào thống kê trên máy này.

  const [rolling, setRolling] = useState(null) // Ván hiện trên bàn khi bi đang lăn; kết quả chờ bi dừng mới hiện.
  const [muted, setMuted] = useState(false)
  const mutedRef = useRef(muted)
  mutedRef.current = muted
  const track = useRef({ queue: [] }) // Trạng thái mới nhất và các cú đánh chờ chiếu.
  const sound = name => playPoolSound(name, mutedRef.current)

  function playNext() {
    const now = track.current
    const next = now.queue.shift()
    if (!next) {
      setRolling(null)
      return
    }
    const balls = next.balls.map(b => ({ ...b }))
    const events = createShotEvents()
    let start = null
    let steps = 0
    let hit = false
    let rail = false
    let potted = 0
    const draw = () => setRolling({ ...next.before, balls: balls.map(b => ({ ...b })), ballInHand: null })
    // 60 bước mỗi giây trên mọi màn hình; thẻ bị ẩn thì lúc mở lại chạy bù.
    const tick = time => {
      start ??= time
      const due = Math.min(1500, Math.floor((time - start) / (1000 / 60)) + 1)
      while (steps < due && (steps === 0 || isMoving(balls))) {
        stepPhysics(balls, 1, events)
        steps++
      }
      if (!hit && events.firstHit !== null) { hit = true; sound('hit') }
      if (!rail && events.railHit) { rail = true; sound('rail') }
      if (events.pocketed.length > potted) { potted = events.pocketed.length; sound('pocket') }
      if (steps < 1500 && isMoving(balls)) {
        draw()
        now.raf = requestAnimationFrame(tick)
        return
      }
      now.raf = 0
      if (now.game.winner !== null) sound('win')
      else if (now.game.foul) sound('foul')
      playNext()
    }
    sound('cue')
    draw()
    now.raf = requestAnimationFrame(tick)
  }
  const stopRolling = () => {
    cancelAnimationFrame(track.current.raf)
    track.current = { queue: [] }
    setRolling(null)
  }
  useEffect(() => () => cancelAnimationFrame(track.current.raf), [])

  function show(data) {
    const now = track.current
    const known = now.code === data.code
    // Câu trả lời đến muộn không được ghi đè trạng thái mới hơn.
    if (known && data.version < now.version) return
    const shot = data.lastShot
    // Vừa mở phòng hoặc thẻ đang ẩn thì hiện luôn kết quả, không chiếu lại.
    if (known && shot?.balls && shot.version > now.shot && !document.hidden) now.queue.push({ balls: shot.balls, before: now.game })
    now.code = data.code
    now.version = data.version
    now.shot = Math.max(known ? now.shot : 0, shot?.version || 0)
    now.game = data.game
    setRoom(data)
    if (now.queue.length && !now.raf) playNext()
  }
  const count = data => {
    if (data.game.winner === null || counted.current === data.match) return
    counted.current = data.match
    onFinish?.(data.game.winner === data.seat)
  }

  const saveSeat = data => {
    sessionStorage.setItem(keyOf('bida'), JSON.stringify({ code: data.code, token: data.token }))
    show(data)
    setError('')
  }

  const clearSeat = () => {
    sessionStorage.removeItem(keyOf('bida'))
    stopRolling()
    setRoom(null)
  }

  // Mất mạng không làm mất ghế. Chỉ bỏ ghế khi máy chủ xác nhận đã hết hạn.
  const restore = useRef(null)
  useEffect(() => {
    let seat = seatOf('bida'), active = true
    const invite = inviteCode()
    const stop = roomLoop(async () => {
      if (seat) {
        try {
          const data = await post('bida/state', seat)
          if (!active) return 'done'
          if (data.game.winner !== null) counted.current = data.match
          setError('')
          show(data)
          return 'done'
        } catch (err) {
          if (!active) return 'done'
          if (![403,404].includes(err.status)) {
            setError('Đang kết nối lại với bàn…')
            return false
          }
          clearSeat()
          seat = null
        }
      }
      if (/^\d{6}$/.test(invite || '')) {
        try {
          const data = await post('bida/join', {code:invite})
          if (active) saveSeat(data)
        } catch (err) {
          if (active) setError(err.message || 'Không vào được phòng')
          if (!err.status || err.status >= 500) return false
        }
      }
      return 'done'
    },1200,null,0)
    restore.current = () => { active = false; stop() }
    return restore.current
  }, [])

  useEffect(() => {
    if (!room) return
    let gone = false
    const disconnected = () => setError('Đang kết nối lại với bàn…')
    const stop = roomLoop(async () => {
      try {
        const data = await post('bida/state', {code:room.code, token:room.token})
        if (gone) return
        setError(old => old === 'Đang kết nối lại với bàn…' ? '' : old)
        show(data)
        count(data)
      } catch (err) {
        if (gone) return
        if (![403,404].includes(err.status)) { disconnected(); return false }
        clearSeat()
        setError('Phòng đã đóng hoặc hết hạn.')
        return 'done'
      }
    },1200,disconnected,1200)
    return () => { gone = true; stop() }
  }, [room?.code, room?.token])

  async function doAction(action, payload = {}) {
    restore.current?.()
    setBusy(true)
    setError('')
    try {
      const data = await post('bida/' + action, payload)
      saveSeat(data)
    } catch (err) {
      setError(err?.message || 'Lỗi kết nối phòng')
    } finally {
      setBusy(false)
    }
  }

  async function handleLeave() {
    restore.current?.()
    if (room) {
      const playing = room.names.length === 2 && room.left === null && room.game.winner === null && room.game.shots > 0
      if (playing && !await askUser(room.away ? 'Đối thủ đã mất kết nối. Rời phòng thì bạn được tính thắng.' : 'Rời phòng lúc này thì bạn thua ván. Vẫn rời?')) return
      if (playing) count({ ...room, game: { ...room.game, winner: room.away ? room.seat : 1 - room.seat } })
      await post('bida/leave', { code: room.code, token: room.token }).catch(() => {})
    }
    clearSeat()
    if (inviteCode()) history.replaceState(null, '', location.pathname)
    onExit()
  }

  async function handleShoot(shotPower) {
    if (!room || rolling || room.game.turn !== room.seat || room.game.winner !== null) return
    setBusy(true)
    setError('')
    try {
      const data = await post('bida/shoot', {
        code: room.code,
        token: room.token,
        angle: aimAngle,
        power: shotPower,
        spinX: spin.x,
        spinY: spin.y,
        placeCue,
        calledPocket,
        push
      })
      show(data)
      setSpin({ x: 0, y: 0 })
      setPlaceCue(null)
      setCalledPocket(null)
      setPush(false)
      count(data)
    } catch (err) {
      setError(err?.message || 'Không gửi được cú đánh')
    } finally {
      setBusy(false)
    }
  }

  if (!room) {
    return (
      <main className="bida-wrap">
        <div className="bida-topbar">
          <ModeButton onClick={onExit}>⚙ Đổi chế độ</ModeButton>
        </div>
        <div className="bida-room-lobby">
          <h2>{kind === 'carom' ? `Phòng Bi-a carom ${railsName(rails).toLowerCase()} online` : `Phòng Bida ${kind} bóng online`}</h2>
          <div className="bida-room-actions">
            <button type="button" className="primary" disabled={busy} onClick={() => doAction('quick', { callPocket, kind, rails, target })}>
              ⚡ Tìm trận nhanh
            </button>
            <button type="button" disabled={busy} onClick={() => doAction('create', { callPocket, kind, rails, target })}>
              + Tạo phòng riêng
            </button>
          </div>
          <div className="bida-room-join">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="Nhập mã phòng 6 số"
              value={codeInput}
              onChange={e => setCodeInput(e.target.value.replace(/\D/g, ''))}
            />
            <button
              type="button"
              disabled={busy || codeInput.length !== 6}
              onClick={() => doAction('join', { code: codeInput })}
            >
              Vào
            </button>
          </div>
          {error && <p className="bida-room-error">{error}</p>}
        </div>
      </main>
    )
  }

  const g = rolling || room.game
  const myTurn = room.players?.length !== 1 && room.names.length === 2 && g.turn === room.seat && g.winner === null && room.left === null
  const needCallPocket = needsCall(g, room.seat) && calledPocket === null

  const displayState = placeCue && !rolling
    ? {
        ...g,
        calledPocket,
        balls: g.balls.map(b => (b.id === 0 ? { ...b, x: placeCue.x, y: placeCue.y } : b))
      }
    : { ...g, calledPocket }

  return (
    <main className={view === '3d' && room.names.length === 2 ? 'bida3' : 'bida-wrap'}>
      <div className="bida-topbar">
        <ModeButton onClick={handleLeave}>← Rời phòng</ModeButton>
        <span>{g.winner !== null || room.left !== null ? 'Ván đã kết thúc' : myTurn ? 'Lượt của bạn' : room.names.length < 2 ? 'Đang chờ đối thủ...' : 'Lượt đối thủ'}</span>
        <div className="bida-topbar-actions">
          <button type="button" aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'} onClick={() => setMuted(m => !m)}>
            {muted ? '🔇' : '🔊'}
          </button>
        </div>
      </div>

      {room.names.length < 2 && <Invite code={room.code} path="bida-8-bong" people={room.names} me={room.seat} size={2} rules={[['Luật chơi', isCarom(g) ? `Carom ${railsName(g.rails).toLowerCase()}, ${g.target} điểm` : isNine(g) ? '9 bóng' : '8 bóng'], ['Bắt đầu', 'Khi đủ hai người']]} note={isCarom(g) ? 'Bi cái phải chạm đủ hai bi kia mới được điểm.' : isNine(g) ? 'Chạm bi nhỏ nhất trước, vào bi 9 là thắng.' : 'Dọn hết nhóm bi của mình rồi mới đánh bi 8.'}/>}

      {room.names.length === 2 && (
        <>
          <div className="bida-hud">
            <div className={`bida-player ${g.turn === 0 && g.winner === null ? 'active' : ''}`}>
              <strong>{room.names[0]}{room.seat === 0 ? ' (Bạn)' : ''}</strong>
              {isCarom(g) ? <CaromInfo game={g} seat={0} /> : isNine(g) ? <NineInfo game={g} seat={0} /> : <BallBadges balls={g.balls} group={g.groups[0]} />}
            </div>
            <div className={`bida-player ${g.turn === 1 && g.winner === null ? 'active' : ''}`}>
              <strong>{room.names[1]}{room.seat === 1 ? ' (Bạn)' : ''}</strong>
              {isCarom(g) ? <CaromInfo game={g} seat={1} /> : isNine(g) ? <NineInfo game={g} seat={1} /> : <BallBadges balls={g.balls} group={g.groups[1]} />}
            </div>
            {view === '3d' && <Strip game={g} />}
          </div>

          <div className={`bida-banner ${g.foul ? 'foul' : ''} ${g.winner !== null ? 'win' : ''}`}>
            <span>
              {room.left !== null && g.winner === null
                ? 'Đối thủ đã rời phòng.'
                : g.winner !== null
                  ? `${room.names[g.winner]} thắng! ${g.lastEvent}`
                  : room.away
                    ? 'Đối thủ mất kết nối. Bạn có thể chờ, hoặc rời phòng và được tính thắng.'
                  : needCallPocket && myTurn
                    ? 'Bấm 1 lỗ trên bàn để báo lỗ trước khi đánh.'
                    : g.lastEvent}
            </span>
            {g.winner !== null && room.left === null && (
              <button
                type="button"
                className="primary"
                disabled={room.again.includes(room.seat)}
                onClick={() => doAction('again', { code: room.code, token: room.token })}
              >
                {room.again.includes(room.seat) ? 'Đang chờ đối thủ...' : 'Chơi lại'}
              </button>
            )}
          </div>

          {g.choice && myTurn && !rolling && (
            <div className="bida-choice" role="group" aria-label="Chọn sau cú phá bi">
              {g.choice.map(id => <button type="button" key={id} disabled={busy} onClick={() => doAction('choose', { code: room.code, token: room.token, pick: id })}>{CHOICE_LABELS[id]}</button>)}
            </div>
          )}

          {g.canPush && !g.choice && myTurn && !rolling && (
            <div className="bida-choice">
              <button type="button" aria-pressed={push} onClick={() => setPush(v => !v)}>{push ? '✓ Cú này là đẩy bi' : 'Đẩy bi (push out)'}</button>
            </div>
          )}

          <Table
            view={view}
            onFail={onFail}
            state={displayState}
            aimAngle={aimAngle}
            setAimAngle={setAimAngle}
            power={power}
            setPower={setPower}
            spin={spin}
            setSpin={setSpin}
            onShoot={handleShoot}
            onPlaceCue={(x, y) => {
              const cue = getBall(g.balls, 0)
              if (cue) setPlaceCue({ x, y })
            }}
            onCallPocket={id => setCalledPocket(id)}
            isMoving={busy || Boolean(rolling)}
            isBotTurn={!myTurn || Boolean(g.choice)}
            needCallPocket={needCallPocket && myTurn}
          />
        </>
      )}
      {error && <p className="bida-room-error">{error}</p>}
    </main>
  )
}
