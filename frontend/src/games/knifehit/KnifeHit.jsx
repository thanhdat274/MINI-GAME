import React, { useCallback, useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  MODES,
  KNIFE_SKINS,
  isSkinUnlocked,
  createStage,
  stepTargetRotation,
  checkKnifeCollision,
  checkAppleHit,
  normalizeAngle,
} from './rules.mjs'
import './knifehit.css'

const PATH = 'nem-dao'
const MODE_OPTS = Object.values(MODES).map(m => [m.id, m.label, m.note])

export default function KnifeHit({ player }) {
  const [modeId, setModeId] = useState('normal')
  const [skinId, setSkinId] = useState('classic')
  const [started, setStarted] = useState(false)
  const [hud, setHud] = useState({ stage: 1, score: 0, apples: 0, boss: null, over: false })

  const sound = useSounds('knifehit')
  const soundRef = useRef(sound)
  soundRef.current = sound

  const bestKey = `knifehit:best:${player?.type || 'guest'}:${player?.name || 'guest'}:${modeId}`
  const applesKey = `knifehit:apples:${player?.type || 'guest'}:${player?.name || 'guest'}`
  const [bestScore, setBestScore] = useState(() => read(bestKey, 0))
  const [totalApples, setTotalApples] = useState(() => Number(read(applesKey, 0)) || 0)

  useEffect(() => {
    setBestScore(read(bestKey, 0))
  }, [bestKey])

  useEffect(() => {
    setTotalApples(Number(read(applesKey, 0)) || 0)
  }, [applesKey])

  const canvasRef = useRef(null)
  const gameRef = useRef(null)

  const startNewGame = useCallback(() => {
    const st = createStage(1, modeId)
    const activeSkin = isSkinUnlocked(skinId, totalApples) ? KNIFE_SKINS[skinId] : KNIFE_SKINS.classic
    gameRef.current = {
      st,
      skin: activeSkin,
      score: 0,
      apples: 0,
      over: false,
      flying: null, // { y }
      rebound: null, // { x, y, vx, vy, rot, vrot }
      particles: [],
      shake: 0,
      flash: 0,
      clearTimer: 0,
    }
    setHud({ stage: 1, score: 0, apples: 0, boss: st.boss?.name || null, over: false })
    setStarted(true)
  }, [modeId, skinId, totalApples])

  const throwKnife = useCallback(() => {
    const g = gameRef.current
    if (!g || g.over || g.flying || g.clearTimer > 0 || g.st.knivesLeft <= 0) return
    g.flying = { y: 0.84 }
    soundRef.current.play('flip')
  }, [])

  useEffect(() => {
    if (!started) return
    const onKey = e => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault()
        throwKnife()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [started, throwKnife])

  useEffect(() => {
    if (!started) return
    let raf = 0
    let last = performance.now()

    const loop = now => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      const g = gameRef.current
      if (!g) return

      if (g.shake > 0) g.shake = Math.max(0, g.shake - dt * 28)
      if (g.flash > 0) g.flash = Math.max(0, g.flash - dt * 5)

      if (!g.over) {
        stepTargetRotation(g.st, dt)
      }

      // Chuyển màn sau khi phá khúc gỗ
      if (g.clearTimer > 0) {
        g.clearTimer -= dt
        if (g.clearTimer <= 0 && !g.over) {
          const nextStage = g.st.stage + 1
          g.st = createStage(nextStage, modeId)
          setHud({ stage: nextStage, score: g.score, apples: g.apples, boss: g.st.boss?.name || null, over: false })
        }
      }

      // Dao đang bay lên
      if (g.flying && !g.over) {
        g.flying.y -= dt * 3.8
        const impactY = 0.43
        if (g.flying.y <= impactY) {
          // Góc tiếp xúc tương đối với tâm gỗ (đáy gỗ là góc PI/2)
          const hitAngle = normalizeAngle(Math.PI / 2 - g.st.angle)
          if (checkKnifeCollision(hitAngle, g.st.stuck, g.st.mode.minGap)) {
            // Va dao -> bật ra, thua
            g.flying = null
            g.over = true
            g.shake = 10
            g.rebound = { x: 0.5, y: impactY, vx: 0.45, vy: 0.9, rot: 0, vrot: 14 }
            soundRef.current.play('miss')
            setBestScore(prev => {
              const next = Math.max(prev, g.score)
              save(bestKey, next)
              return next
            })
            setHud({ stage: g.st.stage, score: g.score, apples: g.apples, boss: g.st.boss?.name || null, over: true })
          } else {
            // Cắm thành công
            g.flying = null
            g.st.stuck.push(hitAngle)
            g.st.knivesLeft -= 1
            g.score += 10
            g.shake = 3.5
            g.flash = 0.4
            spawnParticles(g.particles, 0.5, impactY, g.st.boss ? g.st.boss.inner : '#d97706', 8)

            const apIdx = checkAppleHit(hitAngle, g.st.apples)
            if (apIdx >= 0) {
              g.st.apples[apIdx].sliced = true
              g.apples += 1
              g.score += 25
              setTotalApples(prev => {
                const next = prev + 1
                save(applesKey, next)
                return next
              })
              spawnParticles(g.particles, 0.5, impactY, '#ef4444', 12)
              soundRef.current.play('win')
            } else {
              soundRef.current.play('match')
            }

            if (g.st.knivesLeft <= 0) {
              g.score += g.st.isBoss ? 100 : 30
              g.clearTimer = 0.65
              spawnParticles(g.particles, 0.5, 0.34, g.st.boss ? g.st.boss.rim : '#92400e', 20)
              soundRef.current.play('win')
            }

            if (g.score > bestScore) {
              setBestScore(g.score)
              save(bestKey, g.score)
            }
            setHud({ stage: g.st.stage, score: g.score, apples: g.apples, boss: g.st.boss?.name || null, over: false })
          }
        }
      }

      if (g.rebound) {
        g.rebound.x += g.rebound.vx * dt
        g.rebound.y += g.rebound.vy * dt
        g.rebound.vy += 2.6 * dt
        g.rebound.rot += g.rebound.vrot * dt
      }

      for (let i = g.particles.length - 1; i >= 0; i--) {
        const p = g.particles[i]
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.vy += 1.8 * dt
        p.life -= dt
        if (p.life <= 0) g.particles.splice(i, 1)
      }

      drawKnifeHit(canvasRef.current, g)
      raf = requestAnimationFrame(loop)
    }

    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [started, modeId, bestKey, bestScore, applesKey])

  const leaveToMenu = async () => {
    const g = gameRef.current
    if (g && !g.over && !(await askUser('Bỏ ván đang chơi để đổi chế độ?'))) return
    setStarted(false)
  }

  if (!started) {
    const skinOpts = Object.values(KNIFE_SKINS).map(s => {
      const unlocked = isSkinUnlocked(s.id, totalApples)
      const note = s.cost === 0 ? 'Mở sẵn' : unlocked ? 'Đã mở khóa' : `Cần ${s.cost} 🍎`
      return [s.id, s.label, note]
    })
    return (
      <StartScreen path={PATH} start={startNewGame}>
        <Choices title="Chế độ chơi" options={MODE_OPTS} value={modeId} onChange={setModeId} />
        <Choices
          title="Skin dao"
          options={skinOpts}
          value={skinId}
          onChange={id => {
            if (isSkinUnlocked(id, totalApples)) setSkinId(id)
          }}
        />
        <p className="entry-note">🍎 Táo tích lũy: {totalApples} · Chém táo để mở khóa thêm dao</p>
      </StartScreen>
    )
  }

  const modeLabel = MODES[modeId]?.label || 'Vượt màn'

  return (
    <main className="kh-wrap">
      <ModeButton onClick={leaveToMenu}>⚙ Đổi chế độ · {modeLabel}</ModeButton>
      <div className="kh-bar">
        <div className="kh-stats">
          <span className="kh-pill">Màn: <b>{hud.stage}</b></span>
          <span className="kh-pill">Điểm: <b>{hud.score}</b></span>
          <span className="kh-pill">🍎 <b>{hud.apples}</b></span>
          <span className="kh-pill">Kỷ lục: <b>{bestScore}</b></span>
        </div>
        <SoundButton sound={sound} />
      </div>

      <div
        className="kh-stage"
        onPointerDown={e => {
          if (e.target.closest('button')) return
          throwKnife()
        }}
      >
        <canvas ref={canvasRef} className="kh-canvas" />
        {hud.boss && <div className="kh-boss-tag">BOSS · {hud.boss}</div>}

        {hud.over && (
          <div className="kh-overlay">
            <div className="kh-card">
              <h2>💥 Va chạm dao!</h2>
              <p>Bạn dừng ở <b>Màn {hud.stage}</b> · Điểm: <b>{hud.score}</b></p>
              <div className="kh-actions">
                <button type="button" className="primary" onClick={startNewGame}>Chơi lại</button>
                <button type="button" onClick={() => setStarted(false)}>Đổi chế độ</button>
              </div>
            </div>
          </div>
        )}
      </div>

      <p className="kh-hint">Bấm màn hình hoặc phím Space để phóng dao</p>
    </main>
  )
}

function spawnParticles(list, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2
    const sp = 0.25 + Math.random() * 0.55
    list.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.2, color, life: 0.45 + Math.random() * 0.25 })
  }
}

function drawKnife(ctx, len, skin = KNIFE_SKINS.classic) {
  ctx.fillStyle = skin.blade
  ctx.strokeStyle = skin.edge
  ctx.lineWidth = 1.5

  if (skin.shape === 'kunai') {
    ctx.beginPath()
    ctx.moveTo(0, -len * 0.68)
    ctx.lineTo(7, -len * 0.25)
    ctx.lineTo(0, -len * 0.05)
    ctx.lineTo(-7, -len * 0.25)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = skin.handle
    ctx.fillRect(-2.5, -len * 0.05, 5, len * 0.32)
    ctx.strokeRect(-2.5, -len * 0.05, 5, len * 0.32)
    ctx.beginPath()
    ctx.arc(0, len * 0.34, 4.5, 0, Math.PI * 2)
    ctx.stroke()
    return
  }

  if (skin.shape === 'sword') {
    ctx.beginPath()
    ctx.moveTo(0, -len * 0.72)
    ctx.lineTo(4.5, -len * 0.1)
    ctx.lineTo(-4.5, -len * 0.1)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // Thanh chắn kiếm
    ctx.fillStyle = skin.guard || '#eab308'
    ctx.fillRect(-10, -len * 0.12, 20, 5)
    ctx.strokeRect(-10, -len * 0.12, 20, 5)

    ctx.fillStyle = skin.handle
    ctx.fillRect(-3.5, -len * 0.05, 7, len * 0.4)
    ctx.strokeRect(-3.5, -len * 0.05, 7, len * 0.4)
    return
  }

  if (skin.shape === 'crystal') {
    ctx.beginPath()
    ctx.moveTo(0, -len * 0.7)
    ctx.lineTo(6.5, -len * 0.32)
    ctx.lineTo(4, -len * 0.08)
    ctx.lineTo(-4, -len * 0.08)
    ctx.lineTo(-6.5, -len * 0.32)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = skin.handle
    ctx.fillRect(-4, -len * 0.08, 8, len * 0.42)
    ctx.strokeRect(-4, -len * 0.08, 8, len * 0.42)
    return
  }

  // Lưỡi dao cổ điển hướng lên (-y)
  ctx.beginPath()
  ctx.moveTo(0, -len * 0.65)
  ctx.lineTo(5, -len * 0.1)
  ctx.lineTo(-5, -len * 0.1)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Cán dao
  ctx.fillStyle = skin.handle
  ctx.fillRect(-4, -len * 0.1, 8, len * 0.45)
  ctx.strokeRect(-4, -len * 0.1, 8, len * 0.45)
}

function drawKnifeHit(canvas, g) {
  if (!canvas) return
  const dpr = window.devicePixelRatio || 1
  const rect = canvas.getBoundingClientRect()
  const w = Math.max(1, Math.floor(rect.width))
  const h = Math.max(1, Math.floor(rect.height))
  if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
    canvas.width = Math.floor(w * dpr)
    canvas.height = Math.floor(h * dpr)
  }

  const ctx = canvas.getContext('2d')
  ctx.save()
  ctx.scale(dpr, dpr)

  const dark = document.documentElement.dataset.theme === 'dark' ||
    (document.documentElement.dataset.theme !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches)

  ctx.fillStyle = dark ? '#181626' : '#f8fafc'
  ctx.fillRect(0, 0, w, h)

  const sx = g.shake > 0 ? (Math.random() - 0.5) * g.shake : 0
  const sy = g.shake > 0 ? (Math.random() - 0.5) * g.shake : 0
  ctx.translate(sx, sy)

  const cx = w * 0.5
  const cy = h * 0.34
  const radius = Math.min(w, h) * 0.18
  const knifeLen = radius * 1.05

  // Vẽ dao đã cắm và táo xoay theo khúc gỗ
  if (g.clearTimer <= 0) {
    for (const a of g.st.stuck) {
      const worldA = a + g.st.angle
      ctx.save()
      ctx.translate(cx + Math.cos(worldA) * (radius + knifeLen * 0.3), cy + Math.sin(worldA) * (radius + knifeLen * 0.3))
      ctx.rotate(worldA - Math.PI / 2)
      drawKnife(ctx, knifeLen, g.skin)
      ctx.restore()
    }

    for (const ap of g.st.apples) {
      if (ap.sliced) continue
      const worldA = ap.angle + g.st.angle
      const ax = cx + Math.cos(worldA) * (radius + 11)
      const ay = cy + Math.sin(worldA) * (radius + 11)
      ctx.fillStyle = '#ef4444'
      ctx.beginPath()
      ctx.arc(ax, ay, 9, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#4ade80'
      ctx.beginPath()
      ctx.ellipse(ax + 3, ay - 9, 4, 2, -0.5, 0, Math.PI * 2)
      ctx.fill()
    }

    // Khúc gỗ hoặc Boss
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(g.st.angle)
    const rim = g.st.boss ? g.st.boss.rim : '#78350f'
    const inner = g.st.boss ? g.st.boss.inner : '#d97706'
    const ring = g.st.boss ? g.st.boss.ring : '#fde68a'

    ctx.fillStyle = rim
    ctx.beginPath()
    ctx.arc(0, 0, radius, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = inner
    ctx.beginPath()
    ctx.arc(0, 0, radius * 0.84, 0, Math.PI * 2)
    ctx.fill()

    ctx.strokeStyle = ring
    ctx.lineWidth = 3
    ctx.setLineDash([10, 8])
    ctx.beginPath()
    ctx.arc(0, 0, radius * 0.56, 0, Math.PI * 2)
    ctx.stroke()
    ctx.setLineDash([])

    if (g.flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${g.flash * 0.45})`
      ctx.beginPath()
      ctx.arc(0, 0, radius, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  // Dao đang bay hoặc dao chờ phóng
  if (g.flying) {
    ctx.save()
    ctx.translate(cx, h * g.flying.y)
    drawKnife(ctx, knifeLen, g.skin)
    ctx.restore()
  } else if (!g.over && g.st.knivesLeft > 0 && g.clearTimer <= 0) {
    ctx.save()
    ctx.translate(cx, h * 0.84)
    drawKnife(ctx, knifeLen, g.skin)
    ctx.restore()
  }

  // Dao bật ra khi thua
  if (g.rebound) {
    ctx.save()
    ctx.translate(w * g.rebound.x, h * g.rebound.y)
    ctx.rotate(g.rebound.rot)
    drawKnife(ctx, knifeLen, g.skin)
    ctx.restore()
  }

  // Hạt mảnh vỡ
  for (const p of g.particles) {
    ctx.fillStyle = p.color
    ctx.globalAlpha = Math.max(0, p.life * 2)
    ctx.fillRect(w * p.x - 3, h * p.y - 3, 6, 6)
  }
  ctx.globalAlpha = 1

  // Thanh hiển thị số dao còn lại bên trái
  const total = g.st.knivesTotal
  const left = g.st.knivesLeft
  for (let i = 0; i < total; i++) {
    const active = i < left
    ctx.fillStyle = active ? '#f59e0b' : (dark ? 'rgba(255,255,255,0.18)' : 'rgba(15,23,42,0.18)')
    ctx.fillRect(16, h - 22 - i * 13, 18, 7)
  }

  ctx.restore()
}
