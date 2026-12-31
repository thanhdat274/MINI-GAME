import {pixelRatio} from '../../pixels.mjs'
import {lightMode} from '../../quality'
import {calmMode} from '../../feedback.mjs'
import React, { useEffect, useRef } from 'react'
import { getSkin, getSegmentColor } from './skins.mjs'
import { portalOpen } from './maps.mjs'
import { TEAMS } from './engine.mjs'

const POWERUP_META = {
  magnet: { color: '#c084fc', glow: 'rgba(192, 132, 252, 0.55)', label: '🧲' },
  shield: { color: '#38bdf8', glow: 'rgba(56, 189, 248, 0.55)', label: '🛡️' },
  double: { color: '#facc15', glow: 'rgba(250, 204, 21, 0.55)', label: '2×' },
  turbo:  { color: '#fb7185', glow: 'rgba(251, 113, 133, 0.55)', label: '⚡' },
}

const HEX_SIZE = 74
const MAGNET_BEAM_DIST_SQ = 265 * 265
const FOOD_PALETTE = [
  '#38bdf8',
  '#4ade80',
  '#facc15',
  '#fb7185',
  '#c084fc',
  '#fb923c',
  '#2dd4bf',
  '#f472b6',
]

function resolveFoodColor(raw) {
  if (typeof raw === 'string' && raw.length > 0) return raw
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return FOOD_PALETTE[Math.abs(Math.floor(raw)) % FOOD_PALETTE.length]
  }
  return '#38bdf8'
}

// Offscreen pre-rendered radial glow sprites (zero ctx.shadowBlur overhead)
const glowSpriteCache = new Map()

function getGlowSprite(color) {
  let sprite = glowSpriteCache.get(color)
  if (sprite) return sprite
  if (typeof document === 'undefined') return null
  const size = 64
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const gctx = c.getContext('2d')
  if (!gctx) return null
  const half = size / 2
  const grad = gctx.createRadialGradient(half, half, 2, half, half, half)
  grad.addColorStop(0, '#ffffff')
  grad.addColorStop(0.28, color)
  grad.addColorStop(0.6, color + '55')
  grad.addColorStop(1, color + '00')
  gctx.fillStyle = grad
  gctx.fillRect(0, 0, size, size)
  if (glowSpriteCache.size > 48) {
    glowSpriteCache.clear()
  }
  glowSpriteCache.set(color, c)
  return c
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v))
}

function isTouchDevice() {
  if (typeof window === 'undefined') return false
  return Boolean(
    window.matchMedia?.('(pointer: coarse)')?.matches ||
    (navigator.maxTouchPoints && navigator.maxTouchPoints > 0)
  )
}

// Lưới lục giác lặp đều nên chỉ vẽ một mảnh rồi lát kín màn hình, khỏi kẻ lại từng cạnh mỗi khung hình.
// Mỗi ô vẽ 3 cạnh, 3 cạnh còn lại là của ô bên cạnh.
const HEX_DX = HEX_SIZE * 1.5
const HEX_DY = HEX_SIZE * Math.sqrt(3)
const HEX_SHARP = 2
let hexTile = null

function hexPattern(ctx) {
  if (hexTile) return hexTile
  const tile = document.createElement('canvas')
  tile.width = Math.round(HEX_DX * 2 * HEX_SHARP)
  tile.height = Math.round(HEX_DY * HEX_SHARP)
  const sx = tile.width / (HEX_DX * 2)
  const sy = tile.height / HEX_DY
  const t = tile.getContext('2d')
  t.scale(sx, sy)
  t.strokeStyle = 'rgba(92, 114, 195, 0.12)'
  t.lineWidth = 1.2
  t.beginPath()
  for (let col = -1; col < 4; col++) {
    for (let row = -2; row < 3; row++) {
      const cx = col * HEX_DX
      const cy = row * HEX_DY + (col & 1 ? HEX_DY * 0.5 : 0)
      t.moveTo(cx + HEX_SIZE, cy)
      t.lineTo(cx + HEX_SIZE / 2, cy + HEX_DY / 2)
      t.lineTo(cx - HEX_SIZE / 2, cy + HEX_DY / 2)
      t.lineTo(cx - HEX_SIZE, cy)
    }
  }
  t.stroke()
  hexTile = ctx.createPattern(tile, 'repeat')
  hexTile.setTransform(new DOMMatrix([1 / sx, 0, 0, 1 / sy, 0, 0]))
  return hexTile
}

function drawHexGrid(ctx, camX, camY, viewW, viewH, zoom) {
  ctx.fillStyle = hexPattern(ctx)
  ctx.fillRect(camX - viewW / zoom / 2 - 40, camY - viewH / zoom / 2 - 40, viewW / zoom + 80, viewH / zoom + 80)
}

// reach: khoảng cách từ tâm đấu trường tới góc xa nhất đang thấy.
function drawArenaBoundary(ctx, state, time, reach) {
  const R = state.arenaRadius || 1800
  const zoned = state.mode === 'royale' && state.zoneRadius < R
  // Đang ở giữa sân, không thấy viền nào thì khỏi tô các hình tròn lớn hơn màn hình nhiều lần.
  if (reach < (zoned ? Math.min(state.zoneRadius, state.targetZoneRadius || Infinity) : R) - 20) return

  ctx.save()
  ctx.beginPath()
  ctx.arc(0, 0, R + 1600, 0, Math.PI * 2)
  ctx.arc(0, 0, R, 0, Math.PI * 2, true)
  ctx.fillStyle = 'rgba(3, 5, 14, 0.82)'
  ctx.fill('evenodd')

  const pulse = 0.78 + Math.sin(time * 2.5) * 0.22
  ctx.beginPath()
  ctx.arc(0, 0, R, 0, Math.PI * 2)
  ctx.strokeStyle = `rgba(99, 179, 255, ${0.42 * pulse})`
  ctx.lineWidth = 18
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(0, 0, R, 0, Math.PI * 2)
  ctx.strokeStyle = '#7dd3fc'
  ctx.lineWidth = 4
  ctx.stroke()

  if (zoned) {
    const zr = Math.max(40, state.zoneRadius)
    const dangerPulse = 0.2 + Math.sin(time * 5.2) * 0.08
    ctx.beginPath()
    ctx.arc(0, 0, R + 60, 0, Math.PI * 2)
    ctx.arc(0, 0, zr, 0, Math.PI * 2, true)
    ctx.fillStyle = `rgba(239, 68, 68, ${dangerPulse})`
    ctx.fill('evenodd')

    ctx.beginPath()
    ctx.arc(0, 0, zr, 0, Math.PI * 2)
    ctx.strokeStyle = `rgba(248, 113, 113, ${0.7 + Math.sin(time * 6) * 0.25})`
    ctx.lineWidth = 8
    ctx.stroke()

    if (state.targetZoneRadius && state.targetZoneRadius < zr - 15) {
      ctx.save()
      ctx.setLineDash([16, 12])
      ctx.beginPath()
      ctx.arc(0, 0, state.targetZoneRadius, 0, Math.PI * 2)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)'
      ctx.lineWidth = 2.5
      ctx.stroke()
      ctx.restore()
    }
  }
  ctx.restore()
}

// Mỗi viên đá có dáng méo riêng, tính một lần từ vị trí.
const rockShapes = new Map()
function rockShape(r) {
  const key = r.x + ',' + r.y
  let path = rockShapes.get(key)
  if (path) return path
  path = new Path2D()
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2
    const d = r.r * (0.93 + 0.1 * Math.sin(i * 2.4 + r.x * 0.7 + r.y * 0.3))
    path.lineTo(r.x + Math.cos(a) * d, r.y + Math.sin(a) * d)
  }
  path.closePath()
  rockShapes.set(key, path)
  return path
}

function drawRocks(ctx, rocks, minX, maxX, minY, maxY) {
  for (const r of rocks) {
    if (r.x < minX - r.r || r.x > maxX + r.r || r.y < minY - r.r || r.y > maxY + r.r) continue
    const shape = rockShape(r)
    ctx.fillStyle = '#4b5568'
    ctx.fill(shape)
    ctx.save()
    ctx.clip(shape)
    ctx.fillStyle = '#77839a'
    ctx.beginPath()
    ctx.arc(r.x - r.r * 0.22, r.y - r.r * 0.28, r.r * 0.78, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#a3aec2'
    ctx.beginPath()
    ctx.arc(r.x - r.r * 0.36, r.y - r.r * 0.44, r.r * 0.36, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
    ctx.strokeStyle = '#fca5a5'
    ctx.lineWidth = 3
    ctx.stroke(shape)
  }
}

const PORTAL_COLORS = ['#c084fc', '#2dd4bf', '#fb923c']
// Hai cổng thông nhau cùng màu. Cổng đóng thì chỉ còn vành mờ.
function drawPortals(ctx, state, time, minX, maxX, minY, maxY) {
  for (const p of state.portals) {
    if (p.x < minX - 80 || p.x > maxX + 80 || p.y < minY - 80 || p.y > maxY + 80) continue
    const open = portalOpen(p, state.zoneRadius)
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.globalAlpha = open ? 1 : 0.25
    ctx.fillStyle = 'rgba(8, 6, 26, 0.9)'
    ctx.strokeStyle = PORTAL_COLORS[p.pair]
    ctx.lineWidth = 7
    ctx.beginPath()
    ctx.arc(0, 0, p.r, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    if (open) {
      ctx.rotate(time * 1.6)
      ctx.lineWidth = 5
      ctx.lineCap = 'round'
      for (let k = 0; k < 3; k++) {
        ctx.rotate((Math.PI * 2) / 3)
        ctx.beginPath()
        ctx.arc(p.r * 0.3, 0, p.r * 0.42, 0.2, 2.5)
        ctx.stroke()
      }
    }
    ctx.restore()
  }
}

function drawFood(ctx, food, minX, maxX, minY, maxY, time) {
  for (let i = 0; i < food.length; i++) {
    const orb = food[i]
    if (orb.x < minX || orb.x > maxX || orb.y < minY || orb.y > maxY) continue

    const isBig = Boolean(orb.big || orb.isLoot)
    const phase = (orb.pulse || 0) + time * (isBig ? 5.2 : 3.4)
    const scale = 1 + Math.sin(phase) * (isBig ? 0.17 : 0.1)
    const r = (orb.radius || 7) * scale
    const color = resolveFoodColor(orb.color)

    const sprite = typeof color === 'string' && color.startsWith('#') && color.length === 7
      ? getGlowSprite(color)
      : null
    if (sprite) {
      const drawR = r * (isBig ? 2.8 : 2.3)
      ctx.drawImage(sprite, orb.x - drawR, orb.y - drawR, drawR * 2, drawR * 2)
    } else {
      ctx.beginPath()
      ctx.arc(orb.x, orb.y, r, 0, Math.PI * 2)
      ctx.fillStyle = color
      ctx.fill()
    }
  }
}

function drawMagnetBeams(ctx, snakes, food, minX, maxX, minY, maxY, time) {
  ctx.save()
  ctx.lineWidth = 1.6
  for (let i = 0; i < snakes.length; i++) {
    const s = snakes[i]
    if (!s.alive || !s.powerups || s.powerups.magnet <= 0) continue
    if (s.x < minX - 280 || s.x > maxX + 280 || s.y < minY - 280 || s.y > maxY + 280) continue

    let drawn = 0
    ctx.strokeStyle = `rgba(192, 132, 252, ${0.42 + Math.sin(time * 12) * 0.16})`
    ctx.beginPath()
    for (let j = 0; j < food.length && drawn < 18; j++) {
      const f = food[j]
      const dx = f.x - s.x
      const dy = f.y - s.y
      const d2 = dx * dx + dy * dy
      if (d2 < MAGNET_BEAM_DIST_SQ && d2 > 144) {
        ctx.moveTo(s.x, s.y)
        ctx.lineTo(f.x, f.y)
        drawn++
      }
    }
    ctx.stroke()
  }
  ctx.restore()
}

function drawPowerups(ctx, powerups, minX, maxX, minY, maxY, time) {
  for (let i = 0; i < powerups.length; i++) {
    const pu = powerups[i]
    if (pu.x < minX || pu.x > maxX || pu.y < minY || pu.y > maxY) continue
    const meta = POWERUP_META[pu.type] || POWERUP_META.magnet
    const r = (pu.radius || 22) * (1 + Math.sin(time * 4.5 + i) * 0.08)

    ctx.save()
    ctx.translate(pu.x, pu.y)

    const sprite = getGlowSprite(meta.color)
    if (sprite) {
      const gr = r * 2.1
      ctx.globalAlpha = 0.65 + Math.sin(time * 5) * 0.18
      ctx.drawImage(sprite, -gr, -gr, gr * 2, gr * 2)
      ctx.globalAlpha = 1
    }

    ctx.save()
    ctx.rotate(time * 1.8)
    ctx.setLineDash([8, 6])
    ctx.beginPath()
    ctx.arc(0, 0, r * 1.22, 0, Math.PI * 2)
    ctx.strokeStyle = meta.color
    ctx.lineWidth = 2.5
    ctx.stroke()
    ctx.restore()

    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(12, 16, 34, 0.92)'
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = meta.color
    ctx.stroke()

    ctx.fillStyle = '#ffffff'
    ctx.font = `900 ${Math.round(r * 0.92)}px Arial, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(meta.label, 0, 1)

    ctx.restore()
  }
}

function drawEyes(ctx, head, angle, baseRadius, skin) {
  const eyeDist = baseRadius * 0.48
  const eyeForward = baseRadius * 0.36
  const eyeR = baseRadius * (skin.eyeStyle === 'cute' ? 0.34 : 0.28)
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const perpX = -sin
  const perpY = cos

  for (const side of [-1, 1]) {
    const ex = head.x + cos * eyeForward + perpX * eyeDist * side
    const ey = head.y + sin * eyeForward + perpY * eyeDist * side

    ctx.beginPath()
    ctx.arc(ex, ey, eyeR, 0, Math.PI * 2)
    ctx.fillStyle = skin.eyeColor || '#ffffff'
    ctx.fill()

    const px = ex + cos * (eyeR * 0.34)
    const py = ey + sin * (eyeR * 0.34)
    ctx.fillStyle = skin.pupilColor || '#0f172a'

    if (skin.eyeStyle === 'slit') {
      ctx.save()
      ctx.translate(px, py)
      ctx.rotate(angle)
      ctx.beginPath()
      ctx.ellipse(0, 0, eyeR * 0.55, eyeR * 0.22, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    } else {
      ctx.beginPath()
      ctx.arc(px, py, eyeR * 0.52, 0, Math.PI * 2)
      ctx.fill()
    }

    if (skin.eyeStyle === 'fierce') {
      ctx.save()
      ctx.translate(ex, ey)
      ctx.rotate(angle + side * 0.38)
      ctx.strokeStyle = skin.headColor || '#111'
      ctx.lineWidth = Math.max(2, baseRadius * 0.14)
      ctx.beginPath()
      ctx.moveTo(-eyeR * 0.9, -eyeR * 0.8 * side)
      ctx.lineTo(eyeR * 0.9, -eyeR * 0.4 * side)
      ctx.stroke()
      ctx.restore()
    }

    if (skin.eyeStyle !== 'slit') {
      ctx.beginPath()
      ctx.arc(px - eyeR * 0.18, py - eyeR * 0.18, eyeR * 0.18, 0, Math.PI * 2)
      ctx.fillStyle = '#ffffff'
      ctx.fill()
    }
  }
}

function drawCrown(ctx, crown, time) {
  if (!crown || crown.holder) return
  const y = crown.y + Math.sin(time * 3) * 6
  ctx.save()
  ctx.beginPath()
  ctx.arc(crown.x, crown.y, 46 + Math.sin(time * 4) * 6, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(250, 204, 21, 0.18)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.8)'
  ctx.lineWidth = 3
  ctx.stroke()
  ctx.font = '44px Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('👑', crown.x, y)
  ctx.restore()
}

// Mũi tên quanh đầu rắn chỉ hướng vương miện khi nó ở ngoài màn hình.
function drawCrownPointer(ctx, crown, snake, minX, maxX, minY, maxY) {
  if (!crown || !snake || !snake.alive || crown.holder === snake.id) return
  if (crown.x > minX + 160 && crown.x < maxX - 160 && crown.y > minY + 160 && crown.y < maxY - 160) return
  const a = Math.atan2(crown.y - snake.y, crown.x - snake.x)
  ctx.save()
  ctx.translate(snake.x + Math.cos(a) * 95, snake.y + Math.sin(a) * 95)
  ctx.rotate(a)
  ctx.beginPath()
  ctx.moveTo(18, 0)
  ctx.lineTo(-10, -13)
  ctx.lineTo(-10, 13)
  ctx.closePath()
  ctx.fillStyle = '#facc15'
  ctx.fill()
  ctx.restore()
}

function drawSnake(ctx, snake, isLeader, time, minX, maxX, minY, maxY, lowQuality, activeEmote) {
  if (!snake.alive || !snake.segments || snake.segments.length === 0) return

  const skin = getSkin(snake.skin)
  const segs = snake.segments
  const n = segs.length
  const baseR = snake.radius || 14
  const boosting = Boolean(snake.boosting || (snake.powerups && snake.powerups.turbo > 0))

  let visible = false
  const stepCheck = Math.max(1, Math.floor(n / 12))
  for (let i = 0; i < n; i += stepCheck) {
    const s = segs[i]
    if (s.x >= minX - 120 && s.x <= maxX + 120 && s.y >= minY - 120 && s.y <= maxY + 120) {
      visible = true
      break
    }
  }
  if (!visible) return

  ctx.save()

  const baseAlpha = snake.invulnerableTimer > 0 ? (0.55 + Math.sin(time * 28) * 0.35) : 1
  ctx.globalAlpha = baseAlpha

  const head = segs[0]

  // King Snake (#1) golden halo
  if (isLeader) {
    const kingSprite = getGlowSprite('#facc15')
    if (kingSprite) {
      const kr = baseR * (3.2 + Math.sin(time * 4.5) * 0.35)
      ctx.globalAlpha = baseAlpha * 0.55
      ctx.drawImage(kingSprite, head.x - kr, head.y - kr, kr * 2, kr * 2)
      ctx.globalAlpha = baseAlpha
    }
  }

  // Magnet attraction ring around head
  if (snake.powerups && snake.powerups.magnet > 0) {
    const magR = 145 + Math.sin(time * 8) * 14
    ctx.beginPath()
    ctx.arc(head.x, head.y, magR, 0, Math.PI * 2)
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.36)'
    ctx.lineWidth = 2.5
    ctx.stroke()
  }

  // Glowing boost aura under body
  if (boosting) {
    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    for (let i = 0; i < n; i += 2) {
      const s = segs[i]
      if (i === 0) ctx.moveTo(s.x, s.y)
      else ctx.lineTo(s.x, s.y)
    }
    ctx.strokeStyle = skin.glowColor || 'rgba(255, 215, 80, 0.55)'
    ctx.lineWidth = baseR * 2.7
    ctx.globalAlpha = baseAlpha * 0.42
    ctx.stroke()
    ctx.restore()
  }

  // Draw segments tail -> head
  for (let i = n - 1; i >= 0; i--) {
    const s = segs[i]
    if (s.x < minX - 60 || s.x > maxX + 60 || s.y < minY - 60 || s.y > maxY + 60) continue

    const tailRatio = n > 6 ? i / (n - 1) : 0
    const taper = tailRatio > 0.72 ? 1 - ((tailRatio - 0.72) / 0.28) * 0.42 : 1
    const segR = Math.max(5, baseR * taper * (i === 0 ? 1.08 : 1))
    const fill = i === 0 ? (skin.headColor || getSegmentColor(skin, 0, time)) : getSegmentColor(skin, i, time)

    ctx.beginPath()
    ctx.arc(s.x, s.y, segR, 0, Math.PI * 2)
    ctx.fillStyle = fill
    ctx.fill()

    if (!lowQuality && (i % 2 === 0 || i === 0)) {
      ctx.strokeStyle = 'rgba(8, 12, 26, 0.26)'
      ctx.lineWidth = 1.4
      ctx.stroke()
    }

    if (!lowQuality && i > 0 && skin.pattern === 'dots' && i % 3 === 0) {
      ctx.beginPath()
      ctx.arc(s.x, s.y, segR * 0.34, 0, Math.PI * 2)
      ctx.fillStyle = skin.accentColor || '#ffffff'
      ctx.globalAlpha = baseAlpha * 0.7
      ctx.fill()
      ctx.globalAlpha = baseAlpha
    }
  }

  drawEyes(ctx, head, snake.angle || 0, baseR * 1.08, skin)

  if (snake.powerups && snake.powerups.shield > 0) {
    const shieldR = baseR * 2.15 + Math.sin(time * 7) * 2.5
    ctx.beginPath()
    ctx.arc(head.x, head.y, shieldR, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(56, 189, 248, 0.16)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.85)'
    ctx.lineWidth = 3
    ctx.stroke()
  }

  // Vòng màu đội quanh đầu
  if (snake.team) {
    ctx.beginPath()
    ctx.arc(head.x, head.y, baseR * 1.5, 0, Math.PI * 2)
    ctx.strokeStyle = TEAMS[snake.team].color
    ctx.lineWidth = 4
    ctx.stroke()
  }

  // Nameplate + #1 Crown
  ctx.globalAlpha = 1
  const labelY = head.y - baseR - 14
  const displayName = (isLeader ? '👑 ' : '') + (snake.name || 'Rắn')
  ctx.font = snake.isPlayer ? '800 14px Arial, sans-serif' : '700 13px Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'bottom'
  ctx.lineWidth = 3.5
  ctx.strokeStyle = 'rgba(6, 9, 20, 0.85)'
  ctx.strokeText(displayName, head.x, labelY)
  ctx.fillStyle = snake.team ? (snake.isPlayer ? '#ffea85' : TEAMS[snake.team].color) : snake.isPlayer ? '#ffea85' : isLeader ? '#fde047' : '#e8ecff'
  ctx.fillText(displayName, head.x, labelY)

  // Quick Emote Speech Bubble above nameplate
  if (activeEmote) {
    const progress = 1 - activeEmote.life / activeEmote.maxLife
    const popScale = progress < 0.12 ? 0.5 + (progress / 0.12) * 0.6 : progress > 0.8 ? (1 - progress) / 0.2 : 1
    const bubbleY = labelY - 34 - Math.sin(progress * Math.PI) * 6
    ctx.save()
    ctx.translate(head.x, bubbleY)
    ctx.scale(Math.max(0.01, popScale), Math.max(0.01, popScale))
    ctx.globalAlpha = clamp(popScale, 0, 1)
    ctx.beginPath()
    ctx.arc(0, 0, 19, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(16, 22, 46, 0.92)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(255, 218, 80, 0.85)'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.font = '20px Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(activeEmote.emoji, 0, 1)
    ctx.restore()
  }

  ctx.restore()
}

function drawSpeedLines(ctx, width, height, time) {
  ctx.save()
  const cx = width / 2
  const cy = height / 2
  const outerR = Math.hypot(cx, cy)
  const innerR = outerR * 0.62
  ctx.strokeStyle = 'rgba(165, 210, 255, 0.16)'
  ctx.lineWidth = 1.8
  ctx.beginPath()
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + Math.sin(time * 9 + i) * 0.08
    const lenShift = ((time * 420 + i * 73) % 120)
    const r0 = innerR + lenShift * 0.5
    const r1 = outerR
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0)
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1)
  }
  ctx.stroke()
  ctx.restore()
}

function drawMinimap(miniCanvas, state, focusSnake, leaderId) {
  if (!miniCanvas) return
  const ctx = miniCanvas.getContext('2d')
  if (!ctx) return

  const size = miniCanvas.width
  const half = size / 2
  const R = state.arenaRadius || 1800
  const scale = (half - 6) / R

  ctx.clearRect(0, 0, size, size)

  ctx.beginPath()
  ctx.arc(half, half, half - 2, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(8, 12, 26, 0.85)'
  ctx.fill()

  ctx.strokeStyle = 'rgba(140, 165, 255, 0.14)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(half, 4)
  ctx.lineTo(half, size - 4)
  ctx.moveTo(4, half)
  ctx.lineTo(size - 4, half)
  ctx.stroke()

  if (state.mode === 'royale' && state.zoneRadius < R) {
    ctx.beginPath()
    ctx.arc(half, half, Math.max(4, state.zoneRadius * scale), 0, Math.PI * 2)
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.85)'
    ctx.lineWidth = 2
    ctx.stroke()
  }

  ctx.fillStyle = '#8b97ad'
  for (const r of state.rocks) {
    ctx.beginPath()
    ctx.arc(half + r.x * scale, half + r.y * scale, Math.max(2, r.r * scale), 0, Math.PI * 2)
    ctx.fill()
  }
  for (const p of state.portals) {
    if (!portalOpen(p, state.zoneRadius)) continue
    ctx.beginPath()
    ctx.arc(half + p.x * scale, half + p.y * scale, 3.4, 0, Math.PI * 2)
    ctx.strokeStyle = PORTAL_COLORS[p.pair]
    ctx.lineWidth = 2
    ctx.stroke()
  }

  ctx.fillStyle = 'rgba(250, 204, 21, 0.55)'
  for (let i = 0; i < state.food.length; i++) {
    const f = state.food[i]
    if (!f.big && !f.isLoot) continue
    ctx.fillRect(half + f.x * scale - 1, half + f.y * scale - 1, 2.2, 2.2)
  }

  ctx.fillStyle = '#c084fc'
  for (let i = 0; i < state.powerups.length; i++) {
    const p = state.powerups[i]
    ctx.beginPath()
    ctx.arc(half + p.x * scale, half + p.y * scale, 2.4, 0, Math.PI * 2)
    ctx.fill()
  }

  if (state.crown) {
    ctx.beginPath()
    ctx.arc(half + state.crown.x * scale, half + state.crown.y * scale, 6, 0, Math.PI * 2)
    ctx.strokeStyle = '#facc15'
    ctx.lineWidth = 2
    ctx.stroke()
  }

  for (let i = 0; i < state.snakes.length; i++) {
    const s = state.snakes[i]
    if (!s.alive) continue
    const sx = half + s.x * scale
    const sy = half + s.y * scale
    const isFocus = focusSnake && s.id === focusSnake.id
    const isLead = s.id === leaderId

    ctx.beginPath()
    ctx.arc(sx, sy, isFocus ? 4.2 : isLead ? 3.5 : 2.3, 0, Math.PI * 2)
    ctx.fillStyle = s.team ? TEAMS[s.team].color : isFocus ? '#38bdf8' : isLead ? '#facc15' : '#f472b6'
    ctx.fill()
    if (isFocus) {
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 1.5
      ctx.stroke()
    }
  }
}

export default function Canvas({
  engineRef,
  sessionRef,
  inputRef,
  spectateIdRef,
  effectsRef,
  minimapRef,
  onTickHud,
  onFirstMove,
  pausedRef,
}) {
  const canvasRef = useRef(null)
  const camRef = useRef({ x: 0, y: 0, zoom: 0.95, initialized: false })
  const keysRef = useRef(new Set())
  const movedRef = useRef(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: false })

    let width = 800
    let height = 600
    let dpr = 1

    function resize() {
      const rect = canvas.getBoundingClientRect()
      width = Math.max(1, rect.width)
      height = Math.max(1, rect.height)
      const maxDpr = isTouchDevice() ? 1.5 : 2
      dpr = pixelRatio(width,height,Math.min(window.devicePixelRatio || 1,maxDpr),lightMode())
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
    }

    resize()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null
    if (ro) ro.observe(canvas)
    window.addEventListener('resize', resize)

    function notifyMoved() {
      if (!movedRef.current) {
        movedRef.current = true
        onFirstMove?.()
      }
    }

    function onMouseMove(e) {
      const rect = canvas.getBoundingClientRect()
      const dx = e.clientX - (rect.left + rect.width / 2)
      const dy = e.clientY - (rect.top + rect.height / 2)
      if (dx * dx + dy * dy > 36) {
        inputRef.current.targetAngle = Math.atan2(dy, dx)
        inputRef.current.usingKeys = false
        notifyMoved()
      }
    }

    function onMouseDown(e) {
      if (e.button === 0) {
        inputRef.current.mouseBoost = true
      }
    }

    function onMouseUp(e) {
      if (e.button === 0) {
        inputRef.current.mouseBoost = false
      }
    }

    function onKeyDown(e) {
      if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input,textarea,select,[contenteditable]') ||
          document.querySelector('dialog[open],[role="dialog"]')) return
      const k = e.key.toLowerCase()
      if (!['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', ' '].includes(k)) return
      e.preventDefault()
      notifyMoved()
      keysRef.current.add(k)
      if (k === ' ') inputRef.current.keyBoost = true
    }

    function onKeyUp(e) {
      const k = e.key.toLowerCase()
      keysRef.current.delete(k)
      if (k === ' ') inputRef.current.keyBoost = false
    }

    function release() {
      keysRef.current.clear()
      inputRef.current.keyBoost = false
      inputRef.current.mouseBoost = false
    }
    const hidden = () => { if (document.hidden) release() }
    window.addEventListener('blur', release)
    document.addEventListener('visibilitychange', hidden)
    canvas.addEventListener('mousemove', onMouseMove)
    canvas.addEventListener('mousedown', onMouseDown)
    window.addEventListener('mouseup', onMouseUp)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)

    let rafId = 0
    let lastTs = performance.now()
    let hudAccum = 0
    let miniFrame = 0
    let avgFrameMs = 16.6
    const saving = lightMode()
    let lowQuality = saving
    const calm = calmMode()

    function frame(now) {
      rafId = requestAnimationFrame(frame)
      const rawMs = now - lastTs
      lastTs = now
      const dt = Math.min(0.05, Math.max(0.001, rawMs / 1000))
      const time = now / 1000

      // Adaptive performance scaling for lower-end mobile devices
      avgFrameMs = avgFrameMs * 0.92 + Math.min(50, rawMs) * 0.08
      if (!lowQuality && avgFrameMs > 23) lowQuality = true
      else if (!saving && lowQuality && avgFrameMs < 18) lowQuality = false

      const engine = engineRef.current
      if (!engine) return

      const ks = keysRef.current
      let kx = 0
      let ky = 0
      if (ks.has('arrowleft') || ks.has('a')) kx -= 1
      if (ks.has('arrowright') || ks.has('d')) kx += 1
      if (ks.has('arrowup') || ks.has('w')) ky -= 1
      if (ks.has('arrowdown') || ks.has('s')) ky += 1
      if (kx !== 0 || ky !== 0) {
        inputRef.current.targetAngle = Math.atan2(ky, kx)
        inputRef.current.usingKeys = true
      }

      const boostActive = Boolean(
        inputRef.current.mouseBoost ||
        inputRef.current.keyBoost ||
        inputRef.current.touchBoost
      )

      engine.setPlayerInput({
        targetAngle: inputRef.current.targetAngle,
        boost: boostActive,
      })

      // Chơi một mình thì dừng khi tạm dừng hoặc hộp hỏi đang mở, trận online vẫn chạy tiếp.
      if (sessionRef.current?.online || (!pausedRef?.current && !document.querySelector('.cv-ask'))) engine.step(dt)

      const state = engine.state
      const localPlayer = engine.getPlayer()
      let focusSnake = localPlayer && localPlayer.alive ? localPlayer : null
      if (!focusSnake) {
        const specId = spectateIdRef?.current
        if (specId != null) {
          focusSnake = state.snakes.find((s) => s.id === specId && s.alive) || null
        }
        if (!focusSnake) {
          focusSnake = engine.getSpectateTarget() || localPlayer
        }
      }

      const focusBoosting = Boolean(
        focusSnake && focusSnake.alive && (focusSnake.boosting || (focusSnake.powerups?.turbo || 0) > 0)
      )

      // Smooth camera tracking + dynamic length & boost zoom
      const cam = camRef.current
      if (focusSnake) {
        const baseZoom = clamp(1.1 - Math.log10(Math.max(10, focusSnake.length || 12)) * 0.24, 0.56, 1.02)
        const targetZoom = clamp(baseZoom - (focusBoosting ? 0.045 : 0), 0.52, 1.02)
        // Vừa dịch chuyển hoặc hồi sinh ở xa thì nhảy thẳng tới, không lướt qua cả sân.
        if (!cam.initialized || Math.hypot(focusSnake.x - cam.x, focusSnake.y - cam.y) > 900) {
          cam.x = focusSnake.x
          cam.y = focusSnake.y
          cam.zoom = targetZoom
          cam.initialized = true
        } else {
          const followRate = 1 - Math.exp(-8.5 * dt)
          cam.x += (focusSnake.x - cam.x) * followRate
          cam.y += (focusSnake.y - cam.y) * followRate
          cam.zoom += (targetZoom - cam.zoom) * (1 - Math.exp(-3.4 * dt))
        }
      }

      // Screen shake decay
      const fx = effectsRef.current
      let shakeX = 0
      let shakeY = 0
      if (!calm && fx && fx.shake && fx.shake.life > 0) {
        fx.shake.life -= dt
        const ratio = clamp(fx.shake.life / fx.shake.maxLife, 0, 1)
        const mag = fx.shake.intensity * ratio
        shakeX = (Math.random() - 0.5) * 2 * mag
        shakeY = (Math.random() - 0.5) * 2 * mag
      }

      // Tick emotes
      const emoteBySnake = new Map()
      if (fx && fx.emotes && fx.emotes.length > 0) {
        for (let i = fx.emotes.length - 1; i >= 0; i--) {
          const em = fx.emotes[i]
          em.life -= dt
          if (em.life <= 0) {
            fx.emotes.splice(i, 1)
          } else {
            emoteBySnake.set(em.snakeId, em)
          }
        }
      }

      // Emit boost trail particles (scaled down in lowQuality mode)
      if (fx && !calm) {
        const spawnChance = lowQuality ? 0.16 : 0.42
        const maxParticles = lowQuality ? 100 : 240
        for (let i = 0; i < state.snakes.length; i++) {
          const s = state.snakes[i]
          if (!s.alive || !s.boosting || s.segments.length < 3) continue
          if (Math.random() < spawnChance) {
            const tail = s.segments[s.segments.length - 1]
            const skin = getSkin(s.skin)
            fx.particles.push({
              x: tail.x + (Math.random() - 0.5) * 10,
              y: tail.y + (Math.random() - 0.5) * 10,
              vx: (Math.random() - 0.5) * 45,
              vy: (Math.random() - 0.5) * 45,
              r: 3 + Math.random() * 3.5,
              color: skin.trailColor || '#facc15',
              life: 0.35 + Math.random() * 0.25,
              maxLife: 0.6,
            })
          }
        }
        if (fx.particles.length > maxParticles) {
          fx.particles.splice(0, fx.particles.length - maxParticles)
        }
      }

      // ── Render World ──
      ctx.save()
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      ctx.fillStyle = state.map === 'ice' ? '#12304a' : '#070a16'
      ctx.fillRect(0, 0, width, height)

      ctx.translate(width / 2 + shakeX, height / 2 + shakeY)
      ctx.scale(cam.zoom, cam.zoom)
      ctx.translate(-cam.x, -cam.y)

      const halfW = width / (2 * cam.zoom) + 120
      const halfH = height / (2 * cam.zoom) + 120
      const minX = cam.x - halfW
      const maxX = cam.x + halfW
      const minY = cam.y - halfH
      const maxY = cam.y + halfH

      drawHexGrid(ctx, cam.x, cam.y, width, height, cam.zoom)
      drawArenaBoundary(ctx, state, time, Math.hypot(Math.abs(cam.x) + halfW, Math.abs(cam.y) + halfH))
      drawPortals(ctx, state, time, minX, maxX, minY, maxY)
      drawRocks(ctx, state.rocks, minX, maxX, minY, maxY)
      drawFood(ctx, state.food, minX, maxX, minY, maxY, time)
      drawMagnetBeams(ctx, state.snakes, state.food, minX, maxX, minY, maxY, time)
      drawPowerups(ctx, state.powerups, minX, maxX, minY, maxY, time)

      if (fx && fx.particles.length > 0) {
        for (let i = fx.particles.length - 1; i >= 0; i--) {
          const p = fx.particles[i]
          p.life -= dt
          if (p.life <= 0) {
            fx.particles.splice(i, 1)
            continue
          }
          p.x += p.vx * dt
          p.y += p.vy * dt
          p.vx *= 0.94
          p.vy *= 0.94
          if (p.x < minX || p.x > maxX || p.y < minY || p.y > maxY) continue
          const alpha = clamp(p.life / p.maxLife, 0, 1)
          ctx.globalAlpha = alpha
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.r * (0.5 + alpha * 0.5), 0, Math.PI * 2)
          ctx.fillStyle = p.color
          ctx.fill()
        }
        ctx.globalAlpha = 1
      }

      const leaderId = state.crown ? state.crown.holder : state.leaderboard && state.leaderboard[0] ? state.leaderboard[0].id : null
      drawCrown(ctx, state.crown, time)
      for (let i = 0; i < state.snakes.length; i++) {
        const s = state.snakes[i]
        if (s.isPlayer) continue
        drawSnake(ctx, s, s.id === leaderId, time, minX, maxX, minY, maxY, lowQuality, emoteBySnake.get(s.id))
      }
      if (localPlayer && localPlayer.alive) {
        drawSnake(ctx, localPlayer, localPlayer.id === leaderId, time, minX, maxX, minY, maxY, lowQuality, emoteBySnake.get(localPlayer.id))
      }

      drawCrownPointer(ctx, state.crown, localPlayer, minX, maxX, minY, maxY)

      if (fx && fx.popups.length > 0) {
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        for (let i = fx.popups.length - 1; i >= 0; i--) {
          const pop = fx.popups[i]
          pop.life -= dt
          if (pop.life <= 0) {
            fx.popups.splice(i, 1)
            continue
          }
          pop.y -= 36 * dt
          const alpha = clamp(pop.life / pop.maxLife, 0, 1)
          ctx.globalAlpha = alpha
          ctx.font = `900 ${pop.size || 16}px Arial, sans-serif`
          ctx.lineWidth = 3.5
          ctx.strokeStyle = 'rgba(5, 8, 20, 0.85)'
          ctx.strokeText(pop.text, pop.x, pop.y)
          ctx.fillStyle = pop.color || '#fde047'
          ctx.fillText(pop.text, pop.x, pop.y)
        }
        ctx.globalAlpha = 1
      }

      ctx.restore()

      // Subtle screen-space wind streaks while boosting
      if (focusBoosting && !lowQuality && !calm) {
        ctx.save()
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        drawSpeedLines(ctx, width, height, time)
        ctx.restore()
      }

      // Minimap throttled (every 3 frames normal, every 6 frames lowQuality)
      miniFrame++
      const miniMod = lowQuality ? 6 : 3
      if (minimapRef?.current && miniFrame % miniMod === 0) {
        drawMinimap(minimapRef.current, state, focusSnake, leaderId)
      }

      hudAccum += dt
      if (hudAccum >= 0.08 && onTickHud) {
        hudAccum = 0
        onTickHud(engine)
      }
    }

    rafId = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(rafId)
      if (ro) ro.disconnect()
      window.removeEventListener('resize', resize)
      canvas.removeEventListener('mousemove', onMouseMove)
      canvas.removeEventListener('mousedown', onMouseDown)
      window.removeEventListener('mouseup', onMouseUp)
      window.removeEventListener('blur', release)
      document.removeEventListener('visibilitychange', hidden)
      release()
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [engineRef, inputRef, spectateIdRef, effectsRef, minimapRef, onTickHud, onFirstMove])

  return (
    <canvas
      ref={canvasRef}
      className="snake-canvas"
      aria-label="Đấu trường Rắn săn mồi"
    />
  )
}
