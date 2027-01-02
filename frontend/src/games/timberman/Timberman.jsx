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
  VISIBLE_SEGMENTS,
  FEVER_TARGET,
  FEVER_DURATION,
  MODES,
  CHARACTERS,
  createGame,
  chopTree,
  stepGame,
} from './rules.mjs'
import './timberman.css'

const PATH = 'chat-cay-toc-do'

function bestKey(player, mode) {
  return `timberman:best:${player?.type || 'guest'}:${player?.name || 'guest'}:${mode}`
}

function drawCharacter(ctx, character, swingTimer) {
  if (character === 'panda') {
    // Panda body
    ctx.fillStyle = '#f8fafc'
    ctx.strokeStyle = '#0f172a'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.roundRect(-15, -10, 30, 34, 10)
    ctx.fill()
    ctx.stroke()

    // Black belly belt
    ctx.fillStyle = '#1e293b'
    ctx.fillRect(-14, 10, 28, 10)

    // Ears
    ctx.fillStyle = '#0f172a'
    ctx.beginPath()
    ctx.arc(-10, -32, 5, 0, Math.PI * 2)
    ctx.arc(10, -32, 5, 0, Math.PI * 2)
    ctx.fill()

    // Head
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(0, -22, 13, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()

    // Eye patch & eye
    ctx.fillStyle = '#0f172a'
    ctx.beginPath()
    ctx.ellipse(5, -23, 4.2, 3.2, -0.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(6, -23.5, 1.3, 0, Math.PI * 2)
    ctx.fill()

    // Bamboo axe
    ctx.save()
    ctx.translate(10, 2)
    ctx.rotate(swingTimer > 0 ? 0.55 : -0.35)
    ctx.strokeStyle = '#15803d'
    ctx.lineWidth = 4.5
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(27, -12)
    ctx.stroke()
    ctx.fillStyle = '#86efac'
    ctx.strokeStyle = '#14532d'
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.moveTo(20, -19)
    ctx.lineTo(33, -10)
    ctx.lineTo(22, -2)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.restore()
    return
  }

  if (character === 'robot') {
    // Robot body
    ctx.fillStyle = '#64748b'
    ctx.strokeStyle = '#1e293b'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.roundRect(-14, -10, 28, 34, 5)
    ctx.fill()
    ctx.stroke()

    // Chest core
    ctx.fillStyle = '#38bdf8'
    ctx.fillRect(-6, -2, 12, 10)

    // Antenna
    ctx.strokeStyle = '#334155'
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.moveTo(0, -34)
    ctx.lineTo(0, -42)
    ctx.stroke()
    ctx.fillStyle = '#facc15'
    ctx.beginPath()
    ctx.arc(0, -43, 3, 0, Math.PI * 2)
    ctx.fill()

    // Square head
    ctx.fillStyle = '#94a3b8'
    ctx.beginPath()
    ctx.roundRect(-12, -34, 24, 22, 4)
    ctx.fill()
    ctx.stroke()

    // Visor
    ctx.fillStyle = '#0ea5e9'
    ctx.fillRect(-4, -27, 14, 7)

    // Chainsaw arm
    ctx.save()
    ctx.translate(10, 2)
    ctx.rotate(swingTimer > 0 ? 0.5 : -0.3)
    ctx.fillStyle = '#f59e0b'
    ctx.strokeStyle = '#78350f'
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.roundRect(0, -6, 12, 12, 3)
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = '#e2e8f0'
    ctx.strokeStyle = '#334155'
    ctx.beginPath()
    ctx.roundRect(11, -4, 22, 8, 4)
    ctx.fill()
    ctx.stroke()
    ctx.restore()
    return
  }

  // Default: lumberjack
  ctx.fillStyle = '#ef4444'
  ctx.strokeStyle = '#7f1d1d'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.roundRect(-14, -10, 28, 34, 7)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#fed7aa'
  ctx.strokeStyle = '#7c2d12'
  ctx.beginPath()
  ctx.arc(0, -22, 12, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#dc2626'
  ctx.beginPath()
  ctx.arc(0, -25, 12, Math.PI, 0)
  ctx.fill()
  ctx.stroke()

  ctx.save()
  ctx.translate(10, 2)
  ctx.rotate(swingTimer > 0 ? 0.55 : -0.35)
  ctx.strokeStyle = '#78350f'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(26, -12)
  ctx.stroke()

  ctx.fillStyle = '#cbd5e1'
  ctx.strokeStyle = '#334155'
  ctx.lineWidth = 1.8
  ctx.beginPath()
  ctx.moveTo(20, -18)
  ctx.lineTo(32, -10)
  ctx.lineTo(22, -2)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.restore()
}

function drawScene(ctx, state, swingTimer, character) {
  const inFever = (state.feverTimer || 0) > 0
  // Sky
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT)
  if (inFever) {
    sky.addColorStop(0, '#f97316')
    sky.addColorStop(1, '#fef08a')
  } else {
    sky.addColorStop(0, '#38bdf8')
    sky.addColorStop(1, '#dcfce7')
  }
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  // Distant pine silhouettes
  ctx.fillStyle = 'rgba(21, 128, 61, 0.35)'
  const pines = [32, 92, 268, 328]
  for (const px of pines) {
    ctx.beginPath()
    ctx.moveTo(px, HEIGHT - 150)
    ctx.lineTo(px + 34, HEIGHT - 60)
    ctx.lineTo(px - 34, HEIGHT - 60)
    ctx.closePath()
    ctx.fill()
  }

  // Ground
  ctx.fillStyle = '#22c55e'
  ctx.fillRect(0, HEIGHT - 64, WIDTH, 64)
  ctx.fillStyle = '#16a34a'
  ctx.fillRect(0, HEIGHT - 64, WIDTH, 10)

  // Time bar at top
  const barW = 220
  const barH = 16
  const barX = (WIDTH - barW) / 2
  const barY = 18
  ctx.fillStyle = 'rgba(15, 23, 42, 0.45)'
  ctx.beginPath()
  ctx.roundRect(barX, barY, barW, barH, 8)
  ctx.fill()

  const fillColor = inFever
    ? '#facc15'
    : state.timeLeft > 0.45
      ? '#22c55e'
      : state.timeLeft > 0.22
        ? '#facc15'
        : '#ef4444'
  ctx.fillStyle = fillColor
  ctx.beginPath()
  ctx.roundRect(barX + 2, barY + 2, Math.max(0, (barW - 4) * state.timeLeft), barH - 4, 6)
  ctx.fill()

  // Combo / Fever bar
  const comboY = barY + barH + 5
  const comboH = 8
  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)'
  ctx.beginPath()
  ctx.roundRect(barX, comboY, barW, comboH, 4)
  ctx.fill()

  const comboRatio = inFever
    ? Math.min(1, state.feverTimer / FEVER_DURATION)
    : Math.min(1, (state.combo || 0) / FEVER_TARGET)
  ctx.fillStyle = inFever ? '#f97316' : '#a855f7'
  ctx.beginPath()
  ctx.roundRect(barX + 1, comboY + 1, Math.max(0, (barW - 2) * comboRatio), comboH - 2, 3)
  ctx.fill()

  // Tree trunk & branches
  const trunkW = 68
  const segH = 56
  const trunkX = (WIDTH - trunkW) / 2
  const baseY = HEIGHT - 64

  for (let i = 0; i < VISIBLE_SEGMENTS; i++) {
    const seg = state.segments[i]
    const y = baseY - (i + 1) * segH

    ctx.fillStyle = i % 2 === 0 ? '#92400e' : '#85390d'
    ctx.strokeStyle = '#451a03'
    ctx.lineWidth = 2.5
    ctx.fillRect(trunkX, y, trunkW, segH)
    ctx.strokeRect(trunkX, y, trunkW, segH)

    // Bark lines
    ctx.strokeStyle = 'rgba(69, 26, 3, 0.45)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(trunkX + 20, y + 8)
    ctx.lineTo(trunkX + 20, y + segH - 8)
    ctx.moveTo(trunkX + 48, y + 12)
    ctx.lineTo(trunkX + 48, y + segH - 12)
    ctx.stroke()

    if (seg === 'left' || seg === 'right') {
      const isLeft = seg === 'left'
      const bx = isLeft ? trunkX - 88 : trunkX + trunkW
      const by = y + segH / 2 - 8
      ctx.fillStyle = '#78350f'
      ctx.strokeStyle = '#451a03'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.roundRect(bx, by, 88, 16, 7)
      ctx.fill()
      ctx.stroke()

      // Leaves on branch
      const lx = isLeft ? bx + 16 : bx + 72
      ctx.fillStyle = '#16a34a'
      ctx.beginPath()
      ctx.arc(lx, by - 2, 18, 0, Math.PI * 2)
      ctx.arc(lx + (isLeft ? 20 : -20), by - 6, 14, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Character
  const isLeft = state.side === 'left'
  const px = isLeft ? trunkX - 42 : trunkX + trunkW + 42
  const py = baseY - 26
  ctx.save()
  ctx.translate(px, py)
  if (!isLeft) ctx.scale(-1, 1)
  drawCharacter(ctx, character, swingTimer)
  ctx.restore()

  // Score badge
  ctx.save()
  ctx.font = '800 34px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.lineWidth = 5
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.5)'
  ctx.fillStyle = '#ffffff'
  ctx.strokeText(String(state.score), WIDTH / 2, 84)
  ctx.fillText(String(state.score), WIDTH / 2, 84)
  if (inFever) {
    ctx.font = '800 14px system-ui, sans-serif'
    ctx.fillStyle = '#fef08a'
    ctx.strokeText(`🔥 CUỒNG NỘ ×2 (${state.feverTimer.toFixed(1)}s)`, WIDTH / 2, 106)
    ctx.fillText(`🔥 CUỒNG NỘ ×2 (${state.feverTimer.toFixed(1)}s)`, WIDTH / 2, 106)
  }
  ctx.restore()
}

export default function Timberman({ player }) {
  const [started, setStarted] = useState(false)
  const [mode, setMode] = useState('classic')
  const [character, setCharacter] = useState('lumberjack')
  const [score, setScore] = useState(0)
  const [level, setLevel] = useState(1)
  const [status, setStatus] = useState('ready')
  const [reason, setReason] = useState(null)
  const [best, setBest] = useState(() => Number(read(bestKey(player, 'classic'), 0)) || 0)

  const sounds = useSounds()
  const canvasRef = useRef(null)
  const stateRef = useRef(createGame('classic'))
  const swingRef = useRef(0)
  const bestRef = useRef(best)

  useEffect(() => {
    const saved = Number(read(bestKey(player, mode), 0)) || 0
    setBest(saved)
    bestRef.current = saved
  }, [player, mode])

  const resetGame = (nextMode = mode) => {
    const fresh = createGame(nextMode)
    stateRef.current = fresh
    swingRef.current = 0
    setScore(0)
    setLevel(1)
    setStatus('ready')
    setReason(null)
  }

  const doChop = (side) => {
    const cur = stateRef.current
    if (cur.status === 'over') return
    const { state, events } = chopTree(cur, side)
    stateRef.current = state
    swingRef.current = 0.09

    if (events.chopped) {
      setScore(state.score)
      setLevel(state.level)
      setStatus(state.status)
      if (state.score > bestRef.current) {
        bestRef.current = state.score
        setBest(state.score)
        save(bestKey(player, state.mode), state.score)
      }
      if (!events.hitBranch) sounds.playFlip()
    }
    if (events.hitBranch) {
      setStatus('over')
      setReason('branch')
      sounds.playMiss()
    }
  }

  useEffect(() => {
    if (!started) return
    let rafId = 0
    let last = performance.now()

    const tick = (now) => {
      const dt = (now - last) / 1000
      last = now
      if (swingRef.current > 0) {
        swingRef.current = Math.max(0, swingRef.current - dt)
      }
      const { state, events } = stepGame(stateRef.current, dt)
      stateRef.current = state

      if (events.timeout) {
        setStatus('over')
        setReason('timeout')
        sounds.playMiss()
      }

      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        if (ctx) drawScene(ctx, state, swingRef.current, character)
      }
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [started, sounds, character])

  useEffect(() => {
    if (!started) return
    const onKeyDown = (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault()
        doChop('left')
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault()
        doChop('right')
      } else if ((e.code === 'Space' || e.code === 'Enter') && stateRef.current.status === 'over') {
        e.preventDefault()
        resetGame(mode)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [started, mode])

  const handleStageTap = (e) => {
    if (stateRef.current.status === 'over') return
    const rect = e.currentTarget.getBoundingClientRect()
    const side = e.clientX - rect.left < rect.width / 2 ? 'left' : 'right'
    doChop(side)
  }

  const handleChangeMode = async () => {
    if (stateRef.current.status === 'playing' && stateRef.current.score > 0) {
      const ok = await askUser('Bỏ ván đang chơi để đổi chế độ?')
      if (!ok) return
    }
    setStarted(false)
  }

  if (!started) {
    return (
      <StartScreen
        path={PATH}
        onStart={() => {
          resetGame(mode)
          setStarted(true)
        }}
      >
        <Choices
          label="Chế độ"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'classic', label: 'Cổ điển' },
            { value: 'turbo', label: 'Siêu tốc' },
          ]}
        />
        <Choices
          label="Nhân vật"
          value={character}
          onChange={setCharacter}
          options={Object.values(CHARACTERS).map(c => ({ value: c.id, label: c.label }))}
        />
      </StartScreen>
    )
  }

  return (
    <div className="tm-page">
      <ModeButton onClick={handleChangeMode}>
        ⚙ Đổi chế độ · {MODES[mode].label} · {CHARACTERS[character].label}
      </ModeButton>

      <div className="tm-bar">
        <div className="tm-stats">
          <div className="tm-stat">
            <small>Điểm</small>
            <b>{score}</b>
          </div>
          <div className="tm-stat">
            <small>Cấp</small>
            <b>{level}</b>
          </div>
          <div className="tm-stat">
            <small>Kỷ lục</small>
            <b>{best}</b>
          </div>
        </div>
        <div className="tm-actions">
          <SoundButton sound={sounds} />
        </div>
      </div>

      <div className="tm-stage" onPointerDown={handleStageTap}>
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="tm-canvas"
        />

        {status === 'ready' && (
          <div className="tm-hint">Chạm Trái / Phải hoặc bấm ← → để chặt</div>
        )}

        {status === 'over' && (
          <div className="tm-overlay">
            <h2>{reason === 'timeout' ? 'Hết giờ!' : 'Trúng cành cây!'}</h2>
            <p>
              Điểm: <b>{score}</b> · Kỷ lục: <b>{best}</b>
            </p>
            <button
              type="button"
              className="primary"
              onClick={() => resetGame(mode)}
            >
              Chơi lại
            </button>
          </div>
        )}
      </div>

      <div className="tm-controls">
        <button
          type="button"
          className="tm-btn"
          onPointerDown={(e) => {
            e.preventDefault()
            doChop('left')
          }}
        >
          ◀ Chặt trái
        </button>
        <button
          type="button"
          className="tm-btn"
          onPointerDown={(e) => {
            e.preventDefault()
            doChop('right')
          }}
        >
          Chặt phải ▶
        </button>
      </div>
    </div>
  )
}
