import React, { useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import useSounds from '../memory/useSounds'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import { finishGame } from '../../results'
import {
  BOARD_H,
  BOARD_W,
  BUBBLE_R,
  COLORS,
  DANGER_Y,
  DIFFICULTIES,
  MAX_ANGLE,
  MAX_ROWS,
  MIN_ANGLE,
  PUZZLES,
  RAINBOW,
  SHOOTER_X,
  SHOOTER_Y,
  applyShot,
  cellCenter,
  freshGame,
  swapShooter,
  traceAim
} from './rules.mjs'
import './bubbles.css'

const MODES = [
  ['classic', '♾️ Vô tận', 'Bắn bóng ghi điểm cao'],
  ['puzzle', '🧩 Qua màn', `${PUZZLES.length} màn giải đố giới hạn bi`]
]

const DIFF_LIST = [
  ['de', 'Dễ', '5 màu'],
  ['vua', 'Vừa', '6 màu'],
  ['kho', 'Khó', 'Trần hạ nhanh'],
  ['master', 'Cao thủ', 'Trần hạ sau 3 lượt']
]

// Màn chia thành từng chặng 10 màn để bảng chọn vừa màn hình.
const PER_CHAPTER = 10
const chapterOf = id => Math.ceil(id / PER_CHAPTER)
const inChapter = n => PUZZLES.filter(p => chapterOf(p.id) === n)

const SHOT_SPEED = 780 // logical px/sec

function isDialogOpen() {
  return Boolean(document.querySelector('dialog[open]'))
}

function readJson(key, fallback) {
  try {
    const raw = read(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function drawBubble(ctx, x, y, r, colorId, time, alpha = 1) {
  const info = COLORS[colorId] || COLORS[1]
  ctx.save()
  ctx.globalAlpha = alpha

  if (colorId === RAINBOW) {
    const grad = ctx.createConicGradient
      ? ctx.createConicGradient(time * 2.4, x, y)
      : ctx.createLinearGradient(x - r, y - r, x + r, y + r)
    grad.addColorStop(0, '#ff4b6e')
    grad.addColorStop(0.2, '#facc15')
    grad.addColorStop(0.4, '#22c55e')
    grad.addColorStop(0.6, '#3b82f6')
    grad.addColorStop(0.8, '#a855f7')
    grad.addColorStop(1, '#ff4b6e')
    ctx.beginPath()
    ctx.arc(x, y, r - 0.8, 0, Math.PI * 2)
    ctx.fillStyle = grad
    ctx.fill()
  } else {
    const grad = ctx.createRadialGradient(x - r * 0.32, y - r * 0.32, r * 0.12, x, y, r)
    grad.addColorStop(0, info.light)
    grad.addColorStop(0.55, info.fill)
    grad.addColorStop(1, info.dark)
    ctx.beginPath()
    ctx.arc(x, y, r - 0.8, 0, Math.PI * 2)
    ctx.fillStyle = grad
    ctx.fill()
  }

  // Outer crisp ring
  ctx.lineWidth = 1.6
  ctx.strokeStyle = 'rgba(18, 14, 34, 0.45)'
  ctx.stroke()

  // Glossy specular highlight
  ctx.beginPath()
  ctx.ellipse(x - r * 0.3, y - r * 0.34, r * 0.3, r * 0.18, -0.5, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)'
  ctx.fill()

  // Star icon inside rainbow wild bubble
  if (colorId === RAINBOW) {
    ctx.fillStyle = '#ffffff'
    ctx.font = `bold ${Math.round(r * 0.9)}px system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('★', x, y + 1)
  }

  ctx.restore()
}

export default function Bubbles({ player }) {
  const sound = useSounds('bubbles')
  const soundRef = useRef(sound)
  soundRef.current = sound

  const storagePrefix = `bubbles:v1:${player.type}:${player.name}`
  const bestKey = (d) => `${storagePrefix}:best:${d}`
  const clearedKey = `${storagePrefix}:cleared`

  const [playing, setPlaying] = useState(false)
  const [mode, setMode] = useState(() => {
    const saved = read('bubbles-mode')
    return saved === 'puzzle' ? 'puzzle' : 'classic'
  })
  const [difficulty, setDifficulty] = useState(() => {
    const saved = read('bubbles-diff')
    return DIFFICULTIES[saved] ? saved : 'vua'
  })
  const [cleared, setCleared] = useState(() => readJson(clearedKey, []))
  const [stage, setStage] = useState(() => {
    const list = readJson(clearedKey, [])
    const firstOpen = PUZZLES.find(p => !list.includes(p.id))
    return firstOpen ? firstOpen.id : 1
  })

  const [game, setGame] = useState(() => freshGame({ mode: 'classic', difficulty: 'vua' }))
  const [bestScore, setBestScore] = useState(() => Number(read(bestKey('vua'))) || 0)

  const canvasRef = useRef(null)
  const stateRef = useRef(game)
  stateRef.current = game

  // Mutable animation & input refs so rAF runs at 60fps without React re-renders per frame.
  const simRef = useRef({
    angle: -Math.PI / 2,
    aiming: false,
    cancelAim: false,
    pointerId: null,
    flying: null, // { x, y, vx, vy, color }
    particles: [], // { x, y, vx, vy, color, r, life, maxLife }
    falling: [], // { x, y, vx, vy, color, r }
    floats: [], // { x, y, text, life, maxLife, color }
    reportedEnd: false,
    keys: { left: false, right: false }
  })

  function startMatch(nextMode = mode, nextDiff = difficulty, nextStage = stage) {
    const g = freshGame({ mode: nextMode, difficulty: nextDiff, stage: nextStage })
    stateRef.current = g
    setGame(g)
    setBestScore(Number(read(bestKey(nextDiff))) || 0)
    const sim = simRef.current
    sim.angle = -Math.PI / 2
    sim.aiming = false
    sim.cancelAim = false
    sim.pointerId = null
    sim.flying = null
    sim.particles = []
    sim.falling = []
    sim.floats = []
    sim.reportedEnd = false
  }

  function enterGame() {
    save('bubbles-mode', mode)
    save('bubbles-diff', difficulty)
    startMatch(mode, difficulty, stage)
    setPlaying(true)
  }

  async function leaveGame() {
    const g = stateRef.current
    if (g.status === 'playing' && g.shots > 0) {
      const ok = await askUser('Bỏ ván đang chơi để đổi chế độ?')
      if (!ok) return
    }
    simRef.current.flying = null
    setPlaying(false)
    window.scrollTo(0, 0)
  }

  function handleSwap() {
    if (isDialogOpen()) return
    const sim = simRef.current
    if (sim.flying || stateRef.current.status !== 'playing') return
    const next = swapShooter(stateRef.current)
    stateRef.current = next
    setGame(next)
    soundRef.current.play('flip')
  }

  function fireBubble(customAngle) {
    if (isDialogOpen()) return
    const sim = simRef.current
    const g = stateRef.current
    if (sim.flying || g.status !== 'playing') return
    const ang = Math.max(MIN_ANGLE, Math.min(MAX_ANGLE, customAngle ?? sim.angle))
    sim.angle = ang
    sim.flying = {
      x: SHOOTER_X,
      y: SHOOTER_Y,
      vx: Math.cos(ang) * SHOT_SPEED,
      vy: Math.sin(ang) * SHOT_SPEED,
      color: g.current
    }
    soundRef.current.play('flip')
  }

  function spawnPopParticles(x, y, colorId) {
    const info = COLORS[colorId] || COLORS[1]
    const palette = colorId === RAINBOW
      ? ['#ff4b6e', '#facc15', '#22c55e', '#3b82f6', '#a855f7']
      : [info.fill, info.light, '#ffffff']
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8 + Math.random() * 0.4
      const spd = 70 + Math.random() * 140
      simRef.current.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 30,
        color: palette[i % palette.length],
        r: 3.5 + Math.random() * 3.5,
        life: 0.45 + Math.random() * 0.2,
        maxLife: 0.65
      })
    }
  }

  function settleFlyingBubble(hitX, hitY) {
    const sim = simRef.current
    const prev = stateRef.current
    const res = applyShot(prev, hitX, hitY)
    sim.flying = null
    stateRef.current = res.state
    setGame(res.state)

    if (res.popped.length >= 3) {
      soundRef.current.play('match')
      for (const p of res.popped) {
        const pos = cellCenter(p.r, p.c, prev.parity, BUBBLE_R)
        spawnPopParticles(pos.x, pos.y, p.color)
      }
      for (const d of res.dropped) {
        const pos = cellCenter(d.r, d.c, prev.parity, BUBBLE_R)
        sim.falling.push({
          x: pos.x,
          y: pos.y,
          vx: (Math.random() - 0.5) * 110,
          vy: -70 - Math.random() * 60,
          color: d.color,
          r: BUBBLE_R
        })
      }
      const anchor = res.placed
        ? cellCenter(res.placed.r, res.placed.c, prev.parity, BUBBLE_R)
        : { x: hitX, y: hitY }
      const label = res.combo >= 2
        ? `+${res.gained} (x${res.combo})`
        : `+${res.gained}`
      sim.floats.push({
        x: Math.max(54, Math.min(BOARD_W - 54, anchor.x)),
        y: Math.max(36, anchor.y),
        text: label,
        life: 0.95,
        maxLife: 0.95,
        color: res.dropped.length > 0 ? '#ffda50' : '#ffffff'
      })
      if (res.state.next === RAINBOW && prev.next !== RAINBOW) {
        sim.floats.push({
          x: SHOOTER_X,
          y: SHOOTER_Y - 38,
          text: '★ Bóng cầu vồng!',
          life: 1.15,
          maxLife: 1.15,
          color: '#ffda50'
        })
      }
    } else if (res.ceilingDropped) {
      soundRef.current.play('miss')
    }

    // Persist high score in classic mode
    if (res.state.mode === 'classic') {
      const k = bestKey(res.state.difficulty)
      const prevBest = Number(read(k)) || 0
      if (res.state.score > prevBest) {
        save(k, String(res.state.score))
        setBestScore(res.state.score)
      }
    }

    // Handle win / lose
    if (res.state.status !== 'playing' && !sim.reportedEnd) {
      sim.reportedEnd = true
      if (res.state.status === 'won') {
        soundRef.current.play('win')
        if (res.state.mode === 'puzzle') {
          setCleared(old => {
            if (old.includes(res.state.stage)) return old
            const updated = [...old, res.state.stage].sort((a, b) => a - b)
            save(clearedKey, JSON.stringify(updated))
            return updated
          })
        }
        finishGame('bubbles', 1)
      } else {
        soundRef.current.play('miss')
        finishGame('bubbles', res.state.mode === 'classic' && res.state.score >= 500 ? 0 : -1)
      }
    }
  }

  // Keyboard controls (Left/Right to aim, Space/Up/Enter to shoot, S/C to swap)
  useEffect(() => {
    if (!playing) return
    const onKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isDialogOpen()) return
      if (e.target.closest?.('input,select,textarea')) return
      const sim = simRef.current
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        sim.keys.left = true
        e.preventDefault()
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        sim.keys.right = true
        e.preventDefault()
      } else if ((e.code === 'Space' || e.code === 'KeyS' || e.code === 'KeyC') && !e.repeat) {
        // Space swaps bubble as requested in spec; Up/Enter shoots
        if (e.code === 'Space') {
          e.preventDefault()
          handleSwap()
        } else {
          e.preventDefault()
          handleSwap()
        }
      } else if ((e.code === 'ArrowUp' || e.code === 'Enter') && !e.repeat) {
        if (e.target.closest?.('button')) return
        e.preventDefault()
        fireBubble()
      }
    }
    const onKeyUp = (e) => {
      const sim = simRef.current
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') sim.keys.left = false
      if (e.code === 'ArrowRight' || e.code === 'KeyD') sim.keys.right = false
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [playing])

  // Main Canvas 60fps loop
  useEffect(() => {
    if (!playing) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    let rafId = 0
    let lastTs = performance.now()

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(BOARD_W * dpr)
      canvas.height = Math.round(BOARD_H * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    function step(ts) {
      rafId = requestAnimationFrame(step)
      const dt = Math.min(0.035, (ts - lastTs) / 1000)
      lastTs = ts

      const paused = isDialogOpen() || document.hidden
      const sim = simRef.current
      const g = stateRef.current

      if (!paused) {
        // Keyboard fine aiming
        if (sim.keys.left) sim.angle = Math.max(MIN_ANGLE, sim.angle - 1.65 * dt)
        if (sim.keys.right) sim.angle = Math.min(MAX_ANGLE, sim.angle + 1.65 * dt)

        // Sub-stepped flying bubble physics for exact wall bounce & hex collision
        if (sim.flying) {
          const subSteps = 6
          const subDt = dt / subSteps
          const hitDistSq = (BUBBLE_R * 1.82) * (BUBBLE_R * 1.82)
          for (let s = 0; s < subSteps && sim.flying; s++) {
            const b = sim.flying
            b.x += b.vx * subDt
            b.y += b.vy * subDt

            if (b.x <= BUBBLE_R) {
              b.x = BUBBLE_R + (BUBBLE_R - b.x)
              b.vx = Math.abs(b.vx)
            } else if (b.x >= BOARD_W - BUBBLE_R) {
              b.x = (BOARD_W - BUBBLE_R) - (b.x - (BOARD_W - BUBBLE_R))
              b.vx = -Math.abs(b.vx)
            }

            if (b.y <= BUBBLE_R) {
              b.y = BUBBLE_R
              settleFlyingBubble(b.x, b.y)
              break
            }

            let collided = false
            for (let r = 0; r < g.grid.length && !collided; r++) {
              for (let c = 0; c < g.grid[r].length; c++) {
                if (!g.grid[r][c]) continue
                const pos = cellCenter(r, c, g.parity, BUBBLE_R)
                const dx = pos.x - b.x
                const dy = pos.y - b.y
                if (dx * dx + dy * dy <= hitDistSq) {
                  collided = true
                  break
                }
              }
            }
            if (collided) {
              settleFlyingBubble(b.x, b.y)
              break
            }
          }
        }

        // Update pop particles
        for (let i = sim.particles.length - 1; i >= 0; i--) {
          const p = sim.particles[i]
          p.x += p.vx * dt
          p.y += p.vy * dt
          p.vy += 360 * dt
          p.life -= dt
          if (p.life <= 0) sim.particles.splice(i, 1)
        }

        // Update falling detached bubbles
        for (let i = sim.falling.length - 1; i >= 0; i--) {
          const f = sim.falling[i]
          f.x += f.vx * dt
          f.y += f.vy * dt
          f.vy += 760 * dt
          if (f.y > BOARD_H + BUBBLE_R * 2) sim.falling.splice(i, 1)
        }

        // Update floating score texts
        for (let i = sim.floats.length - 1; i >= 0; i--) {
          const fl = sim.floats[i]
          fl.y -= 42 * dt
          fl.life -= dt
          if (fl.life <= 0) sim.floats.splice(i, 1)
        }
      }

      renderBoard(ctx, stateRef.current, sim, ts / 1000)
    }

    rafId = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
    }
  }, [playing])

  function renderBoard(ctx, g, sim, time) {
    // Rich backdrop gradient
    const bg = ctx.createLinearGradient(0, 0, 0, BOARD_H)
    bg.addColorStop(0, '#191636')
    bg.addColorStop(0.75, '#251f4d')
    bg.addColorStop(1, '#30255f')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, BOARD_W, BOARD_H)

    // Subtle decorative radial glow behind shooter
    const glow = ctx.createRadialGradient(SHOOTER_X, SHOOTER_Y, 10, SHOOTER_X, SHOOTER_Y, 150)
    glow.addColorStop(0, 'rgba(116, 68, 235, 0.34)')
    glow.addColorStop(1, 'rgba(116, 68, 235, 0)')
    ctx.fillStyle = glow
    ctx.fillRect(0, SHOOTER_Y - 150, BOARD_W, 200)

    // Danger line (pulses red if bubbles approach row MAX_ROWS - 2)
    const highestRow = g.grid.reduce((acc, row, idx) => (row.some(Boolean) ? idx : acc), -1)
    const dangerClose = highestRow >= MAX_ROWS - 3
    ctx.save()
    ctx.beginPath()
    ctx.setLineDash([7, 7])
    ctx.moveTo(10, DANGER_Y)
    ctx.lineTo(BOARD_W - 10, DANGER_Y)
    ctx.lineWidth = dangerClose ? 2.5 : 1.5
    ctx.strokeStyle = dangerClose
      ? `rgba(255, 75, 110, ${0.55 + 0.35 * Math.sin(time * 7)})`
      : 'rgba(255, 255, 255, 0.22)'
    ctx.stroke()
    ctx.restore()

    // Dotted bank-shot aim line
    if (g.status === 'playing' && !sim.flying && !sim.cancelAim) {
      const pts = traceAim(g.grid, sim.angle, g.parity, BUBBLE_R, 2)
      const colInfo = COLORS[g.current] || COLORS[1]
      ctx.save()
      ctx.strokeStyle = g.current === RAINBOW ? '#ffda50' : colInfo.light
      ctx.lineWidth = 3.2
      ctx.lineCap = 'round'
      ctx.setLineDash([2, 11])
      ctx.lineDashOffset = -time * 42
      ctx.beginPath()
      pts.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.x, p.y)
        else ctx.lineTo(p.x, p.y)
      })
      ctx.stroke()
      // End target dot
      const end = pts[pts.length - 1]
      if (end) {
        ctx.setLineDash([])
        ctx.beginPath()
        ctx.arc(end.x, end.y, 5, 0, Math.PI * 2)
        ctx.fillStyle = g.current === RAINBOW ? '#ffda50' : colInfo.light
        ctx.fill()
      }
      ctx.restore()
    }

    // Grid bubbles
    for (let r = 0; r < g.grid.length; r++) {
      for (let c = 0; c < g.grid[r].length; c++) {
        const v = g.grid[r][c]
        if (!v) continue
        const pos = cellCenter(r, c, g.parity, BUBBLE_R)
        drawBubble(ctx, pos.x, pos.y, BUBBLE_R, v, time)
      }
    }

    // Falling detached bubbles
    for (const f of sim.falling) {
      drawBubble(ctx, f.x, f.y, f.r, f.color, time, 0.92)
    }

    // Flying projectile bubble
    if (sim.flying) {
      drawBubble(ctx, sim.flying.x, sim.flying.y, BUBBLE_R, sim.flying.color, time)
    }

    // Pop particles
    for (const p of sim.particles) {
      const a = Math.max(0, p.life / p.maxLife)
      ctx.save()
      ctx.globalAlpha = a
      ctx.fillStyle = p.color
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.r * a, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }

    // Launcher cannon & pedestal
    ctx.save()
    ctx.translate(SHOOTER_X, SHOOTER_Y)
    ctx.rotate(sim.angle + Math.PI / 2)
    ctx.fillStyle = '#e6dfff'
    ctx.strokeStyle = '#14102b'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.roundRect(-10, -40, 20, 34, 8)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#7444eb'
    ctx.fillRect(-6, -34, 12, 8)
    ctx.restore()

    // Base ring
    ctx.save()
    ctx.beginPath()
    ctx.arc(SHOOTER_X, SHOOTER_Y + 6, 30, Math.PI, 0)
    ctx.fillStyle = '#7444eb'
    ctx.strokeStyle = '#14102b'
    ctx.lineWidth = 2.5
    ctx.fill()
    ctx.stroke()
    ctx.restore()

    // Current loaded bubble on launcher
    if (!sim.flying && g.status === 'playing') {
      drawBubble(ctx, SHOOTER_X, SHOOTER_Y, BUBBLE_R - 1, g.current, time)
    }

    // Next bubble preview bubble on bottom-right of launcher
    if (g.status === 'playing') {
      const nx = SHOOTER_X + 64
      const ny = SHOOTER_Y + 8
      ctx.save()
      ctx.beginPath()
      ctx.arc(nx, ny, 19, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)'
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)'
      ctx.lineWidth = 1.5
      ctx.fill()
      ctx.stroke()
      ctx.restore()
      drawBubble(ctx, nx, ny, 14, g.next, time)
      ctx.save()
      ctx.fillStyle = 'rgba(255,255,255,0.75)'
      ctx.font = '700 10px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('TIẾP', nx, ny + 29)
      ctx.restore()
    }

    // Floating score / combo popups
    for (const fl of sim.floats) {
      const a = Math.max(0, Math.min(1, fl.life / fl.maxLife))
      ctx.save()
      ctx.globalAlpha = a
      ctx.font = '800 16px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.lineWidth = 3.5
      ctx.strokeStyle = '#14102b'
      ctx.strokeText(fl.text, fl.x, fl.y)
      ctx.fillStyle = fl.color
      ctx.fillText(fl.text, fl.x, fl.y)
      ctx.restore()
    }
  }

  function pointerToBoard(e) {
    const rect = canvasRef.current.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) / rect.width) * BOARD_W,
      y: ((e.clientY - rect.top) / rect.height) * BOARD_H
    }
  }

  function updateAimFromPoint(pt) {
    const sim = simRef.current
    if (pt.y > SHOOTER_Y + 26) {
      sim.cancelAim = true
      return
    }
    sim.cancelAim = false
    const ang = Math.atan2(pt.y - SHOOTER_Y, pt.x - SHOOTER_X)
    sim.angle = Math.max(MIN_ANGLE, Math.min(MAX_ANGLE, ang))
  }

  function onPointerDown(e) {
    if (isDialogOpen() || stateRef.current.status !== 'playing') return
    const pt = pointerToBoard(e)
    // Tapping the "next bubble" badge on canvas swaps bubbles directly
    const nx = SHOOTER_X + 64
    const ny = SHOOTER_Y + 8
    if (Math.hypot(pt.x - nx, pt.y - ny) <= 24) {
      handleSwap()
      return
    }
    const sim = simRef.current
    sim.aiming = true
    sim.pointerId = e.pointerId
    e.currentTarget.setPointerCapture?.(e.pointerId)
    updateAimFromPoint(pt)
  }

  function onPointerMove(e) {
    if (isDialogOpen() || stateRef.current.status !== 'playing') return
    const sim = simRef.current
    if (e.pointerType === 'mouse' || sim.aiming) {
      const pt = pointerToBoard(e)
      if (pt.y <= SHOOTER_Y + 18 || sim.aiming) {
        updateAimFromPoint(pt)
      }
    }
  }

  function onPointerUp(e) {
    const sim = simRef.current
    if (!sim.aiming || sim.pointerId !== e.pointerId) return
    sim.aiming = false
    sim.pointerId = null
    if (!sim.cancelAim) {
      const pt = pointerToBoard(e)
      if (pt.y <= SHOOTER_Y + 26) {
        const ang = Math.atan2(pt.y - SHOOTER_Y, pt.x - SHOOTER_X)
        fireBubble(ang)
      }
    }
    sim.cancelAim = false
  }

  function onPointerCancel() {
    const sim = simRef.current
    sim.aiming = false
    sim.cancelAim = false
    sim.pointerId = null
  }

  if (!playing) {
    return (
      <StartScreen path="ban-bong-mau" start={enterGame}>
        <Choices title="Chế độ chơi" options={MODES} value={mode} onChange={setMode} />
        {mode === 'classic' ? (
          <Choices title="Độ khó" options={DIFF_LIST} value={difficulty} onChange={setDifficulty} />
        ) : (
          <>
            <Choices
              title="Chặng"
              options={Array.from({ length: chapterOf(PUZZLES.length) }, (_, i) => {
                const list = inChapter(i + 1)
                return [i + 1, `${list[0].id}–${list.at(-1).id}`, `${list.filter(p => cleared.includes(p.id)).length}/${list.length} đã qua`]
              })}
              value={chapterOf(stage)}
              onChange={n => {
                const list = inChapter(n)
                setStage((list.find(p => !cleared.includes(p.id)) || list[0]).id)
              }}
            />
            <div className="entry-choices">
              <h2>Chọn màn ({cleared.length}/{PUZZLES.length} đã qua)</h2>
              <div className="bb-stages" role="group" aria-label="Chọn màn giải đố">
                {inChapter(chapterOf(stage)).map(p => {
                  const done = cleared.includes(p.id)
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className={`bb-stage-btn${done ? ' bb-stage-cleared' : ''}`}
                      aria-pressed={stage === p.id}
                      onClick={() => setStage(p.id)}
                    >
                      <span>{p.id}</span>
                      <small>{done ? '✓' : `${p.shots} bi`}</small>
                    </button>
                  )
                })}
              </div>
            </div>
          </>
        )}
      </StartScreen>
    )
  }

  const nextColorInfo = COLORS[game.next] || COLORS[1]
  const missesLeft = game.mode === 'classic' ? Math.max(0, game.dropEvery - game.misses) : 0
  const modeCaption = game.mode === 'classic'
    ? `Vô tận · ${DIFFICULTIES[game.difficulty]?.label || 'Vừa'}`
    : `Màn ${game.stage}/${PUZZLES.length}`

  return (
    <main className="bb-game">
      <ModeButton onClick={leaveGame}>Đổi chế độ · {modeCaption}</ModeButton>

      <header className="bb-hud">
        <div className="bb-stat">
          <small>Điểm</small>
          <strong>{game.score}</strong>
        </div>
        {game.mode === 'classic' ? (
          <div className="bb-stat">
            <small>Kỷ lục</small>
            <strong>{Math.max(bestScore, game.score)}</strong>
          </div>
        ) : (
          <div className={`bb-stat${game.shotsLeft <= 3 ? ' bb-stat-warn' : ''}`}>
            <small>Còn lại</small>
            <strong>{game.shotsLeft} bi</strong>
          </div>
        )}
        <div className="bb-stat">
          <small>{game.mode === 'classic' ? 'Combo' : `Màn ${game.stage}`}</small>
          <strong>{game.mode === 'classic' ? (game.combo > 1 ? `x${game.combo}` : '-') : `${cleared.length}/${PUZZLES.length}`}</strong>
        </div>
        <div className="bb-tools">
          <button
            type="button"
            className="bb-icon-btn"
            title="Chơi lại"
            aria-label="Chơi lại"
            onClick={() => startMatch(game.mode, game.difficulty, game.stage)}
          >
            ↻
          </button>
          <SoundButton sound={sound} />
        </div>
      </header>

      <div className="bb-stage-wrap">
        <canvas
          ref={canvasRef}
          className="bb-canvas"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
        />

        {game.status !== 'playing' && (
          <div className="bb-overlay" role="status" aria-live="polite">
            <div className="bb-card">
              <h2>{game.status === 'won' ? '🎉 Qua màn!' : '💥 Hết lượt!'}</h2>
              <p>
                {game.status === 'won'
                  ? `Bạn đã dọn sạch màn ${game.stage}: ${game.stageName}!`
                  : game.mode === 'classic'
                    ? 'Bóng đã chạm vạch nguy hiểm.'
                    : 'Bóng vẫn còn trên bảng. Thử chiến thuật cắt dây nhé!'}
              </p>
              <div className="bb-card-stats">
                <div className="bb-card-stat">
                  <small>Điểm số</small>
                  <strong>{game.score}</strong>
                </div>
                <div className="bb-card-stat">
                  <small>{game.mode === 'classic' ? 'Kỷ lục' : 'Đã vỡ'}</small>
                  <strong>{game.mode === 'classic' ? Math.max(bestScore, game.score) : game.poppedTotal + game.droppedTotal}</strong>
                </div>
              </div>
              <div className="bb-card-actions">
                {game.status === 'won' && game.mode === 'puzzle' && game.stage < PUZZLES.length ? (
                  <button
                    type="button"
                    className="bb-btn-primary"
                    onClick={() => {
                      const nextStage = game.stage + 1
                      setStage(nextStage)
                      startMatch('puzzle', difficulty, nextStage)
                    }}
                  >
                    ▶ Màn tiếp theo ({game.stage + 1})
                  </button>
                ) : (
                  <button
                    type="button"
                    className="bb-btn-primary"
                    onClick={() => startMatch(game.mode, game.difficulty, game.stage)}
                  >
                    ↻ Chơi lại
                  </button>
                )}
                <button type="button" className="bb-btn-secondary" onClick={leaveGame}>
                  ⚙ Đổi chế độ
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="bb-controls">
        <button
          type="button"
          className="bb-swap-btn"
          disabled={game.status !== 'playing'}
          onClick={handleSwap}
        >
          <span>⇄ Đổi bóng</span>
          <span
            className={`bb-swatch${game.next === RAINBOW ? ' bb-swatch-rainbow' : ''}`}
            style={game.next === RAINBOW ? undefined : { background: nextColorInfo.fill }}
            aria-hidden="true"
          />
          <span>{nextColorInfo.name}</span>
        </button>

        {game.mode === 'classic' && (
          <div className="bb-meter" aria-label={`Còn ${missesLeft} phát trượt trước khi trần hạ`}>
            <small>Hạ trần</small>
            <div className="bb-dots">
              {Array.from({ length: game.dropEvery }, (_, i) => {
                const remaining = i < missesLeft
                return (
                  <span
                    key={i}
                    className={`bb-dot${remaining ? (missesLeft <= 1 ? ' bb-dot-danger' : ' bb-dot-on') : ''}`}
                  />
                )
              })}
            </div>
          </div>
        )}
      </div>

      <p className="bb-hint">
        Kéo/chạm để ngắm và bắn (có phản xạ tường) · Phím Space để đổi bóng
      </p>
    </main>
  )
}
