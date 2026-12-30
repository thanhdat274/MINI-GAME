import React, { useEffect, useState } from 'react'
import { post } from '../../site'
import { keyOf, seatOf } from '../../rooms'
import Invite from '../ship/Invite'
import Table from './Table'
import { BALL_COLORS, getBall, groupName, isOnEight, isStripe, remainingInGroup } from './rules.mjs'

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

export default function Room({ onExit, onFinish }) {
  const [room, setRoom] = useState(null)
  const [codeInput, setCodeInput] = useState(() => inviteCode() || '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const [aimAngle, setAimAngle] = useState(0)
  const [power, setPower] = useState(0)
  const [spin, setSpin] = useState({ x: 0, y: 0 })
  const [placeCue, setPlaceCue] = useState(null)
  const [calledPocket, setCalledPocket] = useState(null)
  const [recordedVersion, setRecordedVersion] = useState(0)

  const saveSeat = data => {
    sessionStorage.setItem(keyOf('bida'), JSON.stringify({ code: data.code, token: data.token }))
    setRoom(data)
    setError('')
  }

  const clearSeat = () => {
    sessionStorage.removeItem(keyOf('bida'))
    setRoom(null)
  }

  // Restore seat or join from invite URL on mount
  useEffect(() => {
    const seat = seatOf('bida')
    const invite = inviteCode()
    if (seat) {
      post('bida/state', seat)
        .then(data => setRoom(data))
        .catch(() => clearSeat())
    } else if (invite && /^\d{6}$/.test(invite)) {
      post('bida/join', { code: invite })
        .then(saveSeat)
        .catch(err => setError(err?.message || 'Không vào được phòng'))
    }
  }, [])

  // Poll room state
  useEffect(() => {
    if (!room) return
    const timer = setInterval(() => {
      post('bida/state', { code: room.code, token: room.token })
        .then(data => {
          setRoom(data)
          if (data.game.winner !== null && data.version !== recordedVersion) {
            setRecordedVersion(data.version)
            onFinish?.(data.game.winner === data.seat)
          }
        })
        .catch(() => {})
    }, 1200)
    return () => clearInterval(timer)
  }, [room, recordedVersion, onFinish])

  async function doAction(action, payload = {}) {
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
    if (room) {
      await post('bida/leave', { code: room.code, token: room.token }).catch(() => {})
    }
    clearSeat()
    onExit()
  }

  async function handleShoot(shotPower) {
    if (!room || room.game.turn !== room.seat || room.game.winner !== null) return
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
        calledPocket
      })
      setRoom(data)
      setSpin({ x: 0, y: 0 })
      setPlaceCue(null)
      setCalledPocket(null)
      if (data.game.winner !== null && data.version !== recordedVersion) {
        setRecordedVersion(data.version)
        onFinish?.(data.game.winner === data.seat)
      }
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
          <button type="button" className="mode-switch" onClick={onExit}>← Quay lại</button>
        </div>
        <div className="bida-room-lobby">
          <h2>Phòng Bida 8 bóng online</h2>
          <div className="bida-room-actions">
            <button type="button" className="primary" disabled={busy} onClick={() => doAction('quick')}>
              ⚡ Tìm trận nhanh
            </button>
            <button type="button" disabled={busy} onClick={() => doAction('create')}>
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

  const g = room.game
  const myTurn = room.players?.length !== 1 && room.names.length === 2 && g.turn === room.seat && g.winner === null && room.left === null
  const needCallPocket = g.callPocket === '8ball' && isOnEight(g, room.seat) && calledPocket === null

  const displayState = placeCue
    ? {
        ...g,
        calledPocket,
        balls: g.balls.map(b => (b.id === 0 ? { ...b, x: placeCue.x, y: placeCue.y } : b))
      }
    : { ...g, calledPocket }

  return (
    <main className="bida-wrap">
      <div className="bida-topbar">
        <button type="button" className="mode-switch" onClick={handleLeave}>← Rời phòng ({room.code})</button>
        <span>{myTurn ? 'Lượt của bạn' : room.names.length < 2 ? 'Đang chờ đối thủ...' : 'Lượt đối thủ'}</span>
      </div>

      {room.names.length < 2 && <Invite code={room.code} path="bida-8-bong" />}

      {room.names.length === 2 && (
        <>
          <div className="bida-hud">
            <div className={`bida-player ${g.turn === 0 && g.winner === null ? 'active' : ''}`}>
              <strong>{room.names[0]}{room.seat === 0 ? ' (Bạn)' : ''}</strong>
              <BallBadges balls={g.balls} group={g.groups[0]} />
            </div>
            <div className={`bida-player ${g.turn === 1 && g.winner === null ? 'active' : ''}`}>
              <strong>{room.names[1]}{room.seat === 1 ? ' (Bạn)' : ''}</strong>
              <BallBadges balls={g.balls} group={g.groups[1]} />
            </div>
          </div>

          <div className={`bida-banner ${g.foul ? 'foul' : ''} ${g.winner !== null ? 'win' : ''}`}>
            <span>
              {room.left !== null
                ? 'Đối thủ đã rời phòng.'
                : g.winner !== null
                  ? `${room.names[g.winner]} thắng! ${g.lastEvent}`
                  : needCallPocket && myTurn
                    ? 'Đến lượt bi 8! Bấm chọn 1 lỗ trên bàn để báo lỗ.'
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

          <Table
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
            isMoving={busy}
            isBotTurn={!myTurn}
            needCallPocket={needCallPocket && myTurn}
          />
        </>
      )}
      {error && <p className="bida-room-error">{error}</p>}
    </main>
  )
}
