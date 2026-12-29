import React, { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { askUser } from '../../ask'
import { moment } from '../../feel'
import SoundButton from '../../SoundButton'
import TimeBar from '../../TimeBar'
import { useCountdown } from '../../useCountdown'
import { getLegalMoves } from './rules.mjs'
import { applyEvent, EMOTES, isForced } from './online.mjs'
import { missionLabel } from './progress.mjs'
import { errorText, ludoRequest, storedSeat, storeSeat } from './api'
import { Entry, Lobby } from './Lobby'
import usePlay from './usePlay'
import Profile from './Profile'
import Ranking from './Ranking'
import Result from './Result'
import Table from './Table'
import { later, retryDelay } from '../../later'

const POLL_MS = 550
const MAX_BACKLOG = 12 // beyond this the page jumps to the current position
const NO_MOVES = []

function Gain({ gain, ranked }) {
  if (!ranked) return <p>Ván giao hữu, không tính hạng.</p>
  if (!gain) return null
  return (
    <ul className="ludo-gain">
      <li>{gain.points ? `+${gain.points} điểm` : 'Đã lưu kết quả'}</li>
      {gain.missions.map(key => <li key={key}>⭐ {missionLabel(key)}</li>)}
      {gain.streak && <li>🔥 Chuỗi {gain.streak.days} ngày: +{gain.streak.stars} ⭐</li>}
      {gain.promoted && <li>🎖️ Bạn đã lên cấp!</li>}
    </ul>
  )
}

function Social({ room, act }) {
  const [resting, setResting] = useState(false)
  useEffect(() => {
    if (!resting) return
    const timer = setTimeout(() => setResting(false), 1700)
    return () => clearTimeout(timer)
  }, [resting])
  return (
    <div className="ludo-social">
      <div className="ludo-emote-feed" aria-live="polite">
        {room.emotes.map(e => <span key={e.id}>{e.name} <b>{e.emote}</b></span>)}
      </div>
      <div>
        {EMOTES.map(emote => (
          <button key={emote} type="button" aria-label={`Gửi ${emote}`} disabled={resting}
            onClick={() => { setResting(true); act('emote', { emote }) }}>{emote}</button>
        ))}
        {room.watchers.length > 0 && <small title={room.watchers.join(', ')}>👀 {room.watchers.length}</small>}
      </div>
    </div>
  )
}

let joinedInvite = ''

export default function OnlineRoom({ player, sound, viewMode, setViewMode, invite, options, exit }) {
  const [auth, setAuth] = useState(() => storedSeat(player))
  const [room, setRoom] = useState(null)
  // The position on screen, which follows the server's log one animation at a time
  const [view, setView] = useState(null)
  const [busy, setBusy] = useState(false)
  const [offline, setOffline] = useState(false)
  const [error, setError] = useState('')
  const [clock, setClock] = useState(null)
  const latest = useRef(null)
  const sending = useRef(false)

  const inMatch = room && room.phase !== 'lobby' && view?.round === room.round
  const pending = inMatch ? room.log.filter(e => e.n > view.n) : NO_MOVES
  const play = usePlay(view?.game, sound, pending.length > 3 ? 0.35 : pending.length > 2 ? 0.6 : 1,
    game => setView({ ...view, n: view.n + 1, game }))
  const { task } = play
  const winner = view?.game.phase === 'over' ? view.game.players.findIndex(p => p.id === view.game.winner) : null
  const lastWinner = useRef(winner)
  useEffect(() => {
    if (winner !== null && lastWinner.current === null && winner === room?.seat) moment({ burst: '🎉' })
    lastWinner.current = winner
  }, [winner])

  function remember(seat) {
    storeSeat(player, seat)
    setAuth(seat)
    if (seat) return
    latest.current = null
    play.stop()
    setRoom(null)
    setView(null)
    setOffline(false)
  }

  function tick(remaining) {
    if (remaining === null) return setClock(null)
    // Lệch ít do mạng thì giữ đồng hồ đang chạy, khỏi vẽ lại bàn cờ.
    const end = performance.now() + remaining
    setClock(old => old && Math.abs(end - old.end) < 250 ? old : { ms: remaining, end })
  }

  function apply(data) {
    if (latest.current && data.version < latest.current.version) return
    if (data.version !== latest.current?.version) setError('')
    latest.current = data
    tick(data.remaining)
    setRoom(data)
  }
  const receive = useEffectEvent(data => {
    if (!data.unchanged) return apply(data)
    tick(data.remaining)
    const { emotes, watchers } = data
    setRoom(old => {
      if (!old || JSON.stringify([old.emotes, old.watchers]) === JSON.stringify([emotes, watchers])) return old
      return latest.current = { ...old, emotes, watchers }
    })
  })
  const lost = useEffectEvent(message => { remember(null); setError(message) })

  useEffect(() => {
    let failures = 0
    if (!auth) return
    let running = true
    let timer
    async function poll() {
      const version = latest.current?.version
      if (!sending.current) {
        try {
          const data = await ludoRequest('state', { ...auth, version })
          failures = 0
          if (!running) return
          setOffline(false)
          // A reply that crossed one of our own actions is out of date
          if (version === latest.current?.version) receive(data)
        } catch (err) {
          if (!running) return
          if ([403, 404].includes(err.status)) return lost(err.message)
          failures++
          setOffline(true)
        }
      }
      if (running) timer = later(poll, retryDelay(POLL_MS, failures))
    }
    poll()
    return () => { running = false; timer?.() }
  }, [auth])

  // Replay what happened, or jump when the log no longer reaches back far enough
  useEffect(() => {
    if (!room?.game) {
      if (view) { play.stop(); setView(null) }
      return
    }
    const gap = !inMatch || pending.length > MAX_BACKLOG || pending.length !== room.seq - view.n
    if (gap) {
      play.stop()
      setView({ round: room.round, n: room.seq, game: room.game })
    } else if (pending.length && !task) {
      const [event] = pending
      if (event.type !== 'leave') play.start(event)
      else {
        const game = applyEvent(view.game, event)
        if (game.phase === 'over') sound.play('win')
        setView({ ...view, n: event.n, game })
      }
    }
  }, [room, view, task])

  const counting = room?.phase === 'play' && clock !== null
  const seconds = useCountdown(counting ? clock.ms : null, clock) ?? 0

  async function act(action, extra = {}) {
    if (sending.current) return
    if (sound.enabled) sound.prepare()
    sending.current = true
    setBusy(true)
    setError('')
    try {
      const data = await ludoRequest(action, auth ? { ...auth, ...extra } : { ...player, ...extra })
      if (action === 'leave') return remember(null)
      if (!auth) remember({ code: data.code, token: data.token })
      setOffline(false)
      apply(data)
    } catch (err) {
      setError(errorText(err))
      if (auth && err.status === 404) remember(null)
    } finally {
      sending.current = false
      setBusy(false)
    }
  }

  // Mở link mời thì ngồi vào ghế luôn. Chỉ một lần cho mỗi mã, để rời phòng rồi không bị kéo vào lại.
  const joinInvite = useEffectEvent(() => {
    if (!invite || auth || joinedInvite === invite) return
    joinedInvite = invite
    act('join', { code: invite })
  })
  useEffect(() => { joinInvite() }, [invite])

  const watching = room?.seat === -1
  const mySlot = room?.slots[room.seat]
  const live = inMatch && !task && !pending.length && !busy && !offline
  const myTurn = live && room.phase === 'play' && !watching && view.game.turn === room.seat && !mySlot.auto
  const canRoll = myTurn && view.game.phase === 'roll'
  const choices = useMemo(() => {
    if (!myTurn || view.game.phase !== 'move') return NO_MOVES
    const moves = getLegalMoves(view.game, view.game.dice)
    return isForced(moves) ? NO_MOVES : moves // the server makes a forced move itself
  }, [myTurn, view])

  const where = () => ({ round: room.round, seq: room.seq })
  const roll = () => { if (canRoll) act('roll', where()) }
  const selectPawn = pawn => { if (choices.some(m => m.pawnIdx === pawn)) act('move', { ...where(), pawn }) }
  const leave = async () => {
    const playing = room?.phase === 'play' && !watching && !view?.game.finished.includes(room.seat)
    if (!playing || await askUser('Rời phòng lúc này sẽ tính là thua. Bạn vẫn muốn rời?')) act('leave')
  }

  const alert = (offline || error) && <p className="ludo-alert" role="alert">{offline ? 'Mất kết nối, đang thử lại…' : error}</p>

  if (!inMatch) {
    return (
      <main className="ludo-page">
        <div className="ludo-setup-card ludo-online">
          <div className="ludo-topbar">
            {auth
              ? <button type="button" className="ludo-reset-btn" disabled={busy} onClick={leave}>{watching ? 'Thôi xem' : 'Rời phòng'}</button>
              : <button type="button" className="mode-switch" onClick={exit}>⚙ Đổi chế độ</button>}
            <SoundButton sound={sound} />
          </div>
          <h1>{auth ? `Phòng ${auth.code}` : '🌐 Cá ngựa online'}</h1>
          {alert}
          {!auth ? (
            <>
              <Entry key={invite} {...{ act, busy, invite, options }} />
              <div className="ludo-menu"><Profile /><Ranking /></div>
            </>
          ) : !room ? (
            <><p>Đang kết nối lại…</p><button type="button" className="ludo-reset-btn" onClick={() => remember(null)}>Chọn phòng khác</button></>
          ) : room.game ? <p>Đang mở bàn cờ…</p> : (
            <>
              <Lobby {...{ room, act }} busy={busy || offline} />
              <Social room={room} act={act} />
              <div className="ludo-menu"><Profile /><Ranking /></div>
            </>
          )}
        </div>
      </main>
    )
  }

  const { limit } = room.settings
  const over = view.game.phase === 'over'
  const isHost = !watching && room.host === room.seat
  return (
    <Table
      state={view.game}
      {...{ play, choices, canRoll, viewMode, setViewMode, sound }}
      onRoll={roll}
      onSelectPawn={selectPawn}
      actions={<button type="button" className="ludo-reset-btn" disabled={busy} onClick={leave}>{watching ? 'Thôi xem' : 'Rời phòng'}</button>}
      badges={room.slots.map((slot, i) => (i === room.seat ? ' (bạn)' : '') + (slot.left ? ' · đã rời' : slot.auto ? ' · máy đi hộ' : ''))}
      notice={
        <>
          {alert}
          {mySlot?.auto && (
            <div className="ludo-message ludo-away">Bạn vắng mặt nên máy đang đi hộ.
              <button type="button" className="ludo-start-btn" disabled={busy} onClick={() => act('back')}>Tôi đã quay lại</button>
            </div>
          )}
          {watching && <p className="ludo-note">👀 Bạn đang xem trận này.</p>}
          {room.phase === 'play' && ( // keeps its space while hidden, so the roll button never moves
            <div className={`ludo-clock ${seconds <= 5 ? 'low' : ''}`} style={{ visibility: counting && !task && !pending.length ? 'visible' : 'hidden' }}>
              <span>{myTurn ? 'Lượt của bạn' : `Chờ ${view.game.players[view.game.turn].name}`} · {Math.min(limit, seconds)} giây</span>
              <div className="ludo-progress">{clock && <TimeBar end={clock.end} total={limit * 1000} />}</div>
            </div>
          )}
        </>
      }
      result={over && (
        <Result state={view.game}>
          {!watching && <Gain gain={room.gain} ranked={room.ranked} />}
          {alert}
          {isHost ? (
            <>
              {room.slots.filter(p => !p.left).length > 1 &&
                <button type="button" className="ludo-start-btn" disabled={busy} onClick={() => act('start')}>Đấu lại</button>}
              <button type="button" className="ludo-reset-btn" disabled={busy} onClick={() => act('lobby')}>Về phòng chờ</button>
            </>
          ) : <p role="status">Đang chờ chủ phòng mở ván mới…</p>}
          <Ranking initial={room.mode} />
        </Result>
      )}
    >
      <Social room={room} act={act} />
    </Table>
  )
}
