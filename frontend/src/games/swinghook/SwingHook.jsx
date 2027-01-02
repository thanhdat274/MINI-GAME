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
  PLAYER_R,
  TOTAL_LEVELS,
  MODES,
  createGame,
  findBestAnchor,
  attachHook,
  releaseHook,
  stepGame,
} from './rules.mjs'
import './swinghook.css'

const PATH = 'du-day-moc'

function bestKey(player, mode) {
  return `swinghook:best:${player?.type || 'guest'}:${player?.name || 'guest'}:${mode}`
}

function drawStar(ctx, cx, cy, r) {
  ctx.beginPath()
  for (let i = 0; i < 5; i++) {
    const a = (i * 4 * Math.PI) / 5 - Math.PI / 2
    const x = cx + Math.cos(a) * r
    const y = cy + Math.sin(a) * r
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
  ctx.fillStyle = '#facc15'
  ctx.fill()
  ctx.strokeStyle = '#a16207'
  ctx.lineWidth = 1.6
  ctx.stroke()
}

function drawScene(ctx, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT)
  sky.addColorStop(0, '#0284c7')
  sky.addColorStop(0.65, '#38bdf8')
  sky.addColorStop(1, '#e0f2fe')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  // Parallax clouds
  ctx.fillStyle = 'rgba(255,255,255,0.55)'
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 140 - state.camX * 0.2) % (WIDTH + 120) + (WIDTH + 120)) % (WIDTH + 120) - 60
    const cy = 50 + (i % 3) * 38
    ctx.beginPath()
    ctx.arc(cx, cy, 18, 0, Math.PI * 2)
    ctx.arc(cx + 18, cy - 6, 22, 0, Math.PI * 2)
    ctx.arc(cx + 38, cy, 16, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.save()
  ctx.translate(-state.camX, 0)

  // Finish line in levels mode
  if (state.finishX !== null) {
    const fx = state.finishX
    for (let y = 0; y < HEIGHT; y += 20) {
      ctx.fillStyle = (y / 20) % 2 === 0 ? '#111827' : '#ffffff'
      ctx.fillRect(fx, y, 14, 20)
      ctx.fillStyle = (y / 20) % 2 === 0 ? '#ffffff' : '#111827'
      ctx.fillRect(fx + 14, y, 14, 20)
    }
  }

  // Highlight nearest attachable anchor
  const target = !state.rope ? findBestAnchor(state.player, state.anchors) : null

  // Draw anchors
  for (const a of state.anchors) {
    if (a.x < state.camX - 40 || a.x > state.camX + WIDTH + 60) continue
    const isHooked = state.rope && state.rope.anchorId === a.id
    const isTarget = target && target.id === a.id

    if (isTarget) {
      ctx.beginPath()
      ctx.arc(a.x, a.y, 16 + Math.sin(state.time * 8) * 2.5, 0, Math.PI * 2)
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.9)'
      ctx.lineWidth = 2.5
      ctx.stroke()
    }

    ctx.beginPath()
    ctx.arc(a.x, a.y, 8, 0, Math.PI * 2)
    ctx.fillStyle = isHooked ? '#facc15' : '#f8fafc'
    ctx.fill()
    ctx.strokeStyle = isHooked ? '#92400e' : '#1e293b'
    ctx.lineWidth = 3
    ctx.stroke()
  }

  // Draw stars
  for (const s of state.stars) {
    if (s.collected || s.x < state.camX - 30 || s.x > state.camX + WIDTH + 30) continue
    drawStar(ctx, s.x, s.y + Math.sin(state.time * 4 + s.x) * 3, 11)
  }

  // Draw rope
  if (state.rope) {
    ctx.beginPath()
    ctx.moveTo(state.rope.ax, state.rope.ay)
    ctx.lineTo(state.player.x, state.player.y)
    ctx.strokeStyle = '#1e293b'
    ctx.lineWidth = 3
    ctx.stroke()
  }

  // Draw player
  const p = state.player
  ctx.save()
  ctx.translate(p.x, p.y)
  ctx.rotate(p.angle * 0.4)
  // Scarf tail
  ctx.beginPath()
  ctx.moveTo(-PLAYER_R + 2, 0)
  ctx.quadraticCurveTo(-PLAYER_R - 10, -6 + Math.sin(state.time * 14) * 4, -PLAYER_R - 18, 2)
  ctx.strokeStyle = '#f97316'
  ctx.lineWidth = 4
  ctx.lineCap = 'round'
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(0, 0, PLAYER_R, 0, Math.PI * 2)
  ctx.fillStyle = '#ef4444'
  ctx.fill()
  ctx.strokeStyle = '#7f1d1d'
  ctx.lineWidth = 2.5
  ctx.stroke()

  // Eye
  ctx.beginPath()
  ctx.arc(5, -3, 3.2, 0, Math.PI * 2)
  ctx.fillStyle = '#ffffff'
  ctx.fill()
  ctx.beginPath()
  ctx.arc(6, -3, 1.5, 0, Math.PI * 2)
  ctx.fillStyle = '#0f172a'
  ctx.fill()
  ctx.restore()

  ctx.restore()

  // Danger abyss glow at bottom
  const abyss = ctx.createLinearGradient(0, HEIGHT - 34, 0, HEIGHT)
  abyss.addColorStop(0, 'rgba(239, 68, 68, 0)')
  abyss.addColorStop(1, 'rgba(239, 68, 68, 0.35)')
  ctx.fillStyle = abyss
  ctx.fillRect(0, HEIGHT - 34, WIDTH, 34)
}

export default function SwingHook({ player }) {
  const [started, setStarted] = useState(false)
  const [mode, setMode] = useState('levels')
  const [best, setBest] = useState(0)
  const [hud, setHud] = useState({ score: 0, stars: 0, level: 1, status: 'ready' })

  const canvasRef = useRef(null)
  const stateRef = useRef(createGame('levels', 1))
  const sound = useSounds('swinghook')
  const soundRef = useRef(sound)
  soundRef.current = sound

  useEffect(() => {
    const saved = Number(read(bestKey(player, mode)) || 0)
    setBest(Number.isFinite(saved) ? saved : 0)
  }, [player, mode])

  function startRun(nextMode = mode, nextLevel = 1) {
    const g = createGame(nextMode, nextLevel)
    stateRef.current = g
    setHud({ score: 0, stars: 0, level: nextLevel, status: g.status })
  }

  function handleStart() {
    startRun(mode, 1)
    setStarted(true)
  }

  async function handleChangeMode() {
    const st = stateRef.current.status
    if (st === 'playing') {
      const ok = await askUser('Bỏ ván đang chơi để đổi chế độ?')
      if (!ok) return
    }
    setStarted(false)
  }

  useEffect(() => {
    if (!started) return
    let raf = 0
    let last = performance.now()

    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now

      const prev = stateRef.current
      const next = stepGame(prev, dt)
      stateRef.current = next

      if (next.lastEvent === 'star') soundRef.current.play('match')
      else if (next.lastEvent === 'lost') soundRef.current.play('miss')
      else if (next.lastEvent === 'level_clear' || next.lastEvent === 'won') soundRef.current.play('win')

      if (
        next.score !== prev.score ||
        next.starsCollected !== prev.starsCollected ||
        next.status !== prev.status
      ) {
        setHud({
          score: next.score,
          stars: next.starsCollected,
          level: next.level,
          status: next.status,
        })
        if (next.score > best) {
          setBest(next.score)
          save(bestKey(player, mode), String(next.score))
        }
      }

      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        drawScene(ctx, next)
      }
      raf = requestAnimationFrame(loop)
    }

    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [started, mode, best, player])

  useEffect(() => {
    if (!started) return
    const onKeyDown = (e) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault()
        if (!e.repeat) {
          const prev = stateRef.current
          if (prev.status === 'ready' || prev.status === 'playing') {
            stateRef.current = attachHook(prev)
            if (!prev.rope && stateRef.current.rope) soundRef.current.play('flip')
          }
        }
      }
    }
    const onKeyUp = (e) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault()
        stateRef.current = releaseHook(stateRef.current)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [started])

  if (!started) {
    return (
      <StartScreen path={PATH} start={handleStart}>
        <Choices title="Chế độ chơi" options={MODES} value={mode} onChange={setMode} />
      </StartScreen>
    )
  }

  const modeLabel = mode === 'levels' ? `10 Màn · Màn ${hud.level}/${TOTAL_LEVELS}` : 'Vô tận'

  const handlePointerDown = (e) => {
    if (e.target.closest('button')) return
    const prev = stateRef.current
    if (prev.status === 'ready' || prev.status === 'playing') {
      stateRef.current = attachHook(prev)
      if (!prev.rope && stateRef.current.rope) soundRef.current.play('flip')
    }
  }

  const handlePointerUp = () => {
    stateRef.current = releaseHook(stateRef.current)
  }

  return (
    <main className="sh-page">
      <ModeButton onClick={handleChangeMode}>⚙ Đổi chế độ · {modeLabel}</ModeButton>

      <div className="sh-bar">
        <div className="sh-stats">
          {mode === 'levels' && (
            <div className="sh-stat">
              <small>Màn</small>
              <b>{hud.level}/{TOTAL_LEVELS}</b>
            </div>
          )}
          <div className="sh-stat">
            <small>Điểm</small>
            <b>{hud.score}</b>
          </div>
          <div className="sh-stat">
            <small>Sao</small>
            <b>★ {hud.stars}</b>
          </div>
          <div className="sh-stat">
            <small>Kỷ lục</small>
            <b>{best}</b>
          </div>
        </div>
        <div className="sh-actions">
          <SoundButton sound={sound} />
        </div>
      </div>

      <div
        className="sh-stage"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="sh-canvas" />

        {hud.status === 'ready' && (
          <div className="sh-overlay">
            <h2>Đu Dây Móc</h2>
            <p>Nhấn giữ chuột, phím Space hoặc chạm màn hình để bắn dây móc, thả tay để bay vọt về phía trước!</p>
            <button type="button" className="primary" onClick={() => {
              stateRef.current = attachHook(stateRef.current)
              soundRef.current.play('flip')
            }}>
              Bắt đầu đu!
            </button>
          </div>
        )}

        {hud.status === 'level_clear' && (
          <div className="sh-overlay">
            <h2>Qua màn {hud.level}!</h2>
            <p>Điểm: {hud.score} · Sao: ★ {hud.stars}</p>
            <button type="button" className="primary" onClick={() => startRun(mode, hud.level + 1)}>
              Màn tiếp theo →
            </button>
          </div>
        )}

        {hud.status === 'won' && (
          <div className="sh-overlay">
            <h2>🎉 Phá đảo 10 màn!</h2>
            <p>Tổng điểm: {hud.score} · Sao: ★ {hud.stars}</p>
            <button type="button" className="primary" onClick={() => startRun(mode, 1)}>
              Chơi lại từ màn 1
            </button>
          </div>
        )}

        {hud.status === 'lost' && (
          <div className="sh-overlay">
            <h2>Rơi xuống vực!</h2>
            <p>Điểm: {hud.score} · Kỷ lục: {best}</p>
            <button type="button" className="primary" onClick={() => startRun(mode, mode === 'levels' ? hud.level : 1)}>
              Chơi lại
            </button>
          </div>
        )}
      </div>

      <p className="sh-hint">Giữ để móc dây &amp; lấy đà · Thả tay đúng lúc để bay xa</p>
    </main>
  )
}
