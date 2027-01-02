import React, { useCallback, useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  MODES,
  THROW_X,
  THROW_Y,
  WORLD_H,
  WORLD_W,
  computeTargetFromAim,
  createInitialState,
  launchRing,
  resolveRingLanding,
  stepRing,
} from './rules.mjs'
import './nemvong.css'

const bestKey = (player, mode) => `nemvong:${player.type}:${player.name}:${mode}:best`

function drawFairScene(ctx, state, aimTarget) {
  ctx.clearRect(0, 0, WORLD_W, WORLD_H)

  // Nền gian hàng
  ctx.fillStyle = '#fef3c7'
  ctx.fillRect(0, 0, WORLD_W, WORLD_H)

  // Mái bạt sọc đỏ trắng
  const stripeW = 43
  for (let i = 0; i < Math.ceil(WORLD_W / stripeW); i++) {
    ctx.fillStyle = i % 2 === 0 ? '#ef4444' : '#ffffff'
    ctx.fillRect(i * stripeW, 0, stripeW, 44)
  }
  ctx.strokeStyle = '#201d35'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(0, 44)
  ctx.lineTo(WORLD_W, 44)
  ctx.stroke()

  // Mặt bàn hội chợ phối cảnh
  ctx.fillStyle = '#d97706'
  ctx.strokeStyle = '#201d35'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(140, 120)
  ctx.lineTo(WORLD_W - 140, 120)
  ctx.lineTo(WORLD_W - 45, 385)
  ctx.lineTo(45, 385)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Vạch phân hàng
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)'
  ctx.lineWidth = 2
  ctx.setLineDash([8, 8])
  for (const y of [200, 272]) {
    ctx.beginPath()
    ctx.moveTo(110, y)
    ctx.lineTo(WORLD_W - 110, y)
    ctx.stroke()
  }
  ctx.setLineDash([])

  // Vẽ các cổ chai (từ xa đến gần để đúng thứ tự che khuất)
  for (const peg of state.pegs) {
    const scale = peg.row === 'far' ? 0.84 : peg.row === 'mid' ? 0.94 : 1.05
    const bw = 24 * scale
    const bh = 46 * scale

    // Đế bóng
    ctx.beginPath()
    ctx.ellipse(peg.x, peg.y + 8, bw * 0.72, 7 * scale, 0, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(32, 29, 53, 0.25)'
    ctx.fill()

    // Thân chai
    ctx.fillStyle = peg.caught ? '#94a3b8' : peg.color
    ctx.strokeStyle = '#201d35'
    ctx.lineWidth = 2.4
    ctx.beginPath()
    ctx.roundRect(peg.x - bw / 2, peg.y - bh + 8, bw, bh, 6)
    ctx.fill()
    ctx.stroke()

    // Cổ chai
    ctx.fillStyle = peg.kind === 'gold' && !peg.caught ? '#fef08a' : '#fffdf6'
    ctx.beginPath()
    ctx.roundRect(peg.x - bw * 0.28, peg.y - bh - 8, bw * 0.56, 18, 4)
    ctx.fill()
    ctx.stroke()

    // Nhãn điểm
    ctx.fillStyle = '#201d35'
    ctx.font = `bold ${Math.round(11 * scale)}px system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.fillText(peg.caught ? '✓' : `${peg.points}`, peg.x, peg.y - bh * 0.35 + 8)
  }

  // Vòng đã rơi xuống bàn
  for (const r of state.landedRings) {
    ctx.save()
    ctx.strokeStyle = '#201d35'
    ctx.lineWidth = 7
    ctx.beginPath()
    ctx.ellipse(r.x, r.y + 2, 22, 8, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.strokeStyle = r.color
    ctx.lineWidth = 4
    ctx.stroke()
    ctx.restore()
  }

  // Điểm ngắm mục tiêu khi đang ngắm
  if (state.phase === 'aiming' && aimTarget) {
    ctx.save()
    // Đường cong parabol dự đoán
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)'
    ctx.lineWidth = 2.5
    ctx.setLineDash([6, 6])
    ctx.beginPath()
    for (let i = 0; i <= 16; i++) {
      const t = i / 16
      const px = THROW_X + (aimTarget.targetX - THROW_X) * t
      const py = THROW_Y + (aimTarget.targetY - THROW_Y) * t - 4 * t * (1 - t) * 130
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.stroke()
    ctx.setLineDash([])

    // Tâm ngắm trên mặt bàn
    ctx.strokeStyle = '#ef4444'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.ellipse(aimTarget.targetX, aimTarget.targetY, 22, 9, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }

  // Vòng đang chờ ném ở tay
  if (state.phase === 'aiming' && state.ringsLeft > 0) {
    ctx.save()
    ctx.strokeStyle = '#201d35'
    ctx.lineWidth = 9
    ctx.beginPath()
    ctx.ellipse(THROW_X, THROW_Y, 32, 11, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.strokeStyle = '#ec4899'
    ctx.lineWidth = 5.5
    ctx.stroke()
    ctx.restore()
  }

  // Vòng đang bay
  if (state.activeRing) {
    const r = state.activeRing
    const scale = 1.25 - r.t * 0.45
    const drawY = r.y - r.z
    // Bóng dưới mặt bàn
    ctx.beginPath()
    ctx.ellipse(r.x, r.y, 24 * scale, 8 * scale, 0, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(32, 29, 53, 0.22)'
    ctx.fill()

    // Vòng nhựa trên không
    ctx.save()
    ctx.strokeStyle = '#201d35'
    ctx.lineWidth = 8 * scale
    ctx.beginPath()
    ctx.ellipse(r.x, drawY, 26 * scale, 9 * scale, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.strokeStyle = r.color
    ctx.lineWidth = 5 * scale
    ctx.stroke()
    ctx.restore()
  }
}

export default function NemVong({ player }) {
  const sound = useSounds('nemvong')
  const [mode, setMode] = useState('classic')
  const [started, setStarted] = useState(false)
  const [state, setState] = useState(() => createInitialState('classic'))
  const [best, setBest] = useState(() => Number(read(bestKey(player, 'classic')) || 0))
  const [angle, setAngle] = useState(0) // -1..1
  const [power, setPower] = useState(0.55) // 0.15..1

  const stateRef = useRef(state)
  stateRef.current = state
  const canvasRef = useRef(null)
  const dragRef = useRef(null)

  useEffect(() => {
    setBest(Number(read(bestKey(player, mode)) || 0))
  }, [player, mode])

  const updateBest = useCallback((score, m) => {
    const k = bestKey(player, m)
    const cur = Number(read(k) || 0)
    if (score > cur) {
      save(k, String(score))
      setBest(score)
    }
  }, [player])

  function startGame(nextMode = mode) {
    setState(createInitialState(nextMode))
    setAngle(0)
    setPower(0.55)
    setStarted(true)
  }

  const aimTarget = computeTargetFromAim(angle, power)
  const aimRef = useRef(aimTarget)
  aimRef.current = aimTarget

  // Vòng lặp animation Canvas
  useEffect(() => {
    if (!started) return
    let rafId = 0
    let lastTime = performance.now()

    function loop(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now

      const cur = stateRef.current
      if (cur.phase === 'flying' && cur.activeRing) {
        const { ring, done } = stepRing(cur.activeRing, dt)
        if (done) {
          const prevHits = cur.hits
          const resolved = resolveRingLanding({ ...cur, activeRing: ring })
          if (resolved.hits > prevHits) sound.play(resolved.score - cur.score >= 100 ? 'win' : 'match')
          else sound.play('miss')
          if (resolved.phase === 'over') updateBest(resolved.score, resolved.mode)
          stateRef.current = resolved
          setState(resolved)
        } else {
          stateRef.current = { ...cur, activeRing: ring }
        }
      }

      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        drawFairScene(ctx, stateRef.current, aimRef.current)
      }
      rafId = requestAnimationFrame(loop)
    }

    rafId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafId)
  }, [started, sound, updateBest])

  function handleThrow(tx = aimTarget.targetX, ty = aimTarget.targetY) {
    const cur = stateRef.current
    if (cur.phase !== 'aiming' || cur.ringsLeft <= 0) return
    sound.play('flip')
    const next = launchRing(cur, tx, ty)
    stateRef.current = next
    setState(next)
  }

  function toCanvasCoords(e) {
    const rect = canvasRef.current.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) / rect.width) * WORLD_W,
      y: ((e.clientY - rect.top) / rect.height) * WORLD_H,
    }
  }

  function onPointerDown(e) {
    if (stateRef.current.phase !== 'aiming') return
    const pt = toCanvasCoords(e)
    dragRef.current = pt
    updateAimFromPoint(pt.x, pt.y)
  }

  function onPointerMove(e) {
    if (!dragRef.current || stateRef.current.phase !== 'aiming') return
    const pt = toCanvasCoords(e)
    updateAimFromPoint(pt.x, pt.y)
  }

  function onPointerUp(e) {
    if (!dragRef.current || stateRef.current.phase !== 'aiming') return
    const pt = toCanvasCoords(e)
    dragRef.current = null
    updateAimFromPoint(pt.x, pt.y)
    handleThrow(pt.x, pt.y)
  }

  function updateAimFromPoint(x, y) {
    const a = Math.max(-1, Math.min(1, (x - THROW_X) / 260))
    const p = Math.max(0.15, Math.min(1, 0.15 + ((345 - y) / 205) * 0.85))
    setAngle(Number(a.toFixed(2)))
    setPower(Number(p.toFixed(2)))
  }

  async function handleChangeMode() {
    if (state.phase !== 'over' && state.throws > 0) {
      const ok = await askUser('Bỏ ván ném vòng đang chơi?')
      if (!ok) return
    }
    setStarted(false)
  }

  async function handleRestart() {
    if (state.phase !== 'over' && state.throws > 0) {
      const ok = await askUser('Chơi lại từ đầu?')
      if (!ok) return
    }
    startGame(mode)
  }

  if (!started) {
    return (
      <StartScreen path="nem-vong" start={() => startGame(mode)}>
        <Choices title="Chế độ chơi" options={MODES} value={mode} onChange={setMode} />
      </StartScreen>
    )
  }

  const modeLabel = mode === 'classic' ? 'Cổ điển' : 'Vô tận'

  return (
    <div className="nv-wrap">
      <ModeButton onClick={handleChangeMode}>⚙ Đổi chế độ · {modeLabel}</ModeButton>

      <div className="nv-hud">
        <div className="nv-stats">
          <span className="nv-pill accent">Điểm: {state.score}</span>
          <span className="nv-pill">Vòng còn: {state.ringsLeft}</span>
          <span className="nv-pill">Trúng: {state.hits}/{state.throws}</span>
          <span className="nv-pill">Kỷ lục: {best}</span>
        </div>
        <div className="nv-actions">
          <SoundButton sound={sound} />
          <button type="button" onClick={handleRestart}>Ván mới</button>
        </div>
      </div>

      <div
        className="nv-stage"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        role="application"
        aria-label="Gian hàng ném vòng hội chợ"
      >
        <canvas ref={canvasRef} className="nv-canvas" width={WORLD_W} height={WORLD_H} />
      </div>

      <div className="nv-panel">
        <div className="nv-msg">{state.message}</div>
        {state.phase !== 'over' ? (
          <div className="nv-controls">
            <label className="nv-slider-group">
              <span>Hướng ném ({angle > 0 ? `Phải ${Math.round(angle * 100)}%` : angle < 0 ? `Trái ${Math.round(-angle * 100)}%` : 'Chính giữa'})</span>
              <input
                type="range"
                min="-1"
                max="1"
                step="0.02"
                value={angle}
                onChange={e => setAngle(Number(e.target.value))}
                disabled={state.phase !== 'aiming'}
              />
            </label>
            <label className="nv-slider-group">
              <span>Lực ném ({Math.round(power * 100)}%)</span>
              <input
                type="range"
                min="0.15"
                max="1"
                step="0.02"
                value={power}
                onChange={e => setPower(Number(e.target.value))}
                disabled={state.phase !== 'aiming'}
              />
            </label>
            <button
              type="button"
              className="primary nv-throw-btn"
              onClick={() => handleThrow()}
              disabled={state.phase !== 'aiming'}
            >
              🎯 Ném vòng
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <button type="button" className="primary nv-throw-btn" onClick={() => startGame(mode)}>
              ▶ Chơi lại
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
