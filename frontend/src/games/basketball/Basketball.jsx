import React, { useCallback, useEffect, useRef, useState } from 'react'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import StartScreen, { Choices } from '../../StartScreen'
import { askUser } from '../../ask'
import { finishGame } from '../../results'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  ARC,
  BALL_R,
  BB_BOT_OFFSET,
  BB_HALF_W,
  BB_TOP_OFFSET,
  COURT_H,
  COURT_W,
  DIFFICULTIES,
  FIRE_STREAK,
  MAX_VX,
  MAX_VY,
  MIN_VY,
  MODES,
  RIM_HALF,
  RIM_R,
  SCORINGS,
  comboMultiplier,
  swishMultiplier,
  freshGame,
  predictArc,
  setZone,
  shootBall,
  stepGame,
} from './rules.mjs'
import './basketball.css'

const SWIPE_VX_SCALE = 4.2
const SWIPE_VY_SCALE = 5.7
const MIN_SWIPE_UP = 22

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v))
}

function swipeToVelocity(dx, dy) {
  const vx = clamp(dx * SWIPE_VX_SCALE, -MAX_VX, MAX_VX)
  const vy = clamp(dy * SWIPE_VY_SCALE, MIN_VY, MAX_VY)
  return { vx, vy }
}

function drawBasketball(ctx, x, y, r, angle, onFire) {
  ctx.save()
  ctx.translate(x, y)

  if (onFire) {
    const glow = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 1.9)
    glow.addColorStop(0, 'rgba(255, 224, 92, 0.75)')
    glow.addColorStop(0.55, 'rgba(255, 94, 36, 0.45)')
    glow.addColorStop(1, 'rgba(255, 60, 20, 0)')
    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.arc(0, 0, r * 1.9, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.rotate(angle)
  const grad = ctx.createRadialGradient(-r * 0.32, -r * 0.35, r * 0.15, 0, 0, r)
  if (onFire) {
    grad.addColorStop(0, '#fff394')
    grad.addColorStop(0.45, '#ff8924')
    grad.addColorStop(1, '#c72c0e')
  } else {
    grad.addColorStop(0, '#ffb44c')
    grad.addColorStop(0.55, '#f26a21')
    grad.addColorStop(1, '#ad370f')
  }
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = '#201d35'
  ctx.lineWidth = 2.4
  ctx.stroke()

  // Classic basketball seams
  ctx.beginPath()
  ctx.moveTo(-r, 0)
  ctx.lineTo(r, 0)
  ctx.moveTo(0, -r)
  ctx.lineTo(0, r)
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(-r * 0.78, 0, r * 0.76, -0.82, 0.82)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(r * 0.78, 0, r * 0.76, Math.PI - 0.82, Math.PI + 0.82)
  ctx.stroke()

  // Gloss highlight
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'
  ctx.lineWidth = 2.6
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(0, 0, r * 0.72, -2.5, -1.75)
  ctx.stroke()

  ctx.restore()
}

function drawCourt(ctx, state, fx, drag) {
  ctx.clearRect(0, 0, COURT_W, COURT_H)

  // Arena wall gradient
  const wallGrad = ctx.createLinearGradient(0, 0, 0, 390)
  wallGrad.addColorStop(0, '#18132e')
  wallGrad.addColorStop(0.65, '#2b204d')
  wallGrad.addColorStop(1, '#432b5e')
  ctx.fillStyle = wallGrad
  ctx.fillRect(0, 0, COURT_W, 390)

  // Subtle arena spotlights
  const spot = ctx.createRadialGradient(state.hoop.x, state.hoop.y - 30, 10, state.hoop.x, state.hoop.y, 175)
  spot.addColorStop(0, state.onFire ? 'rgba(255, 160, 56, 0.24)' : 'rgba(255, 224, 128, 0.14)')
  spot.addColorStop(1, 'rgba(255, 224, 128, 0)')
  ctx.fillStyle = spot
  ctx.fillRect(0, 0, COURT_W, 390)

  // Hardwood floor
  const floorGrad = ctx.createLinearGradient(0, 380, 0, COURT_H)
  floorGrad.addColorStop(0, '#c67d3b')
  floorGrad.addColorStop(1, '#e8a862')
  ctx.fillStyle = floorGrad
  ctx.fillRect(0, 380, COURT_W, COURT_H - 380)

  // Plank lines
  ctx.strokeStyle = 'rgba(115, 62, 20, 0.22)'
  ctx.lineWidth = 1.5
  for (let y = 402; y < COURT_H; y += 26) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(COURT_W, y)
    ctx.stroke()
  }

  // Court paint & 3-point arc
  ctx.strokeStyle = 'rgba(255, 248, 228, 0.55)'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(0, 380)
  ctx.lineTo(COURT_W, 380)
  ctx.stroke()

  ctx.fillStyle = 'rgba(116, 68, 235, 0.26)'
  ctx.beginPath()
  ctx.moveTo(125, 380)
  ctx.lineTo(275, 380)
  ctx.lineTo(310, 500)
  ctx.lineTo(90, 500)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  ctx.beginPath()
  ctx.ellipse(COURT_W / 2, 500, 110, 34, 0, 0, Math.PI * 2)
  ctx.stroke()

  // Vạch 3 điểm: chỉ vẽ khi luật có tính
  if (state.scoring === 'that') {
    ctx.save()
    ctx.strokeStyle = state.zone === 3 && !state.freeThrows ? '#ffda50' : '#fff8e4'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.ellipse(ARC.x, ARC.y, ARC.rx, ARC.ry, 0, 0, Math.PI)
    ctx.stroke()
    ctx.restore()
  }

  // Hoop support pole
  const { hoop, ball } = state
  ctx.fillStyle = '#332b54'
  ctx.fillRect(hoop.x - 9, 0, 18, hoop.y - BB_TOP_OFFSET + 6)

  // Glass backboard
  const bbX = hoop.x - BB_HALF_W
  const bbY = hoop.y - BB_TOP_OFFSET
  const bbW = BB_HALF_W * 2
  const bbH = BB_TOP_OFFSET - BB_BOT_OFFSET + 20

  ctx.save()
  ctx.fillStyle = hoop.boardFlash > 0
    ? `rgba(255, 230, 140, ${0.22 + hoop.boardFlash * 0.35})`
    : 'rgba(216, 242, 255, 0.16)'
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.roundRect(bbX, bbY, bbW, bbH, 10)
  ctx.fill()
  ctx.stroke()

  // Glass diagonal reflection
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(bbX + 12, bbY + 18)
  ctx.lineTo(bbX + 36, bbY + 6)
  ctx.moveTo(bbX + 12, bbY + 34)
  ctx.lineTo(bbX + 58, bbY + 6)
  ctx.stroke()

  // Shooter's inner square
  ctx.strokeStyle = hoop.boardFlash > 0 ? '#ffda50' : '#ff5a36'
  ctx.lineWidth = 3.2
  ctx.strokeRect(hoop.x - 28, hoop.y - 44, 56, 40)
  ctx.restore()

  // Back half of rim
  ctx.strokeStyle = '#c93a1d'
  ctx.lineWidth = 7
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(hoop.x - RIM_HALF, hoop.y)
  ctx.lineTo(hoop.x + RIM_HALF, hoop.y)
  ctx.stroke()

  // Ball shadow on floor
  const heightRatio = clamp((COURT_H - ball.y) / COURT_H, 0.15, 1)
  ctx.fillStyle = `rgba(32, 29, 53, ${0.32 * (1 - heightRatio * 0.55)})`
  ctx.beginPath()
  ctx.ellipse(ball.x, Math.max(542, ball.state === 'ready' ? ball.y + BALL_R + 3 : 0), BALL_R * (1.1 - heightRatio * 0.4), 6.5, 0, 0, Math.PI * 2)
  ctx.fill()

  // Dotted aim guide while dragging upward
  if (drag && drag.active && ball.state === 'ready' && drag.dy < -MIN_SWIPE_UP) {
    const { vx, vy } = swipeToVelocity(drag.dx, drag.dy)
    const pts = predictArc(ball.x, ball.y, vx, vy, 13, 0.042)
    pts.forEach((pt, idx) => {
      const alpha = Math.max(0.15, 0.9 - idx * 0.06)
      const rad = Math.max(2.6, 5.5 - idx * 0.25)
      ctx.fillStyle = state.onFire
        ? `rgba(255, 198, 64, ${alpha})`
        : `rgba(255, 253, 246, ${alpha})`
      ctx.beginPath()
      ctx.arc(pt.x, pt.y, rad, 0, Math.PI * 2)
      ctx.fill()
    })
  }

  // Fire/smoke trail particles
  for (const p of fx.particles) {
    ctx.save()
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife)
    ctx.fillStyle = p.color
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.r * (0.4 + 0.6 * (p.life / p.maxLife)), 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  // Depth ordering: if ball is falling through or behind front rim, draw ball BEFORE net & front rim
  const drawBallBehindRim = ball.state === 'flying' && (ball.scored || ball.canCollide)
  if (drawBallBehindRim) {
    drawBasketball(ctx, ball.x, ball.y, BALL_R, ball.angle, state.onFire)
  }

  // Animated net with ripple
  const ripple = hoop.netRipple
  const netTopY = hoop.y + 3
  const netBotY = hoop.y + 52 + Math.sin(ripple * Math.PI * 3) * ripple * 6
  const topHalf = RIM_HALF - 3
  const botHalf = RIM_HALF * 0.62 + Math.sin(ripple * Math.PI * 4) * ripple * 9
  const sway = Math.sin(ripple * Math.PI * 5) * ripple * 8

  ctx.save()
  ctx.strokeStyle = 'rgba(255, 253, 246, 0.92)'
  ctx.lineWidth = 2.2
  ctx.lineJoin = 'round'
  const cols = 6
  for (let i = 0; i <= cols; i++) {
    const t = i / cols
    const tx = hoop.x - topHalf + t * topHalf * 2
    const bx = hoop.x - botHalf + t * botHalf * 2 + sway
    ctx.beginPath()
    ctx.moveTo(tx, netTopY)
    ctx.quadraticCurveTo((tx + bx) / 2 + sway * 0.5, (netTopY + netBotY) / 2, bx, netBotY)
    ctx.stroke()
  }
  for (let row = 1; row <= 3; row++) {
    const f = row / 3.4
    const ry = netTopY + (netBotY - netTopY) * f
    const hw = topHalf + (botHalf - topHalf) * f
    const rs = sway * f
    ctx.beginPath()
    ctx.moveTo(hoop.x - hw + rs, ry)
    ctx.lineTo(hoop.x + hw + rs, ry)
    ctx.stroke()
  }
  ctx.restore()

  // Front rim bar & rim caps
  ctx.strokeStyle = '#ff572e'
  ctx.lineWidth = 7.5
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(hoop.x - RIM_HALF, hoop.y)
  ctx.lineTo(hoop.x + RIM_HALF, hoop.y)
  ctx.stroke()

  ctx.fillStyle = '#ff8c42'
  ctx.strokeStyle = '#201d35'
  ctx.lineWidth = 2
  for (const rx of [hoop.x - RIM_HALF, hoop.x + RIM_HALF]) {
    ctx.beginPath()
    ctx.arc(rx, hoop.y, RIM_R, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }

  // Draw ball in front if ready or rising toward the hoop
  if (!drawBallBehindRim) {
    drawBasketball(ctx, ball.x, ball.y, BALL_R, ball.angle, state.onFire)
  }

  // Floating popups ("SWISH! +4", etc.)
  for (const pop of fx.popups) {
    const alpha = clamp(pop.life / 0.35, 0, 1)
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.font = `900 ${pop.size}px system-ui, -apple-system, sans-serif`
    ctx.textAlign = 'center'
    ctx.lineWidth = 5
    ctx.strokeStyle = '#201d35'
    ctx.strokeText(pop.text, pop.x, pop.y)
    ctx.fillStyle = pop.color
    ctx.fillText(pop.text, pop.x, pop.y)
    ctx.restore()
  }
}

export default function Basketball({ player }) {
  const [mode, setMode] = useState(() => (MODES.some(m => m.id === read('basketball:mode')) ? read('basketball:mode') : 'arcade'))
  const [difficulty, setDifficulty] = useState(() => (DIFFICULTIES.some(d => d.id === read('basketball:level')) ? read('basketball:level') : 'vua'))
  const [scoring, setScoring] = useState(() => (read('basketball:scoring') === 'vui' ? 'vui' : 'that'))
  const [phase, setPhase] = useState('menu') // 'menu' | 'play' | 'pause' | 'end'
  const [dragging, setDragging] = useState(false)
  const [newRecord, setNewRecord] = useState(false)
  const [hud, setHud] = useState(() => {
    const g = freshGame({ mode: 'arcade' })
    return {
      score: 0,
      streak: 0,
      bestStreak: 0,
      onFire: false,
      lives: g.lives,
      timeLeft: g.timeLeft,
      botScore: 0,
      swishes: 0,
      made: 0,
      shots: 0,
      winner: null,
    }
  })

  const canvasRef = useRef(null)
  const stateRef = useRef(freshGame({ mode: 'arcade' }))
  const fxRef = useRef({ particles: [], popups: [] })
  const dragRef = useRef({ active: false, pointerId: null, startX: 0, startY: 0, dx: 0, dy: 0 })
  const phaseRef = useRef(phase)
  phaseRef.current = phase

  const sound = useSounds('basketball')
  const soundRef = useRef(sound)
  soundRef.current = sound

  const scoreKey = useCallback(
    // Kiểu vui giữ khóa cũ, luật thật có kỷ lục riêng.
    (m = mode, d = difficulty) =>
      JSON.stringify(['basketball-v1', player?.type || 'guest', player?.name || 'guest', m, m === 'duel' ? d : '', ...(scoring === 'that' ? ['that'] : [])]),
    [player, mode, difficulty, scoring]
  )
  const getBest = useCallback((m = mode, d = difficulty) => Number(read(scoreKey(m, d))) || 0, [scoreKey, mode, difficulty])

  const syncHud = useCallback(g => {
    setHud({
      score: g.score,
      streak: g.streak,
      bestStreak: g.bestStreak,
      onFire: g.onFire,
      lives: g.lives,
      timeLeft: Math.ceil(g.timeLeft),
      botScore: g.bot ? g.bot.score : 0,
      swishes: g.swishes,
      swishStreak: g.swishStreak,
      bestSwishStreak: g.bestSwishStreak,
      zone: g.zone,
      freeThrows: g.freeThrows,
      threes: g.threes,
      ftMade: g.ftMade,
      made: g.made,
      shots: g.shots,
      winner: g.winner,
    })
  }, [])

  const startNewGame = useCallback(
    (nextMode = mode, nextDiff = difficulty) => {
      soundRef.current.prepare()
      save('basketball:mode', nextMode)
      save('basketball:level', nextDiff)
      save('basketball:scoring', scoring)
      const g = freshGame({ mode: nextMode, difficulty: nextDiff, scoring })
      stateRef.current = g
      fxRef.current = { particles: [], popups: [] }
      dragRef.current = { active: false, pointerId: null, startX: 0, startY: 0, dx: 0, dy: 0 }
      setDragging(false)
      setNewRecord(false)
      syncHud(g)
      setPhase('play')
      window.scrollTo(0, 0)
    },
    [mode, difficulty, scoring, syncHud]
  )

  const stepTo = useCallback(
    zone => {
      if (phaseRef.current !== 'play' || dragRef.current.active) return
      stateRef.current = setZone(stateRef.current, zone)
      syncHud(stateRef.current)
    },
    [syncHud]
  )

  const handleLeave = useCallback(async () => {
    const g = stateRef.current
    const inProgress = phaseRef.current !== 'end' && !g.over && (g.shots > 0 || g.elapsed > 1)
    if (inProgress && !(await askUser('Bỏ ván bóng rổ đang chơi để đổi chế độ?'))) return
    soundRef.current.stop()
    setPhase('menu')
    window.scrollTo(0, 0)
  }, [])

  const handleRestart = useCallback(async () => {
    const g = stateRef.current
    const inProgress = phaseRef.current !== 'end' && !g.over && g.shots > 0
    if (inProgress && !(await askUser('Chơi lại từ đầu?'))) return
    startNewGame(mode, difficulty)
  }, [mode, difficulty, startNewGame])

  // Pause automatically on tab hide, dialog open, or P/Escape key
  useEffect(() => {
    if (phase !== 'play' && phase !== 'pause') return
    const onVis = () => {
      if (document.hidden && phaseRef.current === 'play') setPhase('pause')
    }
    const onKey = e => {
      if (document.querySelector('dialog[open]')) return
      if ((e.code === 'KeyP' || e.key === 'Escape') && !e.repeat) {
        e.preventDefault()
        setPhase(p => (p === 'play' ? 'pause' : p === 'pause' ? 'play' : p))
      }
      if (e.key === '2' || e.key === '3') stepTo(Number(e.key))
    }
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('keydown', onKey)
    }
  }, [phase, stepTo])

  // Main 60fps canvas animation loop
  useEffect(() => {
    if (phase === 'menu') return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(COURT_W * dpr)
      canvas.height = Math.round(COURT_H * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    let raf = 0
    let last = performance.now()
    let hudTick = 0

    const pushPopup = (text, x, y, color = '#ffda50', size = 24) => {
      fxRef.current.popups.push({ text, x: clamp(x, 76, COURT_W - 76), y, color, size, life: 1.05 })
    }

    const burstParticles = (x, y, count, palette) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2
        const sp = 55 + Math.random() * 140
        fxRef.current.particles.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 40,
          r: 3 + Math.random() * 4.5,
          life: 0.4 + Math.random() * 0.35,
          maxLife: 0.75,
          color: palette[i % palette.length],
        })
      }
    }

    const frame = now => {
      raf = requestAnimationFrame(frame)
      const rawDt = Math.min((now - last) / 1000, 0.05)
      last = now

      const modalOpen = Boolean(document.querySelector('dialog[open]'))
      const running = phaseRef.current === 'play' && !document.hidden && !modalOpen

      if (running) {
        const next = stepGame(stateRef.current, rawDt)
        stateRef.current = next

        // Fire trail particles when streak >= 3 and ball is flying
        if (next.scoring !== 'that' && next.onFire && next.ball.state === 'flying') {
          fxRef.current.particles.push({
            x: next.ball.x + (Math.random() - 0.5) * 16,
            y: next.ball.y + (Math.random() - 0.5) * 16,
            vx: (Math.random() - 0.5) * 35,
            vy: -30 - Math.random() * 45,
            r: 5 + Math.random() * 5,
            life: 0.28 + Math.random() * 0.16,
            maxLife: 0.44,
            color: Math.random() > 0.45 ? '#ff7b24' : '#ffe45e',
          })
        }

        // Process game events
        let hudDirty = false
        for (const ev of next.events) {
          if (ev.type === 'swish') {
            soundRef.current.play('match')
            const name = next.scoring !== 'that' && ev.swishMultiplier > 1 ? `SWISH ×${ev.swishMultiplier}!` : 'SWISH!'
            const tag = `${name} +${ev.points}${next.scoring !== 'that' && ev.onFire ? ' 🔥' : ''}`
            pushPopup(tag, ev.x, ev.y - 28, '#ffe054', 26)
            burstParticles(ev.x, ev.y + 8, 16, ['#ffe054', '#ff7b24', '#ffffff'])
            hudDirty = true
          } else if (ev.type === 'score') {
            soundRef.current.play('match')
            const label = ev.bank ? `ĐẬP BẢNG! +${ev.points}` : `+${ev.points}`
            pushPopup(label, ev.x, ev.y - 24, '#7bf2a6', 23)
            burstParticles(ev.x, ev.y + 8, 10, ['#7bf2a6', '#ffffff', '#ffda50'])
            hudDirty = true
          } else if (ev.type === 'rim' || ev.type === 'backboard') {
            soundRef.current.play('flip')
          } else if (ev.type === 'miss') {
            soundRef.current.play('miss')
            pushPopup('TRƯỢT!', COURT_W / 2, COURT_H - 130, '#ff8aa8', 22)
            hudDirty = true
          } else if (ev.type === 'foul') {
            soundRef.current.play('flip')
            pushPopup(`BỊ PHẠM LỖI! Ném phạt ${ev.throws} quả`, COURT_W / 2, 330, '#9be7ff', 19)
            hudDirty = true
          } else if (ev.type === 'bot-score') {
            pushPopup(`🤖 +${ev.points}`, COURT_W - 68, 72, '#c9baff', 17)
            hudDirty = true
          } else if (ev.type === 'game-over') {
            hudDirty = true
            const prevBest = getBest(next.mode, next.difficulty)
            if (next.score > prevBest) {
              save(scoreKey(next.mode, next.difficulty), String(next.score))
              setNewRecord(true)
            }
            const res =
              next.mode === 'duel'
                ? next.winner === 'player'
                  ? 1
                  : next.winner === 'draw'
                    ? 0
                    : -1
                : next.mode === 'streak'
                  ? next.made >= 5
                    ? 1
                    : -1
                  : next.score >= (next.scoring === 'that' ? 14 : 20)
                    ? 1
                    : -1
            finishGame('basketball', res)
            soundRef.current.play(res >= 0 ? 'win' : 'miss')
            setPhase('end')
          }
        }

        // Update particles & popups
        fxRef.current.particles = fxRef.current.particles.filter(p => {
          p.life -= rawDt
          p.x += p.vx * rawDt
          p.y += p.vy * rawDt
          p.vy += 180 * rawDt
          return p.life > 0
        })
        fxRef.current.popups = fxRef.current.popups.filter(p => {
          p.life -= rawDt
          p.y -= 42 * rawDt
          return p.life > 0
        })

        hudTick += rawDt
        if (hudDirty || hudTick >= 0.12) {
          hudTick = 0
          syncHud(next)
        }
      }

      drawCourt(ctx, stateRef.current, fxRef.current, dragRef.current)
    }

    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [phase, getBest, scoreKey, syncHud])

  // Pointer swipe/drag to shoot
  const toCourtCoords = e => {
    const rect = canvasRef.current.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) / rect.width) * COURT_W,
      y: ((e.clientY - rect.top) / rect.height) * COURT_H,
    }
  }

  const onPointerDown = e => {
    if (phase !== 'play') return
    if (stateRef.current.ball.state !== 'ready') return
    soundRef.current.prepare()
    const pt = toCourtCoords(e)
    dragRef.current = { active: true, pointerId: e.pointerId, startX: pt.x, startY: pt.y, dx: 0, dy: 0 }
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setDragging(true)
  }

  const onPointerMove = e => {
    const d = dragRef.current
    if (!d.active || d.pointerId !== e.pointerId) return
    const pt = toCourtCoords(e)
    d.dx = pt.x - d.startX
    d.dy = pt.y - d.startY
  }

  const onPointerUp = e => {
    const d = dragRef.current
    if (!d.active || d.pointerId !== e.pointerId) return
    const pt = toCourtCoords(e)
    const dx = pt.x - d.startX
    const dy = pt.y - d.startY
    dragRef.current = { active: false, pointerId: null, startX: 0, startY: 0, dx: 0, dy: 0 }
    setDragging(false)

    if (phase === 'play' && stateRef.current.ball.state === 'ready' && dy < -MIN_SWIPE_UP) {
      const { vx, vy } = swipeToVelocity(dx, dy)
      stateRef.current = shootBall(stateRef.current, vx, vy, Math.random)
      soundRef.current.play('flip')
      syncHud(stateRef.current)
    }
  }

  const modeMeta = MODES.find(m => m.id === mode) || MODES[0]
  const diffMeta = DIFFICULTIES.find(d => d.id === difficulty) || DIFFICULTIES[1]
  const bestScore = getBest(mode, difficulty)

  if (phase === 'menu') {
    return (
      <StartScreen path="bong-ro" start={() => startNewGame(mode, difficulty)}>
        <Choices
          title="Chế độ chơi"
          value={mode}
          onChange={setMode}
          columns={3}
          options={MODES.map(m => [m.id, m.name, m.note])}
        />
        <Choices
          title="Cách tính điểm"
          value={scoring}
          onChange={setScoring}
          columns={2}
          options={SCORINGS.map(s => [s.id, s.name, s.note])}
        />
        {mode === 'duel' && (
          <Choices
            title="Độ khó máy"
            value={difficulty}
            onChange={setDifficulty}
            options={DIFFICULTIES.map(d => [d.id, d.name])}
          />
        )}
        <p className="entry-note">
          🏆 Kỷ lục {mode === 'duel' ? `Đấu máy (${diffMeta.name})` : modeMeta.name}: <b>{bestScore}</b> điểm ·{' '}
          {scoring === 'that' ? (
            <>Trong vạch <b>2 điểm</b>, ngoài vạch <b>3 điểm</b>, bị phạm lỗi thì được ném phạt <b>1 điểm</b> mỗi quả.</>
          ) : (
            <>Vuốt lên để ném, vào sạch không chạm vành được <b>SWISH +2</b>, nhiều cú sạch liên tiếp nhân ×2, ×3!</>
          )}
        </p>
      </StartScreen>
    )
  }

  const modeLabel = mode === 'duel' ? `Đấu máy · ${diffMeta.name}` : modeMeta.name.replace(/^[^\s]+\s/, '')
  const mult = comboMultiplier(hud.streak)
  const real = scoring === 'that'
  const fire = hud.onFire && !real

  return (
    <main className={'bk-game' + (real ? ' bk-real' : '')}>
      <div className="bk-bar">
        <ModeButton onClick={handleLeave}>⚙ Đổi chế độ · {modeLabel}</ModeButton>
        <button type="button" className="bk-btn" onClick={() => setPhase(p => (p === 'play' ? 'pause' : 'play'))} disabled={phase === 'end'}>
          {phase === 'pause' ? '▶ Tiếp tục' : '⏸ Tạm dừng'}
        </button>
        <button type="button" className="bk-btn" onClick={handleRestart}>
          ↻ Chơi lại
        </button>
        <SoundButton sound={sound} />
      </div>

      <section className="bk-hud" aria-label="Bảng điểm">
        <div className="bk-stat">
          <small>{mode === 'duel' ? 'Bạn' : 'Điểm'}</small>
          <b>{hud.score}</b>
        </div>

        <div className={'bk-stat' + (fire ? ' bk-fire' : '')}>
          <small>{fire ? `Rực lửa ×${mult}` : 'Chuỗi'}</small>
          <b>{fire ? `🔥 ${hud.streak}` : hud.streak}</b>
        </div>

        {mode === 'streak' ? (
          <div className={'bk-stat' + (hud.lives <= 1 ? ' bk-warn' : '')}>
            <small>Mạng</small>
            <b aria-label={`Còn ${hud.lives} mạng`}>{'♥'.repeat(hud.lives) + '♡'.repeat(Math.max(0, 3 - hud.lives))}</b>
          </div>
        ) : mode === 'duel' ? (
          <div className={'bk-stat' + (hud.timeLeft <= 10 ? ' bk-warn' : '')}>
            <small>Máy {hud.botScore} · Giờ</small>
            <b>{hud.timeLeft}s</b>
          </div>
        ) : (
          <div className={'bk-stat' + (hud.timeLeft <= 10 ? ' bk-warn' : '')}>
            <small>Thời gian</small>
            <b>{hud.timeLeft}s</b>
          </div>
        )}
      </section>

      <div
        className={'bk-court' + (dragging ? ' bk-dragging' : '')}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          dragRef.current = { active: false, pointerId: null, startX: 0, startY: 0, dx: 0, dy: 0 }
          setDragging(false)
        }}
      >
        <canvas ref={canvasRef} className="bk-canvas" aria-label="Sân bóng rổ ném rổ" />

        {phase === 'pause' && (
          <div className="bk-overlay">
            <div className="bk-card" role="status">
              <small>{modeLabel}</small>
              <h2>Tạm dừng</h2>
              <p className="bk-summary">Vuốt lên từ bóng để ngắm đường cong và ném vào rổ.</p>
              <div className="bk-actions">
                <button type="button" className="primary" onClick={() => setPhase('play')}>
                  ▶ Tiếp tục
                </button>
                <button type="button" onClick={handleRestart}>
                  ↻ Chơi lại
                </button>
                <button type="button" onClick={handleLeave}>
                  ⚙ Đổi chế độ
                </button>
              </div>
            </div>
          </div>
        )}

        {phase === 'end' && (
          <div className="bk-overlay">
            <div className="bk-card" role="status">
              <small>{modeLabel}</small>
              <h2>
                {mode === 'duel'
                  ? hud.winner === 'player'
                    ? '🏆 Bạn thắng!'
                    : hud.winner === 'draw'
                      ? '🤝 Hòa nhau!'
                      : '🤖 Máy thắng!'
                  : mode === 'streak'
                    ? 'Hết mạng!'
                    : 'Hết giờ!'}
              </h2>
              <div className="bk-final-score">
                {mode === 'duel' ? `${hud.score} – ${hud.botScore}` : `${hud.score} điểm`}
              </div>
              {newRecord && <span className="bk-record">✨ Kỷ lục mới!</span>}
              <p className="bk-summary">
                {real
                  ? `Vào rổ ${hud.made} · Ba điểm ${hud.threes || 0} · Ném phạt ${hud.ftMade || 0}`
                  : `Vào rổ ${hud.made}/${hud.shots} · Swish ${hud.swishes} (liền ${hud.bestSwishStreak || 0})`} · Chuỗi cao nhất {hud.bestStreak}
                <br />
                🏆 Kỷ lục: {Math.max(bestScore, hud.score)} điểm
              </p>
              <div className="bk-actions">
                <button type="button" className="primary" onClick={() => startNewGame(mode, difficulty)}>
                  ▶ Chơi lại
                </button>
                <button type="button" onClick={() => setPhase('menu')}>
                  ⚙ Đổi chế độ
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {real && (
        <div className="bk-zones" role="group" aria-label="Chỗ đứng ném">
          {[2, 3].map(z => (
            <button
              key={z}
              type="button"
              className="bk-btn"
              aria-pressed={hud.zone === z}
              disabled={phase !== 'play' || hud.freeThrows > 0}
              onClick={() => stepTo(z)}
            >
              {z === 2 ? 'Trong vạch · 2 điểm' : 'Ngoài vạch · 3 điểm'}
            </button>
          ))}
        </div>
      )}

      <p className="bk-hint">
        {real
          ? hud.freeThrows > 0
            ? `🎯 Ném phạt: còn ${hud.freeThrows} quả, mỗi quả 1 điểm, đồng hồ dừng`
            : 'Vuốt lên để ném · Phím 2 và 3 đổi chỗ đứng'
          : hud.swishStreak > 0
          ? `✨ ${hud.swishStreak} SWISH liền! Cú sạch tiếp theo nhân ×${swishMultiplier(hud.swishStreak + 1)}`
          : hud.onFire
          ? `🔥 Bóng đang rực lửa (×${mult} điểm)! Giữ chuỗi nhé!`
          : `Vuốt lên để ném bóng · Combo ≥ ${FIRE_STREAK} kích hoạt Bóng Lửa!`}
      </p>
    </main>
  )
}
