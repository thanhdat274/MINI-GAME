import React, { useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  BALL_RADIUS,
  CANVAS_SIZE,
  CENTER,
  COLORS,
  MODES,
  SPECIALS,
  createGame,
  fireProjectile,
  samplePath,
  stepGame,
  swapBalls,
} from './rules.mjs'
import './zuma.css'

const PATH = 'ban-bi-xoan-oc'
const MODE_OPTIONS = Object.values(MODES).map(m => [m.id, m.name, m.note])

function bestKey(player, mode) {
  return `zuma:${player.type}:${player.name}:${mode}`
}

export default function Zuma({ player }) {
  const [mode, setMode] = useState('classic')
  const [started, setStarted] = useState(false)
  const [runId, setRunId] = useState(0)

  if (!started) {
    return (
      <StartScreen path={PATH} start={() => setStarted(true)}>
        <Choices title="Chế độ chơi" options={MODE_OPTIONS} value={mode} onChange={setMode} />
      </StartScreen>
    )
  }

  return (
    <ZumaBoard
      key={`${mode}-${runId}`}
      player={player}
      mode={mode}
      onRestart={() => setRunId(r => r + 1)}
      onChangeMode={() => setStarted(false)}
    />
  )
}

function ZumaBoard({ player, mode, onRestart, onChangeMode }) {
  const canvasRef = useRef(null)
  const stateRef = useRef(createGame(mode, 1))
  const aimRef = useRef(-Math.PI / 2)
  const particlesRef = useRef([])
  const sound = useSounds('zuma')
  const soundRef = useRef(sound)
  soundRef.current = sound

  const [best, setBest] = useState(() => Number(read(bestKey(player, mode)) || 0))
  const [hud, setHud] = useState({
    score: 0,
    level: 1,
    combo: 0,
    iceTimer: 0,
    status: 'playing',
    currentBall: stateRef.current.currentBall,
    nextBall: stateRef.current.nextBall,
  })

  function syncBest(score) {
    if (score > best) {
      setBest(score)
      save(bestKey(player, mode), String(score))
    }
  }

  function handleSwap() {
    if (stateRef.current.status !== 'playing') return
    stateRef.current = swapBalls(stateRef.current)
    soundRef.current.play('flip')
    setHud(h => ({
      ...h,
      currentBall: stateRef.current.currentBall,
      nextBall: stateRef.current.nextBall,
    }))
  }

  function handleNextLevel() {
    const prev = stateRef.current
    const next = createGame(mode, prev.level + 1)
    next.score = prev.score
    stateRef.current = next
    particlesRef.current = []
    setHud({
      score: next.score,
      level: next.level,
      combo: 0,
      status: 'playing',
      currentBall: next.currentBall,
      nextBall: next.nextBall,
    })
  }

  async function askChangeMode() {
    if (stateRef.current.status === 'playing' && stateRef.current.score > 0) {
      if (!(await askUser('Bỏ ván đang chơi để đổi chế độ?'))) return
    }
    onChangeMode()
  }

  async function askRestart() {
    if (stateRef.current.status === 'playing' && stateRef.current.score > 0) {
      if (!(await askUser('Chơi lại từ màn 1?'))) return
    }
    onRestart()
  }

  useEffect(() => {
    const onKeyDown = e => {
      if (document.querySelector('dialog[open]')) return
      if (e.code === 'Space') {
        e.preventDefault()
        handleSwap()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    let raf = 0
    let last = performance.now()
    let prevStatus = 'playing'

    function drawBall(x, y, colorIdx, r = BALL_RADIUS, special = null) {
      const c = COLORS[colorIdx] || COLORS[0]
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fillStyle = c.fill
      ctx.fill()
      ctx.lineWidth = special ? 2.8 : 2
      ctx.strokeStyle = special ? '#fef08a' : c.rim
      ctx.stroke()

      ctx.beginPath()
      ctx.arc(x - r * 0.32, y - r * 0.32, r * 0.3, 0, Math.PI * 2)
      ctx.fillStyle = c.light
      ctx.fill()

      if (special && SPECIALS[special]) {
        ctx.font = `${Math.round(r * 1.15)}px sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(SPECIALS[special].icon, x, y + 1)
      }
    }

    function render(now) {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now

      const paused = !!document.querySelector('dialog[open]')
      if (!paused && stateRef.current.status === 'playing') {
        const next = stepGame(stateRef.current, dt)
        if (next.lastPopped.length > 0) {
          soundRef.current.play('match')
          for (const b of next.lastPopped) {
            const pos = samplePath(next.path, b.dist)
            const c = COLORS[b.color] || COLORS[0]
            for (let k = 0; k < 6; k++) {
              const ang = (Math.PI * 2 * k) / 6 + Math.random() * 0.5
              particlesRef.current.push({
                x: pos.x,
                y: pos.y,
                vx: Math.cos(ang) * (70 + Math.random() * 60),
                vy: Math.sin(ang) * (70 + Math.random() * 60),
                life: 0.4,
                color: c.fill,
              })
            }
          }
        }
        stateRef.current = next
        if (next.status !== prevStatus) {
          prevStatus = next.status
          if (next.status === 'won') soundRef.current.play('win')
          if (next.status === 'lost') soundRef.current.play('miss')
          syncBest(next.score)
        }
        const nextIce = Math.ceil((next.iceTimer || 0) * 10) / 10
        setHud(h =>
          h.score === next.score &&
          h.combo === next.combo &&
          h.iceTimer === nextIce &&
          h.status === next.status &&
          h.level === next.level &&
          h.currentBall === next.currentBall &&
          h.nextBall === next.nextBall
            ? h
            : {
                score: next.score,
                level: next.level,
                combo: next.combo,
                iceTimer: nextIce,
                status: next.status,
                currentBall: next.currentBall,
                nextBall: next.nextBall,
              }
        )
      }

      // Cập nhật hạt nổ
      particlesRef.current = particlesRef.current
        .map(p => ({ ...p, x: p.x + p.vx * dt, y: p.y + p.vy * dt, life: p.life - dt }))
        .filter(p => p.life > 0)

      const st = stateRef.current
      ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)

      // Nền bàn đá tối
      const bg = ctx.createRadialGradient(CENTER, CENTER, 30, CENTER, CENTER, 260)
      bg.addColorStop(0, '#1e293b')
      bg.addColorStop(1, '#0f172a')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)

      // Rãnh xoắn ốc
      ctx.beginPath()
      st.path.points.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y)
        else ctx.lineTo(pt.x, pt.y)
      })
      ctx.strokeStyle = st.iceTimer > 0 ? 'rgba(56, 189, 248, 0.38)' : 'rgba(148, 163, 184, 0.22)'
      ctx.lineWidth = BALL_RADIUS * 2 + 6
      ctx.lineCap = 'round'
      ctx.stroke()

      ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)'
      ctx.lineWidth = BALL_RADIUS * 2 - 4
      ctx.stroke()

      // Hố đích ở cuối đường xoắn ốc
      const endPt = st.path.points[st.path.points.length - 1]
      ctx.beginPath()
      ctx.arc(endPt.x, endPt.y, 19, 0, Math.PI * 2)
      ctx.fillStyle = '#020617'
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = '#f59e0b'
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(endPt.x, endPt.y, 7, 0, Math.PI * 2)
      ctx.fillStyle = '#ef4444'
      ctx.fill()

      // Tia ngắm
      if (st.status === 'playing') {
        ctx.save()
        ctx.setLineDash([6, 8])
        ctx.beginPath()
        ctx.moveTo(CENTER + Math.cos(aimRef.current) * 34, CENTER + Math.sin(aimRef.current) * 34)
        ctx.lineTo(CENTER + Math.cos(aimRef.current) * 200, CENTER + Math.sin(aimRef.current) * 200)
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.35)'
        ctx.lineWidth = 2
        ctx.stroke()
        ctx.restore()
      }

      // Chuỗi bi
      for (const b of st.chain) {
        const pos = samplePath(st.path, b.dist)
        drawBall(pos.x, pos.y, b.color, BALL_RADIUS, b.special)
      }

      // Bi đang bay
      for (const p of st.projectiles) {
        drawBall(p.x, p.y, p.color)
      }

      // Hạt nổ
      for (const pt of particlesRef.current) {
        ctx.globalAlpha = Math.max(0, pt.life / 0.4)
        ctx.beginPath()
        ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2)
        ctx.fillStyle = pt.color
        ctx.fill()
      }
      ctx.globalAlpha = 1

      // Pháo ở giữa
      ctx.save()
      ctx.translate(CENTER, CENTER)
      ctx.rotate(aimRef.current)
      ctx.beginPath()
      ctx.arc(0, 0, 28, 0, Math.PI * 2)
      ctx.fillStyle = '#334155'
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = '#e2e8f0'
      ctx.stroke()

      // Nòng pháo
      ctx.fillStyle = '#64748b'
      ctx.fillRect(10, -10, 24, 20)

      // Bi hiện tại ở đầu nòng
      drawBall(20, 0, st.currentBall, 11)
      // Bi kế tiếp ở lưng pháo
      drawBall(-11, 0, st.nextBall, 7)
      ctx.restore()

      raf = requestAnimationFrame(render)
    }

    raf = requestAnimationFrame(render)
    return () => cancelAnimationFrame(raf)
  }, [mode])

  function updateAim(e) {
    const rect = canvasRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * CANVAS_SIZE
    const y = ((e.clientY - rect.top) / rect.height) * CANVAS_SIZE
    aimRef.current = Math.atan2(y - CENTER, x - CENTER)
  }

  function handlePointerDown(e) {
    if (e.button === 2) {
      e.preventDefault()
      handleSwap()
      return
    }
    updateAim(e)
    if (stateRef.current.status !== 'playing') return
    stateRef.current = fireProjectile(stateRef.current, aimRef.current)
    soundRef.current.play('flip')
    setHud(h => ({
      ...h,
      currentBall: stateRef.current.currentBall,
      nextBall: stateRef.current.nextBall,
    }))
  }

  return (
    <main className="zm-wrap">
      <ModeButton onClick={askChangeMode}>⚙ Đổi chế độ · {MODES[mode].name}</ModeButton>

      <div className="zm-bar">
        <div className="zm-stats">
          <span className="zm-pill">Màn <b>{hud.level}</b></span>
          <span className="zm-pill">Điểm <b>{hud.score}</b></span>
          {hud.combo > 1 && <span className="zm-pill">Combo <b>×{hud.combo}</b></span>}
          {hud.iceTimer > 0 && <span className="zm-pill zm-ice">❄️ <b>{hud.iceTimer.toFixed(1)}s</b></span>}
          <span className="zm-pill">Kỷ lục <b>{best}</b></span>
        </div>
        <SoundButton sound={sound} />
      </div>

      <div
        className="zm-stage"
        onPointerMove={updateAim}
        onPointerDown={handlePointerDown}
        onContextMenu={e => {
          e.preventDefault()
          handleSwap()
        }}
      >
        <canvas
          ref={canvasRef}
          width={CANVAS_SIZE}
          height={CANVAS_SIZE}
          className="zm-canvas"
          aria-label="Bàn chơi Bắn bi xoắn ốc"
        />

        {hud.status !== 'playing' && (
          <div className="zm-overlay">
            <div className="zm-card">
              <h2>{hud.status === 'won' ? `🎉 Qua màn ${hud.level}!` : '💥 Bi đã lọt hố!'}</h2>
              <p>
                Điểm hiện tại: <strong>{hud.score}</strong> · Kỷ lục: <strong>{Math.max(best, hud.score)}</strong>
              </p>
              <div className="zm-actions">
                {hud.status === 'won' ? (
                  <button type="button" className="primary" onClick={handleNextLevel}>
                    Màn tiếp theo ▶
                  </button>
                ) : (
                  <button type="button" className="primary" onClick={onRestart}>
                    Chơi lại
                  </button>
                )}
                <button type="button" onClick={onChangeMode}>
                  Đổi chế độ
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="zm-controls">
        <button type="button" className="zm-swap-btn" onClick={handleSwap}>
          ⇄ Đổi bi (Space)
        </button>
        <button type="button" className="zm-swap-btn" onClick={askRestart}>
          ↻ Chơi lại
        </button>
        <p className="zm-hint">Chạm/bấm để bắn · Chuột phải hoặc Space để đổi màu bi</p>
      </div>
    </main>
  )
}
