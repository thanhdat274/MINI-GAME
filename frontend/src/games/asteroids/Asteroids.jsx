import React, { useCallback, useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import { WIDTH, HEIGHT, MODES, MODE_LABELS, createGame, stepGame } from './rules.mjs'
import './asteroids.css'

const PATH = 'ban-thien-thach'

const STARS = Array.from({ length: 42 }, (_, i) => ({
  x: (i * 97 + 19) % WIDTH,
  y: (i * 61 + 31) % HEIGHT,
  r: i % 3 === 0 ? 1.5 : 1.0,
  phase: i * 0.7,
}))

function bestKey(player, mode) {
  return `asteroids:best:${player?.type || 'guest'}:${player?.name || 'guest'}:${mode}`
}

function drawScene(ctx, state) {
  ctx.fillStyle = '#090d1a'
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  // Twinkling stars
  for (const s of STARS) {
    const alpha = 0.45 + 0.45 * Math.sin(state.time * 2.4 + s.phase)
    ctx.fillStyle = `rgba(226, 232, 240, ${alpha.toFixed(2)})`
    ctx.beginPath()
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
    ctx.fill()
  }

  // Asteroids
  for (const a of state.asteroids) {
    ctx.save()
    ctx.translate(a.x, a.y)
    ctx.rotate(a.rot)
    ctx.beginPath()
    const n = a.verts.length
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2
      const r = a.radius * a.verts[i]
      const vx = Math.cos(ang) * r
      const vy = Math.sin(ang) * r
      if (i === 0) ctx.moveTo(vx, vy)
      else ctx.lineTo(vx, vy)
    }
    ctx.closePath()
    ctx.fillStyle = '#1e293b'
    ctx.fill()
    ctx.strokeStyle = '#cbd5e1'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.restore()
  }

  // Powerups
  for (const p of state.powerups || []) {
    ctx.save()
    ctx.translate(p.x, p.y)
    const isTriple = p.type === 'triple'
    ctx.beginPath()
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2)
    ctx.fillStyle = isTriple ? 'rgba(245, 158, 11, 0.25)' : 'rgba(56, 189, 248, 0.25)'
    ctx.fill()
    ctx.strokeStyle = isTriple ? '#f59e0b' : '#38bdf8'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.font = '13px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(isTriple ? '🔫' : '🛡️', 0, 1)
    ctx.restore()
  }

  // UFO
  if (state.ufo) {
    const u = state.ufo
    ctx.save()
    ctx.translate(u.x, u.y)
    ctx.beginPath()
    ctx.ellipse(0, 2, 16, 6, 0, 0, Math.PI * 2)
    ctx.fillStyle = '#c026d3'
    ctx.fill()
    ctx.strokeStyle = '#f5d0fe'
    ctx.lineWidth = 1.6
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(0, -1, 7, Math.PI, 0)
    ctx.fillStyle = '#38bdf8'
    ctx.fill()
    ctx.restore()
  }

  // UFO lasers
  ctx.fillStyle = '#f43f5e'
  for (const ub of state.ufoBullets || []) {
    ctx.beginPath()
    ctx.arc(ub.x, ub.y, 3.5, 0, Math.PI * 2)
    ctx.fill()
  }

  // Bullets
  ctx.fillStyle = (state.tripleTimer || 0) > 0 ? '#fbbf24' : '#38bdf8'
  for (const b of state.bullets) {
    ctx.beginPath()
    ctx.arc(b.x, b.y, 3, 0, Math.PI * 2)
    ctx.fill()
  }

  // Ship
  if (state.status === 'playing') {
    const { ship } = state
    const blink = ship.invuln > 0 && Math.floor(state.time * 12) % 2 === 0
    if (!blink) {
      ctx.save()
      ctx.translate(ship.x, ship.y)
      if ((state.shieldTimer || 0) > 0) {
        ctx.beginPath()
        ctx.arc(0, 0, ship.radius + 7, 0, Math.PI * 2)
        ctx.strokeStyle = '#38bdf8'
        ctx.lineWidth = 2.5
        ctx.stroke()
      }
      ctx.rotate(ship.angle)
      if (ship.thrusting) {
        ctx.beginPath()
        ctx.moveTo(-10, -4)
        ctx.lineTo(-20 - Math.sin(state.time * 40) * 4, 0)
        ctx.lineTo(-10, 4)
        ctx.closePath()
        ctx.fillStyle = '#f97316'
        ctx.fill()
      }
      ctx.beginPath()
      ctx.moveTo(15, 0)
      ctx.lineTo(-11, -9)
      ctx.lineTo(-6, 0)
      ctx.lineTo(-11, 9)
      ctx.closePath()
      ctx.fillStyle = '#0f172a'
      ctx.fill()
      ctx.strokeStyle = '#f8fafc'
      ctx.lineWidth = 2.2
      ctx.stroke()
      ctx.restore()
    }
  }
}

export default function Asteroids({ player }) {
  const [started, setStarted] = useState(false)
  const [mode, setMode] = useState('classic')
  const [hud, setHud] = useState({ score: 0, lives: 3, level: 1, status: 'playing', triple: 0, shield: 0 })
  const [best, setBest] = useState(() => Number(read(bestKey(player, 'classic')) || 0))
  const sound = useSounds('asteroids')

  const canvasRef = useRef(null)
  const stateRef = useRef(createGame('classic'))
  const inputRef = useRef({ left: false, right: false, thrust: false, fire: false })

  useEffect(() => {
    setBest(Number(read(bestKey(player, mode)) || 0))
  }, [player, mode])

  const startNewGame = useCallback(
    selectedMode => {
      const m = selectedMode || mode
      stateRef.current = createGame(m)
      inputRef.current = { left: false, right: false, thrust: false, fire: false }
      setHud({ score: 0, lives: 3, level: 1, status: 'playing', triple: 0, shield: 0 })
    },
    [mode]
  )

  useEffect(() => {
    if (!started) return
    let rafId = 0
    let last = performance.now()

    const loop = now => {
      const dt = (now - last) / 1000
      last = now
      const prev = stateRef.current
      const { state: next, events } = stepGame(prev, inputRef.current, dt)
      stateRef.current = next

      if (events.shot) sound.play('flip')
      if (events.hit || events.powerup) sound.play('match')
      if (events.shipHit || events.shieldBreak) sound.play('miss')
      if (events.levelUp) sound.play('win')

      const nextTriple = Math.ceil(next.tripleTimer || 0)
      const prevTriple = Math.ceil(prev.tripleTimer || 0)
      const nextShield = Math.ceil(next.shieldTimer || 0)
      const prevShield = Math.ceil(prev.shieldTimer || 0)

      if (
        next.score !== prev.score ||
        next.lives !== prev.lives ||
        next.level !== prev.level ||
        next.status !== prev.status ||
        nextTriple !== prevTriple ||
        nextShield !== prevShield
      ) {
        setHud({
          score: next.score,
          lives: next.lives,
          level: next.level,
          status: next.status,
          triple: nextTriple,
          shield: nextShield,
        })
        if (next.status === 'over') {
          const key = bestKey(player, next.mode)
          const curBest = Number(read(key) || 0)
          if (next.score > curBest) {
            save(key, String(next.score))
            setBest(next.score)
          }
        }
      }

      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        if (ctx) drawScene(ctx, next)
      }
      rafId = requestAnimationFrame(loop)
    }

    rafId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafId)
  }, [started, player, sound])

  useEffect(() => {
    if (!started) return
    const setKey = (code, down) => {
      if (code === 'ArrowLeft' || code === 'KeyA') inputRef.current.left = down
      else if (code === 'ArrowRight' || code === 'KeyD') inputRef.current.right = down
      else if (code === 'ArrowUp' || code === 'KeyW') inputRef.current.thrust = down
      else if (code === 'Space') inputRef.current.fire = down
      else return false
      return true
    }
    const onDown = e => {
      if (document.querySelector('dialog[open]')) return
      if (setKey(e.code, true)) e.preventDefault()
    }
    const onUp = e => setKey(e.code, false)
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
    }
  }, [started])

  const holdProps = key => ({
    onPointerDown: e => {
      e.preventDefault()
      inputRef.current[key] = true
    },
    onPointerUp: () => {
      inputRef.current[key] = false
    },
    onPointerLeave: () => {
      inputRef.current[key] = false
    },
    onPointerCancel: () => {
      inputRef.current[key] = false
    },
  })

  const changeMode = async () => {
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
        start={() => {
          startNewGame(mode)
          setStarted(true)
        }}
      >
        <Choices title="Chế độ chơi" options={MODES} value={mode} onChange={setMode} />
      </StartScreen>
    )
  }

  return (
    <main className="as-page">
      <ModeButton onClick={changeMode}>⚙ Đổi chế độ · {MODE_LABELS[mode]}</ModeButton>
      <div className="as-hud">
        <div className="as-stats">
          <div className="as-stat">
            <small>Điểm</small>
            <strong>{hud.score}</strong>
          </div>
          {mode === 'classic' && (
            <div className="as-stat">
              <small>Màn</small>
              <strong>{hud.level}</strong>
            </div>
          )}
          <div className="as-stat">
            <small>Mạng</small>
            <strong>{'❤️'.repeat(Math.max(0, hud.lives))}</strong>
          </div>
          <div className="as-stat">
            <small>Kỷ lục</small>
            <strong>{best}</strong>
          </div>
          {hud.triple > 0 && (
            <div className="as-stat">
              <small>🔫 3 tia</small>
              <strong>{hud.triple}s</strong>
            </div>
          )}
          {hud.shield > 0 && (
            <div className="as-stat">
              <small>🛡️ Khiên</small>
              <strong>{hud.shield}s</strong>
            </div>
          )}
        </div>
        <SoundButton sound={sound} />
      </div>

      <div className="as-stage">
        <canvas ref={canvasRef} className="as-canvas" width={WIDTH} height={HEIGHT} />
        {hud.status === 'over' && (
          <div className="as-overlay">
            <h2>Phi thuyền bị phá hủy!</h2>
            <p>
              Điểm của bạn: <strong>{hud.score}</strong>
            </p>
            <button type="button" className="primary" onClick={() => startNewGame(mode)}>
              Chơi lại
            </button>
          </div>
        )}
      </div>

      <div className="as-controls" role="group" aria-label="Điều khiển phi thuyền">
        <div className="as-group">
          <button type="button" aria-label="Xoay trái" {...holdProps('left')}>
            ◀
          </button>
          <button type="button" aria-label="Xoay phải" {...holdProps('right')}>
            ▶
          </button>
        </div>
        <div className="as-group">
          <button type="button" aria-label="Đẩy tiến" {...holdProps('thrust')}>
            ▲ Đẩy
          </button>
          <button type="button" className="as-fire" aria-label="Bắn" {...holdProps('fire')}>
            Bắn
          </button>
        </div>
      </div>
      <div className="as-hint">Phím Trái/Phải xoay · Lên/W đẩy tiến · Space bắn đạn</div>
    </main>
  )
}
