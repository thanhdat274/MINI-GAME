import React, { useEffect, useRef, useState } from 'react'
import {
  BALL_R,
  BORDER,
  COURSE_H,
  COURSE_W,
  HOLE_R,
  MAX_POWER,
  getMoverRect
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

    // Outer wooden border
    ctx.fillStyle = '#7c4d25'
    ctx.fillRect(0, 0, COURSE_W, COURSE_H)

    // Fairway base + mowed stripes
    ctx.fillStyle = '#3ea152'
    ctx.fillRect(BORDER, BORDER, COURSE_W - BORDER * 2, COURSE_H - BORDER * 2)
    ctx.fillStyle = '#4ab15e'
    const stripeW = 48
    for (let x = BORDER; x < COURSE_W - BORDER; x += stripeW * 2) {
      ctx.fillRect(x, BORDER, Math.min(stripeW, COURSE_W - BORDER - x), COURSE_H - BORDER * 2)
    }

    // Inner rail bevel
    ctx.strokeStyle = '#2b7a3c'
    ctx.lineWidth = 4
    ctx.strokeRect(BORDER + 2, BORDER + 2, COURSE_W - BORDER * 2 - 4, COURSE_H - BORDER * 2 - 4)

    // Ice zones
    for (const r of course.ice) {
      roundRect(ctx, r.x, r.y, r.w, r.h, 14)
      ctx.fillStyle = 'rgba(186, 238, 255, 0.82)'
      ctx.fill()
      ctx.strokeStyle = '#7bc8e6'
      ctx.lineWidth = 3
      ctx.stroke()
      // Subtle shine lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(r.x + 18, r.y + r.h - 18)
      ctx.lineTo(r.x + r.w - 18, r.y + 18)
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
      roundRect(ctx, r.x, r.y, r.w, r.h, 20)
      ctx.fillStyle = '#ebd08a'
      ctx.fill()
      ctx.strokeStyle = '#c9a353'
      ctx.lineWidth = 3
      ctx.stroke()
      ctx.fillStyle = '#d8b66c'
      for (let sx = r.x + 18; sx < r.x + r.w - 14; sx += 26) {
        for (let sy = r.y + 18; sy < r.y + r.h - 14; sy += 24) {
          ctx.beginPath()
          ctx.arc(sx, sy, 2, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }

    // Water hazards
    for (const r of course.water) {
      roundRect(ctx, r.x, r.y, r.w, r.h, 14)
      ctx.fillStyle = '#2b95d6'
      ctx.fill()
      ctx.strokeStyle = '#1b6fa3'
      ctx.lineWidth = 3
      ctx.stroke()
      // Ripples
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)'
      ctx.lineWidth = 2
      const shift = Math.sin(time * 2.2) * 6
      ctx.beginPath()
      ctx.moveTo(r.x + 22 + shift, r.y + 30)
      ctx.lineTo(r.x + 62 + shift, r.y + 30)
      ctx.moveTo(r.x + r.w - 76 - shift, r.y + r.h - 28)
      ctx.lineTo(r.x + r.w - 28 - shift, r.y + r.h - 28)
      ctx.stroke()
    }

    // Portals
    for (const p of course.portals) {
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
        ctx.restore()
      }
      drawPortal(p.ax, p.ay, '#9b5cff')
      drawPortal(p.bx, p.by, '#ff8f3f')
    }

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
      ctx.fillStyle = '#8b5a2b'
      ctx.fill()
      ctx.strokeStyle = '#5a3618'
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

    // Diagonal segments
    for (const s of course.segments) {
      ctx.save()
      ctx.strokeStyle = '#8b5a2b'
      ctx.lineWidth = 10
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(s.x1, s.y1)
      ctx.lineTo(s.x2, s.y2)
      ctx.stroke()
      ctx.strokeStyle = '#b9824f'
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
        aria-label={`Sân golf hố ${course.id}: ${course.name}`}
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
