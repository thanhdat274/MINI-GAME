import React, { useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import { MODES, SKIER_Y, WORLD_H, WORLD_W, createRun, stepRun } from './rules.mjs'
import './ski.css'

const PATH = 'truot-tuyet'
const MODE_OPTIONS = Object.values(MODES).map(m => [m.id, m.name, m.note])

function bestKey(player, mode) {
  return `ski:${player.type}:${player.name}:${mode}`
}

export default function Ski({ player }) {
  const [mode, setMode] = useState('classic')
  const [started, setStarted] = useState(false)
  const [runId, setRunId] = useState(0)

  if (!started) {
    return (
      <StartScreen path={PATH} start={() => setStarted(true)}>
        <Choices title="Độ dốc" options={MODE_OPTIONS} value={mode} onChange={setMode} />
      </StartScreen>
    )
  }

  return (
    <SkiSlope
      key={`${mode}-${runId}`}
      player={player}
      mode={mode}
      onRestart={() => setRunId(r => r + 1)}
      onChangeMode={() => setStarted(false)}
    />
  )
}

function SkiSlope({ player, mode, onRestart, onChangeMode }) {
  const canvasRef = useRef(null)
  const stateRef = useRef(createRun(mode))
  const inputRef = useRef({ left: false, right: false, touchSteer: 0 })
  const sound = useSounds('ski')
  const soundRef = useRef(sound)
  soundRef.current = sound

  const [best, setBest] = useState(() => Number(read(bestKey(player, mode)) || 0))
  const [hud, setHud] = useState({
    score: 0,
    gatesCleared: 0,
    combo: 0,
    status: 'playing',
  })

  function syncBest(score) {
    if (score > best) {
      setBest(score)
      save(bestKey(player, mode), String(score))
    }
  }

  async function askChangeMode() {
    if (stateRef.current.status === 'playing' && stateRef.current.score > 20) {
      if (!(await askUser('Bỏ lượt trượt đang chơi để đổi độ dốc?'))) return
    }
    onChangeMode()
  }

  useEffect(() => {
    const down = e => {
      if (document.querySelector('dialog[open]')) return
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault()
        inputRef.current.left = true
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault()
        inputRef.current.right = true
      }
    }
    const up = e => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') inputRef.current.left = false
      if (e.code === 'ArrowRight' || e.code === 'KeyD') inputRef.current.right = false
    }
    const blur = () => {
      inputRef.current.left = false
      inputRef.current.right = false
      inputRef.current.touchSteer = 0
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
    }
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    let raf = 0
    let last = performance.now()

    function drawTree(x, y, r) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)'
      ctx.beginPath()
      ctx.ellipse(x + 4, y + 10, r * 0.9, r * 0.45, 0, 0, Math.PI * 2)
      ctx.fill()

      ctx.fillStyle = '#78350f'
      ctx.fillRect(x - 3, y + 4, 6, 10)

      ctx.fillStyle = '#15803d'
      ctx.beginPath()
      ctx.moveTo(x, y - r * 1.45)
      ctx.lineTo(x - r, y + 4)
      ctx.lineTo(x + r, y + 4)
      ctx.closePath()
      ctx.fill()

      ctx.fillStyle = '#166534'
      ctx.beginPath()
      ctx.moveTo(x, y - r * 0.9)
      ctx.lineTo(x - r * 1.15, y + 9)
      ctx.lineTo(x + r * 1.15, y + 9)
      ctx.closePath()
      ctx.fill()
    }

    function drawRock(x, y, r) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.16)'
      ctx.beginPath()
      ctx.ellipse(x + 3, y + 8, r, r * 0.5, 0, 0, Math.PI * 2)
      ctx.fill()

      ctx.fillStyle = '#64748b'
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#94a3b8'
      ctx.beginPath()
      ctx.arc(x - r * 0.28, y - r * 0.28, r * 0.45, 0, Math.PI * 2)
      ctx.fill()
    }

    function drawGate(g) {
      const color = g.color === 'red' ? '#ef4444' : '#2563eb'
      const lx = g.cx - g.halfWidth
      const rx = g.cx + g.halfWidth

      ctx.save()
      ctx.setLineDash([6, 6])
      ctx.strokeStyle = g.passed ? '#22c55e' : color
      ctx.globalAlpha = g.passed ? 0.5 : 0.75
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.moveTo(lx, g.y)
      ctx.lineTo(rx, g.y)
      ctx.stroke()
      ctx.restore()

      for (const px of [lx, rx]) {
        ctx.strokeStyle = '#1e293b'
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.moveTo(px, g.y - 22)
        ctx.lineTo(px, g.y + 4)
        ctx.stroke()

        ctx.fillStyle = g.passed ? '#22c55e' : color
        ctx.beginPath()
        ctx.moveTo(px, g.y - 22)
        ctx.lineTo(px + 14, g.y - 16)
        ctx.lineTo(px, g.y - 10)
        ctx.closePath()
        ctx.fill()
      }
    }

    function drawSkier(x, y, vx) {
      const tilt = Math.max(-0.45, Math.min(0.45, vx / 450))
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(-tilt)

      // 2 ván trượt
      ctx.strokeStyle = '#1d4ed8'
      ctx.lineWidth = 3.5
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(-6, -12)
      ctx.lineTo(-6, 14)
      ctx.moveTo(6, -12)
      ctx.lineTo(6, 14)
      ctx.stroke()

      // Thân áo khoác cam
      ctx.fillStyle = '#f97316'
      ctx.beginPath()
      ctx.arc(0, 0, 9, 0, Math.PI * 2)
      ctx.fill()
      ctx.lineWidth = 1.8
      ctx.strokeStyle = '#0f172a'
      ctx.stroke()

      // Mũ bảo hiểm
      ctx.fillStyle = '#fef08a'
      ctx.beginPath()
      ctx.arc(0, -6, 5.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()

      ctx.restore()
    }

    function render(now) {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now

      const paused = !!document.querySelector('dialog[open]')
      if (!paused && stateRef.current.status === 'playing') {
        const inp = inputRef.current
        const steer = inp.touchSteer || (inp.right ? 1 : 0) - (inp.left ? 1 : 0)
        const next = stepRun(stateRef.current, dt, steer)
        stateRef.current = next

        if (next.lastEvent?.type === 'gate') {
          soundRef.current.play('match')
        } else if (next.lastEvent?.type === 'crash') {
          soundRef.current.play('miss')
          syncBest(next.score)
        }

        setHud(h =>
          h.score === next.score &&
          h.gatesCleared === next.gatesCleared &&
          h.combo === next.combo &&
          h.status === next.status
            ? h
            : {
                score: next.score,
                gatesCleared: next.gatesCleared,
                combo: next.combo,
                status: next.status,
              }
        )
      }

      const st = stateRef.current
      ctx.clearRect(0, 0, WORLD_W, WORLD_H)

      // Nền tuyết trắng xanh nhẹ
      const grad = ctx.createLinearGradient(0, 0, 0, WORLD_H)
      grad.addColorStop(0, '#f0f9ff')
      grad.addColorStop(1, '#dbeafe')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, WORLD_W, WORLD_H)

      // Vệt ván trượt trên tuyết
      if (st.trail.length > 1) {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)'
        ctx.lineWidth = 2.5
        for (const offset of [-6, 6]) {
          ctx.beginPath()
          st.trail.forEach((p, idx) => {
            if (idx === 0) ctx.moveTo(p.x + offset, p.y)
            else ctx.lineTo(p.x + offset, p.y)
          })
          ctx.stroke()
        }
      }

      // Cổng cờ
      for (const g of st.gates) drawGate(g)

      // Cây & đá
      for (const o of st.obstacles) {
        if (o.type === 'tree') drawTree(o.x, o.y, o.r)
        else drawRock(o.x, o.y, o.r)
      }

      // Người trượt tuyết
      drawSkier(st.skierX, SKIER_Y, st.vx)

      raf = requestAnimationFrame(render)
    }

    raf = requestAnimationFrame(render)
    return () => cancelAnimationFrame(raf)
  }, [mode])

  function handleStagePointer(e) {
    const rect = canvasRef.current.getBoundingClientRect()
    const relX = e.clientX - rect.left
    inputRef.current.touchSteer = relX < rect.width / 2 ? -1 : 1
  }

  function clearTouchSteer() {
    inputRef.current.touchSteer = 0
  }

  return (
    <main className="sk-wrap">
      <ModeButton onClick={askChangeMode}>⚙ Đổi chế độ · {MODES[mode].name}</ModeButton>

      <div className="sk-bar">
        <div className="sk-stats">
          <span className="sk-pill">Điểm <b>{hud.score}</b></span>
          <span className="sk-pill">Cổng <b>{hud.gatesCleared}</b></span>
          {hud.combo > 1 && <span className="sk-pill">Combo <b>×{hud.combo}</b></span>}
          <span className="sk-pill">Kỷ lục <b>{best}</b></span>
        </div>
        <SoundButton sound={sound} />
      </div>

      <div
        className="sk-stage"
        onPointerDown={handleStagePointer}
        onPointerMove={e => e.buttons && handleStagePointer(e)}
        onPointerUp={clearTouchSteer}
        onPointerCancel={clearTouchSteer}
        onPointerLeave={clearTouchSteer}
      >
        <canvas
          ref={canvasRef}
          width={WORLD_W}
          height={WORLD_H}
          className="sk-canvas"
          aria-label="Dốc trượt tuyết né cây"
        />

        {hud.status === 'over' && (
          <div className="sk-overlay">
            <div className="sk-card">
              <h2>💥 Va trúng chướng ngại!</h2>
              <p>
                Điểm: <strong>{hud.score}</strong> · Qua <strong>{hud.gatesCleared}</strong> cổng cờ · Kỷ lục:{' '}
                <strong>{Math.max(best, hud.score)}</strong>
              </p>
              <div className="sk-actions">
                <button type="button" className="primary" onClick={onRestart}>
                  Trượt lại
                </button>
                <button type="button" onClick={onChangeMode}>
                  Đổi độ dốc
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="sk-controls">
        <button
          type="button"
          className="sk-dir-btn"
          aria-label="Trượt sang trái"
          onPointerDown={() => (inputRef.current.touchSteer = -1)}
          onPointerUp={clearTouchSteer}
          onPointerLeave={clearTouchSteer}
          onPointerCancel={clearTouchSteer}
        >
          ◀ Trái
        </button>
        <button
          type="button"
          className="sk-dir-btn"
          aria-label="Trượt sang phải"
          onPointerDown={() => (inputRef.current.touchSteer = 1)}
          onPointerUp={clearTouchSteer}
          onPointerLeave={clearTouchSteer}
          onPointerCancel={clearTouchSteer}
        >
          Phải ▶
        </button>
      </div>

      <p className="sk-hint">Phím ←/→ hoặc A/D · Chạm nửa trái/phải màn hình để lách qua cây và cổng cờ</p>
    </main>
  )
}
