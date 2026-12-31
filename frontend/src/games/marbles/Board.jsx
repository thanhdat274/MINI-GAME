import {pixelRatio} from '../../pixels.mjs'
import {lightMode} from '../../quality'
import {calmMode} from '../../feedback.mjs'
import React, { useEffect, useRef, useState } from 'react'
import {
  CX, CY, H, LAUNCH_R, PAD, RING_R, SHOOTER_R, SKINS, TARGET_R, W,
  clampLaunchPos
} from './rules.mjs'

const PALETTES = {
  emerald: { base: '#22b573', core: '#b6f7da', swirl: '#0c5c39' },
  cobalt: { base: '#2e86de', core: '#b8dcff', swirl: '#103c75' },
  ruby: { base: '#e63e64', core: '#ffc2d1', swirl: '#7a102b' },
  amber: { base: '#f5a623', core: '#fff1b8', swirl: '#995300' },
  amethyst: { base: '#8750ec', core: '#e3d1ff', swirl: '#3c1680' },
  teal: { base: '#12a4b0', core: '#b5f3f7', swirl: '#084e54' },
  coral: { base: '#ff6b57', core: '#ffd4cc', swirl: '#992214' }
}

const MAX_DRAG = 115
const MIN_DRAG = 14
const STEP_MS = 1000 / 60

export function marbleStyle(id, fallback = SKINS[0]) {
  return SKINS.find(s => s.id === id) || PALETTES[id] || fallback
}

// Tìm điểm tiếp xúc đầu tiên theo tia ngắm để vẽ bi mờ gợi ý (ghost ball)
function raycastAim(sx, sy, angle, targets, maxDist) {
  const dx = Math.cos(angle)
  const dy = Math.sin(angle)
  let bestT = maxDist
  let hitTarget = null

  // Kiểm tra tường
  if (dx < -1e-6) bestT = Math.min(bestT, (PAD + SHOOTER_R - sx) / dx)
  else if (dx > 1e-6) bestT = Math.min(bestT, (W - PAD - SHOOTER_R - sx) / dx)
  if (dy < -1e-6) bestT = Math.min(bestT, (PAD + SHOOTER_R - sy) / dy)
  else if (dy > 1e-6) bestT = Math.min(bestT, (H - PAD - SHOOTER_R - sy) / dy)

  // Kiểm tra bi mục tiêu
  const rad = SHOOTER_R + TARGET_R
  for (const t of targets) {
    if (t.out) continue
    const ocx = sx - t.x
    const ocy = sy - t.y
    const b = ocx * dx + ocy * dy
    const c = ocx * ocx + ocy * ocy - rad * rad
    const disc = b * b - c
    if (disc < 0) continue
    const dist = -b - Math.sqrt(disc)
    if (dist > 0 && dist < bestT) {
      bestT = dist
      hitTarget = t
    }
  }

  return {
    dist: Math.max(0, bestT),
    gx: sx + dx * Math.max(0, bestT),
    gy: sy + dy * Math.max(0, bestT),
    hitTarget
  }
}

function drawMarble(ctx, x, y, r, style, spinAngle = 0, highlight = false) {
  ctx.save()
  // Bóng đổ mềm trên nền đất
  ctx.beginPath()
  ctx.ellipse(x + r * 0.22, y + r * 0.28, r * 0.96, r * 0.78, 0, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(42, 26, 12, 0.34)'
  ctx.fill()

  // Viền sáng nhịp thở nếu là bi cái đang đến lượt
  if (highlight) {
    ctx.beginPath()
    ctx.arc(x, y, r + 5.5, 0, Math.PI * 2)
    ctx.strokeStyle = 'rgba(255, 224, 92, 0.95)'
    ctx.lineWidth = 3
    ctx.setLineDash([6, 4])
    ctx.stroke()
    ctx.setLineDash([])
  }

  // Thân bi thủy tinh
  const grad = ctx.createRadialGradient(x - r * 0.32, y - r * 0.32, r * 0.12, x, y, r)
  grad.addColorStop(0, style.core)
  grad.addColorStop(0.55, style.base)
  grad.addColorStop(1, style.swirl)
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = grad
  ctx.fill()

  // Vân xoáy mắt mèo bên trong bi
  ctx.save()
  ctx.beginPath()
  ctx.arc(x, y, r - 1, 0, Math.PI * 2)
  ctx.clip()
  ctx.translate(x, y)
  ctx.rotate(spinAngle)
  ctx.beginPath()
  ctx.ellipse(0, 0, r * 0.82, r * 0.28, 0.35, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.36)'
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(0, 0, r * 0.65, r * 0.18, -0.5, 0, Math.PI * 2)
  ctx.fillStyle = style.swirl + '55'
  ctx.fill()
  ctx.restore()

  // Viền sắc nét + điểm phản chiếu ánh sáng
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(28, 22, 42, 0.65)'
  ctx.lineWidth = 1.6
  ctx.stroke()

  ctx.beginPath()
  ctx.ellipse(x - r * 0.34, y - r * 0.36, r * 0.28, r * 0.16, -0.6, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)'
  ctx.fill()
  ctx.restore()
}

function drawArena(ctx, game, canPlace) {
  // Khung gỗ viền sân đất
  ctx.fillStyle = '#6f4728'
  ctx.fillRect(0, 0, W, H)

  // Sân đất nện ấm mắt
  const ground = ctx.createRadialGradient(CX, CY, 40, CX, CY, 460)
  ground.addColorStop(0, '#ebd0a2')
  ground.addColorStop(0.68, '#d9af77')
  ground.addColorStop(1, '#c08f54')
  ctx.fillStyle = ground
  ctx.beginPath()
  ctx.roundRect(PAD, PAD, W - PAD * 2, H - PAD * 2, 18)
  ctx.fill()
  ctx.strokeStyle = '#4e3018'
  ctx.lineWidth = 4
  ctx.stroke()

  // Hạt đất li ti cố định
  ctx.fillStyle = 'rgba(92, 58, 26, 0.12)'
  for (let i = 0; i < 90; i++) {
    const px = PAD + 14 + ((i * 97) % (W - PAD * 2 - 28))
    const py = PAD + 14 + ((i * 53 + (i % 7) * 29) % (H - PAD * 2 - 28))
    ctx.fillRect(px, py, (i % 3) + 1.5, (i % 2) + 1.5)
  }

  // Vùng cát
  for (const s of game.sands || []) {
    const sg = ctx.createRadialGradient(s.x, s.y, s.r * 0.1, s.x, s.y, s.r)
    sg.addColorStop(0, 'rgba(235, 206, 134, 0.85)')
    sg.addColorStop(0.75, 'rgba(214, 174, 96, 0.65)')
    sg.addColorStop(1, 'rgba(214, 174, 96, 0)')
    ctx.beginPath()
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
    ctx.fillStyle = sg
    ctx.fill()
    ctx.beginPath()
    ctx.arc(s.x, s.y, s.r * 0.85, 0, Math.PI * 2)
    ctx.strokeStyle = 'rgba(155, 110, 42, 0.35)'
    ctx.setLineDash([4, 6])
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.setLineDash([])
  }

  // Vòng đặt bi cái ngoài
  ctx.beginPath()
  ctx.arc(CX, CY, LAUNCH_R, 0, Math.PI * 2)
  ctx.strokeStyle = canPlace ? 'rgba(255, 252, 240, 0.78)' : 'rgba(255, 252, 240, 0.25)'
  ctx.lineWidth = canPlace ? 2.6 : 1.5
  ctx.setLineDash([8, 8])
  ctx.stroke()
  ctx.setLineDash([])

  // Vòng phấn trắng chính giữa
  ctx.beginPath()
  ctx.arc(CX, CY, RING_R, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(122, 76, 36, 0.08)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(255, 253, 246, 0.94)'
  ctx.lineWidth = 5
  ctx.stroke()

  // Chấm tâm vòng
  ctx.beginPath()
  ctx.arc(CX, CY, 4, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(255, 253, 246, 0.65)'
  ctx.fill()

  // Vật cản gạch đỏ
  for (const o of game.obstacles || []) {
    ctx.save()
    ctx.fillStyle = 'rgba(42, 22, 10, 0.32)'
    ctx.beginPath()
    ctx.roundRect(o.x + 4, o.y + 5, o.w, o.h, 6)
    ctx.fill()

    ctx.fillStyle = '#b84a32'
    ctx.beginPath()
    ctx.roundRect(o.x, o.y, o.w, o.h, 6)
    ctx.fill()
    ctx.strokeStyle = '#5a2013'
    ctx.lineWidth = 2.5
    ctx.stroke()

    ctx.strokeStyle = 'rgba(255, 232, 212, 0.32)'
    ctx.lineWidth = 1.5
    if (o.w > o.h) {
      ctx.beginPath()
      ctx.moveTo(o.x + o.w / 2, o.y + 2)
      ctx.lineTo(o.x + o.w / 2, o.y + o.h - 2)
      ctx.stroke()
    } else {
      ctx.beginPath()
      ctx.moveTo(o.x + 2, o.y + o.h / 2)
      ctx.lineTo(o.x + o.w - 2, o.y + o.h / 2)
      ctx.stroke()
    }
    ctx.restore()
  }
}

export default function Board({
  game,
  canShoot,
  skins = ['jade', 'ruby'],
  aimGuide = 'full',
  playback,
  onShoot,
  sound
}) {
  const canvasRef = useRef(null)
  const [placedPos, setPlacedPos] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [kbAim, setKbAim] = useState(null)

  // Lưu trạng thái kéo trong ref để không gây re-render React mỗi khung hình trên điện thoại
  const dragRef = useRef(null)
  const particlesRef = useRef([])
  const popupsRef = useRef([])
  const trailsRef = useRef([])
  const shakeRef = useRef(0)
  const animRef = useRef(null)
  // Tiến độ diễn lại cú bắn: giữ ngoài vòng vẽ để màn hình vẽ lại giữa chừng (tin mới từ phòng, bật tắt âm, đổi bi) không chạy lại từ đầu
  const playRef = useRef({ playback: null })
  const live = useRef({})
  live.current = { skins, sound }

  const shooter = game.shooters[game.turn]
  const canPlace = canShoot && !playback && !shooter?.placed
  const shooterX = canPlace && placedPos ? placedPos.x : shooter?.x ?? CX
  const shooterY = canPlace && placedPos ? placedPos.y : shooter?.y ?? CY + LAUNCH_R

  useEffect(() => {
    setPlacedPos(null)
    dragRef.current = null
    setDragging(false)
    setKbAim(null)
  }, [game.turn, game.turns, game.total])

  function toBoard(e) {
    const canvas = canvasRef.current
    const rect = canvas.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H
    }
  }

  function onPointerDown(e) {
    if (!canShoot || playback || e.button !== 0 || dragRef.current) return
    const pt = toBoard(e)
    e.currentTarget.setPointerCapture(e.pointerId)
    setKbAim(null)

    const distShooter = Math.hypot(pt.x - shooterX, pt.y - shooterY)
    const distCenter = Math.hypot(pt.x - CX, pt.y - CY)
    const onLaunchRing = canPlace && distShooter > 42 && Math.abs(distCenter - LAUNCH_R) <= 38

    // Cho phép kéo ngắm từ BẤT KỲ ĐÂU trên sân (ngón tay không che mất bi trên điện thoại!).
    // Nếu chỉ chạm nhẹ lên vòng ngoài (không kéo) thì sẽ đổi vị trí đặt bi cái.
    dragRef.current = {
      active: true,
      id: e.pointerId,
      originX: pt.x,
      originY: pt.y,
      moved: false,
      onLaunchRing,
      angle: Math.atan2(CY - shooterY, CX - shooterX),
      power: 0,
      pullX: shooterX,
      pullY: shooterY
    }
    setDragging(true)
  }

  function onPointerMove(e) {
    const d = dragRef.current
    if (!d?.active || d.id !== e.pointerId) return
    const pt = toBoard(e)

    // Tính vector kéo ngược từ điểm chạm ban đầu (giúp kéo đủ 100% lực kể cả khi bi ở sát mép màn hình)
    const dx = d.originX - pt.x
    const dy = d.originY - pt.y
    const dist = Math.hypot(dx, dy)
    if (dist > 8) d.moved = true

    if (dist < MIN_DRAG) {
      d.power = 0
      d.pullX = shooterX
      d.pullY = shooterY
      return
    }
    const clamped = Math.min(MAX_DRAG, dist)
    const angle = Math.atan2(dy, dx)
    const power = Math.min(1, Math.max(0.08, ((clamped - MIN_DRAG) / (MAX_DRAG - MIN_DRAG)) * 0.92 + 0.08))
    d.angle = angle
    d.power = power
    d.pullX = shooterX - Math.cos(angle) * clamped
    d.pullY = shooterY - Math.sin(angle) * clamped
  }

  function releaseDrag(e, commit) {
    const d = dragRef.current
    if (!d?.active || d.id !== e.pointerId) return
    dragRef.current = null
    setDragging(false)

    if (!commit) return
    // Chạm nhẹ trên vòng xuất phát -> đặt lại bi cái ở góc đó
    if (!d.moved && d.onLaunchRing) {
      setPlacedPos(clampLaunchPos(d.originX, d.originY))
      return
    }
    if (d.power >= 0.08) {
      sound?.play('shoot', d.power)
      onShoot({ x: shooterX, y: shooterY, angle: d.angle, power: d.power })
    }
  }

  const kbRef = useRef({})
  kbRef.current = { canShoot, playback, kbAim, shooterX, shooterY, canPlace, sound, onShoot }

  useEffect(() => {
    const onKeyDown = e => {
      const { canShoot: cs, playback: pb, kbAim: ka, shooterX: sx, shooterY: sy, canPlace: cp, sound: snd, onShoot: fire } = kbRef.current
      if (!cs || pb || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || e.target.closest?.('input,select,textarea')) return
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Enter', 'a', 'A', 'd', 'D'].includes(e.key)) {
        if ((e.key === ' ' || e.key === 'Enter') && e.target.closest?.('button,a')) return
        e.preventDefault()
      } else return

      const cur = ka || { angle: Math.atan2(CY - sy, CX - sx), power: 0.72 }
      if (e.key === 'ArrowLeft') setKbAim({ ...cur, angle: cur.angle - 0.045 })
      else if (e.key === 'ArrowRight') setKbAim({ ...cur, angle: cur.angle + 0.045 })
      else if (e.key === 'ArrowUp') setKbAim({ ...cur, power: Math.min(1, cur.power + 0.05) })
      else if (e.key === 'ArrowDown') setKbAim({ ...cur, power: Math.max(0.1, cur.power - 0.05) })
      else if ((e.key === 'a' || e.key === 'A' || e.key === 'd' || e.key === 'D') && cp) {
        const a = Math.atan2(sy - CY, sx - CX) + (e.key.toLowerCase() === 'a' ? -0.14 : 0.14)
        setPlacedPos(clampLaunchPos(CX + Math.cos(a) * LAUNCH_R, CY + Math.sin(a) * LAUNCH_R))
      } else if (e.key === ' ' || e.key === 'Enter') {
        snd?.play('shoot', cur.power)
        fire({ x: sx, y: sy, angle: cur.angle, power: cur.power })
        setKbAim(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  // Vòng lặp vẽ Canvas chuẩn 60Hz (chạy mượt đúng tốc độ trên cả màn 60Hz, 120Hz và 144Hz)
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (playRef.current.playback !== playback) playRef.current = { playback, frame: 0, cursor: 0, done: false, acc: 0 }
    const play = playRef.current
    const calm = calmMode()
    let cancelled = false
    let lastTime = performance.now()
    let arena // Sân đứng yên nên chỉ vẽ một lần cho mỗi lượt.

    const spawnParticles = (x, y, color, count = 8) => {
      if (calm) return
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count + Math.random() * 0.5
        const sp = 1.4 + Math.random() * 2.8
        particlesRef.current.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, color })
      }
    }

    const addPopup = (x, y, text, color = '#fffdf6') => {
      popupsRef.current.push({ x, y, text, color, life: 1 })
    }

    const saving=lightMode()
    const render = now => {
      if (cancelled) return
      const dt = Math.min(250, now - lastTime) // Máy yếu bỏ bớt khung hình chứ không chiếu chậm lại.
      lastTime = now

      const dpr = pixelRatio(W,H,window.devicePixelRatio || 1,saving)
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr)
        canvas.height = Math.round(H * dpr)
      }

      // Tiến hành bước mô phỏng playback theo nhịp 60Hz cố định
      if (playback && !play.done) {
        play.acc += dt
        while (play.acc >= STEP_MS && !play.done) {
          play.acc -= STEP_MS
          while (play.cursor < playback.events.length && playback.events[play.cursor].step <= play.frame) {
            const ev = playback.events[play.cursor++]
            if (ev.type === 'clack') {
              const power = Math.min(1, ev.speed / 11)
              live.current.sound?.play('clack', power)
              spawnParticles(ev.x, ev.y, '#fff8d6', 6)
              if (power > 0.55) shakeRef.current = Math.max(shakeRef.current, power * 5)
            } else if (ev.type === 'wall') {
              live.current.sound?.play('wall', Math.min(1, ev.speed / 10))
              spawnParticles(ev.x, ev.y, '#e8c28e', 5)
            } else if (ev.type === 'capture') {
              live.current.sound?.play('capture', ev.count)
              spawnParticles(ev.x, ev.y, '#ffda50', 14)
              spawnParticles(ev.x, ev.y, '#fffdf6', 8)
              shakeRef.current = Math.max(shakeRef.current, 6)
              addPopup(ev.x, ev.y - 12, ev.count > 1 ? `COMBO ×${ev.count}!` : '+1 BI!', '#ffda50')
            }
          }
          const curFrame = playback.frames[Math.min(play.frame, playback.frames.length - 1)]
          if (curFrame && play.frame % 2 === 0) {
            const activeS = curFrame.shooters.find(s => s.seat === game.turn && s.active)
            if (activeS && !calm) trailsRef.current.push({ x: activeS.x, y: activeS.y, life: 0.55 })
          }
          play.frame++
          if (play.frame >= playback.frames.length) {
            play.done = true
            if (playback.foul) {
              live.current.sound?.play('foul')
              addPopup(CX, CY - 24, 'CHẾT VÒNG!', '#ff7a90')
            }
            playback.onDone?.()
          }
        }
      }

      ctx.save()
      ctx.scale(dpr, dpr)

      // Rung nhẹ sân khi va chạm mạnh
      if (!calm && shakeRef.current > 0.2) {
        const sx = (Math.random() - 0.5) * shakeRef.current
        const sy = (Math.random() - 0.5) * shakeRef.current
        ctx.translate(sx, sy)
        shakeRef.current *= 0.82
      } else {
        shakeRef.current = 0
      }

      if (!arena || arena.width !== canvas.width) {
        arena = document.createElement('canvas')
        arena.width = canvas.width
        arena.height = canvas.height
        const sheet = arena.getContext('2d')
        sheet.scale(dpr, dpr)
        drawArena(sheet, game, canPlace)
      }
      ctx.drawImage(arena, 0, 0, W, H)

      // Vệt lăn mờ phía sau bi cái
      trailsRef.current = trailsRef.current.filter(tr => {
        tr.life -= 0.035
        if (tr.life <= 0) return false
        ctx.beginPath()
        ctx.arc(tr.x, tr.y, SHOOTER_R * tr.life * 0.8, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(255, 250, 232, ${tr.life * 0.28})`
        ctx.fill()
        return true
      })

      let targets = game.targets.filter(t => !t.out)
      let shooters = game.shooters.map((s, idx) => ({
        seat: idx,
        x: idx === game.turn ? shooterX : s.x,
        y: idx === game.turn ? shooterY : s.y,
        active: idx === game.turn || s.placed
      }))

      if (playback) {
        const f = playback.frames[Math.min(play.frame, playback.frames.length - 1)]
        if (f) {
          targets = f.targets.filter(t => !t.out)
          shooters = f.shooters
        }
      }

      // Vẽ bi mục tiêu
      for (const t of targets) {
        const pal = PALETTES[t.palette] || PALETTES.emerald
        drawMarble(ctx, t.x, t.y, TARGET_R, pal, (t.x + t.y) * 0.03)
      }

      // Vẽ bi cái
      for (const s of shooters) {
        if (!s.active) continue
        const style = marbleStyle(live.current.skins[s.seat], s.seat === 0 ? SKINS[0] : SKINS[2])
        const isCurrent = s.seat === game.turn && canShoot && !playback
        drawMarble(ctx, s.x, s.y, SHOOTER_R, style, (s.x - s.y) * 0.03, isCurrent)
      }

      // Vẽ tia ngắm + bi mờ tiếp xúc (ghost ball) + thanh lực
      const d = dragRef.current
      const aim = d?.active && d.power >= 0.08 ? d : kbAim
      if (aim && canShoot && !playback) {
        const power = aim.power
        const color = power < 0.45 ? '#2ecc71' : power < 0.78 ? '#ffda50' : '#ff5268'
        const maxLen = aimGuide === 'short' ? 165 : 340
        const ray = raycastAim(shooterX, shooterY, aim.angle, targets, maxLen)

        // Dây kéo ná phía sau bi cái
        if (d?.active) {
          ctx.beginPath()
          ctx.moveTo(shooterX, shooterY)
          ctx.lineTo(d.pullX, d.pullY)
          ctx.strokeStyle = color
          ctx.lineWidth = 4.5
          ctx.lineCap = 'round'
          ctx.stroke()

          ctx.beginPath()
          ctx.arc(d.pullX, d.pullY, 7.5, 0, Math.PI * 2)
          ctx.fillStyle = color
          ctx.fill()
          ctx.strokeStyle = '#201d35'
          ctx.lineWidth = 2
          ctx.stroke()
        }

        // Tia ngắm chính
        ctx.beginPath()
        ctx.moveTo(shooterX + Math.cos(aim.angle) * (SHOOTER_R + 3), shooterY + Math.sin(aim.angle) * (SHOOTER_R + 3))
        ctx.lineTo(ray.gx, ray.gy)
        ctx.strokeStyle = 'rgba(255, 253, 246, 0.92)'
        ctx.lineWidth = 3
        ctx.setLineDash([7, 7])
        ctx.stroke()
        ctx.setLineDash([])

        // Vòng bi mờ tại điểm va chạm + hướng văng của bi mục tiêu
        if (ray.hitTarget) {
          ctx.beginPath()
          ctx.arc(ray.gx, ray.gy, SHOOTER_R, 0, Math.PI * 2)
          ctx.strokeStyle = 'rgba(255, 253, 246, 0.72)'
          ctx.lineWidth = 2
          ctx.stroke()

          const deflectAngle = Math.atan2(ray.hitTarget.y - ray.gy, ray.hitTarget.x - ray.gx)
          const arrowLen = aimGuide === 'short' ? 38 : 68
          ctx.beginPath()
          ctx.moveTo(ray.hitTarget.x, ray.hitTarget.y)
          ctx.lineTo(ray.hitTarget.x + Math.cos(deflectAngle) * arrowLen, ray.hitTarget.y + Math.sin(deflectAngle) * arrowLen)
          ctx.strokeStyle = '#ffda50'
          ctx.lineWidth = 3
          ctx.stroke()
        }

        // Nhãn % lực gọn cạnh bi cái
        const pct = Math.round(power * 100) + '%'
        const lx = Math.max(46, Math.min(W - 46, shooterX - Math.cos(aim.angle) * 44))
        const ly = Math.max(36, Math.min(H - 24, shooterY - Math.sin(aim.angle) * 44))
        ctx.fillStyle = 'rgba(32, 29, 53, 0.9)'
        ctx.beginPath()
        ctx.roundRect(lx - 26, ly - 13, 52, 24, 10)
        ctx.fill()
        ctx.fillStyle = color
        ctx.font = 'bold 13px Arial, sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(pct, lx, ly - 1)
      }

      // Hạt va chạm
      particlesRef.current = particlesRef.current.filter(p => {
        p.x += p.vx
        p.y += p.vy
        p.vx *= 0.92
        p.vy *= 0.92
        p.life -= 0.045
        if (p.life <= 0) return false
        ctx.globalAlpha = p.life
        ctx.fillStyle = p.color
        ctx.beginPath()
        ctx.arc(p.x, p.y, 3.2 * p.life, 0, Math.PI * 2)
        ctx.fill()
        ctx.globalAlpha = 1
        return true
      })

      // Chữ nổi
      popupsRef.current = popupsRef.current.filter(pop => {
        pop.y -= 0.85
        pop.life -= 0.02
        if (pop.life <= 0) return false
        ctx.save()
        ctx.globalAlpha = Math.min(1, pop.life * 1.4)
        ctx.font = '900 18px Arial, sans-serif'
        ctx.textAlign = 'center'
        ctx.lineWidth = 4
        ctx.strokeStyle = '#201d35'
        ctx.strokeText(pop.text, pop.x, pop.y)
        ctx.fillStyle = pop.color
        ctx.fillText(pop.text, pop.x, pop.y)
        ctx.restore()
        return true
      })

      ctx.restore()

      const keepLooping =
        Boolean(playback) ||
        Boolean(dragRef.current?.active) ||
        particlesRef.current.length > 0 ||
        popupsRef.current.length > 0 ||
        trailsRef.current.length > 0 ||
        shakeRef.current > 0.2

      if (keepLooping) {
        animRef.current = requestAnimationFrame(render)
      }
    }

    animRef.current = requestAnimationFrame(render)
    return () => {
      cancelled = true
      if (animRef.current) cancelAnimationFrame(animRef.current)
    }
  }, [game, shooterX, shooterY, dragging, kbAim, playback, canShoot, canPlace, skins.join(), aimGuide])

  return <div className="mb-stage">
    <canvas
      ref={canvasRef}
      className={`mb-canvas ${canShoot && !playback ? 'ready' : ''} ${dragging ? 'dragging' : ''}`}
      tabIndex={canShoot ? 0 : -1}
      role="application"
      aria-label="Sân bắn bi. Chạm giữ và kéo ngược ở bất kỳ đâu trên sân để canh góc và lực, hoặc dùng phím mũi tên và phím Cách để bắn."
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={e => releaseDrag(e, true)}
      onPointerCancel={e => releaseDrag(e, false)}
      onLostPointerCapture={e => releaseDrag(e, false)}
    />
    {canShoot && !playback && !dragging && <p className="mb-tip">
      {canPlace
        ? 'Chạm lên vòng nét đứt để đổi chỗ bi cái · Kéo ngược ở bất kỳ đâu trên sân để ngắm & bắn'
        : 'Kéo ngược ở bất kỳ đâu trên sân để canh góc và lực · Thả gần điểm chạm để hủy'}
    </p>}
  </div>
}
