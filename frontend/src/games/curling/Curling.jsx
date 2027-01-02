import React, { useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  WIDTH,
  HEIGHT,
  RINK_LEFT,
  RINK_RIGHT,
  RINK_TOP,
  RINK_BOTTOM,
  HOUSE_X,
  HOUSE_Y,
  HOUSE_R,
  STONE_R,
  LAUNCH_X,
  LAUNCH_Y,
  STONES_PER_TEAM,
  MIN_POWER,
  MAX_POWER,
  createMatch,
  launchStone,
  stepPhysics,
  nextEnd,
  chooseAiShot,
} from './rules.mjs'
import './curling.css'

const PATH = 'day-da-tren-bang'

function winKey(player, difficulty) {
  return `curling:wins:${player?.type || 'guest'}:${player?.name || 'guest'}:${difficulty}`
}

function drawRink(ctx, state, aim) {
  // Ice surface
  const grad = ctx.createLinearGradient(0, 0, 0, HEIGHT)
  grad.addColorStop(0, '#eef8ff')
  grad.addColorStop(1, '#d3ecfc')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  // Rink borders
  ctx.strokeStyle = '#60a5fa'
  ctx.lineWidth = 3
  ctx.strokeRect(RINK_LEFT, RINK_TOP, RINK_RIGHT - RINK_LEFT, RINK_BOTTOM - RINK_TOP)

  // Center line & hog line
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)'
  ctx.lineWidth = 1.5
  ctx.setLineDash([6, 6])
  ctx.beginPath()
  ctx.moveTo(HOUSE_X, RINK_TOP)
  ctx.lineTo(HOUSE_X, RINK_BOTTOM)
  ctx.stroke()
  ctx.setLineDash([])

  ctx.strokeStyle = 'rgba(239, 68, 68, 0.4)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(RINK_LEFT, LAUNCH_Y - 56)
  ctx.lineTo(RINK_RIGHT, LAUNCH_Y - 56)
  ctx.stroke()

  // House rings
  const rings = [
    { r: HOUSE_R, color: '#2563eb' },
    { r: HOUSE_R * 0.72, color: '#f8fafc' },
    { r: HOUSE_R * 0.44, color: '#dc2626' },
    { r: HOUSE_R * 0.16, color: '#f8fafc' },
  ]
  for (const ring of rings) {
    ctx.fillStyle = ring.color
    ctx.beginPath()
    ctx.arc(HOUSE_X, HOUSE_Y, ring.r, 0, Math.PI * 2)
    ctx.fill()
  }

  // Remaining stones indicator at bottom corners
  for (let team = 0; team < 2; team++) {
    const left = STONES_PER_TEAM - state.thrown[team]
    for (let i = 0; i < left; i++) {
      const sx = team === 0 ? RINK_LEFT + 14 + i * 16 : RINK_RIGHT - 14 - i * 16
      const sy = RINK_BOTTOM - 16
      ctx.fillStyle = team === 0 ? '#ef4444' : '#eab308'
      ctx.beginPath()
      ctx.arc(sx, sy, 5.5, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Draw stones on ice
  for (const s of state.stones) {
    if (!s.active) continue
    drawStone(ctx, s.x, s.y, s.team)
  }

  // Draw aiming stone & trajectory guide
  if (state.phase === 'aim' && (state.mode === 'pvp' || state.turn === 0)) {
    drawStone(ctx, LAUNCH_X, LAUNCH_Y, state.turn)
    const ratio = (aim.power - MIN_POWER) / (MAX_POWER - MIN_POWER)
    const len = 70 + ratio * 150
    const ex = LAUNCH_X + Math.sin(aim.angle) * len
    const ey = LAUNCH_Y - Math.cos(aim.angle) * len

    ctx.save()
    ctx.strokeStyle = state.turn === 0 ? 'rgba(239, 68, 68, 0.85)' : 'rgba(202, 138, 4, 0.9)'
    ctx.lineWidth = 3
    ctx.setLineDash([7, 5])
    ctx.beginPath()
    ctx.moveTo(LAUNCH_X, LAUNCH_Y - STONE_R)
    ctx.lineTo(ex, ey)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle = ctx.strokeStyle
    ctx.beginPath()
    ctx.arc(ex, ey, 5, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
}

function drawStone(ctx, x, y, team) {
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.18)'
  ctx.beginPath()
  ctx.arc(2, 3, STONE_R, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#475569'
  ctx.strokeStyle = '#1e293b'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(0, 0, STONE_R, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = team === 0 ? '#ef4444' : '#facc15'
  ctx.beginPath()
  ctx.arc(0, 0, STONE_R * 0.68, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = team === 0 ? '#fecaca' : '#fef08a'
  ctx.beginPath()
  ctx.roundRect(-3, -7, 6, 11, 3)
  ctx.fill()
  ctx.restore()
}

export default function Curling({ player }) {
  const sound = useSounds('curling')
  const [started, setStarted] = useState(false)
  const [mode, setMode] = useState('ai')
  const [difficulty, setDifficulty] = useState('easy')
  const [hud, setHud] = useState({
    end: 1,
    totalEnds: 3,
    scores: [0, 0],
    turn: 0,
    phase: 'aim',
    lastEndResult: null,
  })
  const [angleDeg, setAngleDeg] = useState(0)
  const [powerPct, setPowerPct] = useState(55)
  const [wins, setWins] = useState(() => Number(read(winKey(player, 'easy')) || 0))

  const canvasRef = useRef(null)
  const stateRef = useRef(null)
  const dragRef = useRef(null)
  const aimRef = useRef({ angle: 0, power: MIN_POWER + (MAX_POWER - MIN_POWER) * 0.55 })
  const aiTimerRef = useRef(null)

  aimRef.current = {
    angle: (angleDeg * Math.PI) / 180,
    power: MIN_POWER + ((MAX_POWER - MIN_POWER) * powerPct) / 100,
  }

  useEffect(() => {
    setWins(Number(read(winKey(player, difficulty)) || 0))
  }, [player, difficulty])

  function syncHud() {
    const st = stateRef.current
    if (!st) return
    setHud({
      end: st.end,
      totalEnds: st.totalEnds,
      scores: [...st.scores],
      turn: st.turn,
      phase: st.phase,
      lastEndResult: st.lastEndResult,
    })
  }

  function startMatch(nextMode = mode, nextDiff = difficulty) {
    clearTimeout(aiTimerRef.current)
    stateRef.current = createMatch({ mode: nextMode, difficulty: nextDiff })
    setAngleDeg(0)
    setPowerPct(55)
    syncHud()
    setStarted(true)
  }

  async function backToMenu() {
    const st = stateRef.current
    if (st && st.phase !== 'over' && (st.thrown[0] > 0 || st.thrown[1] > 0 || st.end > 1)) {
      const ok = await askUser('Bỏ trận đẩy đá đang chơi?')
      if (!ok) return
    }
    clearTimeout(aiTimerRef.current)
    stateRef.current = null
    setStarted(false)
  }

  function fireShot(angle = aimRef.current.angle, power = aimRef.current.power) {
    const st = stateRef.current
    if (!st || st.phase !== 'aim') return
    if (st.mode === 'ai' && st.turn === 1) return
    launchStone(st, angle, power)
    sound.play('flip')
    syncHud()
  }

  function continueNextEnd() {
    const st = stateRef.current
    if (!st || st.phase !== 'endSummary') return
    nextEnd(st)
    setAngleDeg(0)
    setPowerPct(55)
    syncHud()
  }

  useEffect(() => {
    if (!started) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    let raf = 0
    let last = performance.now()

    function loop(now) {
      const dt = Math.min((now - last) / 1000, 0.04)
      last = now
      const st = stateRef.current
      if (st) {
        if (st.phase === 'moving') {
          const prevPhase = st.phase
          stepPhysics(st, dt)
          if (st.lastEvent === 'hit') sound.play('match')
          if (st.phase !== prevPhase) {
            if (st.phase === 'over') {
              if (st.mode === 'ai' && st.scores[0] > st.scores[1]) {
                const nextW = wins + 1
                setWins(nextW)
                save(winKey(player, st.difficulty), String(nextW))
                sound.play('win')
              } else if (st.mode === 'pvp') {
                sound.play('win')
              } else {
                sound.play('miss')
              }
            } else if (st.phase === 'endSummary') {
              sound.play('match')
            }
            syncHud()
          }
        }
        drawRink(ctx, st, aimRef.current)
      }
      raf = requestAnimationFrame(loop)
    }

    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [started, player, sound, wins])

  // Trigger AI shot when it's AI's turn
  useEffect(() => {
    if (!started) return
    const st = stateRef.current
    if (!st || st.mode !== 'ai' || st.phase !== 'aim' || st.turn !== 1) return
    aiTimerRef.current = setTimeout(() => {
      const cur = stateRef.current
      if (!cur || cur.phase !== 'aim' || cur.turn !== 1) return
      const shot = chooseAiShot(cur)
      launchStone(cur, shot.angle, shot.power)
      sound.play('flip')
      syncHud()
    }, 650)
    return () => clearTimeout(aiTimerRef.current)
  }, [started, hud.phase, hud.turn, hud.end, sound])

  function pointerCoords(e) {
    const rect = canvasRef.current.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) / rect.width) * WIDTH,
      y: ((e.clientY - rect.top) / rect.height) * HEIGHT,
    }
  }

  function onPointerDown(e) {
    const st = stateRef.current
    if (!st || st.phase !== 'aim') return
    if (st.mode === 'ai' && st.turn === 1) return
    e.currentTarget.setPointerCapture(e.pointerId)
    dragRef.current = pointerCoords(e)
  }

  function onPointerMove(e) {
    if (!dragRef.current) return
    const pt = pointerCoords(e)
    const dx = dragRef.current.x - pt.x
    const dy = pt.y - dragRef.current.y
    const pull = Math.hypot(dx, dy)
    if (pull > 8) {
      const ang = Math.max(-0.52, Math.min(0.52, Math.atan2(dx, Math.max(20, dy))))
      const pct = Math.max(0, Math.min(100, Math.round((pull / 130) * 100)))
      setAngleDeg(Math.round((ang * 180) / Math.PI))
      setPowerPct(pct)
    }
  }

  function onPointerUp(e) {
    if (!dragRef.current) return
    const pt = pointerCoords(e)
    const pull = Math.hypot(dragRef.current.x - pt.x, pt.y - dragRef.current.y)
    dragRef.current = null
    if (pull > 18) {
      fireShot()
    }
  }

  if (!started) {
    return (
      <StartScreen path={PATH} start={() => startMatch(mode, difficulty)}>
        <Choices
          title="Chế độ chơi"
          value={mode}
          onChange={setMode}
          options={[
            ['ai', 'Đấu máy', 'Thử sức với AI'],
            ['pvp', '2 người cùng máy', 'Đỏ đấu Vàng'],
          ]}
        />
        {mode === 'ai' && (
          <Choices
            title="Độ khó"
            value={difficulty}
            onChange={setDifficulty}
            options={[
              ['easy', 'Dễ', 'Máy đẩy vừa tay'],
              ['hard', 'Khó', 'Máy biết hất đá'],
            ]}
          />
        )}
      </StartScreen>
    )
  }

  const labelMode = mode === 'ai' ? `Đấu máy · ${difficulty === 'hard' ? 'Khó' : 'Dễ'}` : '2 người'
  const canAim = hud.phase === 'aim' && (mode === 'pvp' || hud.turn === 0)
  const teamNames = mode === 'ai' ? ['Bạn (Đỏ)', 'Máy (Vàng)'] : ['Đỏ', 'Vàng']

  return (
    <main className="cl-page">
      <ModeButton onClick={backToMenu}>⚙ Đổi chế độ · {labelMode}</ModeButton>

      <div className="cl-bar">
        <div className="cl-scoreboard">
          <span className="cl-team" data-turn={hud.turn === 0 && hud.phase !== 'over'}>
            <i className="cl-dot cl-dot-red" aria-hidden="true" />
            <b>{hud.scores[0]}</b>
          </span>
          <span className="cl-end">Hiệp {hud.end}/{hud.totalEnds}</span>
          <span className="cl-team" data-turn={hud.turn === 1 && hud.phase !== 'over'}>
            <i className="cl-dot cl-dot-yellow" aria-hidden="true" />
            <b>{hud.scores[1]}</b>
          </span>
        </div>
        <div className="cl-actions">
          <SoundButton sound={sound} />
          <button type="button" onClick={() => startMatch(mode, difficulty)}>Ván mới</button>
        </div>
      </div>

      <div className="cl-stage">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="cl-canvas"
          aria-label="Sân băng Đẩy đá"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => { dragRef.current = null }}
        />

        {hud.phase === 'endSummary' && (
          <div className="cl-overlay" role="status">
            <h2>Hết hiệp {hud.end}</h2>
            <p>
              {hud.lastEndResult?.winner === null
                ? 'Không có viên đá nào trong vòng bia!'
                : `${teamNames[hud.lastEndResult.winner]} ghi +${hud.lastEndResult.points} điểm!`}
            </p>
            <button type="button" className="primary" onClick={continueNextEnd}>
              Sang hiệp {hud.end + 1}
            </button>
          </div>
        )}

        {hud.phase === 'over' && (
          <div className="cl-overlay" role="status">
            <h2>
              {hud.scores[0] > hud.scores[1]
                ? `${teamNames[0]} thắng!`
                : hud.scores[1] > hud.scores[0]
                  ? `${teamNames[1]} thắng!`
                  : 'Hòa nhau!'}
            </h2>
            <p>Tỉ số chung cuộc: {hud.scores[0]} – {hud.scores[1]}</p>
            <button type="button" className="primary" onClick={() => startMatch(mode, difficulty)}>
              Chơi lại
            </button>
          </div>
        )}
      </div>

      <div className="cl-controls">
        <div className="cl-sliders">
          <label className="cl-field">
            <span>Góc đẩy: <b>{angleDeg}°</b></span>
            <input
              type="range"
              min="-30"
              max="30"
              value={angleDeg}
              disabled={!canAim}
              onChange={e => setAngleDeg(Number(e.target.value))}
            />
          </label>
          <label className="cl-field">
            <span>Lực đẩy: <b>{powerPct}%</b></span>
            <input
              type="range"
              min="5"
              max="100"
              value={powerPct}
              disabled={!canAim}
              onChange={e => setPowerPct(Number(e.target.value))}
            />
          </label>
        </div>
        <button
          type="button"
          className="primary cl-launch"
          disabled={!canAim}
          onClick={() => fireShot()}
        >
          {hud.phase === 'moving'
            ? 'Đá đang trượt...'
            : !canAim
              ? 'Máy đang ngắm...'
              : `Đẩy đá (${teamNames[hud.turn]})`}
        </button>
      </div>
      <p className="cl-hint">Kéo ngược trên sân băng rồi thả, hoặc chỉnh góc & lực rồi bấm Đẩy đá.</p>
    </main>
  )
}
