import React, { useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  WIDTH,
  HEIGHT,
  LEVELS,
  createLevelState,
  cutRopesBySwipe,
  cutRopeAtPoint,
  popBalloonAtPoint,
  triggerAirCushionAtPoint,
  stepPhysics,
} from './rules.mjs'
import './cutrope.css'

const PACK_OPTIONS = [
  [0, 'Màn 1–4', 'Dễ'],
  [4, 'Màn 5–8', 'Vừa'],
  [8, 'Màn 9–12', 'Khó'],
  [12, 'Màn 13–18', 'Nâng cao'],
]

function starsKey(player) {
  return JSON.stringify(['cutrope:stars', player?.type || 'guest', player?.name || ''])
}

function loadStars(player) {
  try {
    const raw = read(starsKey(player))
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function drawStar(ctx, x, y, r, collected) {
  if (collected) return
  ctx.save()
  ctx.translate(x, y)
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.48
    const ang = (Math.PI * i) / 5 - Math.PI / 2
    const px = Math.cos(ang) * rad
    const py = Math.sin(ang) * rad
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fillStyle = '#fbbf24'
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = '#b45309'
  ctx.stroke()
  ctx.restore()
}

function renderScene(ctx, state, swipePoints) {
  // Nền
  const grad = ctx.createLinearGradient(0, 0, 0, HEIGHT)
  grad.addColorStop(0, '#fef3c7')
  grad.addColorStop(1, '#fde68a')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  // Đệm bật
  for (const b of state.bumpers) {
    ctx.save()
    ctx.beginPath()
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2)
    ctx.fillStyle = '#38bdf8'
    ctx.fill()
    ctx.lineWidth = 4
    ctx.strokeStyle = '#0284c7'
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(b.x, b.y, b.r * 0.52, 0, Math.PI * 2)
    ctx.fillStyle = '#e0f2fe'
    ctx.fill()
    ctx.restore()
  }

  // Đệm gió thổi (Air Cushion)
  for (const c of state.cushions || []) {
    ctx.save()
    ctx.translate(c.x, c.y)
    ctx.rotate(c.angle)
    // Vòi thổi
    ctx.fillStyle = '#0d9488'
    ctx.strokeStyle = '#115e59'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.roundRect(8, -10, 18, 20, 4)
    ctx.fill()
    ctx.stroke()
    // Thân đệm
    const squash = c.puffTimer > 0 ? 0.85 : 1
    ctx.scale(squash, 1 / squash)
    ctx.fillStyle = '#2dd4bf'
    ctx.beginPath()
    ctx.arc(0, 0, c.r - 2, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#ccfbf1'
    ctx.beginPath()
    ctx.arc(-4, -5, 6, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()

    // Luồng khí khi đang thổi
    if (c.puffTimer > 0) {
      const alpha = Math.min(1, c.puffTimer / 0.25)
      ctx.save()
      ctx.translate(c.x, c.y)
      ctx.rotate(c.angle)
      ctx.strokeStyle = `rgba(14, 165, 233, ${alpha * 0.85})`
      ctx.lineWidth = 3
      ctx.lineCap = 'round'
      for (const oy of [-10, 0, 10]) {
        ctx.beginPath()
        ctx.moveTo(28, oy)
        ctx.lineTo(28 + (1 - alpha * 0.4) * 75, oy * 1.4)
        ctx.stroke()
      }
      ctx.restore()
    }
  }

  // Bóng bay
  for (const b of state.balloons) {
    if (b.popped) continue
    const bx = b.captured ? state.candy.x : b.x
    const by = b.captured ? state.candy.y : b.y
    ctx.save()
    ctx.beginPath()
    ctx.arc(bx, by, b.r, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(96, 165, 250, 0.42)'
    ctx.fill()
    ctx.lineWidth = 2.5
    ctx.strokeStyle = '#2563eb'
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(bx - b.r * 0.3, by - b.r * 0.3, b.r * 0.22, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(255,255,255,0.75)'
    ctx.fill()
    ctx.restore()
  }

  // Dây treo
  for (const rope of state.ropes) {
    ctx.save()
    ctx.beginPath()
    ctx.arc(rope.anchor.x, rope.anchor.y, 6, 0, Math.PI * 2)
    ctx.fillStyle = '#78350f'
    ctx.fill()
    if (!rope.cut) {
      ctx.beginPath()
      ctx.moveTo(rope.anchor.x, rope.anchor.y)
      ctx.lineTo(state.candy.x, state.candy.y)
      ctx.lineWidth = 4
      ctx.strokeStyle = '#92400e'
      ctx.lineCap = 'round'
      ctx.stroke()
    }
    ctx.restore()
  }

  // 3 ngôi sao
  for (const s of state.stars) {
    drawStar(ctx, s.x, s.y, s.r, s.collected)
  }

  // Chú ếch xanh
  const { x: fx, y: fy, r: fr } = state.frog
  ctx.save()
  ctx.translate(fx, fy)
  ctx.beginPath()
  ctx.ellipse(0, 4, fr, fr * 0.72, 0, 0, Math.PI * 2)
  ctx.fillStyle = '#22c55e'
  ctx.fill()
  ctx.lineWidth = 3
  ctx.strokeStyle = '#15803d'
  ctx.stroke()
  // Mắt ếch
  for (const ex of [-11, 11]) {
    ctx.beginPath()
    ctx.arc(ex, -12, 8, 0, Math.PI * 2)
    ctx.fillStyle = '#22c55e'
    ctx.fill()
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(ex, -12, 4.5, 0, Math.PI * 2)
    ctx.fillStyle = '#ffffff'
    ctx.fill()
    ctx.beginPath()
    ctx.arc(ex, -13, 2.2, 0, Math.PI * 2)
    ctx.fillStyle = '#0f172a'
    ctx.fill()
  }
  // Miệng ếch mở rộng khi kẹo tới gần
  const near = Math.hypot(state.candy.x - fx, state.candy.y - fy) < 110
  ctx.beginPath()
  ctx.arc(0, 4, near ? 12 : 8, 0, Math.PI)
  ctx.fillStyle = '#991b1b'
  ctx.fill()
  ctx.restore()

  // Viên kẹo
  if (state.status !== 'won') {
    const { x, y, r } = state.candy
    ctx.save()
    ctx.translate(x, y)
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.fillStyle = '#ef4444'
    ctx.fill()
    ctx.lineWidth = 2.5
    ctx.strokeStyle = '#b91c1c'
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(-r * 0.65, -r * 0.45)
    ctx.lineTo(r * 0.65, r * 0.45)
    ctx.moveTo(-r * 0.65, r * 0.35)
    ctx.lineTo(r * 0.55, -r * 0.5)
    ctx.lineWidth = 3.5
    ctx.strokeStyle = '#ffffff'
    ctx.lineCap = 'round'
    ctx.stroke()
    ctx.restore()
  }

  // Vệt vuốt cắt dây
  if (swipePoints.length > 1) {
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(swipePoints[0].x, swipePoints[0].y)
    for (let i = 1; i < swipePoints.length; i++) {
      ctx.lineTo(swipePoints[i].x, swipePoints[i].y)
    }
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)'
    ctx.lineWidth = 4
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.stroke()
    ctx.restore()
  }
}

export default function CutRope({ player }) {
  const [packStart, setPackStart] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [levelIndex, setLevelIndex] = useState(0)
  const [starMap, setStarMap] = useState(() => loadStars(player))
  const [hud, setHud] = useState(() => {
    const init = createLevelState(0)
    return { status: init.status, starsCollected: 0, name: init.name, difficulty: init.difficulty }
  })

  const sound = useSounds('cutrope')
  const canvasRef = useRef(null)
  const stateRef = useRef(createLevelState(0))
  const swipeRef = useRef({ active: false, points: [] })

  useEffect(() => {
    setStarMap(loadStars(player))
  }, [player?.type, player?.name])

  function loadLevel(idx) {
    const next = createLevelState(idx)
    stateRef.current = next
    swipeRef.current = { active: false, points: [] }
    setLevelIndex(idx)
    setHud({
      status: next.status,
      starsCollected: next.starsCollected,
      name: next.name,
      difficulty: next.difficulty,
    })
  }

  function startFromMenu() {
    loadLevel(packStart)
    setPlaying(true)
  }

  // Vòng lặp vật lý 60fps
  useEffect(() => {
    if (!playing) return
    let rafId = 0
    let last = performance.now()

    function loop(now) {
      const dt = Math.min((now - last) / 1000, 0.033)
      last = now
      const prev = stateRef.current
      if (prev.status === 'playing' && !document.hidden && !document.querySelector('dialog[open]')) {
        const next = stepPhysics(prev, dt)
        stateRef.current = next
        if (next.starsCollected > prev.starsCollected) {
          sound.play('match')
        }
        if (next.status !== prev.status || next.starsCollected !== prev.starsCollected) {
          setHud({
            status: next.status,
            starsCollected: next.starsCollected,
            name: next.name,
            difficulty: next.difficulty,
          })
          if (next.status === 'won') {
            sound.play('win')
            setStarMap(cur => {
              const prevBest = cur[next.levelId] || 0
              if (next.starsCollected <= prevBest && cur[next.levelId] !== undefined) return cur
              const updated = { ...cur, [next.levelId]: Math.max(prevBest, next.starsCollected) }
              save(starsKey(player), JSON.stringify(updated))
              return updated
            })
          } else if (next.status === 'lost') {
            sound.play('miss')
          }
        }
      }

      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        if (ctx) renderScene(ctx, stateRef.current, swipeRef.current.points)
      }
      rafId = requestAnimationFrame(loop)
    }

    rafId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafId)
  }, [playing, player, sound])

  function toCanvasPoint(e) {
    const rect = canvasRef.current.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) / rect.width) * WIDTH,
      y: ((e.clientY - rect.top) / rect.height) * HEIGHT,
    }
  }

  function handlePointerDown(e) {
    if (stateRef.current.status !== 'playing') return
    const pt = toCanvasPoint(e)
    e.currentTarget.setPointerCapture?.(e.pointerId)

    // Bấm vào đệm gió để thổi kẹo
    const cushionRes = triggerAirCushionAtPoint(stateRef.current, pt)
    if (cushionRes.triggered) {
      stateRef.current = cushionRes.state
      sound.play('flip')
      return
    }

    // Bấm vào bóng bay để làm vỡ
    const poppedRes = popBalloonAtPoint(stateRef.current, pt)
    if (poppedRes.popped) {
      stateRef.current = poppedRes.state
      sound.play('flip')
      return
    }

    // Bấm trực tiếp vào dây để cắt
    const cutRes = cutRopeAtPoint(stateRef.current, pt, 18)
    if (cutRes.cutCount > 0) {
      stateRef.current = cutRes.state
      sound.play('flip')
    }

    swipeRef.current = { active: true, points: [pt] }
  }

  function handlePointerMove(e) {
    if (!swipeRef.current.active || stateRef.current.status !== 'playing') return
    const pt = toCanvasPoint(e)
    const pts = swipeRef.current.points
    const prevPt = pts[pts.length - 1]
    if (prevPt) {
      const res = cutRopesBySwipe(stateRef.current, prevPt, pt)
      if (res.cutCount > 0) {
        stateRef.current = res.state
        sound.play('flip')
      }
    }
    pts.push(pt)
    if (pts.length > 8) pts.shift()
  }

  function handlePointerUp() {
    swipeRef.current = { active: false, points: [] }
  }

  async function handleBackToMenu() {
    if (stateRef.current.status === 'playing' && stateRef.current.cuts > 0) {
      const ok = await askUser('Quay lại màn hình chọn màn?', 'Đổi màn', 'Chơi tiếp')
      if (!ok) return
    }
    setPlaying(false)
  }

  const totalStars = Object.values(starMap).reduce((sum, n) => sum + (Number(n) || 0), 0)

  if (!playing) {
    return (
      <StartScreen path="cat-day-hung-keo" start={startFromMenu}>
        <Choices
          title={`Chọn nhóm màn (Đã đạt ${totalStars}/${LEVELS.length * 3} ★)`}
          options={PACK_OPTIONS}
          value={packStart}
          onChange={setPackStart}
        />
      </StartScreen>
    )
  }

  return (
    <main className="cr-wrap">
      <ModeButton onClick={handleBackToMenu}>⚙ Đổi nhóm màn · Màn {levelIndex + 1}/{LEVELS.length}</ModeButton>

      <div className="cr-bar">
        <div className="cr-info">
          <span className="cr-pill">Màn {levelIndex + 1}: {hud.name}</span>
          <span className="cr-pill cr-stars" aria-label={`Đã ăn ${hud.starsCollected} trên 3 sao`}>
            {'★'.repeat(hud.starsCollected)}{'☆'.repeat(3 - hud.starsCollected)}
          </span>
        </div>
        <div className="cr-actions">
          <button type="button" className="cr-btn" onClick={() => loadLevel(levelIndex)}>Chơi lại</button>
          <SoundButton sound={sound} />
        </div>
      </div>

      <div className="cr-stage">
        <canvas
          ref={canvasRef}
          className="cr-canvas"
          width={WIDTH}
          height={HEIGHT}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          aria-label="Sân chơi Cắt dây hứng kẹo"
        />

        {hud.status === 'won' && (
          <div className="cr-overlay" role="status">
            <h2>🐸 Ngon tuyệt!</h2>
            <div className="cr-overlay-stars">
              {'★'.repeat(hud.starsCollected)}{'☆'.repeat(3 - hud.starsCollected)}
            </div>
            <p>Hoàn thành màn {levelIndex + 1} · {hud.name}</p>
            <div className="cr-overlay-btns">
              <button type="button" className="cr-btn" onClick={() => loadLevel(levelIndex)}>Chơi lại</button>
              {levelIndex + 1 < LEVELS.length && (
                <button type="button" className="primary" onClick={() => loadLevel(levelIndex + 1)}>Màn tiếp ▶</button>
              )}
            </div>
          </div>
        )}

        {hud.status === 'lost' && (
          <div className="cr-overlay" role="status">
            <h2>Kẹo rơi mất rồi!</h2>
            <p>Thử căn thời điểm cắt dây lại nhé.</p>
            <div className="cr-overlay-btns">
              <button type="button" className="primary" onClick={() => loadLevel(levelIndex)}>Thử lại</button>
            </div>
          </div>
        )}
      </div>

      <div className="cr-levels" aria-label="Chọn nhanh màn chơi">
        {LEVELS.map((lvl, idx) => {
          const earned = starMap[lvl.id] || 0
          return (
            <button
              key={lvl.id}
              type="button"
              className="cr-lvl"
              aria-current={idx === levelIndex ? 'true' : undefined}
              onClick={() => loadLevel(idx)}
            >
              <span>{lvl.id}</span>
              <small>{'★'.repeat(earned)}{'☆'.repeat(3 - earned)}</small>
            </button>
          )
        })}
      </div>

      <p className="cr-hint">Vuốt ngang hoặc bấm trực tiếp vào dây để cắt. Bấm đệm gió để thổi kẹo, bấm bóng bay để làm vỡ.</p>
    </main>
  )
}
