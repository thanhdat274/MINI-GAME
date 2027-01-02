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
  TOP_PAD,
  CELL_H,
  MAX_ROW,
  LAUNCH_Y,
  BALL_R,
  MODES,
  brickRect,
  pickupCenter,
  createGame,
  clampAimAngle,
  shootBalls,
  stepGame,
} from './rules.mjs'
import './ballz.css'

const PATH = 'ban-chuoi-bong'

function bestKey(player, mode) {
  return `ballz:best:${player?.type || 'guest'}:${player?.name || 'guest'}:${mode}`
}

function brickColor(hp) {
  if (hp <= 3) return '#22c55e'
  if (hp <= 7) return '#eab308'
  if (hp <= 14) return '#f97316'
  if (hp <= 24) return '#ef4444'
  if (hp <= 40) return '#ec4899'
  return '#8b5cf6'
}

function drawScene(ctx, state, dragAim) {
  // Background
  ctx.fillStyle = '#0f172a'
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  // Top border & danger line
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(0, TOP_PAD)
  ctx.lineTo(WIDTH, TOP_PAD)
  ctx.stroke()

  const dangerY = TOP_PAD + MAX_ROW * CELL_H
  ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)'
  ctx.setLineDash([6, 6])
  ctx.beginPath()
  ctx.moveTo(0, dangerY)
  ctx.lineTo(WIDTH, dangerY)
  ctx.stroke()
  ctx.setLineDash([])

  // Bricks
  for (const br of state.bricks) {
    const r = brickRect(br.col, br.row)
    ctx.fillStyle = br.kind === 'bomb' ? '#b91c1c' : br.kind === 'laser' ? '#0284c7' : brickColor(br.hp)
    ctx.beginPath()
    ctx.roundRect(r.x, r.y, r.w, r.h, 7)
    ctx.fill()

    if (br.kind === 'bomb' || br.kind === 'laser') {
      ctx.strokeStyle = br.kind === 'bomb' ? '#facc15' : '#67e8f9'
      ctx.lineWidth = 2
      ctx.stroke()
    }

    ctx.fillStyle = '#ffffff'
    ctx.font = '800 15px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    if (br.kind === 'bomb') {
      ctx.fillText(`💣${br.hp}`, r.x + r.w / 2, r.y + r.h / 2)
    } else if (br.kind === 'laser') {
      ctx.fillText(`⚡${br.hp}`, r.x + r.w / 2, r.y + r.h / 2)
    } else {
      ctx.fillText(String(br.hp), r.x + r.w / 2, r.y + r.h / 2)
    }
  }

  // Visual effects (bomb explosion & laser beam)
  for (const ef of state.effects || []) {
    if (ef.type === 'laser') {
      const y = TOP_PAD + ef.row * CELL_H + CELL_H / 2
      const alpha = Math.min(1, ef.ttl / 0.18)
      ctx.save()
      ctx.strokeStyle = `rgba(103, 232, 249, ${alpha})`
      ctx.lineWidth = 6
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(WIDTH, y)
      ctx.stroke()
      ctx.restore()
    } else if (ef.type === 'bomb') {
      const c = pickupCenter(ef.col, ef.row)
      const alpha = Math.min(1, ef.ttl / 0.28)
      ctx.save()
      ctx.fillStyle = `rgba(251, 146, 60, ${alpha * 0.45})`
      ctx.strokeStyle = `rgba(250, 204, 21, ${alpha})`
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.arc(c.x, c.y, CELL_H * 1.45, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.restore()
    }
  }

  // +1 pickups
  for (const p of state.pickups) {
    const c = pickupCenter(p.col, p.row)
    ctx.strokeStyle = '#38bdf8'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.arc(c.x, c.y, 11, 0, Math.PI * 2)
    ctx.stroke()

    ctx.fillStyle = '#38bdf8'
    ctx.font = '800 12px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('+1', c.x, c.y + 0.5)
  }

  // Aiming dashed line
  if (state.status === 'aiming' && dragAim !== null) {
    const dx = Math.cos(dragAim)
    const dy = Math.sin(dragAim)
    ctx.save()
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.85)'
    ctx.lineWidth = 2.5
    ctx.setLineDash([6, 7])
    ctx.beginPath()
    ctx.moveTo(state.launchX, LAUNCH_Y)
    ctx.lineTo(state.launchX + dx * 220, LAUNCH_Y + dy * 220)
    ctx.stroke()
    ctx.restore()
  }

  // Launcher ball & count
  if (state.status === 'aiming' || state.pendingBalls > 0) {
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(state.launchX, LAUNCH_Y, BALL_R, 0, Math.PI * 2)
    ctx.fill()

    const countLabel = state.status === 'aiming' ? `x${state.ballCount}` : `x${state.pendingBalls}`
    ctx.fillStyle = '#cbd5e1'
    ctx.font = '700 12px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(countLabel, state.launchX, LAUNCH_Y + 18)
  }

  // Next launch marker
  if (state.status === 'shooting' && state.nextLaunchX !== null) {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(state.nextLaunchX, LAUNCH_Y, BALL_R, 0, Math.PI * 2)
    ctx.stroke()
  }

  // Active balls
  ctx.fillStyle = '#ffffff'
  for (const ball of state.balls) {
    ctx.beginPath()
    ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2)
    ctx.fill()
  }
}

export default function Ballz({ player }) {
  const [started, setStarted] = useState(false)
  const [mode, setMode] = useState('classic')
  const [turn, setTurn] = useState(1)
  const [ballCount, setBallCount] = useState(1)
  const [status, setStatus] = useState('aiming')
  const [fast, setFast] = useState(false)
  const [best, setBest] = useState(() => Number(read(bestKey(player, 'classic'), 1)) || 1)

  const sounds = useSounds()
  const canvasRef = useRef(null)
  const stateRef = useRef(createGame('classic'))
  const dragAimRef = useRef(null)
  const bestRef = useRef(best)

  useEffect(() => {
    const saved = Number(read(bestKey(player, mode), 1)) || 1
    setBest(saved)
    bestRef.current = saved
  }, [player, mode])

  const resetGame = (nextMode = mode) => {
    const fresh = createGame(nextMode)
    stateRef.current = fresh
    dragAimRef.current = null
    setTurn(1)
    setBallCount(1)
    setStatus('aiming')
    setFast(false)
  }

  useEffect(() => {
    if (!started) return
    let rafId = 0
    let last = performance.now()

    const tick = (now) => {
      const dt = (now - last) / 1000
      last = now
      const { state, events } = stepGame(stateRef.current, dt)
      stateRef.current = state

      if (events.brokeBrick) sounds.playFlip()
      if (events.pickup || events.bomb || events.laser) sounds.playMatch()
      if (events.turnEnd) {
        setTurn(state.turn)
        setBallCount(state.ballCount)
        setStatus(state.status)
        setFast(false)
        if (state.turn > bestRef.current) {
          bestRef.current = state.turn
          setBest(state.turn)
          save(bestKey(player, state.mode), state.turn)
        }
      }
      if (events.gameOver) {
        setStatus('over')
        sounds.playMiss()
      }

      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        if (ctx) drawScene(ctx, state, dragAimRef.current)
      }
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [started, player, sounds])

  const getPointerPos = (e) => {
    const rect = canvasRef.current.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) / rect.width) * WIDTH,
      y: ((e.clientY - rect.top) / rect.height) * HEIGHT,
    }
  }

  const updateAim = (e) => {
    const st = stateRef.current
    if (st.status !== 'aiming') return
    const pos = getPointerPos(e)
    const dx = pos.x - st.launchX
    const dy = pos.y - LAUNCH_Y
    if (dy < -12) {
      dragAimRef.current = clampAimAngle(Math.atan2(dy, dx))
    }
  }

  const handlePointerDown = (e) => {
    if (stateRef.current.status !== 'aiming') return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    updateAim(e)
  }

  const handlePointerMove = (e) => {
    if (dragAimRef.current === null) return
    updateAim(e)
  }

  const handlePointerUp = () => {
    if (stateRef.current.status !== 'aiming' || dragAimRef.current === null) return
    const angle = dragAimRef.current
    dragAimRef.current = null
    stateRef.current = shootBalls(stateRef.current, angle)
    setStatus('shooting')
    sounds.playFlip()
  }

  const toggleFast = () => {
    if (stateRef.current.status !== 'shooting') return
    const next = !stateRef.current.fastForward
    stateRef.current = { ...stateRef.current, fastForward: next }
    setFast(next)
  }

  const handleChangeMode = async () => {
    if (stateRef.current.status !== 'over' && stateRef.current.turn > 1) {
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
            { value: 'hard', label: 'Khó (Gạch dày hơn)' },
          ]}
        />
      </StartScreen>
    )
  }

  return (
    <div className="bz-page">
      <ModeButton onClick={handleChangeMode}>
        ⚙ Đổi chế độ · {MODES[mode].label}
      </ModeButton>

      <div className="bz-bar">
        <div className="bz-stats">
          <div className="bz-stat">
            <small>Lượt</small>
            <b>{turn}</b>
          </div>
          <div className="bz-stat">
            <small>Bóng</small>
            <b>{ballCount}</b>
          </div>
          <div className="bz-stat">
            <small>Kỷ lục</small>
            <b>{best}</b>
          </div>
        </div>
        <div className="bz-actions">
          {status === 'shooting' && (
            <button
              type="button"
              className="bz-speed-btn"
              data-active={fast ? 'true' : 'false'}
              onClick={toggleFast}
            >
              ⏩ 2x
            </button>
          )}
          <SoundButton sound={sounds} />
        </div>
      </div>

      <div
        className="bz-stage"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          dragAimRef.current = null
        }}
      >
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="bz-canvas"
        />

        {status === 'over' && (
          <div className="bz-overlay">
            <h2>Gạch chạm đáy!</h2>
            <p>
              Đạt lượt: <b>{turn}</b> · Kỷ lục: <b>{best}</b>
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

      <div className="bz-tip">
        Kéo ngắm lên trên rồi thả để bắn chuỗi bóng phá gạch.
      </div>
    </div>
  )
}
