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
  PLAYER_W,
  PLAYER_H,
  MODES,
  createGame,
  stepGame,
} from './rules.mjs'
import './doodlejump.css'

const PATH = 'nhay-len-may'

function bestKey(player, mode) {
  return `doodlejump:best:${player?.type || 'guest'}:${player?.name || 'guest'}:${mode}`
}

function drawScene(ctx, state) {
  const { player, platforms, cameraY } = state
  // Sky gradient
  const grad = ctx.createLinearGradient(0, 0, 0, HEIGHT)
  grad.addColorStop(0, '#4eb4ee')
  grad.addColorStop(1, '#dcf4ff')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  // Parallax clouds
  ctx.fillStyle = 'rgba(255,255,255,0.68)'
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 83 + 35) % (WIDTH + 40)) - 20
    const cy = ((i * 110 - cameraY * 0.25) % (HEIGHT + 80) + (HEIGHT + 80)) % (HEIGHT + 80) - 40
    ctx.beginPath()
    ctx.arc(cx, cy, 18, 0, Math.PI * 2)
    ctx.arc(cx + 16, cy - 5, 22, 0, Math.PI * 2)
    ctx.arc(cx + 34, cy, 16, 0, Math.PI * 2)
    ctx.fill()
  }

  // Platforms
  for (const plat of platforms) {
    const sy = plat.y - cameraY
    if (sy < -30 || sy > HEIGHT + 30) continue
    ctx.save()
    if (plat.type === 'moving') {
      ctx.fillStyle = '#3898ec'
      ctx.strokeStyle = '#1b5a92'
    } else if (plat.type === 'fragile') {
      ctx.fillStyle = '#d98a45'
      ctx.strokeStyle = '#7c471b'
    } else {
      ctx.fillStyle = '#47ba5c'
      ctx.strokeStyle = '#1f6c2f'
    }
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.roundRect(plat.x, sy, plat.w, plat.h, 6)
    ctx.fill()
    ctx.stroke()

    if (plat.type === 'fragile') {
      ctx.beginPath()
      ctx.moveTo(plat.x + plat.w * 0.45, sy)
      ctx.lineTo(plat.x + plat.w * 0.52, sy + plat.h * 0.5)
      ctx.lineTo(plat.x + plat.w * 0.46, sy + plat.h)
      ctx.stroke()
    }

    if (plat.item === 'spring' && !plat.itemUsed) {
      const sx = plat.x + plat.w / 2
      ctx.strokeStyle = '#475569'
      ctx.lineWidth = 2.4
      ctx.beginPath()
      ctx.moveTo(sx - 6, sy)
      ctx.lineTo(sx + 6, sy - 4)
      ctx.lineTo(sx - 6, sy - 8)
      ctx.lineTo(sx + 6, sy - 12)
      ctx.stroke()
      ctx.fillStyle = '#f97316'
      ctx.fillRect(sx - 9, sy - 15, 18, 4)
    } else if (plat.item === 'shield' && !plat.itemUsed) {
      const sx = plat.x + plat.w / 2
      ctx.fillStyle = 'rgba(56, 189, 248, 0.35)'
      ctx.strokeStyle = '#0284c7'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(sx, sy - 13, 10, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#e0f2fe'
      ctx.beginPath()
      ctx.arc(sx - 3, sy - 12, 4, 0, Math.PI * 2)
      ctx.arc(sx + 2, sy - 14, 4.5, 0, Math.PI * 2)
      ctx.arc(sx + 4, sy - 11, 3.2, 0, Math.PI * 2)
      ctx.fill()
    } else if (plat.item === 'rocket' && !plat.itemUsed) {
      const rx = plat.x + plat.w / 2
      ctx.fillStyle = '#ef4444'
      ctx.beginPath()
      ctx.moveTo(rx, sy - 24)
      ctx.lineTo(rx + 8, sy - 10)
      ctx.lineTo(rx + 8, sy - 2)
      ctx.lineTo(rx - 8, sy - 2)
      ctx.lineTo(rx - 8, sy - 10)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = '#facc15'
      ctx.beginPath()
      ctx.arc(rx, sy - 11, 3.2, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  // Flying monsters
  const t = performance.now() * 0.012
  for (const m of state.monsters || []) {
    if (!m.alive) continue
    const sy = m.y - cameraY
    if (sy < -40 || sy > HEIGHT + 40) continue
    const mx = m.x + m.w / 2
    const my = sy + m.h / 2
    const wingY = Math.sin(t + m.id) * 5
    ctx.save()
    ctx.translate(mx, my)
    // Wings
    ctx.fillStyle = '#c084fc'
    ctx.strokeStyle = '#581c87'
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.ellipse(-16, -2 + wingY, 10, 5, -0.3, 0, Math.PI * 2)
    ctx.ellipse(16, -2 + wingY, 10, 5, 0.3, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    // Body
    ctx.fillStyle = '#9333ea'
    ctx.beginPath()
    ctx.ellipse(0, 0, 15, 12, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    // Eyes
    ctx.fillStyle = '#fef08a'
    ctx.beginPath()
    ctx.arc(-5, -2, 3.5, 0, Math.PI * 2)
    ctx.arc(5, -2, 3.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#0f172a'
    ctx.beginPath()
    ctx.arc(-5 + (m.vx > 0 ? 1 : -1), -2, 1.6, 0, Math.PI * 2)
    ctx.arc(5 + (m.vx > 0 ? 1 : -1), -2, 1.6, 0, Math.PI * 2)
    ctx.fill()
    // Angry mouth
    ctx.strokeStyle = '#fef08a'
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.moveTo(-5, 5)
    ctx.lineTo(0, 3)
    ctx.lineTo(5, 5)
    ctx.stroke()
    ctx.restore()
  }

  // Player
  const px = player.x + PLAYER_W / 2
  const py = player.y - cameraY + PLAYER_H / 2
  ctx.save()
  ctx.translate(px, py)

  // Cloud shield aura when active
  if (player.shieldTime > 0) {
    const blink = player.shieldTime > 1.5 || Math.floor(player.shieldTime * 10) % 2 === 0
    if (blink) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.24)'
      ctx.strokeStyle = '#38bdf8'
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.arc(0, 0, 24, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
    }
  }

  // Rocket flame when active
  if (player.rocketTime > 0) {
    ctx.fillStyle = '#f97316'
    ctx.beginPath()
    ctx.moveTo(-8, PLAYER_H / 2 - 2)
    ctx.lineTo(0, PLAYER_H / 2 + 18 + Math.random() * 8)
    ctx.lineTo(8, PLAYER_H / 2 - 2)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#fde047'
    ctx.beginPath()
    ctx.moveTo(-4, PLAYER_H / 2 - 2)
    ctx.lineTo(0, PLAYER_H / 2 + 10)
    ctx.lineTo(4, PLAYER_H / 2 - 2)
    ctx.closePath()
    ctx.fill()
  }

  // Scarf
  ctx.fillStyle = '#ef4444'
  ctx.beginPath()
  ctx.moveTo(-player.facing * 11, 2)
  ctx.quadraticCurveTo(-player.facing * 22, 6, -player.facing * 17, 13)
  ctx.lineTo(-player.facing * 7, 7)
  ctx.closePath()
  ctx.fill()

  // Body
  ctx.fillStyle = '#ffd43b'
  ctx.strokeStyle = '#7c4d00'
  ctx.lineWidth = 2.6
  ctx.beginPath()
  ctx.ellipse(0, 0, 15, 16, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  // Eyes
  const eyeShift = player.facing * 3
  ctx.fillStyle = '#1e293b'
  ctx.beginPath()
  ctx.ellipse(-4.5 + eyeShift, -4, 2.6, 3.4, 0, 0, Math.PI * 2)
  ctx.ellipse(4.5 + eyeShift, -4, 2.6, 3.4, 0, 0, Math.PI * 2)
  ctx.fill()

  // Smile
  ctx.strokeStyle = '#7c4d00'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(eyeShift, 3, 4.5, 0.15 * Math.PI, 0.85 * Math.PI)
  ctx.stroke()

  // Feet
  ctx.fillStyle = '#f97316'
  ctx.beginPath()
  ctx.ellipse(-6, 16, 4.5, 3, 0, 0, Math.PI * 2)
  ctx.ellipse(6, 16, 4.5, 3, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()
}

export default function DoodleJump({ player }) {
  const sound = useSounds('doodlejump')
  const [started, setStarted] = useState(false)
  const [mode, setMode] = useState('classic')
  const [score, setScore] = useState(0)
  const [phase, setPhase] = useState('play')
  const [best, setBest] = useState(() => Number(read(bestKey(player, 'classic')) || 0))
  const [touchDir, setTouchDir] = useState(0)

  const canvasRef = useRef(null)
  const stateRef = useRef(null)
  const keysRef = useRef({ left: false, right: false })
  const touchRef = useRef(0)
  const bestRef = useRef(best)
  bestRef.current = best

  useEffect(() => {
    setBest(Number(read(bestKey(player, mode)) || 0))
  }, [player, mode])

  function startRun(nextMode = mode) {
    stateRef.current = createGame(nextMode)
    keysRef.current = { left: false, right: false }
    touchRef.current = 0
    setTouchDir(0)
    setScore(0)
    setPhase('play')
    setStarted(true)
  }

  async function backToMenu() {
    if (stateRef.current?.phase === 'play' && stateRef.current.score > 0) {
      const ok = await askUser('Bỏ lượt nhảy đang chơi?')
      if (!ok) return
    }
    stateRef.current = null
    setStarted(false)
  }

  useEffect(() => {
    if (!started) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    let raf = 0
    let last = performance.now()

    function onKey(e) {
      if (e.target.closest('input,textarea,dialog')) return
      const down = e.type === 'keydown'
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault()
        keysRef.current.left = down
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault()
        keysRef.current.right = down
      } else if (down && e.code === 'Space' && stateRef.current?.phase === 'over') {
        e.preventDefault()
        startRun(mode)
      }
    }

    function onBlur() {
      keysRef.current = { left: false, right: false }
      touchRef.current = 0
      setTouchDir(0)
    }

    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onKey)
    window.addEventListener('blur', onBlur)

    function loop(now) {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      const st = stateRef.current
      if (st) {
        let dir = touchRef.current
        if (keysRef.current.left && !keysRef.current.right) dir = -1
        else if (keysRef.current.right && !keysRef.current.left) dir = 1

        const prevScore = st.score
        stepGame(st, dt, dir)

        if (st.lastEvent === 'bounce') sound.play('flip')
        else if (st.lastEvent === 'spring' || st.lastEvent === 'rocket' || st.lastEvent === 'shield' || st.lastEvent === 'stomp') sound.play('match')
        else if (st.lastEvent === 'shield-block') sound.play('flip')
        else if (st.lastEvent === 'break' || st.lastEvent === 'over' || st.lastEvent === 'monster-hit') sound.play('miss')

        if (st.score !== prevScore) {
          setScore(st.score)
          if (st.score > bestRef.current) {
            bestRef.current = st.score
            setBest(st.score)
            save(bestKey(player, st.mode), String(st.score))
          }
        }
        if (st.phase === 'over') {
          setPhase('over')
        }
        drawScene(ctx, st)
      }
      raf = requestAnimationFrame(loop)
    }

    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onKey)
      window.removeEventListener('blur', onBlur)
    }
  }, [started, mode, player, sound])

  if (!started) {
    return (
      <StartScreen path={PATH} start={() => startRun(mode)}>
        <Choices
          title="Chế độ chơi"
          value={mode}
          onChange={setMode}
          options={[
            ['classic', MODES.classic.label, MODES.classic.note],
            ['hard', MODES.hard.label, MODES.hard.note],
          ]}
        />
      </StartScreen>
    )
  }

  function pressDir(dir) {
    touchRef.current = dir
    setTouchDir(dir)
  }

  function releaseDir(dir) {
    if (touchRef.current === dir) {
      touchRef.current = 0
      setTouchDir(0)
    }
  }

  return (
    <main className="dj-page">
      <ModeButton onClick={backToMenu}>⚙ Đổi chế độ · {MODES[mode].label}</ModeButton>

      <div className="dj-bar">
        <div className="dj-stats">
          <div className="dj-stat">
            <small>Độ cao</small>
            <b>{score}m</b>
          </div>
          <div className="dj-stat">
            <small>Kỷ lục</small>
            <b>{best}m</b>
          </div>
        </div>
        <div className="dj-actions">
          <SoundButton sound={sound} />
          <button type="button" onClick={() => startRun(mode)}>Chơi lại</button>
        </div>
      </div>

      <div className="dj-stage">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="dj-canvas"
          aria-label="Sân chơi Nhảy lên mây"
        />
        {phase === 'over' && (
          <div className="dj-overlay" role="status">
            <h2>Rơi khỏi mây rồi!</h2>
            <p>Độ cao đạt được: <b>{score}m</b> · Kỷ lục: <b>{best}m</b></p>
            <button type="button" className="primary" onClick={() => startRun(mode)}>
              Chơi lại
            </button>
          </div>
        )}
      </div>

      <div className="dj-controls">
        <button
          type="button"
          className="dj-pad"
          data-active={touchDir === -1}
          aria-label="Di chuyển sang trái"
          onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); pressDir(-1) }}
          onPointerUp={() => releaseDir(-1)}
          onPointerCancel={() => releaseDir(-1)}
          onLostPointerCapture={() => releaseDir(-1)}
        >
          ◀ Trái
        </button>
        <button
          type="button"
          className="dj-pad"
          data-active={touchDir === 1}
          aria-label="Di chuyển sang phải"
          onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); pressDir(1) }}
          onPointerUp={() => releaseDir(1)}
          onPointerCancel={() => releaseDir(1)}
          onLostPointerCapture={() => releaseDir(1)}
        >
          Phải ▶
        </button>
      </div>
      <p className="dj-hint">Dùng phím ◀ ▶ hoặc A / D để lái nhân vật xuyên biên trái–phải.</p>
    </main>
  )
}
