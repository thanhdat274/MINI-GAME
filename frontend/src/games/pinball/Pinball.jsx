import React, { useCallback, useEffect, useRef, useState } from 'react'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import StartScreen, { Choices } from '../../StartScreen'
import { askUser } from '../../ask'
import { finishGame } from '../../results'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  ARCH_CX,
  ARCH_CY,
  ARCH_R,
  INITIAL_BALLS,
  RAMP,
  PLUNGER_REST_Y,
  PLUNGER_WALL_X,
  PLUNGER_X,
  STATIC_WALLS,
  TABLE_H,
  TABLE_W,
  THEMES,
  freshTable,
  isBallWaitingInPlunger,
  stepTable,
} from './rules.mjs'
import './pinball.css'

const PALETTES = {
  neon: {
    bgTop: '#190d42',
    bgBot: '#09061a',
    grid: 'rgba(116, 68, 235, 0.22)',
    rail: '#00f0ff',
    railInner: '#7444eb',
    slingFill: '#241452',
    slingStroke: '#00f0ff',
    slingFlash: '#ff2e97',
    targetOn: '#ff7b00',
    targetOff: '#3a2b6b',
    rollLit: '#ffe600',
    rollOff: '#2a1d59',
    flipFill: '#ff2e54',
    flipHi: '#ff8da1',
    plunger: '#ffda50',
    trail: 'rgba(0, 240, 255, 0.35)',
  },
  vu_tru: {
    bgTop: '#0b1c3d',
    bgBot: '#050a18',
    grid: 'rgba(56, 248, 178, 0.14)',
    rail: '#38f8b2',
    railInner: '#3b82f6',
    slingFill: '#12244a',
    slingStroke: '#38f8b2',
    slingFlash: '#ff9f1c',
    targetOn: '#a855f7',
    targetOff: '#1f2e54',
    rollLit: '#38f8b2',
    rollOff: '#152547',
    flipFill: '#f97316',
    flipHi: '#fdba74',
    plunger: '#38f8b2',
    trail: 'rgba(56, 248, 178, 0.35)',
  },
}

function drawTable(ctx, state, trails) {
  const pal = PALETTES[state.theme] || PALETTES.neon
  ctx.clearRect(0, 0, TABLE_W, TABLE_H)

  // 1. Playfield background
  const bg = ctx.createLinearGradient(0, 0, 0, TABLE_H)
  bg.addColorStop(0, pal.bgTop)
  bg.addColorStop(1, pal.bgBot)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, TABLE_W, TABLE_H)

  // Decorative background motif
  ctx.save()
  ctx.strokeStyle = pal.grid
  ctx.lineWidth = 1
  if (state.theme === 'vu_tru') {
    // Space station rings & stars
    for (const r of [75, 130, 190]) {
      ctx.beginPath()
      ctx.arc(164, 240, r, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)'
    for (let i = 0; i < 24; i++) {
      const sx = ((i * 73 + 29) % 300) + 18
      const sy = ((i * 119 + 41) % 490) + 28
      ctx.fillRect(sx, sy, (i % 3) === 0 ? 2 : 1.3, (i % 3) === 0 ? 2 : 1.3)
    }
  } else {
    // Neon retro perspective grid
    for (let x = 24; x < PLUNGER_WALL_X; x += 28) {
      ctx.beginPath()
      ctx.moveTo(x, 40)
      ctx.lineTo(x, TABLE_H)
      ctx.stroke()
    }
    for (let y = 70; y < TABLE_H; y += 34) {
      ctx.beginPath()
      ctx.moveTo(12, y)
      ctx.lineTo(PLUNGER_WALL_X, y)
      ctx.stroke()
    }
  }
  ctx.restore()

  // Center table emblem / multiplier ring
  ctx.save()
  ctx.strokeStyle = pal.railInner
  ctx.globalAlpha = 0.3
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(164, 360, 42, 0, Math.PI * 2)
  ctx.stroke()
  ctx.fillStyle = '#ffffff'
  ctx.globalAlpha = 0.12
  ctx.font = '900 26px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(`×${state.multiplier}`, 164, 360)
  ctx.restore()

  // 2. Plunger lane backdrop
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)'
  ctx.fillRect(PLUNGER_WALL_X, 148, 348 - PLUNGER_WALL_X, 416)

  // 3. Top V-U-I rollover lanes
  for (const lane of state.rollovers) {
    const active = lane.lit || lane.flash > 0
    ctx.save()
    if (active) {
      ctx.shadowColor = pal.rollLit
      ctx.shadowBlur = lane.flash > 0 ? 18 : 10
    }
    ctx.fillStyle = active ? pal.rollLit : pal.rollOff
    ctx.strokeStyle = active ? '#ffffff' : pal.railInner
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.roundRect(lane.x - 13, lane.y - 14, 26, 28, 7)
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = active ? '#140c29' : '#c8c2e8'
    ctx.font = '900 15px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(lane.id, lane.x, lane.y + 1)
    ctx.restore()
  }

  // 4. Outer top arch & static walls
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = pal.rail
  ctx.lineWidth = 5
  ctx.shadowColor = pal.rail
  ctx.shadowBlur = 10
  ctx.beginPath()
  ctx.arc(ARCH_CX, ARCH_CY, ARCH_R, Math.PI, 0, false)
  ctx.stroke()

  ctx.shadowBlur = 6
  ctx.lineWidth = 4.5
  for (const w of STATIC_WALLS) {
    ctx.beginPath()
    ctx.moveTo(w.x1, w.y1)
    ctx.lineTo(w.x2, w.y2)
    ctx.stroke()
  }

  // One-way gate indicator at top of plunger lane
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)'
  ctx.setLineDash([4, 5])
  ctx.lineWidth = 2
  ctx.shadowBlur = 0
  ctx.beginPath()
  ctx.moveTo(PLUNGER_WALL_X, 78)
  ctx.lineTo(PLUNGER_WALL_X, 148)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.restore()

  // 5. Side Drop Targets (3 targets -> MULTIBALL)
  ctx.save()
  for (const t of state.targets) {
    ctx.lineCap = 'round'
    if (t.down) {
      ctx.strokeStyle = pal.targetOff
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.moveTo(t.x1, t.y1)
      ctx.lineTo(t.x2, t.y2)
      ctx.stroke()
    } else {
      ctx.strokeStyle = t.flash > 0 ? '#ffffff' : pal.targetOn
      ctx.shadowColor = pal.targetOn
      ctx.shadowBlur = 12
      ctx.lineWidth = 8
      ctx.beginPath()
      ctx.moveTo(t.x1, t.y1)
      ctx.lineTo(t.x2, t.y2)
      ctx.stroke()
    }
  }
  // Small label for drop targets
  ctx.shadowBlur = 0
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)'
  ctx.font = '800 9px system-ui, sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText('3×BI', 18, 212)
  ctx.restore()

  // 6. Slingshot triangles
  for (const s of state.slingshots) {
    const lit = s.flash > 0
    ctx.save()
    ctx.fillStyle = lit ? pal.slingFlash : pal.slingFill
    ctx.strokeStyle = lit ? '#ffffff' : pal.slingStroke
    ctx.shadowColor = lit ? pal.slingFlash : pal.slingStroke
    ctx.shadowBlur = lit ? 18 : 8
    ctx.lineWidth = 3
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(s.a.x, s.a.y)
    ctx.lineTo(s.b.x, s.b.y)
    ctx.lineTo(s.c.x, s.c.y)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // Highlight active diagonal kicker edge
    ctx.strokeStyle = lit ? '#ffe600' : pal.slingFlash
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(s.a.x, s.a.y)
    ctx.lineTo(s.c.x, s.c.y)
    ctx.stroke()
    ctx.restore()
  }

  // 7. 3 Glowing Round Bumpers
  for (const b of state.bumpers) {
    const pulse = b.flash > 0 ? 1 + (b.flash / 0.28) * 0.22 : 1
    const r = b.r * pulse
    ctx.save()
    // Outer halo
    const halo = ctx.createRadialGradient(b.x, b.y, r * 0.3, b.x, b.y, r * 1.9)
    halo.addColorStop(0, b.color)
    halo.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.globalAlpha = b.flash > 0 ? 0.78 : 0.35
    ctx.fillStyle = halo
    ctx.beginPath()
    ctx.arc(b.x, b.y, r * 1.9, 0, Math.PI * 2)
    ctx.fill()

    // Bumper body
    ctx.globalAlpha = 1
    ctx.shadowColor = b.color
    ctx.shadowBlur = b.flash > 0 ? 22 : 10
    ctx.fillStyle = b.flash > 0 ? '#ffffff' : b.color
    ctx.strokeStyle = '#18102e'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(b.x, b.y, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()

    // Inner ring & score cap
    ctx.shadowBlur = 0
    ctx.fillStyle = b.flash > 0 ? b.color : '#1b1138'
    ctx.beginPath()
    ctx.arc(b.x, b.y, r * 0.56, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#ffffff'
    ctx.font = '900 10px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('100', b.x, b.y + 0.5)
    ctx.restore()
  }

  // 8. Plunger spring mechanism
  ctx.save()
  const pullPx = state.plungerCharge * 24
  const headY = PLUNGER_REST_Y + 9 + pullPx
  const baseY = 574
  // Coils
  ctx.strokeStyle = '#cbd5e1'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  const coils = 5
  for (let i = 0; i <= coils; i++) {
    const cy = headY + 4 + ((baseY - headY - 4) * i) / coils
    const cx = PLUNGER_X + (i % 2 === 0 ? -6 : 6)
    if (i === 0) ctx.moveTo(PLUNGER_X, headY + 4)
    else ctx.lineTo(cx, cy)
  }
  ctx.stroke()
  // Plunger head
  ctx.fillStyle = pal.plunger
  ctx.strokeStyle = '#18102e'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.roundRect(PLUNGER_X - 10, headY, 20, 8, 3)
  ctx.fill()
  ctx.stroke()

  // Launch hint arrow when ball is waiting on plunger
  if (isBallWaitingInPlunger(state) && state.plungerCharge < 0.05) {
    const bob = Math.sin(state.time * 6) * 4
    ctx.fillStyle = pal.plunger
    ctx.font = '900 14px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('▲', PLUNGER_X, 504 + bob)
  }
  ctx.restore()

  // 9. Flippers
  for (const f of [state.flippers.left, state.flippers.right]) {
    const tipX = f.x + Math.cos(f.angle) * f.length
    const tipY = f.y + Math.sin(f.angle) * f.length
    ctx.save()
    ctx.lineCap = 'round'
    ctx.shadowColor = pal.flipFill
    ctx.shadowBlur = 10
    ctx.strokeStyle = '#18102e'
    ctx.lineWidth = f.radius * 2 + 4
    ctx.beginPath()
    ctx.moveTo(f.x, f.y)
    ctx.lineTo(tipX, tipY)
    ctx.stroke()

    ctx.strokeStyle = pal.flipFill
    ctx.lineWidth = f.radius * 2
    ctx.beginPath()
    ctx.moveTo(f.x, f.y)
    ctx.lineTo(tipX, tipY)
    ctx.stroke()

    ctx.shadowBlur = 0
    ctx.strokeStyle = pal.flipHi
    ctx.lineWidth = 3.5
    ctx.beginPath()
    ctx.moveTo(f.x, f.y)
    ctx.lineTo(tipX, tipY)
    ctx.stroke()

    // Pivot bolt
    ctx.fillStyle = '#ffe600'
    ctx.strokeStyle = '#18102e'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(f.x, f.y, 4.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }

  // Đường dốc trên cao và cửa dốc bên phải
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const rampLine = () => {
    ctx.beginPath()
    RAMP.path.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  }
  const rampColor = state.rampFlash > 0 ? '#ffffff' : pal.rail
  ctx.globalAlpha = 0.3
  ctx.strokeStyle = rampColor
  ctx.lineWidth = 26
  rampLine()
  ctx.stroke()
  ctx.globalAlpha = 0.5
  ctx.strokeStyle = pal.bgBot
  ctx.lineWidth = 21
  rampLine()
  ctx.stroke()
  // Mũi tên chỉ lối vào
  ctx.globalAlpha = 1
  ctx.fillStyle = state.rampTimer > 0 ? '#ffe600' : pal.rail
  for (let i = 0; i < 3; i++) {
    const y = RAMP.y + 14 - i * 14
    ctx.beginPath()
    ctx.moveTo(RAMP.x - 9, y)
    ctx.lineTo(RAMP.x, y - 9)
    ctx.lineTo(RAMP.x + 9, y)
    ctx.closePath()
    ctx.fill()
  }
  ctx.font = '900 10px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(state.rampCombo > 0 ? `DỐC ×${Math.min(5, state.rampCombo + 1)}` : 'DỐC', RAMP.x - 4, RAMP.y + 30)
  ctx.restore()

  // 10. Ball motion trails & chrome steel balls
  for (const b of state.balls) {
    const pts = trails.get(b.id)
    if (pts && pts.length > 1) {
      ctx.save()
      for (let i = 1; i < pts.length; i++) {
        const alpha = (i / pts.length) * 0.35
        ctx.strokeStyle = pal.trail
        ctx.globalAlpha = alpha
        ctx.lineWidth = (i / pts.length) * b.r * 1.4
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(pts[i - 1].x, pts[i - 1].y)
        ctx.lineTo(pts[i].x, pts[i].y)
        ctx.stroke()
      }
      ctx.restore()
    }

    // Metallic chrome steel ball
    ctx.save()
    const grad = ctx.createRadialGradient(
      b.x - b.r * 0.35,
      b.y - b.r * 0.35,
      b.r * 0.12,
      b.x,
      b.y,
      b.r
    )
    grad.addColorStop(0, '#ffffff')
    grad.addColorStop(0.35, '#e2ecfa')
    grad.addColorStop(0.75, '#7e90ad')
    grad.addColorStop(1, '#2f3b52')
    ctx.fillStyle = grad
    ctx.shadowColor = 'rgba(255, 255, 255, 0.55)'
    ctx.shadowBlur = 8
    ctx.beginPath()
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2)
    ctx.fill()

    // Crisp dark rim + bright specular glint
    ctx.shadowBlur = 0
    ctx.strokeStyle = '#18102e'
    ctx.lineWidth = 1.4
    ctx.stroke()

    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(b.x - b.r * 0.32, b.y - b.r * 0.32, b.r * 0.24, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  // 11. Floating score popups
  for (const p of state.popups) {
    ctx.save()
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife))
    ctx.font = '900 13px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineWidth = 3.5
    ctx.strokeStyle = '#140c29'
    ctx.strokeText(p.text, p.x, p.y)
    ctx.fillStyle = p.color
    ctx.fillText(p.text, p.x, p.y)
    ctx.restore()
  }

  // 12. Multiball banner
  if (state.multiballBanner > 0) {
    ctx.save()
    const a = Math.min(1, state.multiballBanner * 1.5)
    ctx.globalAlpha = a
    ctx.fillStyle = 'rgba(20, 12, 41, 0.85)'
    ctx.strokeStyle = '#ffe600'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.roundRect(54, 148, 220, 42, 12)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#ffe600'
    ctx.font = '900 18px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(`MULTIBALL! ×${state.multiplier}`, 164, 170)
    ctx.restore()
  }
}

export default function Pinball({ player }) {
  const [theme, setTheme] = useState('neon')
  const [playing, setPlaying] = useState(false)
  const [paused, setPaused] = useState(false)
  const [hud, setHud] = useState({
    score: 0,
    multiplier: 1,
    ballsLeft: INITIAL_BALLS,
    saver: 0,
    charge: 0,
    gameOver: false,
    newRecord: false,
  })
  const [activeBtn, setActiveBtn] = useState({ left: false, right: false, plunger: false })

  const sound = useSounds('pinball')
  const soundRef = useRef(sound)
  soundRef.current = sound

  const playerKey = `${player?.type || 'guest'}:${player?.name || 'guest'}`
  const bestKey = useCallback(t => `pinball-v1:${playerKey}:${t}`, [playerKey])
  const getBest = useCallback(t => Number(read(bestKey(t))) || 0, [bestKey])
  const [best, setBest] = useState(() => getBest('neon'))

  useEffect(() => {
    setBest(getBest(theme))
  }, [theme, getBest])

  const canvasRef = useRef(null)
  const stateRef = useRef(freshTable('neon'))
  const trailsRef = useRef(new Map())
  const controlsRef = useRef({ left: false, right: false, plunger: false })
  const pausedRef = useRef(false)
  const finishedRef = useRef(false)

  pausedRef.current = paused

  const syncHudFromState = useCallback((st, newRecord = false) => {
    setHud(prev => {
      const saver = Math.ceil(st.ballSaverTimer)
      const charge = Math.round(st.plungerCharge * 100)
      if (
        prev.score === st.score &&
        prev.multiplier === st.multiplier &&
        prev.ballsLeft === st.ballsLeft &&
        prev.saver === saver &&
        prev.charge === charge &&
        prev.gameOver === st.gameOver &&
        prev.newRecord === (prev.newRecord || newRecord)
      ) {
        return prev
      }
      return {
        score: st.score,
        multiplier: st.multiplier,
        ballsLeft: st.ballsLeft,
        saver,
        charge,
        gameOver: st.gameOver,
        newRecord: prev.newRecord || newRecord,
      }
    })
  }, [])

  const resetGame = useCallback(
    (nextTheme = theme) => {
      const fresh = freshTable(nextTheme)
      stateRef.current = fresh
      trailsRef.current = new Map()
      controlsRef.current = { left: false, right: false, plunger: false }
      setActiveBtn({ left: false, right: false, plunger: false })
      finishedRef.current = false
      setPaused(false)
      setHud({
        score: 0,
        multiplier: 1,
        ballsLeft: INITIAL_BALLS,
        saver: 0,
        charge: 0,
        gameOver: false,
        newRecord: false,
      })
    },
    [theme]
  )

  function start() {
    sound.prepare()
    resetGame(theme)
    setPlaying(true)
    window.scrollTo(0, 0)
  }

  async function leave() {
    const st = stateRef.current
    const inProgress = !st.gameOver && (st.score > 0 || st.ballsLeft < INITIAL_BALLS)
    if (inProgress && !(await askUser('Bỏ ván đang chơi để đổi bàn?'))) return
    sound.stop()
    setPlaying(false)
    setPaused(false)
    window.scrollTo(0, 0)
  }

  async function restart() {
    const st = stateRef.current
    const inProgress = !st.gameOver && st.score > 0
    if (inProgress && !(await askUser('Bắt đầu lại từ đầu?'))) return
    sound.prepare()
    resetGame(theme)
  }

  // Main 60fps canvas animation loop
  useEffect(() => {
    if (!playing) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = TABLE_W * dpr
    canvas.height = TABLE_H * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    let rafId = 0
    let lastTime = performance.now()

    const handleEvents = events => {
      const sfx = soundRef.current
      for (const ev of events) {
        if (ev.type === 'flipper' || ev.type === 'launch') sfx.play('flip')
        else if (
          ev.type === 'bumper' ||
          ev.type === 'slingshot' ||
          ev.type === 'target' ||
          ev.type === 'ramp' ||
          ev.type === 'rollover'
        ) {
          sfx.play('match')
        } else if (ev.type === 'multiball' || ev.type === 'rollover_complete' || ev.type === 'ball_saved') {
          sfx.play('win')
        } else if (ev.type === 'drain' || ev.type === 'game_over') {
          sfx.play('miss')
        }
      }
    }

    const frame = now => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000))
      lastTime = now

      const modalOpen = Boolean(document.querySelector('dialog[open]'))
      const hidden = document.hidden

      if (!pausedRef.current && !modalOpen && !hidden && !stateRef.current.gameOver) {
        const next = stepTable(stateRef.current, dt, controlsRef.current)
        stateRef.current = next

        // Update ball motion trails
        const activeIds = new Set(next.balls.map(b => b.id))
        for (const id of trailsRef.current.keys()) {
          if (!activeIds.has(id)) trailsRef.current.delete(id)
        }
        for (const b of next.balls) {
          let arr = trailsRef.current.get(b.id)
          if (!arr) {
            arr = []
            trailsRef.current.set(b.id, arr)
          }
          arr.push({ x: b.x, y: b.y })
          if (arr.length > 8) arr.shift()
        }

        if (next.events.length) handleEvents(next.events)

        let isNewRecord = false
        if (next.gameOver && !finishedRef.current) {
          finishedRef.current = true
          const curBest = getBest(next.theme)
          if (next.score > curBest) {
            save(bestKey(next.theme), String(next.score))
            setBest(next.score)
            isNewRecord = true
            soundRef.current.play('win')
          }
          finishGame('pinball', next.score >= 10000 ? 1 : 0)
        }

        syncHudFromState(next, isNewRecord)
      }

      drawTable(ctx, stateRef.current, trailsRef.current)
      rafId = requestAnimationFrame(frame)
    }

    rafId = requestAnimationFrame(frame)

    const onVisibility = () => {
      if (document.hidden && !stateRef.current.gameOver) setPaused(true)
    }
    const onBlur = () => {
      controlsRef.current = { left: false, right: false, plunger: false }
      setActiveBtn({ left: false, right: false, plunger: false })
    }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('blur', onBlur)

    return () => {
      cancelAnimationFrame(rafId)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('blur', onBlur)
    }
  }, [playing, bestKey, getBest, syncHudFromState])

  // Keyboard controls (Z/Left, M/Right, Space/Down, P/Esc)
  useEffect(() => {
    if (!playing) return

    const onKeyDown = e => {
      if (e.target.closest('input,select,textarea,dialog')) return
      if (document.querySelector('dialog[open]')) return
      const code = e.code
      if (!e.repeat && (code === 'KeyP' || code === 'Escape')) {
        if (!stateRef.current.gameOver) {
          e.preventDefault()
          setPaused(p => !p)
        }
        return
      }
      if (code === 'KeyZ' || code === 'ArrowLeft' || code === 'KeyA' || code === 'ShiftLeft') {
        e.preventDefault()
        soundRef.current.prepare()
        controlsRef.current.left = true
        setActiveBtn(b => (b.left ? b : { ...b, left: true }))
      } else if (
        code === 'KeyM' ||
        code === 'ArrowRight' ||
        code === 'KeyD' ||
        code === 'ShiftRight' ||
        code === 'Slash'
      ) {
        e.preventDefault()
        soundRef.current.prepare()
        controlsRef.current.right = true
        setActiveBtn(b => (b.right ? b : { ...b, right: true }))
      } else if (code === 'Space' || code === 'ArrowDown' || code === 'KeyS') {
        e.preventDefault()
        soundRef.current.prepare()
        controlsRef.current.plunger = true
        setActiveBtn(b => (b.plunger ? b : { ...b, plunger: true }))
      }
    }

    const onKeyUp = e => {
      const code = e.code
      if (code === 'KeyZ' || code === 'ArrowLeft' || code === 'KeyA' || code === 'ShiftLeft') {
        controlsRef.current.left = false
        setActiveBtn(b => (b.left ? { ...b, left: false } : b))
      } else if (
        code === 'KeyM' ||
        code === 'ArrowRight' ||
        code === 'KeyD' ||
        code === 'ShiftRight' ||
        code === 'Slash'
      ) {
        controlsRef.current.right = false
        setActiveBtn(b => (b.right ? { ...b, right: false } : b))
      } else if (code === 'Space' || code === 'ArrowDown' || code === 'KeyS') {
        controlsRef.current.plunger = false
        setActiveBtn(b => (b.plunger ? { ...b, plunger: false } : b))
      }
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [playing])

  const bindControl = key => ({
    onPointerDown: e => {
      e.preventDefault()
      e.currentTarget.setPointerCapture?.(e.pointerId)
      sound.prepare()
      controlsRef.current[key] = true
      setActiveBtn(b => (b[key] ? b : { ...b, [key]: true }))
    },
    onPointerUp: e => {
      e.preventDefault()
      controlsRef.current[key] = false
      setActiveBtn(b => (b[key] ? { ...b, [key]: false } : b))
    },
    onPointerCancel: () => {
      controlsRef.current[key] = false
      setActiveBtn(b => (b[key] ? { ...b, [key]: false } : b))
    },
  })

  if (!playing) {
    return (
      <StartScreen path="ban-bi-sat" start={start}>
        <Choices
          title="Chọn bàn chơi"
          value={theme}
          onChange={setTheme}
          options={Object.values(THEMES).map(t => [
            t.id,
            t.name,
            `${t.note} · ★ ${getBest(t.id)}`,
          ])}
        />
      </StartScreen>
    )
  }

  return (
    <main className="pb-wrap" data-theme={theme}>
      <ModeButton onClick={leave}>⚙ Đổi bàn · {THEMES[theme].name}</ModeButton>

      <header className="pb-hud" aria-label="Bảng điểm">
        <div className="pb-score-box">
          <span className="pb-score">{hud.score.toLocaleString('vi-VN')}</span>
          <span className="pb-best">★ {Math.max(best, hud.score).toLocaleString('vi-VN')}</span>
        </div>

        <div className="pb-badges">
          <span className="pb-mult" title="Hệ số nhân điểm">
            ×{hud.multiplier}
          </span>
          <span className="pb-balls" aria-label={`Còn ${hud.ballsLeft} bi`}>
            {Array.from({ length: INITIAL_BALLS }, (_, i) => (
              <span
                key={i}
                className={'pb-ball-dot' + (i >= hud.ballsLeft ? ' pb-lost' : '')}
              />
            ))}
          </span>
        </div>

        <SoundButton sound={sound} />

        <button
          type="button"
          className="pb-hud-btn"
          aria-label={paused ? 'Tiếp tục' : 'Tạm dừng'}
          disabled={hud.gameOver}
          onClick={() => setPaused(p => !p)}
        >
          {paused ? '▶' : 'Ⅱ'}
        </button>
      </header>

      <div className="pb-stage">
        <canvas
          ref={canvasRef}
          className="pb-canvas"
          aria-label={`Bàn bắn bi sắt ${THEMES[theme].name}`}
        />

        {hud.saver > 0 && !hud.gameOver && (
          <div className="pb-saver-pill" role="status">
            🛡 CỨU BI {hud.saver}s
          </div>
        )}

        {hud.charge > 0 && (
          <div className="pb-charge-bar" aria-label={`Lực bắn ${hud.charge}%`}>
            <div className="pb-charge-fill" style={{ height: `${hud.charge}%` }} />
          </div>
        )}

        {paused && !hud.gameOver && (
          <div className="pb-overlay" role="status">
            <h2>Tạm dừng</h2>
            <p>
              Điểm hiện tại: <b>{hud.score.toLocaleString('vi-VN')}</b>
            </p>
            <div className="pb-overlay-actions">
              <button type="button" className="primary" onClick={() => setPaused(false)}>
                ▶ Tiếp tục
              </button>
              <button type="button" onClick={restart}>
                ↺ Chơi lại
              </button>
            </div>
          </div>
        )}

        {hud.gameOver && (
          <div className="pb-overlay" role="status">
            <h2>Hết bi!</h2>
            {hud.newRecord && <span className="pb-record">🏆 Kỷ lục mới!</span>}
            <strong>{hud.score.toLocaleString('vi-VN')}</strong>
            <p>Kỷ lục bàn {THEMES[theme].name}: {best.toLocaleString('vi-VN')}</p>
            <div className="pb-overlay-actions">
              <button type="button" className="primary" onClick={() => resetGame(theme)}>
                ▶ Chơi lại
              </button>
              <button type="button" onClick={() => setPlaying(false)}>
                ⚙ Đổi bàn
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="pb-controls" role="group" aria-label="Điều khiển bắn bi sắt">
        <button
          type="button"
          className={'pb-btn pb-btn-flip' + (activeBtn.left ? ' pb-active' : '')}
          aria-label="Cần gạt trái"
          {...bindControl('left')}
        >
          <span>◀ Trái</span>
          <small>Z · ←</small>
        </button>

        <button
          type="button"
          className={'pb-btn pb-btn-plunger' + (activeBtn.plunger ? ' pb-active' : '')}
          aria-label="Giữ để kéo lò xo và thả để bắn bi"
          {...bindControl('plunger')}
        >
          <span>🔥 Bắn bi</span>
          <small>Space · ↓</small>
        </button>

        <button
          type="button"
          className={'pb-btn pb-btn-flip' + (activeBtn.right ? ' pb-active' : '')}
          aria-label="Cần gạt phải"
          {...bindControl('right')}
        >
          <span>Phải ▶</span>
          <small>M · →</small>
        </button>
      </div>

      <p className="pb-hint">
        Giữ Space/↓ để kéo lò xo · Gõ 3 mục tiêu cạnh trái để có MULTIBALL ×2 · Bắn lên DỐC bên phải để ăn điểm lớn
      </p>
    </main>
  )
}
