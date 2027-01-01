import React, { useCallback, useEffect, useRef, useState } from 'react'
import ModeButton from '../../ModeButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import { finishGame } from '../../results'
import StartScreen, { Choices } from '../../StartScreen'
import SoundButton from '../../SoundButton'
import Table from './Table'
import Strip, { VIEW_OPTIONS, saveView, tableView } from './Strip.jsx'
import OnlineRoom, { hasSeat, inviteCode } from './Room'
import {
  BALL_COLORS,
  CHOICE_LABELS,
  chooseAfterBreak,
  chooseBotShot,
  createShotEvents,
  cueSpeed,
  evaluateShot,
  getBall,
  groupName,
  isMoving as checkMoving,
  isNine,
  isOnEight,
  isStripe,
  lowestBall,
  needsCall,
  newMatch,
  remainingInGroup,
  stepPhysics
} from './rules.mjs'
import { CUES, RAILS, TARGETS, isCarom, railsName } from './carom.mjs'
import { playPoolSound } from './sound.mjs'
import './bida.css'

const MODE_OPTIONS = [
  ['bot', 'Đấu máy', '1 người'],
  ['local', 'Cùng máy', '2 người'],
  ['online', 'Phòng online', 'Chơi mạng'],
  ['practice', 'Luyện tập', 'Tự do']
]
const LEVEL_OPTIONS = [
  ['easy', 'Dễ', ''],
  ['medium', 'Vừa', ''],
  ['hard', 'Khó', '']
]
const KIND_OPTIONS = [
  ['8', '8 bóng', 'Dọn nhóm bi rồi tới bi 8'],
  ['9', '9 bóng', 'Chạm bi nhỏ nhất, vào bi 9 là thắng'],
  ['carom', 'Carom', 'Bàn không lỗ, chạm đủ hai bi']
]
const RAIL_OPTIONS = RAILS.map(n => [n, railsName(n), n === 3 ? 'Khó, như thi đấu' : n ? 'Vừa sức' : 'Chỉ cần chạm đủ hai bi'])
const CALL_OPTIONS = [
  ['all', 'Chọn lỗ mọi cú', 'Như thi đấu'],
  ['8ball', 'Chọn lỗ bi 8', 'Phổ thông'],
  ['free', 'Tự do', 'Dễ chơi']
]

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
            className={`bida-mini-ball ${isStripe(b.id) ? 'stripe' : ''} ${[2, 4, 6, 7, 8, 10, 12, 14, 15].includes(b.id) ? 'dark' : ''}`}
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
export function NineInfo({ game, seat }) {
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

// Carom: bi cái của mỗi người, điểm và chuỗi đang có.
export function CaromInfo({ game, seat }) {
  const solo = game.mode === 'practice'
  return (
    <div className="bida-badges">
      <span className="bida-mini-ball" style={{ '--ball-c': CUES[seat] }} role="img" aria-label={seat ? 'Bi cái vàng' : 'Bi cái trắng'}/>
      <span className="bida-group-tag">{game.points[seat]}{solo ? ' điểm' : '/' + game.target}</span>
      {solo ? <span className="bida-group-tag">{game.shots} cú · chuỗi dài nhất {game.best}</span>
        : game.run > 1 && game.turn === seat && <span className="bida-group-tag">Chuỗi {game.run}</span>}
    </div>
  )
}

export default function Bida({ player }) {
  const statsKey = JSON.stringify(['bida-v1', player?.type || 'guest', player?.name || ''])
  const [stats, setStats] = useState(() => {
    try {
      return JSON.parse(read(statsKey)) || { played: 0, wins: 0, losses: 0, streak: 0, bestStreak: 0 }
    } catch {
      return { played: 0, wins: 0, losses: 0, streak: 0, bestStreak: 0 }
    }
  })
  const recordResult = useCallback(won => {
    setStats(prev => {
      const streak = won ? prev.streak + 1 : 0
      const next = {
        played: prev.played + 1,
        wins: prev.wins + (won ? 1 : 0),
        losses: prev.losses + (won ? 0 : 1),
        streak,
        bestStreak: Math.max(prev.bestStreak, streak)
      }
      save(statsKey, JSON.stringify(next))
      return next
    })
  }, [statsKey])

  const [mode, setMode] = useState('bot')
  const [level, setLevel] = useState('medium')
  const [callPocket, setCallPocket] = useState('8ball')
  const [kind, setKind] = useState('8')
  const [rails, setRails] = useState(3)
  const [target, setTarget] = useState(5)
  const [playing, setPlaying] = useState(false)
  const [online, setOnline] = useState(() => Boolean(inviteCode() || hasSeat()))
  const [muted, setMuted] = useState(false)
  const [view, setView] = useState(tableView)

  const [state, setState] = useState(() => newMatch({ mode, level, callPocket, kind, rails, target }))
  const [aimAngle, setAimAngle] = useState(0)
  const [power, setPower] = useState(0)
  const [spin, setSpin] = useState({ x: 0, y: 0 })
  const [moving, setMoving] = useState(false)

  const rafRef = useRef(null)
  const stateRef = useRef(state)
  const mutedRef = useRef(muted)
  stateRef.current = state
  mutedRef.current = muted

  const stopLoop = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
  }, [])

  useEffect(() => stopLoop, [stopLoop])

  const shoot = useCallback((shotPower, angleOverride = null, { spinX = spin.x, spinY = spin.y } = {}) => {
    const cur = stateRef.current
    if (cur.winner !== null || cur.choice || checkMoving(cur.balls)) return
    const cue = getBall(cur.balls, 0)
    if (!cue || cue.pocketed) return

    const angle = angleOverride !== null ? angleOverride : aimAngle
    const nextBalls = cur.balls.map(b => ({ ...b }))
    const nextCue = getBall(nextBalls, 0)
    nextCue.vx = Math.cos(angle) * cueSpeed(cur, shotPower)
    nextCue.vy = Math.sin(angle) * cueSpeed(cur, shotPower)
    nextCue.spinX = spinX
    nextCue.spinY = spinY

    const events = createShotEvents()
    let lastPocketCount = 0
    let lastFirstHit = null
    let lastRailHit = false
    let start = null
    let steps = 0

    playPoolSound('cue', mutedRef.current)
    setMoving(true)
    setState({ ...cur, balls: nextBalls, ballInHand: null })

    // 60 bước mỗi giây trên mọi màn hình, máy vẽ chậm thì chạy bù vài bước.
    const tick = time => {
      start ??= time - 1000 / 60
      let due = Math.floor((time - start) / (1000 / 60) + 0.01) - steps
      if (due > 6) { start += (due - 6) * 1000 / 60; due = 6 }
      for (; due > 0 && (!steps || checkMoving(nextBalls)); due--) {
        stepPhysics(nextBalls, 1, events)
        steps++
      }

      if (events.firstHit !== lastFirstHit && events.firstHit !== null) {
        lastFirstHit = events.firstHit
        playPoolSound('hit', mutedRef.current)
      }
      if (events.pocketed.length > lastPocketCount) {
        lastPocketCount = events.pocketed.length
        playPoolSound('pocket', mutedRef.current)
      }
      if (events.railHit && !lastRailHit) {
        lastRailHit = true
        playPoolSound('rail', mutedRef.current)
      }

      if (checkMoving(nextBalls)) {
        setState(prev => ({ ...prev, balls: nextBalls.map(b => ({ ...b })) }))
        rafRef.current = requestAnimationFrame(tick)
      } else {
        rafRef.current = null
        setMoving(false)
        setSpin({ x: 0, y: 0 })
        const evaluated = evaluateShot({ ...stateRef.current, balls: nextBalls, ballInHand: cur.ballInHand }, events)
        if (evaluated.winner !== null) {
          playPoolSound('win', mutedRef.current)
          if (stateRef.current.mode === 'bot') {
            recordResult(evaluated.winner === 0)
            finishGame('bida', evaluated.winner === 0 ? 1 : -1)
          }
        } else if (evaluated.foul) {
          playPoolSound('foul', mutedRef.current)
        }
        setState(evaluated)
      }
    }

    rafRef.current = requestAnimationFrame(tick)
  }, [aimAngle, spin])

  // Bot turn
  const isBotTurn = playing && mode === 'bot' && state.turn === 1 && !state.winner && !moving
  useEffect(() => {
    if (!isBotTurn) return
    const timer = setTimeout(() => {
      const cur = stateRef.current
      if (cur.winner !== null || checkMoving(cur.balls)) return
      if (cur.choice) return setState(chooseAfterBreak(cur, 'play'))
      const shot = chooseBotShot(cur, level)
      let nextState = cur
      if (shot.placeCue) {
        const nextBalls = cur.balls.map(b => (b.id === 0 ? { ...b, x: shot.placeCue.x, y: shot.placeCue.y } : b))
        nextState = { ...cur, balls: nextBalls }
      }
      if (shot.calledPocket !== null) {
        nextState = { ...nextState, calledPocket: shot.calledPocket }
      }
      stateRef.current = nextState
      setState(nextState)
      setAimAngle(shot.angle)
      shoot(shot.power, shot.angle, shot)
    }, 750)
    return () => clearTimeout(timer)
  }, [isBotTurn, state.choice, level, shoot])

  function startNew() {
    if (mode === 'online') {
      setOnline(true)
      return
    }
    stopLoop()
    setMoving(false)
    setPower(0)
    setSpin({ x: 0, y: 0 })
    setAimAngle(0)
    setState(newMatch({ mode, level, callPocket, kind, rails, target }))
    setPlaying(true)
  }

  async function changeMode() {
    if (state.shots > 0 && state.winner === null) {
      const ok = await askUser('Bỏ ván đang chơi để đổi chế độ?')
      if (!ok) return
    }
    stopLoop()
    setMoving(false)
    setPlaying(false)
  }

  async function restart() {
    if (state.shots > 0 && state.winner === null) {
      const ok = await askUser('Chơi lại từ đầu?')
      if (!ok) return
    }
    startNew()
  }

  function handlePlaceCue(x, y) {
    setState(prev => ({
      ...prev,
      balls: prev.balls.map(b => (b.id === 0 ? { ...b, x, y } : b))
    }))
  }

  function handleCallPocket(pocketId) {
    setState(prev => ({ ...prev, calledPocket: pocketId }))
  }

  if (online) {
    return <OnlineRoom view={view} onFail={() => setView('2d')} kind={kind} rails={rails} target={target} callPocket={callPocket} onExit={() => setOnline(false)} onFinish={recordResult} />
  }

  if (!playing) {
    return (
      <StartScreen path="bida-8-bong" start={startNew}>
        <Choices title="Chế độ chơi" options={MODE_OPTIONS} value={mode} onChange={setMode} />
        <Choices title="Luật chơi" options={KIND_OPTIONS} value={kind} onChange={setKind} />
        {mode === 'bot' && (
          <Choices title="Độ khó máy" options={LEVEL_OPTIONS} value={level} onChange={setLevel} />
        )}
        {kind === 'carom' && <Choices title="Số băng phải chạm" options={RAIL_OPTIONS} value={rails} onChange={setRails} />}
        {kind === 'carom' && mode !== 'practice' && <Choices title="Điểm để thắng" options={TARGETS.map(n => [n, n + ' điểm'])} value={target} onChange={setTarget} />}
        {mode !== 'practice' && kind === '8' && (
          <Choices title="Luật bi 8" options={CALL_OPTIONS} value={callPocket} onChange={setCallPocket} />
        )}
        <Choices title="Bàn chơi" options={VIEW_OPTIONS} value={view} onChange={v => { saveView(v); setView(v) }} />
        {stats.played > 0 && (
          <div className="bida-stats-bar" aria-label="Thành tích Bida">
            <span>Đã chơi: <strong>{stats.played}</strong></span>
            <span>Thắng: <strong>{stats.wins}</strong></span>
            <span>Thua: <strong>{stats.losses}</strong></span>
            <span>Chuỗi tốt nhất: <strong>{stats.bestStreak}</strong></span>
          </div>
        )}
      </StartScreen>
    )
  }

  const p1Name = player?.nick || player?.name || 'Bạn'
  const p2Name = mode === 'bot' ? `Máy (${level === 'easy' ? 'Dễ' : level === 'hard' ? 'Khó' : 'Vừa'})` : 'Người 2'
  const needCallPocket = mode !== 'practice' && needsCall(state) && state.calledPocket === null

  return (
    <main className={view === '3d' ? 'bida3' : 'bida-wrap'}>
      <div className="bida-topbar">
        <ModeButton onClick={changeMode}>⚙ Đổi chế độ</ModeButton>
        <div className="bida-topbar-actions">
          <button type="button" onClick={restart}>Chơi lại</button>
          <SoundButton sound={{ enabled: !muted, toggle: () => setMuted(m => !m) }} />
        </div>
      </div>

      <div className="bida-hud">
        <div className={`bida-player ${state.turn === 0 && state.winner === null ? 'active' : ''}`}>
          <strong>{p1Name}</strong>
          {isCarom(state) ? <CaromInfo game={state} seat={0} /> : isNine(state) ? mode !== 'practice' && <NineInfo game={state} seat={0} /> : <BallBadges balls={state.balls} group={state.groups[0]} />}
        </div>
        {mode !== 'practice' && (
          <div className={`bida-player ${state.turn === 1 && state.winner === null ? 'active' : ''}`}>
            <strong>{p2Name}</strong>
            {isCarom(state) ? <CaromInfo game={state} seat={1} /> : isNine(state) ? <NineInfo game={state} seat={1} /> : <BallBadges balls={state.balls} group={state.groups[1]} />}
          </div>
        )}
        {view === '3d' && <Strip game={state} />}
      </div>

      <div className={`bida-banner ${state.foul ? 'foul' : ''} ${state.winner !== null ? 'win' : ''}`}>
        {state.winner !== null ? (
          <span>
            {mode === 'practice'
              ? state.lastEvent
              : `${state.winner === 0 ? p1Name : p2Name} thắng! ${state.lastEvent}`}
          </span>
        ) : needCallPocket && !isBotTurn ? (
          <span>{isOnEight(state) ? 'Đến lượt bi 8! ' : ''}Bấm 1 lỗ trên bàn để báo lỗ trước khi đánh.</span>
        ) : (
          <span>{state.lastEvent}</span>
        )}
        {state.winner !== null && (
          <button type="button" className="primary" onClick={startNew}>Ván mới</button>
        )}
      </div>

      {state.choice && !isBotTurn && (
        <div className="bida-choice" role="group" aria-label="Chọn sau cú phá bi">
          {state.choice.map(id => <button type="button" key={id} onClick={() => setState(chooseAfterBreak(state, id))}>{CHOICE_LABELS[id]}</button>)}
        </div>
      )}

      {state.canPush && !state.choice && !isBotTurn && !moving && state.winner === null && (
        <div className="bida-choice">
          <button type="button" aria-pressed={state.pushing} onClick={() => setState(prev => ({ ...prev, pushing: !prev.pushing }))}>{state.pushing ? '✓ Cú này là đẩy bi' : 'Đẩy bi (push out)'}</button>
        </div>
      )}

      <Table
        view={view}
        onFail={() => setView('2d')}
        state={state}
        aimAngle={aimAngle}
        setAimAngle={setAimAngle}
        power={power}
        setPower={setPower}
        spin={spin}
        setSpin={setSpin}
        onShoot={p => shoot(p)}
        onPlaceCue={handlePlaceCue}
        onCallPocket={handleCallPocket}
        isMoving={moving}
        isBotTurn={isBotTurn || Boolean(state.choice)}
        needCallPocket={needCallPocket}
      />
    </main>
  )
}
