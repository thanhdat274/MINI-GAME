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
  BALL_R,
  PLAT_H,
  MODES,
  createGame,
  stepGame,
} from './rules.mjs'
import './falldown.css'

const PATH = 'roi-xuyen-khe'

function bestKey(player, mode) {
  return `falldown:best:${player?.type || 'guest'}:${player?.name || 'guest'}:${mode}`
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
  ctx.lineWidth = 1.4
  ctx.stroke()
}

function drawScene(ctx, state) {
  const bg = ctx.createLinearGradient(0, 0, 0, HEIGHT)
  bg.addColorStop(0, '#0f172a')
  bg.addColorStop(1, '#1e1b4b')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  // Subtle vertical speed lines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)'
  ctx.lineWidth = 1
  for (let x = 45; x < WIDTH; x += 45) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, HEIGHT)
    ctx.stroke()
  }

  // Ceiling spikes
  ctx.fillStyle = '#ef4444'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  for (let x = 0; x < WIDTH; x += 18) {
    ctx.lineTo(x + 9, 12)
    ctx.lineTo(x + 18, 0)
  }
  ctx.closePath()
  ctx.fill()

  // Platforms
  const colors = ['#38bdf8', '#34d399', '#a78bfa', '#fbbf24']
  for (const p of state.platforms) {
    const color = colors[p.id % colors.length]
    const sorted = [...p.gaps].sort((a, b) => a.x - b.x)
    let cursor = 0
    ctx.fillStyle = color
    for (const g of sorted) {
      if (g.x > cursor) {
        ctx.fillRect(cursor, p.y, g.x - cursor, PLAT_H)
      }
      cursor = g.x + g.w
    }
    if (cursor < WIDTH) {
      ctx.fillRect(cursor, p.y, WIDTH - cursor, PLAT_H)
    }

    // Star
    if (p.star && !p.star.collected) {
      drawStar(ctx, p.star.x, p.star.y + Math.sin(state.time * 5 + p.id) * 2.5, 9)
    }
  }

  // Ball
  const b = state.ball
  ctx.save()
  ctx.translate(b.x, b.y)
  ctx.rotate(b.rot)
  const grad = ctx.createRadialGradient(-3, -3, 2, 0, 0, BALL_R)
  grad.addColorStop(0, '#fed7aa')
  grad.addColorStop(0.5, '#f97316')
  grad.addColorStop(1, '#c2410c')
  ctx.beginPath()
  ctx.arc(0, 0, BALL_R, 0, Math.PI * 2)
  ctx.fillStyle = grad
  ctx.fill()
  ctx.strokeStyle = '#fff7ed'
  ctx.lineWidth = 2
  ctx.stroke()

  // Roll stripe
  ctx.beginPath()
  ctx.moveTo(-BALL_R + 3, 0)
  ctx.lineTo(BALL_R - 3, 0)
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.restore()
}

export default function FallDown({ player }) {
  const [started, setStarted] = useState(false)
  const [mode, setMode] = useState('classic')
  const [best, setBest] = useState(0)
  const [hud, setHud] = useState({ score: 0, stars: 0, status: 'playing' })

  const canvasRef = useRef(null)
  const stateRef = useRef(createGame('classic'))
  const keysRef = useRef({ left: false, right: false })
  const touchDirRef = useRef(0)
  const sound = useSounds('falldown')
  const soundRef = useRef(sound)
  soundRef.current = sound

  useEffect(() => {
    const saved = Number(read(bestKey(player, mode)) || 0)
    setBest(Number.isFinite(saved) ? saved : 0)
  }, [player, mode])

  function startRun(nextMode = mode) {
    const g = createGame(nextMode)
    stateRef.current = g
    keysRef.current = { left: false, right: false }
    touchDirRef.current = 0
    setHud({ score: 0, stars: 0, status: g.status })
  }

  function handleStart() {
    startRun(mode)
    setStarted(true)
  }

  async function handleChangeMode() {
    if (stateRef.current.status === 'playing' && stateRef.current.score > 0) {
      const ok = await askUser('Bỏ ván đang chơi để đổi chế độ?')
      if (!ok) return
    }
    setStarted(false)
  }

  useEffect(() => {
    if (!started) return
    const onKeyDown = (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault()
        keysRef.current.left = true
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault()
        keysRef.current.right = true
      }
    }
    const onKeyUp = (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keysRef.current.left = false
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') keysRef.current.right = false
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [started])

  useEffect(() => {
    if (!started) return
    let raf = 0
    let last = performance.now()

    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now

      const k = keysRef.current
      let dir = (k.right ? 1 : 0) - (k.left ? 1 : 0)
      if (dir === 0) dir = touchDirRef.current

      const prev = stateRef.current
      const next = stepGame(prev, dt, dir)
      stateRef.current = next

      if (next.lastEvent === 'star') soundRef.current.play('match')
      else if (next.lastEvent === 'pass') soundRef.current.play('flip')
      else if (next.lastEvent === 'lost') soundRef.current.play('miss')

      if (next.score !== prev.score || next.stars !== prev.stars || next.status !== prev.status) {
        setHud({ score: next.score, stars: next.stars, status: next.status })
        if (next.score > best) {
          setBest(next.score)
          save(bestKey(player, mode), String(next.score))
        }
      }

      const canvas = canvasRef.current
      if (canvas) {
        drawScene(canvas.getContext('2d'), next)
      }
      raf = requestAnimationFrame(loop)
    }

    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [started, mode, best, player])

  if (!started) {
    return (
      <StartScreen path={PATH} start={handleStart}>
        <Choices title="Chế độ chơi" options={MODES} value={mode} onChange={setMode} />
      </StartScreen>
    )
  }

  const handleStagePointer = (e) => {
    if (e.target.closest('button')) return
    const rect = e.currentTarget.getBoundingClientRect()
    const relX = e.clientX - rect.left
    touchDirRef.current = relX < rect.width / 2 ? -1 : 1
  }

  const stopTouch = () => {
    touchDirRef.current = 0
  }

  return (
    <main className="fd-page">
      <ModeButton onClick={handleChangeMode}>
        ⚙ Đổi chế độ · {mode === 'classic' ? 'Cổ điển' : 'Tốc độ'}
      </ModeButton>

      <div className="fd-bar">
        <div className="fd-stats">
          <div className="fd-stat">
            <small>Điểm</small>
            <b>{hud.score}</b>
          </div>
          <div className="fd-stat">
            <small>Sao</small>
            <b>★ {hud.stars}</b>
          </div>
          <div className="fd-stat">
            <small>Kỷ lục</small>
            <b>{best}</b>
          </div>
        </div>
        <SoundButton sound={sound} />
      </div>

      <div
        className="fd-stage"
        onPointerDown={handleStagePointer}
        onPointerMove={(e) => {
          if (e.buttons > 0) handleStagePointer(e)
        }}
        onPointerUp={stopTouch}
        onPointerCancel={stopTouch}
        onPointerLeave={stopTouch}
      >
        <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="fd-canvas" />

        {hud.status === 'lost' && (
          <div className="fd-overlay">
            <h2>Chạm trần rồi!</h2>
            <p>Điểm: {hud.score} · Sao: ★ {hud.stars} · Kỷ lục: {best}</p>
            <button type="button" className="primary" onClick={() => startRun(mode)}>
              Chơi lại
            </button>
          </div>
        )}
      </div>

      <div className="fd-controls">
        <button
          type="button"
          className="fd-btn"
          aria-label="Lăn sang trái"
          onPointerDown={() => { touchDirRef.current = -1 }}
          onPointerUp={stopTouch}
          onPointerCancel={stopTouch}
          onPointerLeave={stopTouch}
        >
          ◀ Trái
        </button>
        <button
          type="button"
          className="fd-btn"
          aria-label="Lăn sang phải"
          onPointerDown={() => { touchDirRef.current = 1 }}
          onPointerUp={stopTouch}
          onPointerCancel={stopTouch}
          onPointerLeave={stopTouch}
        >
          Phải ▶
        </button>
      </div>
    </main>
  )
}
