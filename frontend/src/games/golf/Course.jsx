import React, { useEffect, useRef, useState } from 'react'
import { THEMES, decorOf } from './themes.mjs'
import {
  BALL_R,
  BORDER,
  COURSE_H,
  COURSE_W,
  HOLE_R,
  MAX_POWER,
  SPINNER_HALF,
  WELL_CORE,
  getMoverRect,
  spinnerArms
} from './rules.mjs'

const MAX_DRAG = 140

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

// Vẽ đường bao của một vùng: chữ nhật bo góc hoặc hình tròn.
function zonePath(ctx, z, radius) {
  if (!z.r) return roundRect(ctx, z.x, z.y, z.w, z.h, Math.min(radius, z.w / 2, z.h / 2))
  ctx.beginPath()
  ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2)
}

function boxOf(z) {
  return z.r ? { x: z.x - z.r, y: z.y - z.r, w: z.r * 2, h: z.r * 2 } : z
}

function landPath(ctx, course) {
  ctx.beginPath()
  if (!course.outline) return ctx.rect(BORDER, BORDER, COURSE_W - BORDER * 2, COURSE_H - BORDER * 2)
  course.outline.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.closePath()
}

export default function Course({
  course,
  players,
  balls,
  turn,
  time,
  canAim,
  onShoot
}) {
  const canvasRef = useRef(null)
  const dragRef = useRef(null)
  const [aim, setAim] = useState(null) // { angle, power }
  const kbRef = useRef({})
  kbRef.current = { canAim, aim, balls, turn, course, onShoot }

  useEffect(() => {
    if (!canAim) { dragRef.current = null; setAim(null) }
  }, [canAim])

  useEffect(() => {
    const onKey = e => {
      const { canAim: ok, aim: cur, balls: bs, turn: t, course: c, onShoot: fire } = kbRef.current
      if (e.code === 'Escape' && (dragRef.current || cur)) {
        e.preventDefault()
        dragRef.current = null
        setAim(null)
        return
      }
      if (!ok || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || e.target.closest?.('input,select,textarea')) return
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        if (e.code === 'Space' && e.target.closest?.('button,a')) return
        e.preventDefault()
        const ball = bs[t]
        if (!ball || ball.inHole) return
        const base = cur || { angle: Math.atan2(c.hole.y - ball.y, c.hole.x - ball.x), power: MAX_POWER * 0.5 }
        if (e.code === 'ArrowLeft') setAim({ ...base, angle: base.angle - (e.shiftKey ? 0.015 : 0.05) })
        else if (e.code === 'ArrowRight') setAim({ ...base, angle: base.angle + (e.shiftKey ? 0.015 : 0.05) })
        else if (e.code === 'ArrowUp') setAim({ ...base, power: Math.min(MAX_POWER, base.power + 0.6) })
        else if (e.code === 'ArrowDown') setAim({ ...base, power: Math.max(0.8, base.power - 0.6) })
        else if (e.code === 'Space' && !e.repeat && base.power >= 0.8) {
          setAim(null)
          fire(base.angle, base.power)
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function toCourseCoords(e) {
    const rect = canvasRef.current.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) / rect.width) * COURSE_W,
      y: ((e.clientY - rect.top) / rect.height) * COURSE_H
    }
  }

  function handlePointerDown(e) {
    if (!canAim) return
    const ball = balls[turn]
    if (!ball || ball.inHole) return
    const pt = toCourseCoords(e)
    // Allow dragging from near the ball, or anywhere on the canvas for mobile ease
    dragRef.current = { startX: pt.x, startY: pt.y, pointerId: e.pointerId }
    e.currentTarget.setPointerCapture(e.pointerId)
    setAim({ angle: 0, power: 0 })
  }

  function handlePointerMove(e) {
    if (!dragRef.current || e.pointerId !== dragRef.current.pointerId) return
    const pt = toCourseCoords(e)
    const dx = dragRef.current.startX - pt.x
    const dy = dragRef.current.startY - pt.y
    const dist = Math.hypot(dx, dy)
    if (dist < 6) {
      setAim({ angle: 0, power: 0 })
      return
    }
    const power = Math.min(MAX_POWER, (Math.min(dist, MAX_DRAG) / MAX_DRAG) * MAX_POWER)
    setAim({ angle: Math.atan2(dy, dx), power })
  }

  function handlePointerUp(e) {
    if (!dragRef.current || e.pointerId !== dragRef.current.pointerId) return
    try { e.currentTarget.releasePointerCapture(e.pointerId) } catch {}
    const currentAim = aim
    dragRef.current = null
    setAim(null)
    if (currentAim && currentAim.power >= 0.8) {
      onShoot(currentAim.angle, currentAim.power)
    }
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    if (canvas.width !== COURSE_W * dpr || canvas.height !== COURSE_H * dpr) {
      canvas.width = COURSE_W * dpr
      canvas.height = COURSE_H * dpr
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const theme = THEMES[course.map]

    // Khung cảnh ngoài sân
    ctx.fillStyle = theme.outside
    ctx.fillRect(0, 0, COURSE_W, COURSE_H)
    if (course.outline) {
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      for (const d of decorOf(course)) {
        ctx.font = `${d.size}px sans-serif`
        ctx.fillStyle = theme.speck
        ctx.fillText(d.icon, d.x, d.y)
      }
    }

    // Thành sân: viền dày nằm dưới, mặt sân phủ lên trên
    ctx.lineJoin = 'round'
    landPath(ctx, course)
    ctx.strokeStyle = theme.railDark
    ctx.lineWidth = course.outline ? 24 : 48
    ctx.stroke()
    ctx.strokeStyle = theme.rail
    ctx.lineWidth = course.outline ? 18 : 42
    ctx.stroke()

    ctx.save()
    landPath(ctx, course)
    ctx.clip()
    ctx.fillStyle = theme.grass
    ctx.fillRect(0, 0, COURSE_W, COURSE_H)
    ctx.fillStyle = theme.stripe
    for (let x = BORDER; x < COURSE_W; x += 96) ctx.fillRect(x, 0, 48, COURSE_H)

    // Ice zones
    for (const r of course.ice) {
      zonePath(ctx, r, 14)
      ctx.fillStyle = 'rgba(186, 238, 255, 0.82)'
      ctx.fill()
      ctx.strokeStyle = '#7bc8e6'
      ctx.lineWidth = 3
      ctx.stroke()
      // Subtle shine lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)'
      ctx.lineWidth = 2
      ctx.beginPath()
      const b = boxOf(r)
      ctx.moveTo(b.x + b.w * 0.25, b.y + b.h * 0.7)
      ctx.lineTo(b.x + b.w * 0.7, b.y + b.h * 0.25)
      ctx.stroke()
    }

    // Slopes with directional arrows
    for (const s of course.slopes) {
      roundRect(ctx, s.x, s.y, s.w, s.h, 10)
      ctx.fillStyle = 'rgba(255, 244, 150, 0.18)'
      ctx.fill()
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)'
      ctx.lineWidth = 1.5
      ctx.stroke()

      const ang = Math.atan2(s.ay, s.ax)
      ctx.save()
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)'
      ctx.lineWidth = 2.5
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      for (let gx = s.x + 28; gx < s.x + s.w - 14; gx += 46) {
        for (let gy = s.y + 28; gy < s.y + s.h - 14; gy += 46) {
          ctx.save()
          ctx.translate(gx, gy)
          ctx.rotate(ang)
          ctx.beginPath()
          ctx.moveTo(-8, -6)
          ctx.lineTo(4, 0)
          ctx.lineTo(-8, 6)
          ctx.stroke()
          ctx.restore()
        }
      }
      ctx.restore()
    }

    // Sand bunkers
    for (const r of course.sand) {
      zonePath(ctx, r, 20)
      ctx.fillStyle = '#ebd08a'
      ctx.fill()
      ctx.strokeStyle = '#c9a353'
      ctx.lineWidth = 3
      ctx.stroke()
      ctx.fillStyle = '#d8b66c'
      const b = boxOf(r)
      for (let sx = b.x + 18; sx < b.x + b.w - 14; sx += 26) {
        for (let sy = b.y + 18; sy < b.y + b.h - 14; sy += 24) {
          if (r.r && Math.hypot(sx - r.x, sy - r.y) > r.r - 6) continue
          ctx.beginPath()
          ctx.arc(sx, sy, 2, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }

    // Water hazards
    for (const r of course.water) {
      zonePath(ctx, r, 14)
      ctx.fillStyle = theme.water
      ctx.fill()
      ctx.strokeStyle = theme.waterEdge
      ctx.lineWidth = 3
      ctx.stroke()
      // Ripples
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)'
      ctx.lineWidth = 2
      const b = boxOf(r)
      const shift = Math.sin(time * 2.2) * 5
      const wave = Math.min(30, b.w * 0.35)
      ctx.beginPath()
      for (let wy = b.y + b.h * 0.3, n = 0; wy < b.y + b.h - 8; wy += 46, n++) {
        const wx = b.x + b.w * (n % 2 ? 0.62 : 0.38) + (n % 2 ? -shift : shift)
        ctx.moveTo(wx - wave / 2, wy)
        ctx.lineTo(wx + wave / 2, wy)
      }
      ctx.stroke()
    }

    // Băng tăng tốc: mũi tên chạy theo hướng đẩy
    for (const s of course.boosts) {
      roundRect(ctx, s.x, s.y, s.w, s.h, 10)
      ctx.fillStyle = 'rgba(255, 176, 32, 0.4)'
      ctx.fill()
      ctx.strokeStyle = '#ffb020'
      ctx.lineWidth = 3
      ctx.stroke()
      ctx.save()
      ctx.clip()
      ctx.translate(s.x + s.w / 2, s.y + s.h / 2)
      ctx.rotate(Math.atan2(s.ay, s.ax))
      ctx.strokeStyle = '#fff3c4'
      ctx.lineWidth = 5
      const slide = (time * 45) % 30
      for (let gx = -120; gx < 120; gx += 30) {
        ctx.beginPath()
        ctx.moveTo(gx + slide - 8, -16)
        ctx.lineTo(gx + slide + 6, 0)
        ctx.lineTo(gx + slide - 8, 16)
        ctx.stroke()
      }
      ctx.restore()
    }

    // Vùng hút và vùng đẩy
    for (const w of course.wells) {
      const pull = w.pull > 0
      ctx.save()
      const color = pull ? (course.map === 'sea' ? '#0d5f96' : '#7a3cff') : '#ff6fb5'
      const glow = ctx.createRadialGradient(w.x, w.y, 4, w.x, w.y, w.r)
      glow.addColorStop(0, color)
      glow.addColorStop(1, 'rgba(255, 255, 255, 0)')
      ctx.fillStyle = glow
      ctx.globalAlpha = 0.75
      ctx.beginPath()
      ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)'
      ctx.lineWidth = 2
      const flow = (time * 0.35) % 1
      for (let i = 0; i < 3; i++) {
        const k = (i + (pull ? 1 - flow : flow)) / 3
        ctx.globalAlpha = 0.7 * (1 - k)
        ctx.beginPath()
        ctx.arc(w.x, w.y, Math.max(2, w.r * k), time + i, time + i + 5)
        ctx.stroke()
      }
      ctx.globalAlpha = 1
      ctx.beginPath()
      ctx.arc(w.x, w.y, pull ? WELL_CORE : 9, 0, Math.PI * 2)
      ctx.fillStyle = pull ? '#0b0716' : '#ffd1e8'
      ctx.fill()
      ctx.stroke()
      ctx.restore()
    }

    // Portals
    course.portals.forEach((p, n) => {
      const pulse = 1 + Math.sin(time * 4) * 0.08
      const drawPortal = (x, y, color) => {
        ctx.save()
        ctx.beginPath()
        ctx.arc(x, y, p.r * pulse, 0, Math.PI * 2)
        ctx.fillStyle = color
        ctx.globalAlpha = 0.25
        ctx.fill()
        ctx.globalAlpha = 1
        ctx.lineWidth = 4
        ctx.strokeStyle = color
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(x, y, p.r * 0.55, 0, Math.PI * 2)
        ctx.fillStyle = '#18142c'
        ctx.fill()
        if (course.portals.length > 1) {
          ctx.fillStyle = '#ffffff'
          ctx.font = 'bold 18px sans-serif'
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.fillText(n + 1, x, y + 1)
        }
        ctx.restore()
      }
      drawPortal(p.ax, p.ay, '#9b5cff')
      drawPortal(p.bx, p.by, '#ff8f3f')
    })

    ctx.restore() // hết phần cắt theo mặt sân

    // Tee marker
    ctx.save()
    ctx.beginPath()
    ctx.arc(course.tee.x, course.tee.y, 16, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.restore()

    // Hole cup
    ctx.save()
    ctx.beginPath()
    ctx.arc(course.hole.x, course.hole.y, HOLE_R, 0, Math.PI * 2)
    ctx.fillStyle = '#141e16'
    ctx.fill()
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 2.5
    ctx.stroke()
    ctx.restore()

    // Walls
    for (const w of course.walls) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)'
      roundRect(ctx, w.x + 3, w.y + 4, w.w, w.h, 6)
      ctx.fill()
      roundRect(ctx, w.x, w.y, w.w, w.h, 6)
      ctx.fillStyle = theme.wall
      ctx.fill()
      ctx.strokeStyle = theme.wallEdge
      ctx.lineWidth = 2.5
      ctx.stroke()
    }

    // Moving obstacles
    for (const m of course.movers) {
      const r = getMoverRect(m, time)
      ctx.fillStyle = 'rgba(0,0,0,0.24)'
      roundRect(ctx, r.x + 3, r.y + 4, r.w, r.h, 6)
      ctx.fill()
      roundRect(ctx, r.x, r.y, r.w, r.h, 6)
      ctx.fillStyle = '#d94848'
      ctx.fill()
      ctx.strokeStyle = '#7f1d1d'
      ctx.lineWidth = 2.5
      ctx.stroke()
    }

    // Cánh quay
    for (const s of course.spinners) {
      ctx.save()
      ctx.lineCap = 'round'
      for (const [color, width] of [['#7f1d1d', SPINNER_HALF * 2], ['#f05252', SPINNER_HALF * 2 - 5]]) {
        ctx.strokeStyle = color
        ctx.lineWidth = width
        ctx.beginPath()
        for (const tip of spinnerArms(s, time)) {
          ctx.moveTo(s.x, s.y)
          ctx.lineTo(tip.x, tip.y)
        }
        ctx.stroke()
      }
      ctx.beginPath()
      ctx.arc(s.x, s.y, 11, 0, Math.PI * 2)
      ctx.fillStyle = '#ffda50'
      ctx.fill()
      ctx.strokeStyle = '#7f1d1d'
      ctx.lineWidth = 3
      ctx.stroke()
      ctx.restore()
    }

    // Diagonal segments
    for (const s of course.segments) {
      ctx.save()
      ctx.strokeStyle = theme.wall
      ctx.lineWidth = 10
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(s.x1, s.y1)
      ctx.lineTo(s.x2, s.y2)
      ctx.stroke()
      ctx.strokeStyle = theme.wallLight
      ctx.lineWidth = 4
      ctx.stroke()
      ctx.restore()
    }

    // Bumpers
    for (const b of course.bumpers) {
      ctx.save()
      ctx.beginPath()
      ctx.arc(b.x, b.y, b.r + 2, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(0,0,0,0.2)'
      ctx.fill()
      ctx.beginPath()
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2)
      ctx.fillStyle = '#ff6b35'
      ctx.fill()
      ctx.lineWidth = 4
      ctx.strokeStyle = '#fff3d6'
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(b.x, b.y, b.r * 0.45, 0, Math.PI * 2)
      ctx.fillStyle = '#ffda50'
      ctx.fill()
      ctx.restore()
    }

    // Balls (draw non-active first, active on top)
    balls.forEach((b, i) => {
      if (b.inHole || i === turn) return
      ctx.save()
      ctx.globalAlpha = 0.65
      ctx.beginPath()
      ctx.arc(b.x, b.y, BALL_R, 0, Math.PI * 2)
      ctx.fillStyle = players[i]?.color || '#ffffff'
      ctx.fill()
      ctx.strokeStyle = '#201d35'
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.restore()
    })

    const active = balls[turn]
    if (active && !active.inHole) {
      // Aiming guide
      if (aim && aim.power > 0.4) {
        const len = 36 + (aim.power / MAX_POWER) * 150
        const tx = active.x + Math.cos(aim.angle) * len
        const ty = active.y + Math.sin(aim.angle) * len
        ctx.save()
        ctx.setLineDash([7, 7])
        ctx.strokeStyle = '#ffffff'
        ctx.lineWidth = 3
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(active.x, active.y)
        ctx.lineTo(tx, ty)
        ctx.stroke()
        ctx.setLineDash([])
        // Power ring
        const pct = aim.power / MAX_POWER
        ctx.strokeStyle = pct > 0.78 ? '#ef4444' : pct > 0.45 ? '#f59e0b' : '#22c55e'
        ctx.lineWidth = 4
        ctx.beginPath()
        ctx.arc(active.x, active.y, BALL_R + 8, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2)
        ctx.stroke()
        ctx.restore()
      } else if (canAim) {
        const ring = BALL_R + 6 + Math.sin(time * 5) * 2
        ctx.save()
        ctx.strokeStyle = 'rgba(255,255,255,0.65)'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(active.x, active.y, ring, 0, Math.PI * 2)
        ctx.stroke()
        ctx.restore()
      }

      // Active ball shadow & body
      ctx.save()
      ctx.beginPath()
      ctx.arc(active.x + 2, active.y + 3, BALL_R, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(0,0,0,0.28)'
      ctx.fill()
      ctx.beginPath()
      ctx.arc(active.x, active.y, BALL_R, 0, Math.PI * 2)
      ctx.fillStyle = players[turn]?.color || '#ffffff'
      ctx.fill()
      ctx.strokeStyle = '#201d35'
      ctx.lineWidth = 2.5
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(active.x - 3, active.y - 3, 2.5, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(255,255,255,0.75)'
      ctx.fill()
      ctx.restore()
    }

    // Flagstick (fade slightly if ball is very close)
    const activeDist = active ? Math.hypot(active.x - course.hole.x, active.y - course.hole.y) : 999
    ctx.save()
    ctx.globalAlpha = activeDist < 55 ? 0.45 : 1
    ctx.strokeStyle = '#fffdf6'
    ctx.lineWidth = 3.5
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(course.hole.x, course.hole.y)
    ctx.lineTo(course.hole.x, course.hole.y - 52)
    ctx.stroke()
    const wave = Math.sin(time * 4) * 3
    ctx.fillStyle = '#e63e64'
    ctx.beginPath()
    ctx.moveTo(course.hole.x + 1, course.hole.y - 52)
    ctx.lineTo(course.hole.x + 30, course.hole.y - 42 + wave)
    ctx.lineTo(course.hole.x + 1, course.hole.y - 30)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = '#201d35'
    ctx.lineWidth = 1.8
    ctx.stroke()
    ctx.restore()
  }, [course, players, balls, turn, time, canAim, aim])

  return (
    <div className="golf-board-wrap">
      <canvas
        ref={canvasRef}
        className={`golf-canvas ${canAim ? 'is-aiming' : ''}`}
        aria-label={`Sân golf: ${course.name}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      />
      {aim && aim.power >= 0.8 && (
        <div className="golf-power-badge" aria-live="off">
          Lực {Math.round((aim.power / MAX_POWER) * 100)}%
        </div>
      )}
    </div>
  )
}
