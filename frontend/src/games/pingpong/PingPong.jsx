import React, { useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import { finishGame } from '../../results'
import useSounds from '../memory/useSounds'
import {
  TABLE_W,
  TABLE_H,
  HALF_H,
  STYLES,
  DIFFICULTIES,
  TARGET_SCORES,
  TABLES,
  COURT,
  freshMatch,
  stepMatch,
} from './rules.mjs'
import './pingpong.css'

const PATH = 'bong-ban'

function recordKeys(playerName) {
  const safe = playerName || 'guest'
  return {
    wins: `pingpong:wins:${safe}`,
    streak: `pingpong:streak:${safe}`,
    bestStreak: `pingpong:bestStreak:${safe}`,
  }
}

function readStats(playerName) {
  const k = recordKeys(playerName)
  return {
    wins: Number(read(k.wins)) || 0,
    streak: Number(read(k.streak)) || 0,
    bestStreak: Number(read(k.bestStreak)) || 0,
  }
}

function drawTable(ctx, state, trail, sparks, popups) {
  const isHockey = state.style === 'airhockey'
  const cfg = STYLES[state.style]

  // Background surface
  if (isHockey) {
    const grad = ctx.createLinearGradient(0, 0, 0, TABLE_H)
    grad.addColorStop(0, '#eef6ff')
    grad.addColorStop(0.5, '#f8fbff')
    grad.addColorStop(1, '#eef6ff')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, TABLE_W, TABLE_H)

    // Subtle ice sheen lines
    ctx.strokeStyle = 'rgba(147, 197, 253, 0.35)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(0, HALF_H)
    ctx.lineTo(TABLE_W, HALF_H)
    ctx.stroke()

    // Center faceoff circle
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.35)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(TABLE_W / 2, HALF_H, 54, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = 'rgba(37, 99, 235, 0.25)'
    ctx.beginPath()
    ctx.arc(TABLE_W / 2, HALF_H, 8, 0, Math.PI * 2)
    ctx.fill()

    // Goal creases
    const goalLeft = (TABLE_W - cfg.goalWidth) / 2
    const goalRight = (TABLE_W + cfg.goalWidth) / 2
    ctx.strokeStyle = 'rgba(225, 29, 72, 0.38)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(TABLE_W / 2, TABLE_H, cfg.goalWidth / 2, Math.PI, 0)
    ctx.stroke()
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.38)'
    ctx.beginPath()
    ctx.arc(TABLE_W / 2, 0, cfg.goalWidth / 2, 0, Math.PI)
    ctx.stroke()

    // Rink rails (walls around goal slots)
    ctx.fillStyle = '#1e293b'
    ctx.fillRect(0, 0, goalLeft, 8)
    ctx.fillRect(goalRight, 0, TABLE_W - goalRight, 8)
    ctx.fillRect(0, TABLE_H - 8, goalLeft, 8)
    ctx.fillRect(goalRight, TABLE_H - 8, TABLE_W - goalRight, 8)
    ctx.fillRect(0, 0, 6, TABLE_H)
    ctx.fillRect(TABLE_W - 6, 0, 6, TABLE_H)

    // Goal slot glow strips
    ctx.fillStyle = '#2563eb'
    ctx.fillRect(goalLeft, 0, cfg.goalWidth, 6)
    ctx.fillStyle = '#e11d48'
    ctx.fillRect(goalLeft, TABLE_H - 6, cfg.goalWidth, 6)
  } else if (state.table === 'chuan') {
    // Bàn chuẩn đặt giữa sàn đấu
    const w = COURT.right - COURT.left
    const h = COURT.bottom - COURT.top
    ctx.fillStyle = '#7f2f2a'
    ctx.fillRect(0, 0, TABLE_W, TABLE_H)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)'
    ctx.fillRect(COURT.left + 6, COURT.top + 9, w, h)
    const grad = ctx.createLinearGradient(0, COURT.top, 0, COURT.bottom)
    grad.addColorStop(0, '#0f3d85')
    grad.addColorStop(0.5, '#195bc2')
    grad.addColorStop(1, '#0f3d85')
    ctx.fillStyle = grad
    ctx.fillRect(COURT.left, COURT.top, w, h)
    ctx.strokeStyle = 'rgba(255,255,255,0.92)'
    ctx.lineWidth = 4
    ctx.strokeRect(COURT.left + 2, COURT.top + 2, w - 4, h - 4)
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(TABLE_W / 2, COURT.top)
    ctx.lineTo(TABLE_W / 2, COURT.bottom)
    ctx.stroke()
    // Lưới chìa ra hai bên bàn
    ctx.fillStyle = 'rgba(15, 23, 42, 0.5)'
    ctx.fillRect(COURT.left - 12, HALF_H - 5, w + 24, 10)
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(COURT.left - 12, HALF_H)
    ctx.lineTo(COURT.right + 12, HALF_H)
    ctx.stroke()
  } else {
    // Classic arcade blue ping pong table
    const grad = ctx.createLinearGradient(0, 0, 0, TABLE_H)
    grad.addColorStop(0, '#0f3d85')
    grad.addColorStop(0.5, '#195bc2')
    grad.addColorStop(1, '#0f3d85')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, TABLE_W, TABLE_H)

    // White court lines
    ctx.strokeStyle = 'rgba(255,255,255,0.88)'
    ctx.lineWidth = 4
    ctx.strokeRect(8, 8, TABLE_W - 16, TABLE_H - 16)

    // Vertical center line
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(TABLE_W / 2, 8)
    ctx.lineTo(TABLE_W / 2, TABLE_H - 8)
    ctx.stroke()

    // Net across the middle
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)'
    ctx.fillRect(0, HALF_H - 5, TABLE_W, 10)
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(0, HALF_H)
    ctx.lineTo(TABLE_W, HALF_H)
    ctx.stroke()
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.4)'
    ctx.lineWidth = 1
    for (let x = 10; x < TABLE_W; x += 14) {
      ctx.beginPath()
      ctx.moveTo(x, HALF_H - 5)
      ctx.lineTo(x, HALF_H + 5)
      ctx.stroke()
    }
  }

  // Ball / puck motion trail
  for (let i = 0; i < trail.length; i++) {
    const t = trail[i]
    const alpha = ((i + 1) / (trail.length + 1)) * (t.smashed ? 0.6 : 0.36)
    const r = cfg.ballRadius * (0.45 + 0.55 * ((i + 1) / trail.length))
    ctx.beginPath()
    ctx.arc(t.x, t.y, r, 0, Math.PI * 2)
    ctx.fillStyle = t.smashed
      ? `rgba(255, 107, 43, ${alpha})`
      : isHockey
        ? `rgba(15, 23, 42, ${alpha * 0.7})`
        : `rgba(255, 180, 64, ${alpha})`
    ctx.fill()
  }

  // Paddles / strikers
  for (let side = 0; side < 2; side++) {
    const p = state.paddles[side]
    const mainColor = side === 0 ? '#e11d48' : '#2563eb'
    const rimColor = side === 0 ? '#9f1239' : '#1e40af'

    if (isHockey) {
      const sr = cfg.strikerRadius
      // Shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.18)'
      ctx.beginPath()
      ctx.arc(p.x + 2, p.y + 4, sr, 0, Math.PI * 2)
      ctx.fill()

      // Outer striker body
      ctx.fillStyle = p.hitFlash > 0 ? '#facc15' : mainColor
      ctx.strokeStyle = rimColor
      ctx.lineWidth = 3.5
      ctx.beginPath()
      ctx.arc(p.x, p.y, sr, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()

      // Inner handle knob
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.arc(p.x, p.y, sr * 0.44, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = rimColor
      ctx.lineWidth = 2
      ctx.stroke()
    } else {
      const hw = cfg.paddleW / 2
      const hh = cfg.paddleH / 2
      const lunge = p.smashTimer > 0 ? (side === 0 ? -6 : 6) : 0
      const py = p.y + lunge

      // Smash aura
      if (p.smashTimer > 0) {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.35)'
        ctx.beginPath()
        ctx.roundRect(p.x - hw - 5, py - hh - 4, cfg.paddleW + 10, cfg.paddleH + 8, 10)
        ctx.fill()
      }

      // Shadow
      ctx.fillStyle = 'rgba(9, 22, 43, 0.42)'
      ctx.beginPath()
      ctx.roundRect(p.x - hw + 2, py - hh + 4, cfg.paddleW, cfg.paddleH, 7)
      ctx.fill()

      // Paddle body
      ctx.fillStyle = p.hitFlash > 0 ? '#fde047' : mainColor
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.roundRect(p.x - hw, py - hh, cfg.paddleW, cfg.paddleH, 7)
      ctx.fill()
      ctx.stroke()

      // Grip stripe
      ctx.fillStyle = 'rgba(255,255,255,0.35)'
      ctx.fillRect(p.x - hw * 0.45, py - 2, hw * 0.9, 4)
    }
  }

  // Ball / puck
  if (state.phase !== 'over') {
    const b = state.ball
    const real = state.table === 'chuan'
    const r = cfg.ballRadius * (real ? 0.85 + b.z * 0.35 : 1)
    if (real) {
      ctx.fillStyle = 'rgba(9, 22, 43, 0.4)'
      ctx.beginPath()
      ctx.arc(b.x + 2 + b.z * 9, b.y + 3 + b.z * 12, cfg.ballRadius * 0.85, 0, Math.PI * 2)
      ctx.fill()
    }
    if (b.smashed || Math.abs(b.spin) > 120) {
      ctx.beginPath()
      ctx.arc(b.x, b.y, r + 7, 0, Math.PI * 2)
      ctx.fillStyle = b.smashed ? 'rgba(255, 107, 43, 0.38)' : 'rgba(56, 189, 248, 0.3)'
      ctx.fill()
    }

    ctx.beginPath()
    ctx.arc(b.x, b.y, r, 0, Math.PI * 2)
    if (isHockey) {
      ctx.fillStyle = '#0f172a'
      ctx.fill()
      ctx.strokeStyle = b.smashed ? '#f97316' : '#38bdf8'
      ctx.lineWidth = 3
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(b.x, b.y, r * 0.42, 0, Math.PI * 2)
      ctx.fillStyle = b.smashed ? '#fb923c' : '#38bdf8'
      ctx.fill()
    } else {
      ctx.fillStyle = b.smashed ? '#ff5a1f' : '#ff9f1c'
      ctx.fill()
      ctx.strokeStyle = '#fff7ed'
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(b.x - r * 0.3, b.y - r * 0.3, r * 0.28, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255,255,255,0.85)'
      ctx.fill()
    }
  }

  // Impact sparks
  for (const sp of sparks) {
    ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife)
    ctx.fillStyle = sp.color
    ctx.beginPath()
    ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1

  // Floating popups ("SMASH!", "GIAO BÓNG")
  for (const pop of popups) {
    ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife)
    ctx.font = '900 18px system-ui, -apple-system, sans-serif'
    ctx.textAlign = 'center'
    ctx.lineWidth = 4
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.8)'
    ctx.strokeText(pop.text, pop.x, pop.y)
    ctx.fillStyle = pop.color
    ctx.fillText(pop.text, pop.x, pop.y)
  }
  ctx.globalAlpha = 1

  // Serve countdown banner
  if (state.phase === 'serve') {
    const label = state.server === 0 ? 'BẠN GIAO BÓNG' : (state.mode === 'bot' ? 'MÁY GIAO BÓNG' : 'NGƯỜI 2 GIAO BÓNG')
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)'
    ctx.beginPath()
    ctx.roundRect(TABLE_W / 2 - 108, HALF_H - 22, 216, 44, 14)
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.font = '800 14px system-ui, -apple-system, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(label, TABLE_W / 2, HALF_H)
    ctx.textBaseline = 'alphabetic'
  }
}

export default function PingPong({ player }) {
  const [style, setStyle] = useState('pingpong')
  const [mode, setMode] = useState('bot')
  const [difficulty, setDifficulty] = useState('vua')
  const [target, setTarget] = useState(11)
  const [table, setTable] = useState(() => (read('pingpong:table') === 'thanh' ? 'thanh' : 'chuan'))
  const [screen, setScreen] = useState('menu') // 'menu' | 'play'
  const [paused, setPaused] = useState(false)
  const [stats, setStats] = useState(() => readStats(player?.name))
  const [hud, setHud] = useState({
    scores: [0, 0],
    rally: 0,
    bestRally: 0,
    phase: 'serve',
    winner: null,
    smashes: [0, 0],
    smashReady: true,
  })

  const sound = useSounds('pingpong')
  const soundRef = useRef(sound)
  soundRef.current = sound

  const canvasRef = useRef(null)
  const matchRef = useRef(null)
  const keysRef = useRef(new Set())
  const pointersRef = useRef(new Map()) // pointerId -> { side, x, y, lastY, smash }
  const pendingSmashRef = useRef([false, false])
  const trailRef = useRef([])
  const sparksRef = useRef([])
  const popupsRef = useRef([])
  const recordedWinRef = useRef(false)
  const pausedRef = useRef(false)
  pausedRef.current = paused

  useEffect(() => {
    setStats(readStats(player?.name))
  }, [player?.name])

  function startMatch(opts = {}) {
    const nextStyle = opts.style ?? style
    const nextMode = opts.mode ?? mode
    const nextDiff = opts.difficulty ?? difficulty
    const nextTarget = opts.target ?? target
    sound.prepare()
    save('pingpong:table', table)
    const m = freshMatch({
      table,
      style: nextStyle,
      mode: nextMode,
      difficulty: nextDiff,
      target: nextTarget,
      seed: Date.now() & 0xffffffff,
    })
    matchRef.current = m
    trailRef.current = []
    sparksRef.current = []
    popupsRef.current = []
    pointersRef.current.clear()
    pendingSmashRef.current = [false, false]
    recordedWinRef.current = false
    setPaused(false)
    setHud({
      scores: [0, 0],
      rally: 0,
      bestRally: 0,
      phase: m.phase,
      winner: null,
      smashes: [0, 0],
      smashReady: true,
    })
    setScreen('play')
  }

  function spawnSparks(x, y, color, count) {
    const list = sparksRef.current
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2
      const spd = 70 + Math.random() * 200
      list.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 2 + Math.random() * 3,
        color,
        life: 0.25 + Math.random() * 0.22,
        maxLife: 0.45,
      })
    }
    if (list.length > 90) list.splice(0, list.length - 90)
  }

  function spawnPopup(x, y, text, color) {
    popupsRef.current.push({
      x: Math.max(70, Math.min(TABLE_W - 70, x)),
      y: Math.max(40, Math.min(TABLE_H - 40, y)),
      text,
      color,
      life: 0.75,
      maxLife: 0.75,
    })
  }

  function recordResult(winner) {
    if (recordedWinRef.current) return
    recordedWinRef.current = true
    if (mode === 'bot') {
      finishGame('pingpong', winner === 0 ? 1 : -1)
      const cur = readStats(player?.name)
      const k = recordKeys(player?.name)
      const nextWins = winner === 0 ? cur.wins + 1 : cur.wins
      const nextStreak = winner === 0 ? cur.streak + 1 : 0
      const nextBest = Math.max(cur.bestStreak, nextStreak)
      save(k.wins, String(nextWins))
      save(k.streak, String(nextStreak))
      save(k.bestStreak, String(nextBest))
      setStats({ wins: nextWins, streak: nextStreak, bestStreak: nextBest })
    }
  }

  async function backToMenu() {
    const m = matchRef.current
    if (m && m.phase !== 'over' && (m.scores[0] > 0 || m.scores[1] > 0 || m.rally > 0)) {
      const ok = await askUser('Thoát trận hiện tại để đổi chế độ?', 'Đổi chế độ', 'Chơi tiếp')
      if (!ok) return
    }
    setPaused(false)
    setScreen('menu')
  }

  // Main 60fps loop + input listeners
  useEffect(() => {
    if (screen !== 'play') return

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (matchRef.current?.phase !== 'over') setPaused(p => !p)
        return
      }
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', ' '].includes(e.key) || e.code === 'Space') {
        if (document.activeElement?.tagName !== 'BUTTON') e.preventDefault()
      }
      keysRef.current.add(e.code)
      if (!e.repeat) {
        if (e.code === 'Space' || e.code === 'KeyW') pendingSmashRef.current[0] = true
        if (e.code === 'ArrowUp' || e.code === 'Enter') {
          if (mode === 'local') pendingSmashRef.current[1] = true
          else pendingSmashRef.current[0] = true
        }
      }
    }
    const onKeyUp = (e) => {
      keysRef.current.delete(e.code)
    }
    const onVisibility = () => {
      if (document.hidden && matchRef.current?.phase !== 'over') setPaused(true)
    }
    const onModal = (e) => {
      if (e.detail?.open && matchRef.current?.phase !== 'over') setPaused(true)
    }
    const onBlur = () => {
      keysRef.current.clear()
      pointersRef.current.clear()
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('choivui:modal', onModal)

    let rafId = 0
    let lastTs = performance.now()
    let lastHudKey = ''

    const loop = (ts) => {
      rafId = requestAnimationFrame(loop)
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000))
      lastTs = ts

      const dialogOpen = !!document.querySelector('dialog[open]')
      const isPaused = pausedRef.current || dialogOpen || document.hidden
      if (dialogOpen && !pausedRef.current && matchRef.current?.phase !== 'over') {
        setPaused(true)
      }

      let m = matchRef.current
      if (!m) return

      if (!isPaused && m.phase !== 'over') {
        const keys = keysRef.current
        const p1 = {}
        const p2 = {}

        // Keyboard inputs
        let p1x = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0)
        let p1y = (keys.has('KeyS') ? 1 : 0) - (keys.has('KeyW') ? 1 : 0)
        if (m.mode === 'bot') {
          p1x += (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0)
          p1y += (keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0)
        }
        if (p1x !== 0) p1.dirX = Math.max(-1, Math.min(1, p1x))
        if (p1y !== 0) p1.dirY = Math.max(-1, Math.min(1, p1y))

        if (m.mode === 'local') {
          const p2x = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0)
          const p2y = (keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0)
          if (p2x !== 0) p2.dirX = p2x
          if (p2y !== 0) p2.dirY = p2y
        }

        // Multi-touch / pointer inputs override directional keys for that side
        for (const ptr of pointersRef.current.values()) {
          if (ptr.side === 0) {
            p1.targetX = ptr.x
            p1.targetY = ptr.y
          } else if (m.mode === 'local') {
            p2.targetX = ptr.x
            p2.targetY = ptr.y
          }
        }

        if (pendingSmashRef.current[0]) {
          p1.smash = true
          pendingSmashRef.current[0] = false
        }
        if (pendingSmashRef.current[1]) {
          p2.smash = true
          pendingSmashRef.current[1] = false
        }

        m = stepMatch(m, dt, { p1, p2 })
        matchRef.current = m

        // Handle game events -> audio + FX
        for (const ev of m.events) {
          if (ev.type === 'hit') {
            soundRef.current.play('flip')
            spawnSparks(ev.x, ev.y, ev.by === 0 ? '#fb7185' : '#60a5fa', 7)
          } else if (ev.type === 'smash') {
            soundRef.current.play('match')
            spawnSparks(ev.x, ev.y, '#facc15', 18)
            spawnPopup(ev.x, ev.y + (ev.by === 0 ? -24 : 28), 'SMASH!', '#fde047')
          } else if (ev.type === 'bounce') {
            spawnSparks(ev.x, ev.y, '#e2e8f0', 3)
          } else if (ev.type === 'out') {
            spawnPopup(ev.x, ev.y, 'RA NGOÀI!', '#fecaca')
          } else if (ev.type === 'wall') {
            soundRef.current.play('flip')
            spawnSparks(ev.x, ev.y, '#e2e8f0', 4)
          } else if (ev.type === 'score') {
            if (m.mode === 'bot') {
              soundRef.current.play(ev.scorer === 0 ? 'match' : 'miss')
            } else {
              soundRef.current.play('match')
            }
            spawnPopup(
              TABLE_W / 2,
              ev.scorer === 0 ? HALF_H + 50 : HALF_H - 50,
              ev.scorer === 0 ? '+1 ĐỎ' : '+1 XANH',
              ev.scorer === 0 ? '#fda4af' : '#93c5fd'
            )
            trailRef.current = []
          } else if (ev.type === 'win') {
            soundRef.current.play(m.mode === 'bot' && ev.winner === 1 ? 'miss' : 'win')
            recordResult(ev.winner)
          }
        }

        // Update trail
        if (m.phase === 'play') {
          trailRef.current.push({ x: m.ball.x, y: m.ball.y, smashed: m.ball.smashed })
          if (trailRef.current.length > 14) trailRef.current.shift()
        } else {
          trailRef.current = []
        }

        // Update sparks & popups
        for (let i = sparksRef.current.length - 1; i >= 0; i--) {
          const sp = sparksRef.current[i]
          sp.x += sp.vx * dt
          sp.y += sp.vy * dt
          sp.life -= dt
          if (sp.life <= 0) sparksRef.current.splice(i, 1)
        }
        for (let i = popupsRef.current.length - 1; i >= 0; i--) {
          const pop = popupsRef.current[i]
          pop.y -= 32 * dt
          pop.life -= dt
          if (pop.life <= 0) popupsRef.current.splice(i, 1)
        }

        const smashReady = m.paddles[0].smashCooldown <= 0
        const hudKey = `${m.scores[0]}-${m.scores[1]}-${m.rally}-${m.phase}-${m.winner}-${smashReady}`
        if (hudKey !== lastHudKey) {
          lastHudKey = hudKey
          setHud({
            scores: [...m.scores],
            rally: m.rally,
            bestRally: m.bestRally,
            phase: m.phase,
            winner: m.winner,
            smashes: [...m.smashes],
            smashReady,
          })
        }
      }

      // Render canvas
      const canvas = canvasRef.current
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        const targetW = Math.round(TABLE_W * dpr)
        const targetH = Math.round(TABLE_H * dpr)
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW
          canvas.height = targetH
        }
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.save()
          ctx.scale(dpr, dpr)
          drawTable(ctx, m, trailRef.current, sparksRef.current, popupsRef.current)
          ctx.restore()
        }
      }
    }

    rafId = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('choivui:modal', onModal)
      keysRef.current.clear()
      pointersRef.current.clear()
    }
  }, [screen, mode])

  function toTableCoords(e) {
    const rect = canvasRef.current.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) / rect.width) * TABLE_W,
      y: ((e.clientY - rect.top) / rect.height) * TABLE_H,
    }
  }

  function handlePointerDown(e) {
    if (!canvasRef.current || paused) return
    sound.prepare()
    canvasRef.current.setPointerCapture?.(e.pointerId)
    const pt = toTableCoords(e)
    const side = mode === 'local' ? (pt.y < HALF_H ? 1 : 0) : 0
    pointersRef.current.set(e.pointerId, { side, x: pt.x, y: pt.y, lastY: pt.y })
  }

  function handlePointerMove(e) {
    const entry = pointersRef.current.get(e.pointerId)
    if (!entry || !canvasRef.current) return
    const pt = toTableCoords(e)
    // Quick forward flick in pingpong triggers smash
    if (style === 'pingpong') {
      const dy = pt.y - entry.lastY
      if (entry.side === 0 && dy < -18) pendingSmashRef.current[0] = true
      if (entry.side === 1 && dy > 18) pendingSmashRef.current[1] = true
    }
    entry.x = pt.x
    entry.y = pt.y
    entry.lastY = pt.y
  }

  function handlePointerUp(e) {
    pointersRef.current.delete(e.pointerId)
  }

  if (screen === 'menu') {
    return (
      <StartScreen path={PATH} start={() => startMatch()}>
        <Choices
          title="Kiểu bàn"
          options={Object.values(STYLES).map(s => [s.id, s.name, s.note])}
          value={style}
          onChange={setStyle}
        />
        {style === 'pingpong' && (
          <Choices
            title="Luật bàn"
            options={Object.values(TABLES).map(t => [t.id, t.name, t.note])}
            value={table}
            onChange={setTable}
          />
        )}
        <Choices
          title="Chế độ chơi"
          options={[
            ['bot', 'Đấu máy', '1 người'],
            ['local', '2 người', 'Cùng máy · Đa chạm'],
          ]}
          value={mode}
          onChange={setMode}
        />
        {mode === 'bot' && (
          <Choices
            title="Độ khó của máy"
            options={Object.values(DIFFICULTIES).map(d => [d.id, d.name, d.note])}
            value={difficulty}
            onChange={setDifficulty}
          />
        )}
        <Choices
          title="Điểm thắng"
          options={TARGET_SCORES.map(n => [n, `${n} điểm`, style === 'pingpong' ? 'Hơn 2 điểm mới thắng' : n === 7 ? 'Đánh nhanh' : 'Đánh dài'])}
          value={target}
          onChange={setTarget}
        />
        {stats.wins > 0 && (
          <p className="pp-start-record">
            🏆 Đã thắng {stats.wins} trận · Chuỗi hiện tại {stats.streak} (kỷ lục {stats.bestStreak})
          </p>
        )}
      </StartScreen>
    )
  }

  const p1Label = mode === 'bot' ? 'Bạn' : 'Người 1'
  const p2Label = mode === 'bot' ? `Máy (${DIFFICULTIES[difficulty].name})` : 'Người 2'
  const modeCaption = `${style === 'pingpong' ? TABLES[table].name : STYLES[style].name} · ${mode === 'bot' ? DIFFICULTIES[difficulty].name : '2 người'}`
  const isDeuce = style === 'pingpong' && Math.min(...hud.scores) >= target - 1

  return (
    <main className="pp-main">
      <div className="pp-hud" aria-live="polite">
        <div className="pp-score-side">
          <span className="pp-badge pp-badge-p1">{hud.scores[0]}</span>
          <div className="pp-who">
            <strong>{p1Label}</strong>
            <small>{mode === 'bot' && stats.streak > 0 ? `🔥 Chuỗi ${stats.streak}` : 'Đỏ · Dưới'}</small>
          </div>
        </div>
        <div className="pp-mid">
          <b>{isDeuce ? 'DEUCE' : `${target} ĐIỂM`}</b>
          <small>Rally {hud.rally}</small>
        </div>
        <div className="pp-score-side pp-top">
          <div className="pp-who">
            <strong>{p2Label}</strong>
            <small>Xanh · Trên</small>
          </div>
          <span className="pp-badge pp-badge-p2">{hud.scores[1]}</span>
        </div>
      </div>

      <div className="pp-stage">
        <canvas
          ref={canvasRef}
          className="pp-canvas"
          aria-label={`Bàn ${STYLES[style].name}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        />

        {(paused || hud.phase === 'over') && (
          <div className="pp-overlay">
            <div className="pp-card" role="status">
              <small>{STYLES[style].name}</small>
              {hud.phase === 'over' ? (
                <>
                  <h2>
                    {mode === 'bot'
                      ? (hud.winner === 0 ? '🏆 Bạn chiến thắng!' : 'Máy đã thắng!')
                      : `🏆 ${hud.winner === 0 ? 'Người 1 (Đỏ)' : 'Người 2 (Xanh)'} thắng!`}
                  </h2>
                  <p>
                    Tỉ số {hud.scores[0]} – {hud.scores[1]}
                    {mode === 'bot' ? ` · Chuỗi thắng: ${stats.streak}` : ''}
                  </p>
                  <div className="pp-stats">
                    <div className="pp-stat">
                      <b>{hud.bestRally}</b>
                      <span>Rally dài nhất</span>
                    </div>
                    <div className="pp-stat">
                      <b>{hud.smashes[0]}</b>
                      <span>Smash Đỏ</span>
                    </div>
                    <div className="pp-stat">
                      <b>{hud.smashes[1]}</b>
                      <span>Smash Xanh</span>
                    </div>
                  </div>
                  <div className="pp-card-actions">
                    <button type="button" className="primary" onClick={() => startMatch()}>
                      Chơi lại
                    </button>
                    <button type="button" onClick={() => setScreen('menu')}>
                      Đổi kiểu
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <h2>Tạm dừng</h2>
                  <p>{p1Label} {hud.scores[0]} – {hud.scores[1]} {p2Label}</p>
                  <div className="pp-card-actions">
                    <button type="button" className="primary" onClick={() => setPaused(false)}>
                      ▶ Tiếp tục
                    </button>
                    <button type="button" onClick={() => startMatch()}>
                      Ván mới
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="pp-bar">
        <div className="pp-bar-left">
          {style === 'pingpong' && hud.phase !== 'over' && (
            <button
              type="button"
              className="pp-btn pp-btn-smash"
              disabled={!hud.smashReady || paused}
              onClick={() => {
                sound.prepare()
                pendingSmashRef.current[0] = true
              }}
            >
              ⚡ Đập Smash
            </button>
          )}
          {hud.phase !== 'over' && (
            <button
              type="button"
              className="pp-btn"
              onClick={() => setPaused(p => !p)}
              aria-label={paused ? 'Tiếp tục' : 'Tạm dừng'}
            >
              {paused ? '▶ Tiếp' : 'Ⅱ Dừng'}
            </button>
          )}
        </div>
        <div className="pp-bar-right">
          <SoundButton sound={sound} />
          <ModeButton onClick={backToMenu}>⚙ Đổi chế độ · {modeCaption}</ModeButton>
        </div>
      </div>

      <p className="pp-hint">
        {mode === 'local'
          ? (style === 'pingpong'
            ? 'P1: A/D + W đập · P2: ◀/▶ + ▲ đập · Hoặc chạm kéo 2 nửa bàn'
            : 'P1: WASD · P2: Phím mũi tên · Hoặc chạm kéo 2 nửa sân')
          : (style === 'pingpong'
            ? table === 'chuan'
              ? 'Đỡ bóng bằng giữa vợt để bóng đi thẳng, mép vợt thì bóng chéo và dễ ra ngoài · Space/W để đập Smash'
              : 'Chạm kéo ngang để tạo xoáy · Vuốt lên hoặc Space/W để đập Smash'
            : 'Chạm kéo đĩa tự do trong nửa sân dưới · Hoặc dùng WASD / Mũi tên')}
      </p>
    </main>
  )
}
