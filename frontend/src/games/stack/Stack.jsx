import React, { useCallback, useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import { MODES, THEMES, createStackState, stepMovingBlock, placeBlock } from './rules.mjs'
import './stack.css'

const PATH = 'xep-thap'
const MODE_OPTS = Object.values(MODES).map(m => [m.id, m.label, m.note])
const THEME_OPTS = Object.values(THEMES).map(t => [t.id, t.label, t.note])

export default function Stack({ player }) {
  const [modeId, setModeId] = useState('classic')
  const [themeId, setThemeId] = useState('rainbow')
  const [started, setStarted] = useState(false)
  const [hud, setHud] = useState({ score: 0, combo: 0, over: false })

  const sound = useSounds('stack')
  const soundRef = useRef(sound)
  soundRef.current = sound

  const bestKey = `stack:best:${player?.type || 'guest'}:${player?.name || 'guest'}:${modeId}`
  const [bestScore, setBestScore] = useState(() => read(bestKey, 0))

  useEffect(() => {
    setBestScore(read(bestKey, 0))
  }, [bestKey])

  const canvasRef = useRef(null)
  const gameRef = useRef(null)

  const startNewGame = useCallback(() => {
    gameRef.current = {
      st: createStackState(modeId, themeId),
      camY: 0,
      falling: [], // { x, z, w, d, hue, y, vy, alpha }
      ripples: [], // { x, z, w, d, level, age }
    }
    setHud({ score: 0, combo: 0, over: false })
    setStarted(true)
  }, [modeId, themeId])

  const dropBlock = useCallback(() => {
    const g = gameRef.current
    if (!g || g.st.over) return
    const res = placeBlock(g.st)
    if (res.cut) {
      g.falling.push({ ...res.cut, y: res.cut.level, vy: 0, alpha: 1 })
    }
    if (!res.ok) {
      soundRef.current.play('miss')
      setBestScore(prev => {
        const next = Math.max(prev, g.st.score)
        save(bestKey, next)
        return next
      })
      setHud({ score: g.st.score, combo: 0, over: true })
      return
    }
    if (res.perfect) {
      soundRef.current.play('win')
      g.ripples.push({ ...res.placed, age: 0 })
    } else {
      soundRef.current.play('match')
    }
    if (g.st.score > bestScore) {
      setBestScore(g.st.score)
      save(bestKey, g.st.score)
    }
    setHud({ score: g.st.score, combo: res.combo, over: false })
  }, [bestKey, bestScore])

  useEffect(() => {
    if (!started) return
    const onKey = e => {
      if (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'Enter') {
        e.preventDefault()
        dropBlock()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [started, dropBlock])

  useEffect(() => {
    if (!started) return
    let raf = 0
    let last = performance.now()

    const loop = now => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      const g = gameRef.current
      if (!g) return

      stepMovingBlock(g.st, dt)

      // Camera mượt theo tầng cao nhất
      const targetCam = Math.max(0, g.st.blocks.length - 5)
      g.camY += (targetCam - g.camY) * Math.min(1, dt * 6)

      // Mảnh cắt rơi xuống
      for (let i = g.falling.length - 1; i >= 0; i--) {
        const f = g.falling[i]
        f.vy += 18 * dt
        f.y -= f.vy * dt
        f.alpha -= dt * 1.4
        if (f.alpha <= 0) g.falling.splice(i, 1)
      }

      // Hiệu ứng sáng Perfect
      for (let i = g.ripples.length - 1; i >= 0; i--) {
        g.ripples[i].age += dt
        if (g.ripples[i].age > 0.55) g.ripples.splice(i, 1)
      }

      drawStack(canvasRef.current, g)
      raf = requestAnimationFrame(loop)
    }

    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [started])

  const leaveToMenu = async () => {
    const g = gameRef.current
    if (g && !g.st.over && g.st.score > 0 && !(await askUser('Bỏ ván đang chơi để đổi chế độ?'))) return
    setStarted(false)
  }

  if (!started) {
    return (
      <StartScreen path={PATH} start={startNewGame}>
        <Choices title="Chế độ chơi" options={MODE_OPTS} value={modeId} onChange={setModeId} />
        <Choices title="Chủ đề màu tháp" options={THEME_OPTS} value={themeId} onChange={setThemeId} />
      </StartScreen>
    )
  }

  const modeLabel = MODES[modeId]?.label || 'Cổ điển'

  return (
    <main className="stk-wrap">
      <ModeButton onClick={leaveToMenu}>⚙ Đổi chế độ · {modeLabel}</ModeButton>
      <div className="stk-bar">
        <div className="stk-stats">
          <span className="stk-pill">Tầng: <b>{hud.score}</b></span>
          <span className="stk-pill">Kỷ lục: <b>{bestScore}</b></span>
        </div>
        <SoundButton sound={sound} />
      </div>

      <div
        className="stk-stage"
        onPointerDown={e => {
          if (e.target.closest('button')) return
          dropBlock()
        }}
      >
        <canvas ref={canvasRef} className="stk-canvas" />
        <div className="stk-score-big">{hud.score}</div>
        {hud.combo >= 2 && !hud.over && <div className="stk-combo">✨ Chuẩn khít ×{hud.combo}</div>}

        {hud.over && (
          <div className="stk-overlay">
            <div className="stk-card">
              <h2>🏗️ Đổ tháp!</h2>
              <p>Bạn xếp được <b>{hud.score} tầng</b> · Kỷ lục: <b>{bestScore}</b></p>
              <div className="stk-actions">
                <button type="button" className="primary" onClick={startNewGame}>Chơi lại</button>
                <button type="button" onClick={() => setStarted(false)}>Đổi chế độ</button>
              </div>
            </div>
          </div>
        )}
      </div>

      <p className="stk-hint">Bấm màn hình hoặc phím Space đúng nhịp để thả khối</p>
    </main>
  )
}

function drawIsoBlock(ctx, cx, baseY, unit, block, level, camY, alpha = 1, sat = 78) {
  const isoX = (x, z) => cx + (x - z) * unit * 0.86
  const isoY = (x, z, lv) => baseY + (x + z) * unit * 0.44 - (lv - camY) * unit * 0.34
  const h = unit * 0.34

  const x0 = block.x - block.w / 2
  const x1 = block.x + block.w / 2
  const z0 = block.z - block.d / 2
  const z1 = block.z + block.d / 2

  const p00 = [isoX(x0, z0), isoY(x0, z0, level)]
  const p10 = [isoX(x1, z0), isoY(x1, z0, level)]
  const p11 = [isoX(x1, z1), isoY(x1, z1, level)]
  const p01 = [isoX(x0, z1), isoY(x0, z1, level)]

  ctx.save()
  ctx.globalAlpha = Math.max(0, alpha)

  // Mặt trên
  ctx.fillStyle = `hsl(${block.hue}, ${sat}%, 62%)`
  ctx.beginPath()
  ctx.moveTo(p00[0], p00[1])
  ctx.lineTo(p10[0], p10[1])
  ctx.lineTo(p11[0], p11[1])
  ctx.lineTo(p01[0], p01[1])
  ctx.closePath()
  ctx.fill()

  // Mặt trái (z = z1)
  ctx.fillStyle = `hsl(${block.hue}, ${Math.max(40, sat - 6)}%, 44%)`
  ctx.beginPath()
  ctx.moveTo(p01[0], p01[1])
  ctx.lineTo(p11[0], p11[1])
  ctx.lineTo(p11[0], p11[1] + h)
  ctx.lineTo(p01[0], p01[1] + h)
  ctx.closePath()
  ctx.fill()

  // Mặt phải (x = x1)
  ctx.fillStyle = `hsl(${block.hue}, ${Math.max(40, sat - 6)}%, 34%)`
  ctx.beginPath()
  ctx.moveTo(p10[0], p10[1])
  ctx.lineTo(p11[0], p11[1])
  ctx.lineTo(p11[0], p11[1] + h)
  ctx.lineTo(p10[0], p10[1] + h)
  ctx.closePath()
  ctx.fill()

  ctx.restore()
}

function drawStack(canvas, g) {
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

  const theme = g.st.theme || THEMES.rainbow
  const sat = theme.sat || 78
  const topHue = g.st.blocks[g.st.blocks.length - 1]?.hue || 200
  const grad = ctx.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, theme.bgTop || `hsl(${(topHue + 20) % 360}, 45%, 16%)`)
  grad.addColorStop(1, theme.bgBot || `hsl(${(topHue + 50) % 360}, 40%, 26%)`)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)

  const cx = w * 0.5
  const baseY = h * 0.72
  const unit = Math.min(w, h) * 0.25

  // Vẽ các tầng đã xếp
  const startIdx = Math.max(0, Math.floor(g.camY) - 6)
  for (let i = startIdx; i < g.st.blocks.length; i++) {
    const b = g.st.blocks[i]
    drawIsoBlock(ctx, cx, baseY, unit, b, b.level, g.camY, 1, sat)
  }

  // Hiệu ứng sáng Perfect
  for (const r of g.ripples) {
    const expand = 1 + r.age * 0.55
    const alpha = Math.max(0, 1 - r.age / 0.55)
    const ghost = { x: r.x, z: r.z, w: r.w * expand, d: r.d * expand, hue: r.hue }
    drawIsoBlock(ctx, cx, baseY, unit, ghost, r.level + 0.05, g.camY, alpha * 0.45, sat)
  }

  // Mảnh cắt rơi xuống
  for (const f of g.falling) {
    drawIsoBlock(ctx, cx, baseY, unit, f, f.y, g.camY, f.alpha, sat)
  }

  // Khối đang chạy qua lại
  if (g.st.moving) {
    drawIsoBlock(ctx, cx, baseY, unit, g.st.moving, g.st.moving.level, g.camY, 1, sat)
  }

  ctx.restore()
}
