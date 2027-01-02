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
  BRICK_COLORS,
  DIFFICULTIES,
  LEVELS,
  PADDLE_Y,
  POWERUPS,
  freshGame,
  launchBall,
  nextLevel,
  stepGame
} from './rules.mjs'
import './breakout.css'

const MODES = [
  ['stages', '🏆 15 Màn', 'Vượt 15 màn xếp gạch thủ công'],
  ['endless', '♾️ Vô tận', 'Lặp màn tăng tốc ghi kỷ lục']
]

const DIFF_LIST = [
  ['de', 'Dễ', 'Thanh rộng · Chậm'],
  ['vua', 'Vừa', 'Tốc độ chuẩn'],
  ['kho', 'Khó', 'Nhanh · Thanh ngắn'],
  ['master', 'Cao thủ', 'Hai mạng · Bóng siêu tốc']
]

const KEY_PADDLE_SPEED = 460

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

export default function Breakout({ player }) {
  const sound = useSounds('breakout')
  const soundRef = useRef(sound)
  soundRef.current = sound

  const pType = player?.type || 'guest'
  const pName = player?.name || 'guest'
  const storagePrefix = `breakout:v1:${pType}:${pName}`
  const bestKey = (m, d) => `${storagePrefix}:best:${m}:${d}`
  const clearedKey = `${storagePrefix}:cleared`

  const [playing, setPlaying] = useState(false)
  const [mode, setMode] = useState(() => {
    const saved = read('breakout-mode')
    return saved === 'endless' ? 'endless' : 'stages'
  })
  const [difficulty, setDifficulty] = useState(() => {
    const saved = read('breakout-diff')
    return DIFFICULTIES[saved] ? saved : 'vua'
  })
  const [cleared, setCleared] = useState(() => readJson(clearedKey, []))
  const [stage, setStage] = useState(() => {
    const list = readJson(clearedKey, [])
    const firstOpen = LEVELS.find(l => !list.includes(l.id))
    return firstOpen ? firstOpen.id : 1
  })
  const [paused, setPaused] = useState(false)
  const [bestScore, setBestScore] = useState(() => Number(read(bestKey('stages', 'vua'))) || 0)

  const [hud, setHud] = useState(() => ({
    score: 0,
    lives: 3,
    level: 1,
    levelName: LEVELS[0].name,
    status: 'playing',
    ballsCount: 1,
    hasStuckBall: true,
    timers: { wide: 0, fire: 0, laser: 0 }
  }))

  const canvasRef = useRef(null)
  const stateRef = useRef(freshGame({ mode: 'stages', difficulty: 'vua', level: 1 }))
  const pausedRef = useRef(false)
  pausedRef.current = paused

  const fxRef = useRef({
    targetX: BOARD_W / 2,
    usingPointer: false,
    pointerId: null,
    keys: { left: false, right: false },
    particles: [],
    floats: [],
    shake: 0,
    reportedEnd: false,
    hudTimer: 0
  })

  function syncHudFromState(st) {
    setHud({
      score: st.score,
      lives: st.lives,
      level: st.level,
      levelName: st.levelName,
      status: st.status,
      ballsCount: st.balls.length,
      hasStuckBall: st.balls.some(b => b.stuck),
      timers: {
        wide: Math.ceil(st.timers.wide * 10) / 10,
        fire: Math.ceil(st.timers.fire * 10) / 10,
        laser: Math.ceil(st.timers.laser * 10) / 10
      }
    })
  }

  function startMatch(nextMode = mode, nextDiff = difficulty, nextLv = mode === 'stages' ? stage : 1) {
    const g = freshGame({ mode: nextMode, difficulty: nextDiff, level: nextLv })
    stateRef.current = g
    setPaused(false)
    setBestScore(Number(read(bestKey(nextMode, nextDiff))) || 0)
    const fx = fxRef.current
    fx.targetX = g.paddle.x
    fx.usingPointer = false
    fx.pointerId = null
    fx.particles = []
    fx.floats = []
    fx.shake = 0
    fx.reportedEnd = false
    fx.hudTimer = 0
    syncHudFromState(g)
  }

  function enterGame() {
    save('breakout-mode', mode)
    save('breakout-diff', difficulty)
    startMatch(mode, difficulty, mode === 'stages' ? stage : 1)
    setPlaying(true)
  }

  // Ở Vô tận, qua một đợt vẫn là đang chơi dở.
  function inProgress() {
    const g = stateRef.current
    if (g.status === 'cleared') return g.mode === 'endless'
    return g.status === 'playing' && (g.bricksBroken > 0 || !g.balls.every(b => b.stuck))
  }

  async function restartMatch() {
    if (inProgress() && !await askUser('Bỏ ván đang chơi để chơi lại?')) return
    startMatch(mode, difficulty, mode === 'stages' ? stateRef.current.level : 1)
  }

  async function leaveGame() {
    if (inProgress() && !await askUser('Bỏ ván đang chơi để đổi chế độ?')) return
    setPlaying(false)
    window.scrollTo(0, 0)
  }

  function handleLaunch() {
    if (isDialogOpen() || pausedRef.current) return
    const cur = stateRef.current
    if (cur.status !== 'playing') return
    if (!cur.balls.some(b => b.stuck)) return
    const next = launchBall(cur, -Math.PI / 2 + (Math.random() - 0.5) * 0.44)
    stateRef.current = next
    syncHudFromState(next)
    soundRef.current.play('flip')
  }

  function handleAdvanceLevel() {
    const cur = stateRef.current
    if (cur.status !== 'cleared') return
    const next = nextLevel(cur)
    stateRef.current = next
    const fx = fxRef.current
    fx.targetX = next.paddle.x
    fx.particles = []
    fx.floats = []
    fx.reportedEnd = false
    if (next.mode === 'stages' && next.level <= LEVELS.length) {
      setStage(next.level)
    }
    syncHudFromState(next)
    soundRef.current.play('flip')
  }

  function spawnBrickParticles(x, y, code, count = 10) {
    const pal = BRICK_COLORS[code] || BRICK_COLORS.C
    const colors = [pal.fill, pal.glow, '#ffffff']
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5
      const spd = 65 + Math.random() * 175
      fxRef.current.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        size: 3 + Math.random() * 4.5,
        color: colors[i % colors.length],
        life: 0.4 + Math.random() * 0.25,
        maxLife: 0.65
      })
    }
  }

  function markCleared(level) {
    const old = readJson(clearedKey, [])
    if (old.includes(level)) return
    const updated = [...old, level].sort((a, b) => a - b)
    save(clearedKey, JSON.stringify(updated))
    setCleared(updated)
  }

  function processEvents(nextState) {
    const fx = fxRef.current
    let forceHud = false

    for (const ev of nextState.events || []) {
      if (ev.type === 'brickBreak') {
        spawnBrickParticles(ev.x, ev.y, ev.code, ev.brickType === 'gold' ? 14 : 9)
        soundRef.current.play('match')
        const label = ev.combo >= 4 ? `+${ev.gained} 🔥` : `+${ev.gained}`
        fx.floats.push({
          x: Math.max(40, Math.min(BOARD_W - 40, ev.x)),
          y: ev.y,
          text: label,
          color: ev.combo >= 4 ? '#ffda50' : '#ffffff',
          life: 0.75,
          maxLife: 0.75
        })
        forceHud = true
      } else if (ev.type === 'brickHit') {
        spawnBrickParticles(ev.x, ev.y, ev.code, 4)
        soundRef.current.play('flip')
      } else if (ev.type === 'steelHit') {
        spawnBrickParticles(ev.x, ev.y, 'X', 4)
        soundRef.current.play('flip')
      } else if (ev.type === 'paddleHit') {
        soundRef.current.play('flip')
      } else if (ev.type === 'powerup') {
        const meta = POWERUPS[ev.powerup]
        soundRef.current.play('win')
        fx.floats.push({
          x: Math.max(64, Math.min(BOARD_W - 64, nextState.paddle.x)),
          y: nextState.paddle.y - 26,
          text: `${meta?.icon || '★'} ${meta?.label || ''}`,
          color: meta?.color || '#ffda50',
          life: 1.15,
          maxLife: 1.15
        })
        forceHud = true
      } else if (ev.type === 'lifeLost') {
        soundRef.current.play('miss')
        fx.shake = 0.28
        forceHud = true
      } else if (ev.type === 'levelClear') {
        soundRef.current.play('win')
        if (nextState.mode === 'stages') markCleared(nextState.level)
        forceHud = true
      } else if (ev.type === 'victory') {
        soundRef.current.play('win')
        if (nextState.mode === 'stages') markCleared(nextState.level)
        if (!fx.reportedEnd) {
          fx.reportedEnd = true
          finishGame('breakout', 1)
        }
        forceHud = true
      } else if (ev.type === 'gameover') {
        soundRef.current.play('miss')
        fx.shake = 0.35
        if (!fx.reportedEnd) {
          fx.reportedEnd = true
          const winFlag = nextState.mode === 'endless' && nextState.score >= 1500 ? 0 : -1
          finishGame('breakout', winFlag)
        }
        forceHud = true
      }
    }

    // Persist high score
    const k = bestKey(nextState.mode, nextState.difficulty)
    const prevBest = Number(read(k)) || 0
    if (nextState.score > prevBest) {
      save(k, String(nextState.score))
      setBestScore(nextState.score)
    }

    if (forceHud) syncHudFromState(nextState)
  }

  // Keyboard controls
  useEffect(() => {
    if (!playing) return
    const onKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isDialogOpen()) return
      if (e.target.closest?.('input,select,textarea')) return
      const fx = fxRef.current
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        fx.keys.left = true
        fx.usingPointer = false
        e.preventDefault()
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        fx.keys.right = true
        fx.usingPointer = false
        e.preventDefault()
      } else if ((e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'Enter') && !e.repeat) {
        if (e.target.closest?.('button')) return
        e.preventDefault()
        if (stateRef.current.status === 'cleared') handleAdvanceLevel()
        else handleLaunch()
      } else if (e.code === 'KeyP' && !e.repeat) {
        e.preventDefault()
        setPaused(p => !p)
      }
    }
    const onKeyUp = (e) => {
      const fx = fxRef.current
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') fx.keys.left = false
      if (e.code === 'ArrowRight' || e.code === 'KeyD') fx.keys.right = false
    }
    // Rời tab hay bấm ra ngoài thì tạm dừng, và nhả phím đang giữ.
    const onAway = () => {
      fxRef.current.keys = { left: false, right: false }
      const g = stateRef.current
      if (g.status === 'playing' && !g.balls.every(b => b.stuck)) setPaused(true)
    }
    const onHide = () => { if (document.hidden) onAway() }
    window.addEventListener('blur', onAway)
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('blur', onAway)
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [playing])

  // Main 60fps Canvas loop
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

    function loop(ts) {
      rafId = requestAnimationFrame(loop)
      const dt = Math.min(0.035, Math.max(0, (ts - lastTs) / 1000))
      lastTs = ts

      const autoPaused = isDialogOpen() || document.hidden || pausedRef.current
      const fx = fxRef.current

      if (!autoPaused) {
        let cur = stateRef.current
        if (cur.status === 'playing') {
          if (!fx.usingPointer) {
            const dir = (fx.keys.right ? 1 : 0) - (fx.keys.left ? 1 : 0)
            if (dir !== 0) {
              fx.targetX = Math.max(
                cur.paddle.w / 2 + 4,
                Math.min(BOARD_W - cur.paddle.w / 2 - 4, cur.paddle.x + dir * KEY_PADDLE_SPEED * dt)
              )
            } else {
              fx.targetX = cur.paddle.x
            }
          }

          const next = stepGame(cur, dt, fx.targetX)
          stateRef.current = next
          if (next.events.length > 0) processEvents(next)

          // Periodically refresh HUD timers (~10Hz) when timers are ticking
          fx.hudTimer += dt
          if (fx.hudTimer >= 0.1) {
            fx.hudTimer = 0
            if (next.timers.wide > 0 || next.timers.fire > 0 || next.timers.laser > 0) {
              syncHudFromState(next)
            }
          }
        }

        // Update particles
        for (let i = fx.particles.length - 1; i >= 0; i--) {
          const p = fx.particles[i]
          p.x += p.vx * dt
          p.y += p.vy * dt
          p.vy += 380 * dt
          p.life -= dt
          if (p.life <= 0) fx.particles.splice(i, 1)
        }

        // Update floating text
        for (let i = fx.floats.length - 1; i >= 0; i--) {
          const fl = fx.floats[i]
          fl.y -= 44 * dt
          fl.life -= dt
          if (fl.life <= 0) fx.floats.splice(i, 1)
        }

        // Decay screen shake
        if (fx.shake > 0) fx.shake = Math.max(0, fx.shake - dt)
      }

      renderCanvas(ctx, stateRef.current, fx, ts / 1000)
    }

    rafId = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
    }
  }, [playing])

  function renderCanvas(ctx, st, fx, time) {
    ctx.save()

    // Subtle screen shake
    if (fx.shake > 0) {
      const mag = fx.shake * 14
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag)
    }

    // Deep neon arcade backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, BOARD_H)
    const chapter=Math.floor((st.level-1)/5)%3
    bg.addColorStop(0, ['#0d0f26','#031b28','#210e26'][chapter])
    bg.addColorStop(0.65, ['#17153d','#082f43','#421b35'][chapter])
    bg.addColorStop(1, ['#221a52','#064d56','#662839'][chapter])
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, BOARD_W, BOARD_H)

    // Silhouette behind the playfield, with a distinct skyline for each chapter.
    ctx.fillStyle='rgba(4,8,28,.32)'
    ctx.beginPath()
    ctx.moveTo(0,BOARD_H)
    for(let x=0;x<=BOARD_W;x+=20){
      const y=BOARD_H-72-36*Math.cos(x*.043+chapter)-20*Math.sin(x*.12)
      ctx.lineTo(x,y)
      if(chapter===2)ctx.lineTo(x+20,y)
    }
    ctx.lineTo(BOARD_W,BOARD_H)
    ctx.fill()
    // Subtle arcade grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)'
    ctx.lineWidth = 1
    for (let x = 40; x < BOARD_W; x += 40) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, BOARD_H)
      ctx.stroke()
    }
    for (let y = 40; y < BOARD_H; y += 40) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(BOARD_W, y)
      ctx.stroke()
    }

    // Bricks
    for (const br of st.bricks) {
      const pal = BRICK_COLORS[br.code] || BRICK_COLORS.C
      ctx.save()
      const face=ctx.createLinearGradient(0,br.y,0,br.y+br.h)
      face.addColorStop(0,pal.glow)
      face.addColorStop(.48,pal.fill)
      face.addColorStop(1,pal.border)
      ctx.fillStyle = face
      ctx.strokeStyle = pal.border
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.roundRect(br.x, br.y, br.w, br.h, 4)
      ctx.fill()
      ctx.stroke()

      // Top glossy highlight
      ctx.fillStyle = pal.glow
      ctx.globalAlpha = br.type === 'steel' ? 0.35 : 0.65
      ctx.beginPath()
      ctx.roundRect(br.x + 2.5, br.y + 2, br.w - 5, 4.5, 2)
      ctx.fill()
      ctx.globalAlpha = 1

      // Steel rivets
      if (br.type === 'steel') {
        ctx.fillStyle = '#cbd5e1'
        ctx.beginPath()
        ctx.arc(br.x + 5, br.y + br.h / 2, 1.8, 0, Math.PI * 2)
        ctx.arc(br.x + br.w - 5, br.y + br.h / 2, 1.8, 0, Math.PI * 2)
        ctx.fill()
      }

      // Cracks on damaged armored bricks
      if (br.breakable && br.hp < br.maxHp) {
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.78)'
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.moveTo(br.x + br.w * 0.35, br.y + 2)
        ctx.lineTo(br.x + br.w * 0.5, br.y + br.h * 0.55)
        ctx.lineTo(br.x + br.w * 0.68, br.y + br.h - 2)
        if (br.maxHp === 3 && br.hp === 1) {
          ctx.moveTo(br.x + br.w * 0.5, br.y + br.h * 0.55)
          ctx.lineTo(br.x + br.w * 0.22, br.y + br.h - 3)
        }
        ctx.stroke()
      }

      ctx.restore()
    }

    // Lasers
    for (const l of st.lasers) {
      ctx.save()
      ctx.fillStyle = '#ff2e63'
      ctx.shadowColor = '#ff2e63'
      ctx.shadowBlur = 10
      ctx.beginPath()
      ctx.roundRect(l.x - 2, l.y, 4, 14, 2)
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(l.x - 0.8, l.y + 2, 1.6, 10)
      ctx.restore()
    }

    // Falling power-up capsules
    for (const p of st.powerups) {
      const meta = POWERUPS[p.type] || POWERUPS.wide
      ctx.save()
      ctx.shadowColor = meta.color
      ctx.shadowBlur = 10
      ctx.fillStyle = meta.color
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.roundRect(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, p.h / 2)
      ctx.fill()
      ctx.stroke()
      ctx.shadowBlur = 0
      ctx.fillStyle = '#0f172a'
      ctx.font = '800 10px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(meta.short, p.x, p.y + 0.5)
      ctx.restore()
    }

    // Paddle
    const pad = st.paddle
    const pLeft = pad.x - pad.w / 2
    const pTop = pad.y - pad.h / 2
    ctx.save()
    const padGrad = ctx.createLinearGradient(pLeft, pTop, pLeft, pTop + pad.h)
    padGrad.addColorStop(0, '#f8fafc')
    padGrad.addColorStop(0.5, '#94a3b8')
    padGrad.addColorStop(1, '#475569')
    if (st.timers.wide > 0) {
      ctx.shadowColor = '#38bdf8'
      ctx.shadowBlur = 14
    } else if (st.timers.laser > 0) {
      ctx.shadowColor = '#f43f5e'
      ctx.shadowBlur = 14
    }
    ctx.fillStyle = padGrad
    ctx.strokeStyle = '#0f172a'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.roundRect(pLeft, pTop, pad.w, pad.h, pad.h / 2)
    ctx.fill()
    ctx.stroke()
    ctx.shadowBlur = 0

    // Glowing side caps
    const capColor = st.timers.laser > 0 ? '#f43f5e' : st.timers.wide > 0 ? '#38bdf8' : '#7444eb'
    ctx.fillStyle = capColor
    ctx.beginPath()
    ctx.roundRect(pLeft, pTop, 13, pad.h, [pad.h / 2, 2, 2, pad.h / 2])
    ctx.roundRect(pLeft + pad.w - 13, pTop, 13, pad.h, [2, pad.h / 2, pad.h / 2, 2])
    ctx.fill()

    // Specular bar
    ctx.fillStyle = 'rgba(255,255,255,0.68)'
    ctx.beginPath()
    ctx.roundRect(pLeft + 16, pTop + 2.5, Math.max(8, pad.w - 32), 3, 1.5)
    ctx.fill()

    // Laser turrets when active
    if (st.timers.laser > 0) {
      ctx.fillStyle = '#f43f5e'
      ctx.fillRect(pLeft + 5, pTop - 6, 6, 7)
      ctx.fillRect(pLeft + pad.w - 11, pTop - 6, 6, 7)
    }
    ctx.restore()

    // Balls & trails
    const isFire = st.timers.fire > 0
    for (const b of st.balls) {
      // Motion trail
      if (b.trail && b.trail.length > 1) {
        for (let i = 0; i < b.trail.length; i++) {
          const pt = b.trail[i]
          const ratio = (i + 1) / (b.trail.length + 1)
          ctx.save()
          ctx.globalAlpha = ratio * (isFire ? 0.55 : 0.32)
          ctx.fillStyle = isFire ? (i % 2 === 0 ? '#fb923c' : '#fde047') : '#38bdf8'
          ctx.beginPath()
          ctx.arc(pt.x, pt.y, b.r * (0.45 + ratio * 0.5), 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()
        }
      }

      ctx.save()
      if (isFire) {
        ctx.shadowColor = '#fb923c'
        ctx.shadowBlur = 16
        const fg = ctx.createRadialGradient(b.x - 2, b.y - 2, 1, b.x, b.y, b.r + 2)
        fg.addColorStop(0, '#ffffff')
        fg.addColorStop(0.45, '#fde047')
        fg.addColorStop(1, '#f97316')
        ctx.fillStyle = fg
      } else {
        ctx.shadowColor = '#38bdf8'
        ctx.shadowBlur = 10
        const bgBall = ctx.createRadialGradient(b.x - 2.5, b.y - 2.5, 1, b.x, b.y, b.r)
        bgBall.addColorStop(0, '#ffffff')
        bgBall.addColorStop(0.6, '#e0f2fe')
        bgBall.addColorStop(1, '#38bdf8')
        ctx.fillStyle = bgBall
      }
      ctx.beginPath()
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }

    // Prompt when ball is sitting on paddle
    if (st.status === 'playing' && st.balls.some(b => b.stuck)) {
      ctx.save()
      ctx.globalAlpha = 0.65 + 0.3 * Math.sin(time * 5)
      ctx.font = '800 13px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillStyle = '#ffda50'
      ctx.fillText('CHẠM HOẶC NHẤN SPACE ĐỂ PHÓNG BÓNG', BOARD_W / 2, PADDLE_Y - 36)
      ctx.restore()
    }

    // Shatter particles
    for (const p of fx.particles) {
      const a = Math.max(0, p.life / p.maxLife)
      ctx.save()
      ctx.globalAlpha = a
      ctx.fillStyle = p.color
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size * a + 1, p.size * a + 1)
      ctx.restore()
    }

    // Floating score / power-up text
    for (const fl of fx.floats) {
      const a = Math.max(0, Math.min(1, fl.life / fl.maxLife))
      ctx.save()
      ctx.globalAlpha = a
      ctx.font = '800 15px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.lineWidth = 3.5
      ctx.strokeStyle = '#0d0f26'
      ctx.strokeText(fl.text, fl.x, fl.y)
      ctx.fillStyle = fl.color
      ctx.fillText(fl.text, fl.x, fl.y)
      ctx.restore()
    }

    ctx.restore()
  }

  function clientToBoardX(clientX) {
    const rect = canvasRef.current.getBoundingClientRect()
    return ((clientX - rect.left) / rect.width) * BOARD_W
  }

  function onPointerDown(e) {
    if (isDialogOpen() || pausedRef.current) return
    const fx = fxRef.current
    fx.usingPointer = true
    fx.pointerId = e.pointerId
    fx.targetX = clientToBoardX(e.clientX)
    e.currentTarget.setPointerCapture?.(e.pointerId)
    if (stateRef.current.status === 'playing' && stateRef.current.balls.some(b => b.stuck)) {
      handleLaunch()
    }
  }

  function onPointerMove(e) {
    if (isDialogOpen() || pausedRef.current) return
    const fx = fxRef.current
    if (e.pointerType === 'mouse' || fx.pointerId === e.pointerId) {
      fx.usingPointer = true
      fx.targetX = clientToBoardX(e.clientX)
    }
  }

  function onPointerUp(e) {
    if (fxRef.current.pointerId === e.pointerId) {
      fxRef.current.pointerId = null
    }
  }

  if (!playing) {
    return (
      <StartScreen path="pha-gach" start={enterGame}>
        <Choices title="Chế độ chơi" options={MODES} value={mode} onChange={setMode} />
        <Choices title="Độ khó" options={DIFF_LIST} value={difficulty} onChange={setDifficulty} />
        {mode === 'stages' && (
          <div className="entry-choices">
            <h2>Chọn màn ({cleared.length}/{LEVELS.length} đã qua)</h2>
            <div className="brk-stages" role="group" aria-label="Chọn màn phá gạch">
              {LEVELS.map(lv => {
                const done = cleared.includes(lv.id)
                return (
                  <button
                    key={lv.id}
                    type="button"
                    className={`brk-stage-btn${done ? ' brk-stage-cleared' : ''}`}
                    aria-pressed={stage === lv.id}
                    onClick={() => setStage(lv.id)}
                  >
                    <span>{lv.id}</span>
                    <small>{done ? '✓' : lv.name.split(' ')[0]}</small>
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </StartScreen>
    )
  }

  const modeCaption = mode === 'stages'
    ? `Màn ${hud.level}/${LEVELS.length} · ${DIFFICULTIES[difficulty]?.label}`
    : `Vô tận · ${DIFFICULTIES[difficulty]?.label}`

  const activeTimers = [
    hud.timers.wide > 0 && { key: 'wide', ...POWERUPS.wide, time: hud.timers.wide },
    hud.timers.fire > 0 && { key: 'fire', ...POWERUPS.fire, time: hud.timers.fire },
    hud.timers.laser > 0 && { key: 'laser', ...POWERUPS.laser, time: hud.timers.laser }
  ].filter(Boolean)

  return (
    <main className="brk-game">
      <ModeButton onClick={leaveGame}>⚙ Đổi chế độ · {modeCaption}</ModeButton>

      <header className="brk-hud">
        <div className="brk-stat">
          <small>Điểm</small>
          <strong>{hud.score}</strong>
        </div>
        <div className="brk-stat">
          <small>Kỷ lục</small>
          <strong>{Math.max(bestScore, hud.score)}</strong>
        </div>
        <div className="brk-stat">
          <small>Mạng</small>
          <strong className="brk-lives" aria-label={`${hud.lives} mạng`}>
            {'♥'.repeat(Math.max(0, hud.lives)) || '0'}
          </strong>
        </div>
        <div className="brk-tools">
          <button
            type="button"
            className="brk-icon-btn"
            title={paused ? 'Tiếp tục' : 'Tạm dừng'}
            aria-label={paused ? 'Tiếp tục' : 'Tạm dừng'}
            onClick={() => setPaused(p => !p)}
          >
            {paused ? '▶' : '⏸'}
          </button>
          <SoundButton sound={sound} />
        </div>
      </header>

      <div className="brk-powerups" aria-live="polite">
        {activeTimers.length > 0 ? (
          activeTimers.map(pu => (
            <span key={pu.key} className="brk-pu-pill">
              <span className="brk-pu-dot" style={{ background: pu.color }} />
              {pu.icon} {pu.short} {pu.time.toFixed(1)}s
            </span>
          ))
        ) : (
          <span className="brk-stage-info">
            Màn {hud.level}: {hud.levelName}
            {hud.ballsCount > 1 ? ` · ${hud.ballsCount} bóng` : ''}
          </span>
        )}
      </div>

      <div className="brk-stage-wrap">
        <canvas
          ref={canvasRef}
          className="brk-canvas"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        />

        {paused && hud.status === 'playing' && (
          <div className="brk-overlay" role="status" aria-live="polite">
            <div className="brk-card">
              <h2>⏸ Tạm dừng</h2>
              <p>Màn {hud.level}: {hud.levelName}</p>
              <div className="brk-card-actions">
                <button type="button" className="brk-btn-primary" onClick={() => setPaused(false)}>
                  ▶ Tiếp tục chơi
                </button>
                <button
                  type="button"
                  className="brk-btn-secondary"
                  onClick={restartMatch}
                >
                  {mode === 'stages' ? '↻ Chơi lại màn này' : '↻ Chơi lại từ đợt 1'}
                </button>
              </div>
            </div>
          </div>
        )}

        {hud.status === 'cleared' && (
          <div className="brk-overlay" role="status" aria-live="polite">
            <div className="brk-card">
              <h2>🎉 Qua màn {hud.level}!</h2>
              <p>Bạn đã phá sạch màn {hud.levelName}!</p>
              <div className="brk-card-stats">
                <div className="brk-card-stat">
                  <small>Điểm</small>
                  <strong>{hud.score}</strong>
                </div>
                <div className="brk-card-stat">
                  <small>Mạng còn</small>
                  <strong>{hud.lives} ♥</strong>
                </div>
              </div>
              <div className="brk-card-actions">
                <button type="button" className="brk-btn-primary" onClick={handleAdvanceLevel}>
                  ▶ Sang màn {hud.level + 1}
                </button>
                <button
                  type="button"
                  className="brk-btn-secondary"
                  onClick={restartMatch}
                >
                  {mode === 'stages' ? '↻ Chơi lại màn này' : '↻ Chơi lại từ đợt 1'}
                </button>
              </div>
            </div>
          </div>
        )}

        {(hud.status === 'won' || hud.status === 'gameover') && (
          <div className="brk-overlay" role="status" aria-live="polite">
            <div className="brk-card">
              <h2>{hud.status === 'won' ? '🏆 Phá đảo!' : '💥 Hết mạng!'}</h2>
              <p>
                {hud.status === 'won'
                  ? 'Bạn đã chinh phục trọn vẹn cả 15 màn Phá gạch!'
                  : `Bạn dừng chân tại màn ${hud.level}: ${hud.levelName}.`}
              </p>
              <div className="brk-card-stats">
                <div className="brk-card-stat">
                  <small>Điểm</small>
                  <strong>{hud.score}</strong>
                </div>
                <div className="brk-card-stat">
                  <small>Kỷ lục</small>
                  <strong>{Math.max(bestScore, hud.score)}</strong>
                </div>
              </div>
              <div className="brk-card-actions">
                <button
                  type="button"
                  className="brk-btn-primary"
                  onClick={() => startMatch(mode, difficulty, mode === 'stages' && hud.status === 'gameover' ? hud.level : 1)}
                >
                  {mode === 'stages' && hud.status === 'gameover' ? `↻ Chơi lại màn ${hud.level}` : '↻ Chơi ván mới'}
                </button>
                <button type="button" className="brk-btn-secondary" onClick={leaveGame}>
                  ⚙ Đổi chế độ
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="brk-controls">
        {hud.hasStuckBall && hud.status === 'playing' ? (
          <button type="button" className="brk-action-btn brk-primary" onClick={handleLaunch}>
            🚀 Phóng bóng
          </button>
        ) : (
          <button
            type="button"
            className="brk-action-btn"
            onClick={restartMatch}
          >
            ↻ Chơi lại
          </button>
        )}
      </div>

      <p className="brk-hint">Kéo ngón tay / di chuột hoặc phím ← → để đỡ bóng · Space để phóng · P tạm dừng</p>
    </main>
  )
}
