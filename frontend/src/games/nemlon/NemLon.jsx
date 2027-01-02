import React, { useCallback, useEffect, useRef, useState } from 'react'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import StartScreen, { Choices } from '../../StartScreen'
import { askUser } from '../../ask'
import { finishGame } from '../../results'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  GROUND_Y,
  MAX_PULL,
  POWER_SCALE,
  SLING_X,
  SLING_Y,
  STAGES,
  TURN_GOAL,
  WORLD_H,
  WORLD_W,
  freshGame,
  isSettled,
  nextStage,
  predictTrajectory,
  settleThrow,
  stepPhysics,
  throwSandal,
} from './rules.mjs'
import './nemlon.css'

// Ván đang có thứ để mất: đã ném dở, đang nối chuỗi hoặc đang giữa các lượt.
function inProgress(g) {
  if (g.phase === 'flying') return true
  if (g.mode === 'endless' && g.streak > 0 && g.phase !== 'lost') return true
  if (g.mode === 'turns') return g.phase !== 'won' && g.turn > 0
  return g.phase === 'aiming' && g.sandalsLeft < g.sandalsTotal
}

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v)

function readJson(key, fallback) {
  try {
    const raw = read(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

// Vẽ chiếc dép tổ ong (tâm tại 0, 0).
function drawSandal(ctx, x, y, angle, scale = 1) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  ctx.scale(scale, scale)

  // Đế dép vàng kem
  ctx.beginPath()
  ctx.roundRect(-27, -12, 54, 24, 11)
  ctx.fillStyle = '#fff5c4'
  ctx.fill()
  ctx.lineWidth = 2.6
  ctx.strokeStyle = '#201d35'
  ctx.stroke()

  // Lòng dép vàng nhẹ
  ctx.beginPath()
  ctx.roundRect(-23, -8.5, 46, 17, 8)
  ctx.fillStyle = '#ffe27a'
  ctx.fill()

  // Quai dép trắng ngà
  ctx.beginPath()
  ctx.roundRect(-10, -12, 26, 24, 7)
  ctx.fillStyle = '#fffdf4'
  ctx.fill()
  ctx.lineWidth = 2.2
  ctx.strokeStyle = '#201d35'
  ctx.stroke()

  // Lỗ tổ ong
  ctx.fillStyle = '#201d35'
  const holes = [
    [-4, -6], [3, -6], [10, -6],
    [-1, 0], [6, 0],
    [-4, 6], [3, 6], [10, 6],
  ]
  for (const [hx, hy] of holes) {
    ctx.beginPath()
    ctx.arc(hx, hy, 1.8, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.restore()
}

function drawCan(ctx, can) {
  ctx.save()
  ctx.translate(can.x, can.y)
  ctx.rotate(can.angle)

  const hw = can.w / 2
  const hh = can.h / 2

  let bodyColor = can.color
  let stripeColor = '#fffdf6'
  if (can.kind === 'gold') {
    bodyColor = '#ffda50'
    stripeColor = '#fff4b8'
  } else if (can.kind === 'bomb') {
    bodyColor = '#e84142'
    stripeColor = '#ffda50'
  } else if (can.kind === 'steel') {
    bodyColor = can.hp > 1 ? '#8d99ae' : '#64748b'
    stripeColor = '#cbd5e1'
  }

  // Thân lon
  ctx.beginPath()
  ctx.roundRect(-hw, -hh, can.w, can.h, 4)
  ctx.fillStyle = bodyColor
  ctx.fill()
  ctx.lineWidth = 2.4
  ctx.strokeStyle = '#201d35'
  ctx.stroke()

  // Viền kim loại trên & dưới
  ctx.fillStyle = '#e2e8f0'
  ctx.fillRect(-hw + 1, -hh + 1, can.w - 2, 5)
  ctx.fillRect(-hw + 1, hh - 6, can.w - 2, 5)
  ctx.strokeStyle = '#201d35'
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.moveTo(-hw, -hh + 6)
  ctx.lineTo(hw, -hh + 6)
  ctx.moveTo(-hw, hh - 6)
  ctx.lineTo(hw, hh - 6)
  ctx.stroke()

  // Ánh sáng bóng dọc thân lon
  ctx.fillStyle = 'rgba(255,255,255,0.28)'
  ctx.fillRect(-hw + 4, -hh + 7, 6, can.h - 14)

  // Ký hiệu đặc biệt theo loại lon
  if (can.kind === 'gold') {
    ctx.fillStyle = '#201d35'
    ctx.font = '900 13px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('×2', 0, 1)
  } else if (can.kind === 'bomb') {
    ctx.fillStyle = '#ffda50'
    ctx.beginPath()
    ctx.arc(0, 1, 9, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#201d35'
    ctx.lineWidth = 1.6
    ctx.stroke()
    ctx.fillStyle = '#201d35'
    ctx.font = '900 12px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('!', 0, 1.5)
  } else if (can.kind === 'steel') {
    // Đinh tán 4 góc
    ctx.fillStyle = '#334155'
    for (const [rx, ry] of [[-hw + 6, -hh + 12], [hw - 6, -hh + 12], [-hw + 6, hh - 12], [hw - 6, hh - 12]]) {
      ctx.beginPath()
      ctx.arc(rx, ry, 2, 0, Math.PI * 2)
      ctx.fill()
    }
    if (can.hp <= 1) {
      // Vết móp sau phát đầu
      ctx.strokeStyle = '#201d35'
      ctx.lineWidth = 2.2
      ctx.beginPath()
      ctx.moveTo(-8, -8)
      ctx.lineTo(1, 0)
      ctx.lineTo(-5, 7)
      ctx.lineTo(7, 11)
      ctx.stroke()
    } else {
      ctx.fillStyle = '#1e293b'
      ctx.font = '900 11px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('HP2', 0, 1)
    }
  } else {
    ctx.fillStyle = stripeColor
    ctx.fillRect(-hw + 3, -5, can.w - 6, 10)
  }

  ctx.restore()
}

function drawScene(ctx, state, drag, fx, time) {
  // 1. Nền trời chiều sân nhà
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y)
  sky.addColorStop(0, '#5ec2ff')
  sky.addColorStop(0.68, '#d9f2ff')
  sky.addColorStop(1, '#ffe4a8')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, WORLD_W, WORLD_H)

  // Mặt trời & mây trôi nhẹ theo hướng gió
  ctx.fillStyle = '#fff5b8'
  ctx.beginPath()
  ctx.arc(690, 74, 34, 0, Math.PI * 2)
  ctx.fill()

  const drift = ((time * (state.wind * 0.25 + 8)) % (WORLD_W + 160) + (WORLD_W + 160)) % (WORLD_W + 160) - 80
  ctx.fillStyle = 'rgba(255,255,255,0.75)'
  for (const [cx, cy, r] of [[drift, 86, 20], [(drift + 310) % (WORLD_W + 120) - 60, 62, 16], [(drift + 560) % (WORLD_W + 120) - 60, 112, 18]]) {
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.arc(cx + r * 0.9, cy - 4, r * 0.85, 0, Math.PI * 2)
    ctx.arc(cx + r * 1.7, cy + 2, r * 0.72, 0, Math.PI * 2)
    ctx.fill()
  }

  // Tường rào & mái ngói làng quê phía xa
  ctx.fillStyle = '#e7b58a'
  ctx.fillRect(0, GROUND_Y - 58, WORLD_W, 58)
  ctx.fillStyle = '#c86442'
  ctx.beginPath()
  ctx.moveTo(40, GROUND_Y - 58)
  ctx.lineTo(130, GROUND_Y - 102)
  ctx.lineTo(235, GROUND_Y - 58)
  ctx.closePath()
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(470, GROUND_Y - 58)
  ctx.lineTo(570, GROUND_Y - 96)
  ctx.lineTo(680, GROUND_Y - 58)
  ctx.closePath()
  ctx.fill()

  // Mặt sân gạch đỏ
  ctx.fillStyle = '#c96b43'
  ctx.fillRect(0, GROUND_Y, WORLD_W, WORLD_H - GROUND_Y)
  ctx.strokeStyle = '#a34f2d'
  ctx.lineWidth = 1.5
  for (let gx = 0; gx < WORLD_W; gx += 48) {
    ctx.beginPath()
    ctx.moveTo(gx, GROUND_Y)
    ctx.lineTo(gx - 18, WORLD_H)
    ctx.stroke()
  }
  ctx.strokeStyle = '#201d35'
  ctx.lineWidth = 3.5
  ctx.beginPath()
  ctx.moveTo(0, GROUND_Y)
  ctx.lineTo(WORLD_W, GROUND_Y)
  ctx.stroke()

  // Vạch ném (vẽ phấn trắng trên sân)
  ctx.strokeStyle = 'rgba(255,253,246,0.85)'
  ctx.lineWidth = 3
  ctx.setLineDash([7, 6])
  ctx.beginPath()
  ctx.moveTo(SLING_X + 54, GROUND_Y + 4)
  ctx.lineTo(SLING_X + 38, WORLD_H - 4)
  ctx.stroke()
  ctx.setLineDash([])

  // 2. Cờ đo gió ở giữa sân
  const poleX = 338
  const poleTop = 104
  ctx.strokeStyle = '#4a3a2c'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(poleX, GROUND_Y)
  ctx.lineTo(poleX, poleTop)
  ctx.stroke()
  ctx.fillStyle = '#ffda50'
  ctx.beginPath()
  ctx.arc(poleX, poleTop, 5, 0, Math.PI * 2)
  ctx.fill()

  const windNorm = clamp(state.wind / 130, -1, 1)
  const flagLen = 18 + Math.abs(windNorm) * 44
  const flagDir = windNorm === 0 ? 1 : Math.sign(windNorm)
  const wave = Math.sin(time * (4 + Math.abs(windNorm) * 8)) * (2 + Math.abs(windNorm) * 6)
  ctx.beginPath()
  ctx.moveTo(poleX, poleTop + 4)
  ctx.quadraticCurveTo(
    poleX + flagDir * flagLen * 0.55,
    poleTop + 8 + wave,
    poleX + flagDir * flagLen,
    poleTop + (windNorm === 0 ? 22 : 12 + wave * 0.7),
  )
  ctx.lineTo(poleX, poleTop + 26)
  ctx.closePath()
  ctx.fillStyle = state.wind === 0 ? '#94a3b8' : state.wind < 0 ? '#ef4444' : '#10b981'
  ctx.fill()
  ctx.strokeStyle = '#201d35'
  ctx.lineWidth = 2
  ctx.stroke()

  // 3. Các bệ gỗ đỡ lon
  for (const p of state.platforms) {
    // Chân bệ
    ctx.fillStyle = '#7c4720'
    ctx.strokeStyle = '#201d35'
    ctx.lineWidth = 2.5
    const legH = GROUND_Y - (p.y + p.h)
    ctx.fillRect(p.x + 14, p.y + p.h, 12, legH)
    ctx.strokeRect(p.x + 14, p.y + p.h, 12, legH)
    ctx.fillRect(p.x + p.w - 26, p.y + p.h, 12, legH)
    ctx.strokeRect(p.x + p.w - 26, p.y + p.h, 12, legH)

    // Mặt bệ
    ctx.beginPath()
    ctx.roundRect(p.x, p.y, p.w, p.h, 5)
    ctx.fillStyle = '#b97136'
    ctx.fill()
    ctx.lineWidth = 2.8
    ctx.strokeStyle = '#201d35'
    ctx.stroke()
  }

  // 4. Vòng ngắm & dây kéo tại vị trí ném
  if (state.phase === 'aiming') {
    // Vòng chuẩn
    ctx.beginPath()
    ctx.arc(SLING_X, SLING_Y, 16, 0, Math.PI * 2)
    ctx.strokeStyle = 'rgba(32,29,53,0.32)'
    ctx.lineWidth = 2.5
    ctx.setLineDash([5, 5])
    ctx.stroke()
    ctx.setLineDash([])

    if (drag.active) {
      const pullX = SLING_X + drag.dx
      const pullY = SLING_Y + drag.dy
      const vx = -drag.dx * POWER_SCALE
      const vy = -drag.dy * POWER_SCALE

      // Đường quỹ đạo chấm bi
      const pts = predictTrajectory(state, vx, vy, 18, 0.044)
      for (let i = 0; i < pts.length; i++) {
        const pt = pts[i]
        const alpha = 1 - i / (pts.length + 2)
        const rad = 4.6 - i * 0.14
        ctx.beginPath()
        ctx.arc(pt.x, pt.y, Math.max(2, rad), 0, Math.PI * 2)
        ctx.fillStyle = `rgba(255,253,246,${alpha.toFixed(2)})`
        ctx.fill()
        ctx.strokeStyle = `rgba(32,29,53,${(alpha * 0.85).toFixed(2)})`
        ctx.lineWidth = 1.5
        ctx.stroke()
      }

      // Dây kéo đàn hồi
      ctx.beginPath()
      ctx.moveTo(SLING_X, SLING_Y)
      ctx.lineTo(pullX, pullY)
      ctx.strokeStyle = '#ffda50'
      ctx.lineWidth = 5
      ctx.lineCap = 'round'
      ctx.stroke()
      ctx.strokeStyle = '#201d35'
      ctx.lineWidth = 2
      ctx.stroke()

      const aimAngle = Math.atan2(vy, vx)
      drawSandal(ctx, pullX, pullY, aimAngle, 1)
    } else {
      // Dép chờ ném nhấp nhô nhẹ
      const bob = Math.sin(time * 3.2) * 3.5
      drawSandal(ctx, SLING_X, SLING_Y + bob, -0.22, 1)
    }
  }

  // 5. Các lon thiếc
  for (const can of state.cans) {
    if (can.exploded && can.y > WORLD_H + 40) continue
    drawCan(ctx, can)
  }

  // 6. Vệt bay & chiếc dép đang bay
  if (state.sandal && state.sandal.alive) {
    const tr = state.sandal.trail
    for (let i = 0; i < tr.length; i++) {
      const a = (i + 1) / (tr.length + 2)
      ctx.beginPath()
      ctx.arc(tr[i].x, tr[i].y, 2 + a * 3.5, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(255,253,246,${(a * 0.7).toFixed(2)})`
      ctx.fill()
    }
    drawSandal(ctx, state.sandal.x, state.sandal.y, state.sandal.angle, 1)
  }

  // 7. Sóng nổ, tia lửa & chữ điểm bay lên
  for (const ring of fx.rings) {
    ctx.beginPath()
    ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2)
    ctx.strokeStyle = `rgba(255,218,80,${ring.alpha.toFixed(2)})`
    ctx.lineWidth = 6 * ring.alpha
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(ring.x, ring.y, ring.r * 0.65, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(232,65,66,${(ring.alpha * 0.35).toFixed(2)})`
    ctx.fill()
  }

  for (const sp of fx.sparks) {
    ctx.fillStyle = sp.color
    ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife)
    ctx.beginPath()
    ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1

  for (const pop of fx.pops) {
    const a = Math.max(0, Math.min(1, pop.life / 0.85))
    ctx.save()
    ctx.globalAlpha = a
    ctx.font = `900 ${pop.big ? 24 : 18}px system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.lineWidth = 4
    ctx.strokeStyle = '#201d35'
    ctx.strokeText(pop.text, pop.x, pop.y)
    ctx.fillStyle = pop.color
    ctx.fillText(pop.text, pop.x, pop.y)
    ctx.restore()
  }
}

export default function NemLon({ player }) {
  const sound = useSounds('nemlon')

  const storagePrefix = `nemlon-v1:${player?.type || 'g'}:${player?.name || 'guest'}`
  const clearedKey = `${storagePrefix}:cleared`

  const [cleared, setCleared] = useState(() => readJson(clearedKey, {}))
  const [mode, setMode] = useState(() => (['endless', 'turns'].includes(read('nemlon:mode')) ? read('nemlon:mode') : 'stages'))
  const [people, setPeople] = useState(() => (read('nemlon:people') === '2' ? 2 : 1))
  const bestKey = `${storagePrefix}:best:${mode}`
  const [bestScore, setBestScore] = useState(() => Number(read(bestKey)) || 0)
  useEffect(() => setBestScore(Number(read(bestKey)) || 0), [bestKey])
  const [selectedStage, setSelectedStage] = useState(() => {
    const saved = readJson(clearedKey, {})
    const firstOpen = STAGES.findIndex(s => !saved[s.id])
    return firstOpen === -1 ? 0 : firstOpen
  })
  const [playing, setPlaying] = useState(false)
  const [paused, setPaused] = useState(false)
  const [game, setGame] = useState(() => freshGame({ mode: 'stages', stageIndex: 0 }))
  const [dragHud, setDragHud] = useState({ active: false, power: 0, angle: 0 })

  const canvasRef = useRef(null)
  const stateRef = useRef(game)
  const pausedRef = useRef(paused)
  const dragRef = useRef({ active: false, pointerId: null, dx: 0, dy: 0 })
  const fxRef = useRef({ sparks: [], rings: [], pops: [] })
  const reportedRef = useRef(false)

  stateRef.current = game
  pausedRef.current = paused

  const updateBest = useCallback((scoreVal) => {
    if (scoreVal > bestScore) {
      setBestScore(scoreVal)
      save(bestKey, String(scoreVal))
    }
  }, [bestKey, bestScore])

  const recordClear = useCallback((stageId, stars) => {
    const prev = readJson(clearedKey, {})
    const next = { ...prev, [stageId]: Math.max(prev[stageId] || 0, stars) }
    save(clearedKey, JSON.stringify(next))
    setCleared(next)
  }, [clearedKey])

  const resetFx = () => {
    fxRef.current = { sparks: [], rings: [], pops: [] }
  }

  const spawnEventsFx = useCallback((events) => {
    const fx = fxRef.current
    for (const ev of events) {
      if (ev.type === 'throw') {
        sound.play('flip')
      } else if (ev.type === 'hit' || ev.type === 'dent') {
        sound.play(ev.type === 'dent' ? 'miss' : 'flip')
        const count = ev.type === 'dent' ? 10 : 8
        const col = ev.type === 'dent' ? '#e2e8f0' : '#ffda50'
        for (let i = 0; i < count; i++) {
          const ang = Math.random() * Math.PI * 2
          const spd = 70 + Math.random() * 170
          fx.sparks.push({ x: ev.x, y: ev.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 40, r: 2.5 + Math.random() * 2.5, life: 0.45, maxLife: 0.45, color: col })
        }
        if (ev.type === 'dent') {
          fx.pops.push({ x: ev.x, y: ev.y - 20, text: 'KENG!', color: '#e2e8f0', life: 0.85, big: false })
        }
      } else if (ev.type === 'explode') {
        sound.play('match')
        fx.rings.push({ x: ev.x, y: ev.y, r: 16, alpha: 1 })
        for (let i = 0; i < 24; i++) {
          const ang = Math.random() * Math.PI * 2
          const spd = 120 + Math.random() * 290
          fx.sparks.push({
            x: ev.x,
            y: ev.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 60,
            r: 3 + Math.random() * 4,
            life: 0.65,
            maxLife: 0.65,
            color: i % 2 ? '#ffda50' : '#ff5e57',
          })
        }
        fx.pops.push({ x: ev.x, y: ev.y - 24, text: 'BÙM!', color: '#ffda50', life: 1.0, big: true })
      } else if (ev.type === 'knock') {
        sound.play('match')
        fx.pops.push({
          x: clamp(ev.x, 40, WORLD_W - 40),
          y: clamp(ev.y - 16, 40, GROUND_Y - 12),
          text: `+${ev.points}`,
          color: ev.kind === 'gold' ? '#ffda50' : '#ffffff',
          life: 0.95,
          big: ev.kind === 'gold',
        })
      }
    }
  }, [sound])

  const startPlay = useCallback((nextMode = mode, stageIdx = selectedStage) => {
    sound.prepare()
    save('nemlon:mode', nextMode)
    save('nemlon:people', String(people))
    resetFx()
    dragRef.current = { active: false, pointerId: null, dx: 0, dy: 0 }
    setDragHud({ active: false, power: 0, angle: 0 })
    reportedRef.current = false
    setPaused(false)
    setGame(freshGame({ mode: nextMode, stageIndex: stageIdx, wave: 1, score: 0, streak: 0, players: people }))
    setPlaying(true)
    window.scrollTo(0, 0)
  }, [mode, selectedStage, people, sound])

  const restartStage = useCallback(async () => {
    if (inProgress(stateRef.current) && !await askUser('Bỏ lượt đang chơi để chơi lại từ đầu?')) return
    resetFx()
    dragRef.current = { active: false, pointerId: null, dx: 0, dy: 0 }
    setDragHud({ active: false, power: 0, angle: 0 })
    reportedRef.current = false
    setPaused(false)
    const cur = stateRef.current
    if (cur.mode === 'endless') {
      setGame(freshGame({ mode: 'endless', wave: 1, score: 0, streak: 0 }))
    } else if (cur.mode === 'turns') {
      setGame(freshGame({ mode: 'turns', players: cur.players }))
    } else {
      setGame(freshGame({ mode: 'stages', stageIndex: cur.stageIndex, score: 0 }))
    }
  }, [])

  const goNextStage = useCallback(() => {
    resetFx()
    dragRef.current = { active: false, pointerId: null, dx: 0, dy: 0 }
    setDragHud({ active: false, power: 0, angle: 0 })
    reportedRef.current = false
    setPaused(false)
    const nxt = nextStage(stateRef.current)
    if (nxt.mode === 'stages') setSelectedStage(nxt.stageIndex)
    setGame(nxt)
  }, [])

  const leaveToMenu = useCallback(async () => {
    const cur = stateRef.current
    if (inProgress(cur) && !await askUser('Bỏ lượt đang chơi để đổi chế độ?')) return
    sound.stop()
    setPlaying(false)
    setPaused(false)
    window.scrollTo(0, 0)
  }, [sound])

  // Chuyển đổi tọa độ con trỏ sang tọa độ thế giới 800x520.
  const toWorld = (clientX, clientY) => {
    const canvas = canvasRef.current
    if (!canvas) return { x: SLING_X, y: SLING_Y }
    const rect = canvas.getBoundingClientRect()
    return {
      x: ((clientX - rect.left) / rect.width) * WORLD_W,
      y: ((clientY - rect.top) / rect.height) * WORLD_H,
    }
  }

  const updateDragFromClient = (clientX, clientY) => {
    const pt = toWorld(clientX, clientY)
    let dx = pt.x - SLING_X
    let dy = pt.y - SLING_Y
    const dist = Math.hypot(dx, dy)
    if (dist > MAX_PULL) {
      dx = (dx / dist) * MAX_PULL
      dy = (dy / dist) * MAX_PULL
    }
    dragRef.current.dx = dx
    dragRef.current.dy = dy
    const power = Math.round((Math.min(dist, MAX_PULL) / MAX_PULL) * 100)
    const angle = Math.round((-Math.atan2(-dy, -dx) * 180) / Math.PI)
    setDragHud({ active: true, power, angle })
  }

  const onPointerDown = (e) => {
    const cur = stateRef.current
    if (cur.phase !== 'aiming' || pausedRef.current || document.querySelector('dialog[open]')) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    dragRef.current = { active: true, pointerId: e.pointerId, dx: 0, dy: 0 }
    updateDragFromClient(e.clientX, e.clientY)
  }

  const onPointerMove = (e) => {
    if (!dragRef.current.active || dragRef.current.pointerId !== e.pointerId) return
    updateDragFromClient(e.clientX, e.clientY)
  }

  const cancelDrag = () => {
    dragRef.current = { active: false, pointerId: null, dx: 0, dy: 0 }
    setDragHud({ active: false, power: 0, angle: 0 })
  }

  const onPointerUp = (e) => {
    if (!dragRef.current.active || dragRef.current.pointerId !== e.pointerId) return
    const { dx, dy } = dragRef.current
    dragRef.current = { active: false, pointerId: null, dx: 0, dy: 0 }
    setDragHud({ active: false, power: 0, angle: 0 })

    const pullDist = Math.hypot(dx, dy)
    if (pullDist < 16) return // Thả quá gần tâm thì hủy ném

    const vx = -dx * POWER_SCALE
    const vy = -dy * POWER_SCALE
    const launched = throwSandal(stateRef.current, vx, vy)
    if (launched !== stateRef.current) {
      spawnEventsFx(launched.events)
      stateRef.current = launched
      setGame(launched)
    }
  }

  // Phím tắt P (tạm dừng) và R (chơi lại).
  useEffect(() => {
    if (!playing) return
    const onKey = (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]') || e.target.closest?.('input,select,textarea')) return
      if (e.code === 'KeyP') {
        const cur = stateRef.current
        if (cur.phase === 'aiming' || cur.phase === 'flying') {
          e.preventDefault()
          setPaused(p => !p)
        }
      } else if (e.code === 'KeyR') {
        e.preventDefault()
        restartStage()
      }
    }
    const onHide = () => {
      if (document.hidden && ['aiming', 'flying'].includes(stateRef.current.phase)) setPaused(true)
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('visibilitychange', onHide)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('visibilitychange', onHide)
    }
  }, [playing, restartStage])

  // Vòng lặp 60fps: vật lý + hiệu ứng + vẽ Canvas.
  useEffect(() => {
    if (!playing) return
    let rafId = 0
    let lastTs = performance.now()

    const tick = (ts) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000))
      lastTs = ts

      const dialogOpen = Boolean(document.querySelector('dialog[open]'))
      const frozen = pausedRef.current || dialogOpen

      if (!frozen) {
        let cur = stateRef.current
        if (cur.phase === 'flying') {
          const stepped = stepPhysics(cur, rawDt)
          if (stepped.events.length) spawnEventsFx(stepped.events)

          if (isSettled(stepped)) {
            const settled = settleThrow(stepped)
            stateRef.current = settled
            setGame(settled)

            if (settled.mode === 'turns') {
              const last = settled.lastThrow
              sound.play(settled.phase === 'won' ? 'win' : last.knocked ? 'match' : 'miss')
              fxRef.current.pops.push({
                x: WORLD_W / 2, y: 150, big: true, life: 1.4,
                color: last.sweep ? '#ffda50' : '#ffffff',
                text: last.sweep ? `SẠCH THÁP +${last.points}` : `+${last.points}`,
              })
              // Hai người chung máy thì không biết ai thắng nên không ghi kỷ lục hay hồ sơ.
              if (settled.phase === 'won' && settled.players === 1 && !reportedRef.current) {
                reportedRef.current = true
                updateBest(settled.score)
                finishGame('nemlon', settled.score >= TURN_GOAL ? 1 : 0)
              }
            } else if (settled.phase === 'won') {
              sound.play('win')
              updateBest(settled.score)
              if (settled.mode === 'stages') {
                recordClear(STAGES[settled.stageIndex].id, settled.stars)
                if (!reportedRef.current) {
                  reportedRef.current = true
                  finishGame('nemlon', 1)
                }
              }
            } else if (settled.phase === 'lost') {
              sound.play('miss')
              updateBest(settled.score)
              if (!reportedRef.current) {
                reportedRef.current = true
                finishGame('nemlon', settled.mode === 'endless' && settled.streak >= 2 ? 1 : -1)
              }
            }
          } else {
            stateRef.current = stepped
            // Cập nhật HUD khi điểm hoặc số lon đổi
            if (stepped.score !== cur.score || stepped.throwKnocked !== cur.throwKnocked) {
              setGame(stepped)
            }
          }
        }

        // Cập nhật hiệu ứng hạt
        const fx = fxRef.current
        for (let i = fx.sparks.length - 1; i >= 0; i--) {
          const s = fx.sparks[i]
          s.vy += 420 * rawDt
          s.x += s.vx * rawDt
          s.y += s.vy * rawDt
          s.life -= rawDt
          if (s.life <= 0) fx.sparks.splice(i, 1)
        }
        for (let i = fx.rings.length - 1; i >= 0; i--) {
          const r = fx.rings[i]
          r.r += 340 * rawDt
          r.alpha -= 2.4 * rawDt
          if (r.alpha <= 0) fx.rings.splice(i, 1)
        }
        for (let i = fx.pops.length - 1; i >= 0; i--) {
          const p = fx.pops[i]
          p.y -= 42 * rawDt
          p.life -= rawDt
          if (p.life <= 0) fx.pops.splice(i, 1)
        }
      }

      // Vẽ khung hình lên Canvas
      const canvas = canvasRef.current
      if (canvas) {
        const dpr = Math.min(2, window.devicePixelRatio || 1)
        const targetW = Math.round(WORLD_W * dpr)
        const targetH = Math.round(WORLD_H * dpr)
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW
          canvas.height = targetH
        }
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.save()
          ctx.scale(dpr, dpr)
          drawScene(ctx, stateRef.current, dragRef.current, fxRef.current, ts / 1000)
          ctx.restore()
        }
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [playing, recordClear, sound, spawnEventsFx, updateBest])

  const clearedCount = Object.keys(cleared).length
  const totalStars = Object.values(cleared).reduce((a, b) => a + b, 0)

  if (!playing) {
    return (
      <StartScreen path="nem-lon" start={() => startPlay(mode, selectedStage)}>
        <Choices
          title="Chế độ chơi"
          value={mode}
          onChange={setMode}
          options={[
            ['stages', '🎯 12 màn vượt ải', '3 chiếc dép mỗi màn'],
            ['turns', '🏅 Tính điểm theo lượt', 'Mỗi lượt một tháp, một dép'],
            ['endless', '♾️ Vô tận', 'Tính điểm chuỗi liên hoàn'],
          ]}
        />
        {mode === 'turns' && (
          <Choices
            title="Số người"
            value={people}
            onChange={setPeople}
            columns={2}
            options={[
              [1, '1 người', `10 lượt, mốc ${TURN_GOAL} điểm`],
              [2, '2 người cùng máy', 'Mỗi người 6 lượt'],
            ]}
          />
        )}
        {mode === 'stages' && (
          <div className="entry-choices">
            <h2>Chọn màn · {clearedCount}/{STAGES.length} màn ({totalStars}/{STAGES.length * 3} ⭐)</h2>
            <div role="group" aria-label="Chọn màn chơi" className="nl-stages">
              {STAGES.map((st, idx) => {
                const s = cleared[st.id] || 0
                return (
                  <button
                    type="button"
                    key={st.id}
                    aria-pressed={idx === selectedStage}
                    onClick={() => setSelectedStage(idx)}
                  >
                    <span>Màn {st.id}</span>
                    <small>{s ? '★'.repeat(s) + '☆'.repeat(3 - s) : 'Chưa qua'}</small>
                  </button>
                )
              })}
            </div>
          </div>
        )}
        <p className="entry-note">
          {mode === 'stages'
            ? `Màn ${STAGES[selectedStage].id}: ${STAGES[selectedStage].name} — ${STAGES[selectedStage].hint}`
            : mode === 'turns' && people === 2
              ? 'Hai người lần lượt ném cùng một tháp. Ai nhiều điểm hơn thì thắng.'
              : `🏆 Kỷ lục điểm cao nhất: ${bestScore} điểm`}
        </p>
      </StartScreen>
    )
  }

  const standingCount = game.cans.filter(c => !c.down).length
  const windLabel = game.wind === 0
    ? 'Lặng gió'
    : `${game.wind < 0 ? '⬅ Ngược' : '➡ Xuôi'} ${Math.abs(game.wind)}`
  const isTurns = game.mode === 'turns'
  const turnText = `Lượt ${Math.floor(game.turn / game.players) + 1}/${game.turnsTotal / game.players}`
  const isFinalStage = game.mode === 'stages' && game.stageIndex === STAGES.length - 1

  return (
    <main className="nl-game">
      <div className="nl-bar">
        <ModeButton onClick={leaveToMenu}>
          ⚙ Đổi chế độ · {game.mode === 'stages' ? `Màn ${game.stageIndex + 1}/12` : isTurns ? `Tính điểm · ${game.players} người` : `Đợt ${game.wave}`}
        </ModeButton>
        {(game.phase === 'aiming' || game.phase === 'flying') && (
          <button type="button" className="mode-switch" onClick={() => setPaused(p => !p)}>
            {paused ? '▶ Tiếp tục' : '⏸ Dừng'}
          </button>
        )}
        <button type="button" className="mode-switch" onClick={restartStage}>Chơi lại</button>
        <SoundButton sound={sound} />
      </div>

      <section className="nl-hud" aria-label="Thông số ván chơi">
        <div className="nl-stat">
          <small>{game.mode === 'stages' ? 'Màn chơi' : isTurns ? (game.players === 2 ? `Người ${game.player + 1} ném` : 'Lượt ném') : 'Chuỗi đợt'}</small>
          <strong>{game.mode === 'stages' ? `${game.stageIndex + 1}/${STAGES.length}` : isTurns ? turnText.slice(5) : `🔥 ${game.streak}`}</strong>
        </div>
        <div className="nl-stat nl-stat-sandals">
          <small>{isTurns && game.players === 2 ? 'Người 1 – Người 2' : 'Dép còn lại'}</small>
          <strong aria-label={isTurns && game.players === 2 ? undefined : `Còn ${game.sandalsLeft} chiếc dép`}>
            {isTurns && game.players === 2
              ? [0, 1].map(i => (i === game.player ? game.score : game.scores[i])).join(' – ')
              : '🩴'.repeat(game.sandalsLeft) + '·'.repeat(Math.max(0, game.sandalsTotal - game.sandalsLeft))}
          </strong>
        </div>
        <div className="nl-stat">
          <small>Lon còn / Điểm</small>
          <strong>{standingCount} · {game.score}</strong>
        </div>
        <div className="nl-stat nl-stat-wind">
          <small>Gió sân</small>
          <strong>{windLabel}</strong>
        </div>
      </section>

      <div
        className={`nl-stage-wrap${game.phase === 'aiming' ? ' nl-aiming' : ''}${dragHud.active ? ' nl-dragging' : ''}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={cancelDrag}
      >
        <canvas ref={canvasRef} className="nl-canvas" aria-label={`Sân chơi Ném lon: ${game.stageName}`} />

        {game.phase === 'aiming' && !paused && (
          <div className="nl-tip-pill">
            <span>{dragHud.active ? 'Thả tay để ném dép!' : 'Kéo lùi chiếc dép để ngắm và ném'}</span>
            {dragHud.active && <span className="nl-power-badge">Lực {dragHud.power}%</span>}
          </div>
        )}

        {paused && (game.phase === 'aiming' || game.phase === 'flying') && (
          <div className="nl-overlay" role="alert">
            <h2>Đang tạm dừng</h2>
            <p>Nhấn P hoặc bấm Tiếp tục để ném tiếp nhé.</p>
            <div className="nl-overlay-actions">
              <button type="button" className="primary" onClick={() => setPaused(false)}>▶ Tiếp tục</button>
              <button type="button" onClick={restartStage}>Chơi lại</button>
            </div>
          </div>
        )}

        {game.phase === 'won' && isTurns && (
          <div className="nl-overlay" role="alert">
            <h2>
              {game.players === 1
                ? game.score >= TURN_GOAL ? '🏆 Tay ném cừ khôi!' : 'Hết lượt ném!'
                : game.scores[0] === game.scores[1]
                  ? 'Hòa nhau!'
                  : `🏆 Người ${game.scores[0] > game.scores[1] ? 1 : 2} thắng!`}
            </h2>
            <p>
              {game.players === 1
                ? <>Tổng điểm: <strong>{game.score}</strong> (Kỷ lục: {Math.max(bestScore, game.score)}). Mốc thắng là {TURN_GOAL} điểm.</>
                : <>Người 1: <strong>{game.scores[0]}</strong> · Người 2: <strong>{game.scores[1]}</strong></>}
            </p>
            <div className="nl-overlay-actions">
              <button type="button" className="primary" onClick={restartStage}>Chơi lại</button>
              <button type="button" onClick={leaveToMenu}>Đổi chế độ</button>
            </div>
          </div>
        )}

        {game.phase === 'won' && !isTurns && (
          <div className="nl-overlay" role="alert">
            <h2>{isFinalStage ? '🏆 Phá đảo Ném lon!' : game.mode === 'endless' ? `🎉 Qua đợt ${game.wave}!` : `🎉 Qua màn ${game.stageIndex + 1}!`}</h2>
            {game.mode === 'stages' && (
              <div className="nl-stars" aria-label={`Đạt ${game.stars} trên 3 sao`}>
                {'★'.repeat(game.stars)}{'☆'.repeat(3 - game.stars)}
              </div>
            )}
            <p>
              Tổng điểm: <strong>{game.score}</strong>
              {game.stageBonus > 0 ? ` (Thưởng dép dư +${game.stageBonus})` : ''}
              {game.mode === 'endless' ? ` · Chuỗi ${game.streak} đợt liên tiếp!` : ''}
            </p>
            <div className="nl-overlay-actions">
              {(!isFinalStage || game.mode === 'endless') && (
                <button type="button" className="primary" onClick={goNextStage}>
                  {game.mode === 'endless' ? `Đợt ${game.wave + 1} ▶` : `Màn ${game.stageIndex + 2} ▶`}
                </button>
              )}
              <button type="button" className={isFinalStage ? 'primary' : ''} onClick={restartStage}>Chơi lại</button>
            </div>
          </div>
        )}

        {game.phase === 'lost' && (
          <div className="nl-overlay" role="alert">
            <h2>Hết dép rồi! 🩴</h2>
            <p>
              Còn {standingCount} lon chưa đổ. Điểm đạt được: <strong>{game.score}</strong> (Kỷ lục: {Math.max(bestScore, game.score)}).
            </p>
            <div className="nl-overlay-actions">
              <button type="button" className="primary" onClick={restartStage}>Thử lại ngay</button>
              <button type="button" onClick={leaveToMenu}>Đổi chế độ</button>
            </div>
          </div>
        )}
      </div>

      <div className="nl-caption">
        <p>{game.stageName} — {game.hint}</p>
        <div className="nl-legend" aria-label="Chú thích các loại lon">
          <span className="nl-chip"><i className="nl-dot nl-dot-gold" /> Vàng ×2</span>
          <span className="nl-chip"><i className="nl-dot nl-dot-bomb" /> Pháo nổ</span>
          <span className="nl-chip"><i className="nl-dot nl-dot-steel" /> Sắt 2 hit</span>
        </div>
      </div>
    </main>
  )
}
