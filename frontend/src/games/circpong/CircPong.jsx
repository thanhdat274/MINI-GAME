import React, { useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import useSounds from '../memory/useSounds'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import {
  CANVAS_SIZE,
  CENTER,
  ARENA_R,
  CONFIG,
  createInitialState,
  stepGame,
} from './rules.mjs'
import './circpong.css'

const MODES = [
  ['classic', 'Cổ điển', 'Nhịp độ vừa phải'],
  ['turbo', 'Siêu tốc', 'Bóng nhanh, thanh đỡ ngắn'],
]

function bestKey(player, mode) {
  return `circpong:best:${player?.type || 'guest'}:${player?.name || 'local'}:${mode}`
}

function drawStar(ctx, x, y, r, pulse) {
  const outer = r + Math.sin(pulse) * 1.5
  const inner = outer * 0.45
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(pulse * 0.25)
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? outer : inner
    const ang = (i * Math.PI) / 5 - Math.PI / 2
    const px = Math.cos(ang) * rad
    const py = Math.sin(ang) * rad
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fillStyle = '#facc15'
  ctx.shadowColor = '#facc15'
  ctx.shadowBlur = 10
  ctx.fill()
  ctx.strokeStyle = '#fef9c3'
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.restore()
}

function drawPowerup(ctx, x, y, r, kind, pulse) {
  const styles = {
    wide: { fill: 'rgba(16, 185, 129, 0.25)', stroke: '#10b981', icon: '↔️' },
    slow: { fill: 'rgba(56, 189, 248, 0.25)', stroke: '#38bdf8', icon: '❄️' },
    double: { fill: 'rgba(168, 85, 247, 0.25)', stroke: '#a855f7', icon: '✨' },
  }
  const st = styles[kind] || styles.wide
  const rad = r + Math.sin(pulse) * 1.4
  ctx.save()
  ctx.translate(x, y)
  ctx.beginPath()
  ctx.arc(0, 0, rad, 0, Math.PI * 2)
  ctx.fillStyle = st.fill
  ctx.shadowColor = st.stroke
  ctx.shadowBlur = 10
  ctx.fill()
  ctx.strokeStyle = st.stroke
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.shadowBlur = 0
  ctx.font = '14px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(st.icon, 0, 1)
  ctx.restore()
}

function renderCanvas(ctx, state, trail, time) {
  ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)

  // Nền vũ trụ tối
  const grad = ctx.createRadialGradient(CENTER, CENTER, 20, CENTER, CENTER, ARENA_R + 40)
  grad.addColorStop(0, '#1e293b')
  grad.addColorStop(1, '#0f172a')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)

  // Vòng tròn sân đấu
  ctx.save()
  ctx.beginPath()
  ctx.arc(CENTER, CENTER, ARENA_R, 0, Math.PI * 2)
  ctx.fillStyle = '#172554'
  ctx.fill()
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)'
  ctx.lineWidth = 2.5
  ctx.setLineDash([6, 6])
  ctx.stroke()
  ctx.setLineDash([])

  // Vòng tròn tâm
  ctx.beginPath()
  ctx.arc(CENTER, CENTER, 36, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)'
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.restore()

  // Sao thưởng hoặc vật phẩm
  if (state.star) {
    if (!state.star.kind || state.star.kind === 'star') {
      drawStar(ctx, state.star.x, state.star.y, state.star.r, time * 0.005)
    } else {
      drawPowerup(ctx, state.star.x, state.star.y, state.star.r, state.star.kind, time * 0.005)
    }
  }

  // Vệt bóng
  for (let i = 0; i < trail.length; i++) {
    const pt = trail[i]
    const alpha = ((i + 1) / trail.length) * 0.4
    ctx.beginPath()
    ctx.arc(pt.x, pt.y, state.ball.r * (0.45 + (i / trail.length) * 0.45), 0, Math.PI * 2)
    ctx.fillStyle = `rgba(251, 113, 133, ${alpha})`
    ctx.fill()
  }

  // Thanh đỡ cong
  ctx.save()
  ctx.beginPath()
  ctx.arc(
    CENTER,
    CENTER,
    ARENA_R,
    state.paddleAngle - state.paddleArc / 2,
    state.paddleAngle + state.paddleArc / 2
  )
  ctx.strokeStyle = '#22d3ee'
  ctx.lineWidth = 11
  ctx.lineCap = 'round'
  ctx.shadowColor = '#22d3ee'
  ctx.shadowBlur = 12
  ctx.stroke()
  ctx.restore()

  // Quả bóng
  ctx.save()
  ctx.beginPath()
  ctx.arc(state.ball.x, state.ball.y, state.ball.r, 0, Math.PI * 2)
  ctx.fillStyle = '#fb7185'
  ctx.shadowColor = '#fb7185'
  ctx.shadowBlur = 10
  ctx.fill()
  ctx.strokeStyle = '#fff1f2'
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.restore()
}

export default function CircPong({ player }) {
  const [mode, setMode] = useState(() => (read('circpong:mode') === 'turbo' ? 'turbo' : 'classic'))
  const [started, setStarted] = useState(false)
  const [hud, setHud] = useState({
    score: 0,
    hits: 0,
    stars: 0,
    done: false,
    wide: 0,
    slow: 0,
    double: 0,
  })
  const [best, setBest] = useState(() => Number(read(bestKey(player, mode))) || 0)

  const canvasRef = useRef(null)
  const stateRef = useRef(createInitialState(mode))
  const trailRef = useRef([])
  const keysRef = useRef({ left: false, right: false })
  const pointerAngleRef = useRef(null)
  const bestRef = useRef(best)
  const sound = useSounds('circpong')
  const soundRef = useRef(sound)
  soundRef.current = sound

  useEffect(() => {
    const b = Number(read(bestKey(player, mode))) || 0
    setBest(b)
    bestRef.current = b
  }, [player?.type, player?.name, mode])

  function startNewGame() {
    stateRef.current = createInitialState(mode)
    trailRef.current = []
    pointerAngleRef.current = null
    setHud({ score: 0, hits: 0, stars: 0, done: false, wide: 0, slow: 0, double: 0 })
    setStarted(true)
  }

  // Bàn phím
  useEffect(() => {
    if (!started) return
    function onKeyDown(e) {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault()
        keysRef.current.left = true
        pointerAngleRef.current = null
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault()
        keysRef.current.right = true
        pointerAngleRef.current = null
      }
    }
    function onKeyUp(e) {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = false
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = false
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      keysRef.current = { left: false, right: false }
    }
  }, [started])

  // Vòng lặp game
  useEffect(() => {
    if (!started) return
    let rafId = 0
    let lastTime = performance.now()

    function loop(now) {
      const dt = (now - lastTime) / 1000
      lastTime = now

      const dir = (keysRef.current.right ? 1 : 0) - (keysRef.current.left ? 1 : 0)
      const prev = stateRef.current

      if (!prev.done) {
        const { state: next, events } = stepGame(
          prev,
          { dir, pointerAngle: pointerAngleRef.current },
          dt
        )
        stateRef.current = next

        trailRef.current.push({ x: next.ball.x, y: next.ball.y })
        if (trailRef.current.length > 10) trailRef.current.shift()

        if (events.includes('hit')) soundRef.current.play('flip')
        if (events.includes('star') || events.includes('powerup')) soundRef.current.play('match')
        if (events.includes('miss')) {
          soundRef.current.play('miss')
          if (next.score > bestRef.current) {
            bestRef.current = next.score
            setBest(next.score)
            save(bestKey(player, mode), String(next.score))
          }
        }

        const nextWide = Math.ceil(next.effects?.wide || 0)
        const nextSlow = Math.ceil(next.effects?.slow || 0)
        const nextDouble = Math.ceil(next.effects?.double || 0)
        const prevWide = Math.ceil(prev.effects?.wide || 0)
        const prevSlow = Math.ceil(prev.effects?.slow || 0)
        const prevDouble = Math.ceil(prev.effects?.double || 0)

        if (
          events.length > 0 ||
          nextWide !== prevWide ||
          nextSlow !== prevSlow ||
          nextDouble !== prevDouble
        ) {
          setHud({
            score: next.score,
            hits: next.hits,
            stars: next.stars,
            done: next.done,
            wide: nextWide,
            slow: nextSlow,
            double: nextDouble,
          })
        }
      }

      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        if (ctx) renderCanvas(ctx, stateRef.current, trailRef.current, now)
      }

      rafId = requestAnimationFrame(loop)
    }

    rafId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafId)
  }, [started, mode, player?.type, player?.name])

  function updatePointer(e) {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    const dx = e.clientX - cx
    const dy = e.clientY - cy
    if (dx * dx + dy * dy > 100) {
      pointerAngleRef.current = Math.atan2(dy, dx)
    }
  }

  async function handleChangeMode() {
    if (!hud.done && hud.score > 0 && !(await askUser('Bỏ ván đang chơi để đổi chế độ?'))) return
    setStarted(false)
  }

  async function handleRestart() {
    if (!hud.done && hud.score > 0 && !(await askUser('Bỏ ván đang chơi để chơi lại?'))) return
    startNewGame()
  }

  if (!started) {
    return (
      <StartScreen path="do-bong-vong-tron" start={startNewGame}>
        <Choices
          title="Chế độ chơi"
          options={MODES}
          value={mode}
          onChange={v => {
            setMode(v)
            save('circpong:mode', v)
          }}
        />
      </StartScreen>
    )
  }

  const modeLabel = `⚙ Đổi chế độ · ${CONFIG[mode].label}`

  return (
    <div className="cp-wrap">
      <ModeButton onClick={handleChangeMode}>{modeLabel}</ModeButton>

      <div className="cp-bar">
        <div className="cp-scores">
          <span className="cp-pill">Điểm: {hud.score}</span>
          <span className="cp-pill">★ {hud.stars}</span>
          <span className="cp-pill">Kỷ lục: {best}</span>
          {hud.wide > 0 && <span className="cp-pill">↔️ {hud.wide}s</span>}
          {hud.slow > 0 && <span className="cp-pill">❄️ {hud.slow}s</span>}
          {hud.double > 0 && <span className="cp-pill">✨ {hud.double}s</span>}
        </div>
        <div className="cp-actions">
          <SoundButton sound={sound} />
          <button type="button" className="cp-btn" onClick={handleRestart}>
            Ván mới
          </button>
        </div>
      </div>

      <div className="cp-stage">
        <canvas
          ref={canvasRef}
          width={CANVAS_SIZE}
          height={CANVAS_SIZE}
          className="cp-canvas"
          onPointerMove={updatePointer}
          onPointerDown={updatePointer}
          aria-label="Sân chơi Đỡ Bóng Vòng Tròn"
        />
        {hud.done && (
          <div className="cp-overlay">
            <h2>Bóng đã bay ra ngoài!</h2>
            <p>
              Điểm: <strong>{hud.score}</strong> · Đỡ {hud.hits} lần · ★ {hud.stars}
            </p>
            <button type="button" className="primary" onClick={startNewGame}>
              Chơi lại
            </button>
          </div>
        )}
      </div>

      <div className="cp-controls">
        <button
          type="button"
          className="cp-pad-btn"
          onPointerDown={() => {
            keysRef.current.left = true
            pointerAngleRef.current = null
          }}
          onPointerUp={() => {
            keysRef.current.left = false
          }}
          onPointerLeave={() => {
            keysRef.current.left = false
          }}
          aria-label="Xoay thanh đỡ ngược chiều kim đồng hồ"
        >
          ◀ Xoay trái
        </button>
        <button
          type="button"
          className="cp-pad-btn"
          onPointerDown={() => {
            keysRef.current.right = true
            pointerAngleRef.current = null
          }}
          onPointerUp={() => {
            keysRef.current.right = false
          }}
          onPointerLeave={() => {
            keysRef.current.right = false
          }}
          aria-label="Xoay thanh đỡ cùng chiều kim đồng hồ"
        >
          Xoay phải ▶
        </button>
      </div>

      <div className="cp-hint">Dùng phím ←/→, A/D, di chuột quanh vòng tròn hoặc nhấn giữ nút xoay</div>
    </div>
  )
}
