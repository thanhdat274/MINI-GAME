import React, { useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import { createState, KITE_STYLES, MODES, scoreKey, stepGame, windLabel, WORLD } from './rules.mjs'
import './kite.css'

const MODE_OPTIONS = [
  ['relax', 'Thư giãn', 'Gió nhẹ, dễ lượn'],
  ['gale', 'Gió lớn', 'Gió giật mạnh, nhiều sét'],
]
const STYLE_OPTIONS = Object.values(KITE_STYLES).map(s => [s.id, s.name, s.note])

function drawKiteBody(ctx, style, t) {
  if (style === 'phoenix') {
    // Cánh phượng hoàng xòe rực lửa
    ctx.beginPath()
    ctx.moveTo(22, 0)
    ctx.quadraticCurveTo(6, -24, -18, -18)
    ctx.quadraticCurveTo(-8, -6, -12, 0)
    ctx.quadraticCurveTo(-8, 6, -18, 18)
    ctx.quadraticCurveTo(6, 24, 22, 0)
    ctx.closePath()
    const grad = ctx.createLinearGradient(-18, 0, 22, 0)
    grad.addColorStop(0, '#dc2626')
    grad.addColorStop(0.55, '#f97316')
    grad.addColorStop(1, '#facc15')
    ctx.fillStyle = grad
    ctx.fill()
    ctx.strokeStyle = '#991b1b'
    ctx.lineWidth = 1.6
    ctx.stroke()

    // Mào vàng
    ctx.fillStyle = '#fef08a'
    ctx.beginPath()
    ctx.arc(13, -3, 3.5, 0, Math.PI * 2)
    ctx.fill()
    return
  }

  if (style === 'carp') {
    // Diều Cá Chép
    ctx.beginPath()
    ctx.moveTo(22, 0)
    ctx.quadraticCurveTo(10, -16, -14, -10)
    ctx.lineTo(-22, -16)
    ctx.lineTo(-17, 0)
    ctx.lineTo(-22, 16)
    ctx.lineTo(-14, 10)
    ctx.quadraticCurveTo(10, 16, 22, 0)
    ctx.closePath()
    ctx.fillStyle = '#f97316'
    ctx.fill()
    ctx.strokeStyle = '#9a3412'
    ctx.lineWidth = 1.6
    ctx.stroke()

    // Vảy trắng & mắt cá
    ctx.fillStyle = '#fff7ed'
    ctx.beginPath()
    ctx.arc(2, -4, 4, 0, Math.PI * 2)
    ctx.arc(-5, 3, 4, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#0f172a'
    ctx.beginPath()
    ctx.arc(13, -3, 2.2, 0, Math.PI * 2)
    ctx.fill()
    return
  }

  // Mặc định: Diều Sáo dân gian (cánh cung + ống sáo)
  ctx.beginPath()
  ctx.moveTo(0, -24)
  ctx.quadraticCurveTo(18, -8, 16, 0)
  ctx.quadraticCurveTo(18, 8, 0, 24)
  ctx.quadraticCurveTo(-18, 8, -16, 0)
  ctx.quadraticCurveTo(-18, -8, 0, -24)
  ctx.closePath()
  ctx.fillStyle = '#ef4444'
  ctx.fill()

  ctx.beginPath()
  ctx.moveTo(0, -24)
  ctx.lineTo(16, 0)
  ctx.lineTo(0, 0)
  ctx.closePath()
  ctx.fillStyle = '#facc15'
  ctx.fill()

  ctx.beginPath()
  ctx.moveTo(0, 24)
  ctx.lineTo(-16, 0)
  ctx.lineTo(0, 0)
  ctx.closePath()
  ctx.fillStyle = '#38bdf8'
  ctx.fill()

  ctx.strokeStyle = '#7f1d1d'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.moveTo(0, -24)
  ctx.lineTo(0, 24)
  ctx.moveTo(-16, 0)
  ctx.lineTo(16, 0)
  ctx.stroke()

  // Ống sáo gỗ ở giữa
  ctx.fillStyle = '#fef3c7'
  ctx.strokeStyle = '#78350f'
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.roundRect(-8, -3.5, 16, 7, 3)
  ctx.fill()
  ctx.stroke()
}

function drawScene(ctx, state, pulling, kiteStyle) {
  const { width, height, groundY, kiteX } = WORLD
  const t = state.elapsed

  // Bầu trời
  const sky = ctx.createLinearGradient(0, 0, 0, groundY)
  if (state.mode === 'gale') {
    sky.addColorStop(0, '#0284c7')
    sky.addColorStop(0.65, '#7dd3fc')
    sky.addColorStop(1, '#e2e8f0')
  } else {
    sky.addColorStop(0, '#38bdf8')
    sky.addColorStop(0.68, '#bae6fd')
    sky.addColorStop(1, '#fef3c7')
  }
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, width, height)

  // Mặt trời
  ctx.fillStyle = '#fde047'
  ctx.beginPath()
  ctx.arc(width - 84, 58, 28, 0, Math.PI * 2)
  ctx.fill()

  // Mây nền trôi chậm
  ctx.fillStyle = 'rgba(255,255,255,0.65)'
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 210 - t * 22) % (width + 140) + width + 140) % (width + 140) - 70
    const cy = 54 + (i % 2) * 44
    ctx.beginPath()
    ctx.ellipse(cx, cy, 34, 14, 0, 0, Math.PI * 2)
    ctx.ellipse(cx + 22, cy - 6, 22, 12, 0, 0, Math.PI * 2)
    ctx.fill()
  }

  // Luồng gió
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'
  ctx.lineWidth = 2
  for (let i = 0; i < 5; i++) {
    const wx = ((i * 170 - t * (120 + Math.abs(state.wind.strength) * 80)) % (width + 100) + width + 100) % (width + 100) - 50
    const wy = 70 + i * 56
    ctx.beginPath()
    ctx.moveTo(wx, wy)
    ctx.quadraticCurveTo(wx + 24, wy - state.wind.strength * 14, wx + 48, wy)
    ctx.stroke()
  }

  // Đồi & cánh đồng lúa
  ctx.fillStyle = '#84cc16'
  ctx.beginPath()
  ctx.moveTo(0, groundY)
  for (let x = 0; x <= width; x += 60) {
    const hill = Math.sin((x + t * 35) * 0.012) * 8
    ctx.lineTo(x, groundY - 6 + hill)
  }
  ctx.lineTo(width, height)
  ctx.lineTo(0, height)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = '#4d7c0f'
  ctx.fillRect(0, groundY + 12, width, height - groundY - 12)

  // Vật thể: mây vàng, sao gió, chim, mây sét
  for (const ent of state.entities) {
    ctx.save()
    ctx.translate(ent.x, ent.y)
    if (ent.type === 'gold') {
      ctx.fillStyle = '#fde047'
      ctx.beginPath()
      ctx.ellipse(0, 0, 22, 13, 0, 0, Math.PI * 2)
      ctx.ellipse(-12, 3, 12, 9, 0, 0, Math.PI * 2)
      ctx.ellipse(13, 3, 13, 9, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#ca8a04'
      ctx.lineWidth = 1.5
      ctx.stroke()
    } else if (ent.type === 'star') {
      ctx.rotate(t * 2.4 + ent.phase)
      ctx.fillStyle = '#facc15'
      ctx.strokeStyle = '#b45309'
      ctx.lineWidth = 1.6
      ctx.beginPath()
      for (let i = 0; i < 5; i++) {
        const a = (i * 4 * Math.PI) / 5 - Math.PI / 2
        const r = i === 0 ? 15 : 15
        const x = Math.cos(a) * r
        const y = Math.sin(a) * r
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
    } else if (ent.type === 'bird') {
      const flap = Math.sin(t * 14 + ent.phase) * 8
      ctx.strokeStyle = '#1e293b'
      ctx.lineWidth = 3
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(-14, flap)
      ctx.quadraticCurveTo(-6, -8 - flap * 0.4, 0, 0)
      ctx.quadraticCurveTo(6, -8 - flap * 0.4, 14, flap)
      ctx.stroke()
    } else if (ent.type === 'vortex') {
      ctx.rotate(-t * 5)
      ctx.strokeStyle = '#0ea5e9'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.arc(0, 0, 16, 0, Math.PI * 1.55)
      ctx.stroke()
      ctx.strokeStyle = '#bae6fd'
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.arc(0, 0, 10, Math.PI * 0.5, Math.PI * 2)
      ctx.stroke()
      ctx.fillStyle = '#e0f2fe'
      ctx.beginPath()
      ctx.arc(0, 0, 4, 0, Math.PI * 2)
      ctx.fill()
    } else if (ent.type === 'storm') {
      ctx.fillStyle = '#475569'
      ctx.beginPath()
      ctx.ellipse(0, -2, 24, 14, 0, 0, Math.PI * 2)
      ctx.ellipse(-14, 3, 14, 10, 0, 0, Math.PI * 2)
      ctx.ellipse(14, 3, 14, 10, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#facc15'
      ctx.beginPath()
      ctx.moveTo(2, 6)
      ctx.lineTo(-5, 19)
      ctx.lineTo(1, 19)
      ctx.lineTo(-4, 30)
      ctx.lineTo(8, 15)
      ctx.lineTo(2, 15)
      ctx.closePath()
      ctx.fill()
    }
    ctx.restore()
  }

  // Dây diều từ cuộn dây dưới đất lên diều
  ctx.strokeStyle = pulling ? '#1e293b' : '#475569'
  ctx.lineWidth = pulling ? 2 : 1.5
  ctx.beginPath()
  ctx.moveTo(32, groundY + 18)
  const sag = pulling ? 12 : 48
  ctx.quadraticCurveTo(kiteX * 0.55, (groundY + state.kiteY) * 0.5 + sag, kiteX, state.kiteY)
  ctx.stroke()

  // Đuôi diều
  ctx.strokeStyle = '#f97316'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(kiteX - 10, state.kiteY + 6)
  for (let i = 1; i <= 5; i++) {
    const tx = kiteX - 10 - i * 11
    const ty = state.kiteY + 6 + Math.sin(t * 9 - i * 0.8) * 7 + i * 2
    ctx.lineTo(tx, ty)
  }
  ctx.stroke()

  // Hào quang lướt bất tử khi ăn Luồng gió nâng
  if (state.glideTimer > 0) {
    ctx.save()
    ctx.strokeStyle = 'rgba(14, 165, 233, 0.85)'
    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(kiteX, state.kiteY, 30 + Math.sin(t * 14) * 3, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }

  // Cánh diều
  const blink = state.invuln > 0 && state.glideTimer <= 0 && Math.floor(state.invuln * 12) % 2 === 0
  if (!blink) {
    ctx.save()
    ctx.translate(kiteX, state.kiteY)
    ctx.rotate(state.angle - 0.18)
    drawKiteBody(ctx, kiteStyle, t)
    ctx.restore()
  }
}

export default function Kite({ player }) {
  const [started, setStarted] = useState(false)
  const [mode, setMode] = useState('relax')
  const [kiteStyle, setKiteStyle] = useState('flute')
  const [hud, setHud] = useState(() => ({
    score: 0,
    altitude: 18,
    maxAltitude: 18,
    lives: 3,
    wind: 0.2,
    glideTimer: 0,
    over: false,
  }))
  const [best, setBest] = useState(0)
  const sound = useSounds('kite')

  const canvasRef = useRef(null)
  const stateRef = useRef(createState('relax'))
  const pullingRef = useRef(false)
  const soundRef = useRef(sound)
  soundRef.current = sound

  useEffect(() => {
    setBest(Number(read(scoreKey(player, mode), 0)) || 0)
  }, [player, mode])

  function startRun(nextMode = mode) {
    stateRef.current = createState(nextMode)
    pullingRef.current = false
    setHud({
      score: 0,
      altitude: 18,
      maxAltitude: 18,
      lives: MODES[nextMode].lives,
      wind: 0.2,
      over: false,
    })
    setStarted(true)
  }

  useEffect(() => {
    if (!started) return
    let raf = 0
    let last = performance.now()

    const onKeyDown = e => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault()
        pullingRef.current = true
      }
    }
    const onKeyUp = e => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        pullingRef.current = false
      }
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)

    const loop = now => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const next = stepGame(stateRef.current, dt, pullingRef.current)
      stateRef.current = next

      if (next.lastEvent === 'star' || next.lastEvent === 'gold' || next.lastEvent === 'vortex') {
        soundRef.current.play('match')
      } else if (next.lastEvent === 'hit') {
        soundRef.current.play('miss')
      }

      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        drawScene(ctx, next, pullingRef.current, kiteStyle)
      }

      const roundedScore = Math.floor(next.score)
      const nextGlide = Math.ceil((next.glideTimer || 0) * 10) / 10
      setHud(prev => {
        if (
          prev.score === roundedScore &&
          prev.altitude === next.altitude &&
          prev.lives === next.lives &&
          prev.glideTimer === nextGlide &&
          prev.over === next.over &&
          Math.abs(prev.wind - next.wind.strength) < 0.08
        ) {
          return prev
        }
        return {
          score: roundedScore,
          altitude: next.altitude,
          maxAltitude: next.maxAltitude,
          lives: next.lives,
          wind: next.wind.strength,
          glideTimer: nextGlide,
          over: next.over,
        }
      })

      if (next.over) {
        const key = scoreKey(player, next.mode)
        const prevBest = Number(read(key, 0)) || 0
        if (roundedScore > prevBest) {
          save(key, roundedScore)
          setBest(roundedScore)
        }
        return
      }
      raf = requestAnimationFrame(loop)
    }

    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [started, player, kiteStyle])

  async function handleChangeMode() {
    if (!stateRef.current.over && stateRef.current.elapsed > 1) {
      const ok = await askUser('Bỏ lượt thả diều đang chơi để đổi chế độ?')
      if (!ok) return
    }
    setStarted(false)
  }

  if (!started) {
    return (
      <StartScreen path="tha-dieu" start={() => startRun(mode)}>
        <Choices title="Chế độ gió" options={MODE_OPTIONS} value={mode} onChange={setMode} />
        <Choices title="Mẫu diều dân gian" options={STYLE_OPTIONS} value={kiteStyle} onChange={setKiteStyle} />
      </StartScreen>
    )
  }

  return (
    <main className="kt-page">
      <ModeButton onClick={handleChangeMode}>
        ⚙ Đổi chế độ · {MODES[mode].name} · {KITE_STYLES[kiteStyle].name}
      </ModeButton>

      <div className="kt-hud">
        <div className="kt-stats">
          <div className="kt-stat">
            <span>Điểm</span>
            <strong>{hud.score}</strong>
          </div>
          <div className="kt-stat">
            <span>Kỷ lục</span>
            <strong>{Math.max(best, hud.score)}</strong>
          </div>
          <div className="kt-stat">
            <span>Độ cao</span>
            <strong>{hud.altitude}m</strong>
          </div>
          <div className="kt-stat">
            <span>Dây diều</span>
            <strong aria-label={`Còn ${hud.lives} mạng`}>{'❤️'.repeat(hud.lives)}{'🤍'.repeat(Math.max(0, 3 - hud.lives))}</strong>
          </div>
        </div>
        <div className="kt-actions">
          {hud.glideTimer > 0 && <span className="kt-wind">🌀 Bất tử {hud.glideTimer.toFixed(1)}s</span>}
          <span className="kt-wind">{windLabel(hud.wind)}</span>
          <SoundButton sound={sound} />
        </div>
      </div>

      <div
        className="kt-stage"
        onPointerDown={() => { pullingRef.current = true }}
        onPointerUp={() => { pullingRef.current = false }}
        onPointerLeave={() => { pullingRef.current = false }}
        onPointerCancel={() => { pullingRef.current = false }}
      >
        <canvas ref={canvasRef} width={WORLD.width} height={WORLD.height} className="kt-canvas" />
        {hud.over && (
          <div className="kt-overlay">
            <div className="kt-card">
              <h2>Diều đứt dây rồi!</h2>
              <p>Gió lớn quá hoặc chạm phải chim và mây sét.</p>
              <div className="kt-card-grid">
                <div className="kt-card-box">
                  <small>Điểm số</small>
                  <strong>{hud.score}</strong>
                </div>
                <div className="kt-card-box">
                  <small>Độ cao tối đa</small>
                  <strong>{hud.maxAltitude}m</strong>
                </div>
              </div>
              <button type="button" className="primary" onClick={() => startRun(mode)}>
                Chơi lại
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="kt-hint">
        <span>Giữ chuột, chạm màn hình hoặc giữ phím Space / ↑ để kéo dây bay lên.</span>
      </div>
      <button
        type="button"
        className="primary kt-pull-btn"
        onPointerDown={() => { pullingRef.current = true }}
        onPointerUp={() => { pullingRef.current = false }}
        onPointerLeave={() => { pullingRef.current = false }}
        onPointerCancel={() => { pullingRef.current = false }}
      >
        🪁 Giữ để kéo dây diều lên
      </button>
    </main>
  )
}
