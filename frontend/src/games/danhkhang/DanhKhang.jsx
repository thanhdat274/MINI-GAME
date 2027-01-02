import React, { useCallback, useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  DIFFICULTIES,
  GROUND_Y,
  HOLE_X,
  MODES,
  PIXELS_PER_METER,
  SWEET_Y_MAX,
  SWEET_Y_MIN,
  WORLD_H,
  WORLD_W,
  computeDistanceMeters,
  createInitialState,
  evaluateSwing,
  evaluateTap,
  finishTurn,
  nextTurn,
  stepStickPhysics,
} from './rules.mjs'
import './danhkhang.css'

const bestKey = (player, mode, diff) => `danhkhang:${player.type}:${player.name}:${mode}:${diff}:best`

function drawScene(ctx, state, swingFlash) {
  const camX = state.cameraX
  ctx.clearRect(0, 0, WORLD_W, WORLD_H)

  // Bầu trời làng quê
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y)
  sky.addColorStop(0, '#6bc8ff')
  sky.addColorStop(0.75, '#ffe7a8')
  sky.addColorStop(1, '#ffd08a')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, WORLD_W, GROUND_Y)

  // Mặt trời
  ctx.beginPath()
  ctx.arc(WORLD_W - 95, 68, 34, 0, Math.PI * 2)
  ctx.fillStyle = '#fff4b8'
  ctx.fill()

  // Đồi & lũy tre cuộn chậm (parallax)
  const bgShift = (camX * 0.25) % 420
  ctx.fillStyle = '#6db86b'
  for (let i = -1; i < 4; i++) {
    const bx = i * 420 - bgShift
    ctx.beginPath()
    ctx.moveTo(bx, GROUND_Y)
    ctx.quadraticCurveTo(bx + 110, GROUND_Y - 78, bx + 210, GROUND_Y - 30)
    ctx.quadraticCurveTo(bx + 320, GROUND_Y - 90, bx + 420, GROUND_Y)
    ctx.closePath()
    ctx.fill()
  }

  // Sân đất nện
  ctx.fillStyle = '#d4a373'
  ctx.fillRect(0, GROUND_Y, WORLD_W, WORLD_H - GROUND_Y)
  ctx.strokeStyle = '#201d35'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(0, GROUND_Y)
  ctx.lineTo(WORLD_W, GROUND_Y)
  ctx.stroke()

  // Cọc mốc khoảng cách (mỗi 10m)
  ctx.save()
  ctx.font = 'bold 13px system-ui, sans-serif'
  ctx.textAlign = 'center'
  for (let m = 0; m <= 120; m += 10) {
    const wx = HOLE_X + m * PIXELS_PER_METER - camX
    if (wx < -30 || wx > WORLD_W + 30) continue
    ctx.strokeStyle = '#6b4f35'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(wx, GROUND_Y)
    ctx.lineTo(wx, GROUND_Y + 14)
    ctx.stroke()
    ctx.fillStyle = '#201d35'
    ctx.fillText(`${m}m`, wx, GROUND_Y + 30)
  }
  ctx.restore()

  // Lỗ đất đánh khăng
  const holeScreenX = HOLE_X - camX
  if (holeScreenX > -40) {
    ctx.beginPath()
    ctx.ellipse(holeScreenX, GROUND_Y + 4, 22, 6, 0, 0, Math.PI * 2)
    ctx.fillStyle = '#7f5539'
    ctx.fill()
    ctx.strokeStyle = '#201d35'
    ctx.lineWidth = 2
    ctx.stroke()
  }

  // Vùng vàng (nhịp 2)
  if (state.phase === 'swing_timing') {
    ctx.save()
    ctx.fillStyle = 'rgba(255, 218, 80, 0.28)'
    ctx.strokeStyle = '#f59e0b'
    ctx.lineWidth = 2.5
    ctx.setLineDash([6, 6])
    ctx.fillRect(holeScreenX - 42, SWEET_Y_MIN, 84, SWEET_Y_MAX - SWEET_Y_MIN)
    ctx.strokeRect(holeScreenX - 42, SWEET_Y_MIN, 84, SWEET_Y_MAX - SWEET_Y_MIN)
    ctx.setLineDash([])
    ctx.fillStyle = '#b45309'
    ctx.font = 'bold 13px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('VÙNG VÀNG', holeScreenX, SWEET_Y_MIN - 8)
    ctx.restore()
  }

  // Gậy cái (thanh dài)
  if (holeScreenX > -80) {
    ctx.save()
    ctx.translate(holeScreenX - 34, GROUND_Y - 22)
    let batAngle = -0.35
    if (state.phase === 'swing_timing') batAngle = -1.1
    if (swingFlash > 0) batAngle = 0.55
    ctx.rotate(batAngle)
    ctx.fillStyle = '#b57b4c'
    ctx.strokeStyle = '#201d35'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.roundRect(-12, -7, 94, 14, 6)
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }

  // Thanh khăng con
  const sx = state.stick.x - camX
  const sy = state.stick.y
  ctx.save()
  ctx.translate(sx, sy)
  ctx.rotate(state.stick.angle)
  ctx.fillStyle = '#f59e0b'
  ctx.strokeStyle = '#201d35'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.roundRect(-20, -5.5, 40, 11, 5)
  ctx.fill()
  ctx.stroke()
  ctx.restore()

  // Thanh lực nhịp 1
  if (state.phase === 'tap_power') {
    const barX = 40
    const barY = 42
    const barW = 240
    const barH = 22
    ctx.save()
    ctx.fillStyle = 'rgba(32, 29, 53, 0.8)'
    ctx.beginPath()
    ctx.roundRect(barX - 4, barY - 4, barW + 8, barH + 8, 10)
    ctx.fill()

    // Nền thanh
    ctx.fillStyle = '#334155'
    ctx.beginPath()
    ctx.roundRect(barX, barY, barW, barH, 6)
    ctx.fill()

    // Vùng xanh tối ưu (0.65..0.95)
    ctx.fillStyle = '#22c55e'
    ctx.fillRect(barX + barW * 0.65, barY, barW * 0.3, barH)

    // Con trỏ lực
    const px = barX + state.powerMeter * barW
    ctx.fillStyle = '#ffda50'
    ctx.strokeStyle = '#201d35'
    ctx.lineWidth = 2
    ctx.fillRect(px - 5, barY - 4, 10, barH + 8)
    ctx.strokeRect(px - 5, barY - 4, 10, barH + 8)

    ctx.fillStyle = '#fff'
    ctx.font = 'bold 13px system-ui, sans-serif'
    ctx.fillText('LỰC HẤT KHĂNG (NHỊP 1)', barX, barY - 10)
    ctx.restore()
  }

  // Chỉ báo gió
  ctx.save()
  const windText = state.wind === 0
    ? 'Gió: 0.0 m/s (Lặng gió)'
    : state.wind > 0
      ? `Gió xuôi → +${state.wind.toFixed(1)} m/s`
      : `Gió ngược ← ${state.wind.toFixed(1)} m/s`
  ctx.fillStyle = 'rgba(32, 29, 53, 0.78)'
  ctx.beginPath()
  ctx.roundRect(WORLD_W - 220, 18, 200, 32, 10)
  ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.font = 'bold 13px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(windText, WORLD_W - 120, 39)
  ctx.restore()
}

export default function DanhKhang({ player }) {
  const sound = useSounds('danhkhang')
  const [mode, setMode] = useState('solo')
  const [difficulty, setDifficulty] = useState('normal')
  const [started, setStarted] = useState(false)
  const [state, setState] = useState(() => createInitialState('solo', 'normal'))
  const [best, setBest] = useState(() => Number(read(bestKey(player, 'solo', 'normal')) || 0))

  const stateRef = useRef(state)
  stateRef.current = state
  const canvasRef = useRef(null)
  const swingFlashRef = useRef(0)

  useEffect(() => {
    setBest(Number(read(bestKey(player, mode, difficulty)) || 0))
  }, [player, mode, difficulty])

  const updateBest = useCallback((total, m, d) => {
    const k = bestKey(player, m, d)
    const cur = Number(read(k) || 0)
    if (total > cur) {
      save(k, String(total))
      setBest(total)
    }
  }, [player])

  function startGame(nextMode = mode, nextDiff = difficulty) {
    setState(createInitialState(nextMode, nextDiff))
    swingFlashRef.current = 0
    setStarted(true)
  }

  // Vòng lặp animation Canvas
  useEffect(() => {
    if (!started) return
    let rafId = 0
    let lastTime = performance.now()

    function loop(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now

      if (swingFlashRef.current > 0) {
        swingFlashRef.current = Math.max(0, swingFlashRef.current - dt)
      }

      const cur = stateRef.current
      if (cur.phase === 'tap_power') {
        let pm = cur.powerMeter + cur.powerDir * dt * 1.35
        let dir = cur.powerDir
        if (pm >= 1) { pm = 1; dir = -1 }
        if (pm <= 0) { pm = 0; dir = 1 }
        stateRef.current = { ...cur, powerMeter: pm, powerDir: dir }
      } else if (cur.phase === 'swing_timing') {
        const g = 760
        const vy = cur.stick.vy + g * dt
        const y = cur.stick.y + vy * dt
        const angle = cur.stick.angle + 7 * dt
        if (y >= GROUND_Y - 5 && vy > 0) {
          sound.play('miss')
          const done = finishTurn(cur, 0, 'Hụt nhịp 2!', 0)
          if (done.phase === 'over') updateBest(done.playerTotal, done.mode, done.difficulty)
          stateRef.current = done
          setState(done)
        } else {
          stateRef.current = {
            ...cur,
            stick: { ...cur.stick, y, vy, angle },
          }
        }
      } else if (cur.phase === 'flying') {
        const { stick, landed } = stepStickPhysics(cur.stick, cur.wind, dt)
        const targetCam = Math.max(0, stick.x - WORLD_W * 0.38)
        const cameraX = cur.cameraX + (targetCam - cur.cameraX) * Math.min(1, dt * 8)
        if (landed) {
          const dist = computeDistanceMeters(stick.x)
          sound.play(dist >= 45 ? 'win' : 'match')
          const done = finishTurn(
            { ...cur, stick, cameraX },
            dist,
            cur.lastHit?.label || 'Đánh tốt!',
            cur.lastHit?.quality || 0.7,
          )
          if (done.phase === 'over') updateBest(done.playerTotal, done.mode, done.difficulty)
          stateRef.current = done
          setState(done)
        } else {
          stateRef.current = { ...cur, stick, cameraX }
        }
      }

      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        drawScene(ctx, stateRef.current, swingFlashRef.current)
      }
      rafId = requestAnimationFrame(loop)
    }

    rafId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafId)
  }, [started, sound, updateBest])

  const handleAction = useCallback(() => {
    const cur = stateRef.current
    if (cur.phase === 'tap_power') {
      const res = evaluateTap(cur.powerMeter)
      if (!res.ok) {
        sound.play('miss')
        const done = finishTurn(cur, 0, res.label, 0)
        if (done.phase === 'over') updateBest(done.playerTotal, done.mode, done.difficulty)
        stateRef.current = done
        setState(done)
        return
      }
      sound.play('flip')
      const next = {
        ...cur,
        phase: 'swing_timing',
        tapQuality: res.quality,
        stick: { ...cur.stick, vy: res.launchVy, angle: 0 },
        message: `${res.label} Nhịp 2: Bấm đúng lúc khăng rơi vào VÙNG VÀNG!`,
      }
      stateRef.current = next
      setState(next)
    } else if (cur.phase === 'swing_timing') {
      swingFlashRef.current = 0.25
      const res = evaluateSwing(cur.stick.y, cur.tapQuality, cur.wind)
      if (!res.hit) {
        sound.play('miss')
        const done = finishTurn(cur, 0, res.label, 0)
        if (done.phase === 'over') updateBest(done.playerTotal, done.mode, done.difficulty)
        stateRef.current = done
        setState(done)
        return
      }
      sound.play('match')
      const next = {
        ...cur,
        phase: 'flying',
        stick: { ...cur.stick, vx: res.vx, vy: res.vy, vAngle: 12, bounces: 0 },
        lastHit: { label: res.label, quality: res.quality, distance: 0 },
        message: `${res.label} Khăng đang bay vút đi...`,
      }
      stateRef.current = next
      setState(next)
    } else if (cur.phase === 'turn_result') {
      const next = nextTurn(cur)
      stateRef.current = next
      setState(next)
    }
  }, [sound, updateBest])

  // Hỗ trợ phím Space / Enter
  useEffect(() => {
    if (!started) return
    const onKey = e => {
      if (e.code === 'Space' || e.code === 'Enter') {
        if (document.querySelector('dialog[open]')) return
        e.preventDefault()
        handleAction()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [started, handleAction])

  async function handleChangeMode() {
    if (state.phase !== 'over' && state.playerScores.length > 0) {
      const ok = await askUser('Bỏ ván đánh khăng đang chơi?')
      if (!ok) return
    }
    setStarted(false)
  }

  async function handleRestart() {
    if (state.phase !== 'over' && state.playerScores.length > 0) {
      const ok = await askUser('Chơi lại từ lượt 1?')
      if (!ok) return
    }
    startGame(mode, difficulty)
  }

  if (!started) {
    return (
      <StartScreen path="danh-khang" start={() => startGame(mode, difficulty)}>
        <Choices title="Chế độ chơi" options={MODES} value={mode} onChange={setMode} />
        {mode === 'bot' && (
          <Choices title="Độ khó máy" options={DIFFICULTIES} value={difficulty} onChange={setDifficulty} />
        )}
      </StartScreen>
    )
  }

  const modeLabel = mode === 'solo'
    ? '5 lượt'
    : `Đấu máy · ${DIFFICULTIES.find(d => d[0] === difficulty)?.[1]}`

  const actionLabel = state.phase === 'tap_power'
    ? '🏏 Hất khăng (Nhịp 1)'
    : state.phase === 'swing_timing'
      ? '💥 Vung gậy (Nhịp 2)'
      : state.phase === 'turn_result'
        ? `▶ Sang lượt ${state.turn + 1}`
        : null

  return (
    <div className="dk-wrap">
      <ModeButton onClick={handleChangeMode}>⚙ Đổi chế độ · {modeLabel}</ModeButton>

      <div className="dk-hud">
        <div className="dk-stats">
          <span className="dk-pill accent">Lượt {state.turn}/{state.totalTurns}</span>
          <span className="dk-pill">Bạn: {state.playerTotal.toFixed(1)}m</span>
          {mode === 'bot' && <span className="dk-pill">Máy: {state.botTotal.toFixed(1)}m</span>}
          <span className="dk-pill">Kỷ lục: {best.toFixed(1)}m</span>
        </div>
        <div className="dk-actions">
          <SoundButton sound={sound} />
          <button type="button" onClick={handleRestart}>Ván mới</button>
        </div>
      </div>

      <div className="dk-stage" onPointerDown={handleAction} role="button" tabIndex={0} aria-label="Sân đánh khăng">
        <canvas ref={canvasRef} className="dk-canvas" width={WORLD_W} height={WORLD_H} />
      </div>

      <div className="dk-banner">
        <span>{state.message}</span>
        <div className="dk-controls">
          {actionLabel && (
            <button type="button" className="primary dk-btn-hit" onClick={handleAction}>
              {actionLabel}
            </button>
          )}
          {state.phase === 'over' && (
            <button type="button" className="primary dk-btn-hit" onClick={() => startGame(mode, difficulty)}>
              ▶ Chơi lại
            </button>
          )}
        </div>
      </div>

      <div className="dk-scoreboard">
        {Array.from({ length: state.totalTurns }, (_, i) => {
          const p = state.playerScores[i]
          const b = state.botScores[i]
          return (
            <div key={i} className={`dk-turn-chip${state.turn === i + 1 && state.phase !== 'over' ? ' active' : ''}`}>
              <span>Lượt {i + 1}</span>
              <span>
                {p !== undefined ? `${p.toFixed(1)}m` : '—'}
                {mode === 'bot' && b !== undefined ? ` / ${b.toFixed(1)}m` : ''}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
