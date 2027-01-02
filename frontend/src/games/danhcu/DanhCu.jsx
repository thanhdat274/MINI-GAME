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
  CENTER,
  ARENA_R,
  TOP_R,
  MODES,
  DIFFS,
  createGame,
  launchPlayerTop,
  stepGame,
} from './rules.mjs'
import './danhcu.css'

const PATH = 'danh-cu'

function bestKey(player, mode, diff) {
  return `danhcu:best:${player?.type || 'guest'}:${player?.name || 'guest'}:${mode}:${diff}`
}

function drawTop(ctx, top, fillColor, rimColor, ringColor) {
  ctx.save()
  ctx.translate(top.x, top.y)

  // Shadow
  ctx.beginPath()
  ctx.arc(3, 5, TOP_R, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(0,0,0,0.22)'
  ctx.fill()

  // Spin speed aura
  if (top.rpm > 100) {
    ctx.beginPath()
    ctx.arc(0, 0, TOP_R + 5, 0, Math.PI * 2)
    ctx.strokeStyle = ringColor
    ctx.lineWidth = 2
    ctx.setLineDash([6, 6])
    ctx.lineDashOffset = -top.spinAngle * 6
    ctx.stroke()
    ctx.setLineDash([])
  }

  ctx.rotate(top.spinAngle)

  // Outer wooden body
  ctx.beginPath()
  ctx.arc(0, 0, TOP_R, 0, Math.PI * 2)
  ctx.fillStyle = fillColor
  ctx.fill()
  ctx.strokeStyle = rimColor
  ctx.lineWidth = 3
  ctx.stroke()

  // Wood stripes to show spin
  ctx.beginPath()
  ctx.moveTo(-TOP_R + 4, 0)
  ctx.lineTo(TOP_R - 4, 0)
  ctx.moveTo(0, -TOP_R + 4)
  ctx.lineTo(0, TOP_R - 4)
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'
  ctx.lineWidth = 2.5
  ctx.stroke()

  // Center nail
  ctx.beginPath()
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2)
  ctx.fillStyle = '#fef3c7'
  ctx.fill()
  ctx.strokeStyle = '#78350f'
  ctx.lineWidth = 1.5
  ctx.stroke()

  ctx.restore()
}

function drawScene(ctx, state) {
  // Grass background
  ctx.fillStyle = '#4d7c0f'
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  // Dirt arena
  const dirt = ctx.createRadialGradient(CENTER, CENTER, 20, CENTER, CENTER, ARENA_R)
  dirt.addColorStop(0, '#e7cba0')
  dirt.addColorStop(0.75, '#d4a373')
  dirt.addColorStop(1, '#b07d4f')
  ctx.beginPath()
  ctx.arc(CENTER, CENTER, ARENA_R, 0, Math.PI * 2)
  ctx.fillStyle = dirt
  ctx.fill()

  // Arena chalk boundary
  ctx.beginPath()
  ctx.arc(CENTER, CENTER, ARENA_R, 0, Math.PI * 2)
  ctx.strokeStyle = '#fef3c7'
  ctx.lineWidth = 4
  ctx.setLineDash([10, 6])
  ctx.stroke()
  ctx.setLineDash([])

  // Inner reference circle
  ctx.beginPath()
  ctx.arc(CENTER, CENTER, ARENA_R * 0.55, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(120, 53, 15, 0.25)'
  ctx.lineWidth = 1.5
  ctx.stroke()

  // Draw tops
  drawTop(ctx, state.enemyTop, state.enemyTop.color || '#dc2626', '#7f1d1d', 'rgba(220, 38, 38, 0.55)')
  drawTop(ctx, state.playerTop, '#2563eb', '#1e3a8a', 'rgba(37, 99, 235, 0.65)')

  // Sparks
  ctx.fillStyle = '#facc15'
  for (const s of state.sparks) {
    ctx.beginPath()
    ctx.arc(s.x, s.y, 3.2, 0, Math.PI * 2)
    ctx.fill()
  }
}

export default function DanhCu({ player }) {
  const [started, setStarted] = useState(false)
  const [mode, setMode] = useState('ai')
  const [diff, setDiff] = useState('easy')
  const [best, setBest] = useState(0)
  const [hud, setHud] = useState({
    phase: 'launch',
    gauge: 0.2,
    pRpm: 0,
    eRpm: 800,
    wave: 1,
    score: 0,
    reason: '',
  })

  const canvasRef = useRef(null)
  const stateRef = useRef(createGame('ai', 'easy'))
  const keysRef = useRef({ up: false, down: false, left: false, right: false })
  const padRef = useRef({ x: 0, y: 0 })
  const sound = useSounds('danhcu')
  const soundRef = useRef(sound)
  soundRef.current = sound

  useEffect(() => {
    const saved = Number(read(bestKey(player, mode, diff)) || 0)
    setBest(Number.isFinite(saved) ? saved : 0)
  }, [player, mode, diff])

  function startRun(nextMode = mode, nextDiff = diff) {
    const g = createGame(nextMode, nextDiff)
    stateRef.current = g
    keysRef.current = { up: false, down: false, left: false, right: false }
    padRef.current = { x: 0, y: 0 }
    setHud({
      phase: g.phase,
      gauge: g.gauge,
      pRpm: 0,
      eRpm: Math.round(g.enemyTop.rpm),
      wave: g.wave,
      score: g.score,
      reason: '',
    })
  }

  function handleStart() {
    startRun(mode, diff)
    setStarted(true)
  }

  async function handleChangeMode() {
    if (stateRef.current.phase === 'battle') {
      const ok = await askUser('Bỏ ván đang chơi để đổi chế độ?')
      if (!ok) return
    }
    setStarted(false)
  }

  function handleLaunch() {
    if (stateRef.current.phase !== 'launch') return
    stateRef.current = launchPlayerTop(stateRef.current)
    soundRef.current.play('flip')
  }

  useEffect(() => {
    if (!started) return
    const onKeyDown = (e) => {
      if (e.code === 'Space') {
        e.preventDefault()
        if (stateRef.current.phase === 'launch') handleLaunch()
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault(); keysRef.current.up = true
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault(); keysRef.current.down = true
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault(); keysRef.current.left = true
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault(); keysRef.current.right = true
      }
    }
    const onKeyUp = (e) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') keysRef.current.up = false
      else if (e.code === 'ArrowDown' || e.code === 'KeyS') keysRef.current.down = false
      else if (e.code === 'ArrowLeft' || e.code === 'KeyA') keysRef.current.left = false
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') keysRef.current.right = false
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [started])

  useEffect(() => {
    if (!started) return
    let raf = 0
    let last = performance.now()
    let hudTick = 0

    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      hudTick += dt

      const k = keysRef.current
      let ix = (k.right ? 1 : 0) - (k.left ? 1 : 0)
      let iy = (k.down ? 1 : 0) - (k.up ? 1 : 0)
      if (ix === 0 && iy === 0) {
        ix = padRef.current.x
        iy = padRef.current.y
      }

      const prev = stateRef.current
      const next = stepGame(prev, dt, { x: ix, y: iy })
      stateRef.current = next

      if (next.lastEvent === 'clash') soundRef.current.play('flip')
      else if (next.lastEvent === 'ko' || next.lastEvent === 'won') soundRef.current.play('win')
      else if (next.lastEvent === 'lost') soundRef.current.play('miss')

      if (next.phase !== prev.phase || next.score !== prev.score || hudTick >= 0.05) {
        hudTick = 0
        setHud({
          phase: next.phase,
          gauge: next.gauge,
          pRpm: Math.round(next.playerTop.rpm),
          eRpm: Math.round(next.enemyTop.rpm),
          wave: next.wave,
          score: next.score,
          reason: next.resultReason,
        })
        if (next.score > best) {
          setBest(next.score)
          save(bestKey(player, mode, diff), String(next.score))
        }
      }

      const canvas = canvasRef.current
      if (canvas) {
        drawScene(canvas.getContext('2d'), next)
      }
      raf = requestAnimationFrame(loop)
    }

    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [started, mode, diff, best, player])

  if (!started) {
    return (
      <StartScreen path={PATH} start={handleStart}>
        <Choices title="Chế độ chơi" options={MODES} value={mode} onChange={setMode} />
        {mode === 'ai' && (
          <Choices title="Độ khó" options={DIFFS} value={diff} onChange={setDiff} />
        )}
      </StartScreen>
    )
  }

  const modeLabel =
    mode === 'ai'
      ? `Đấu máy · ${diff === 'easy' ? 'Dễ' : 'Khó'}`
      : `Sinh tồn · Đợt ${hud.wave}`

  const setPad = (x, y) => () => { padRef.current = { x, y } }
  const clearPad = () => { padRef.current = { x: 0, y: 0 } }

  return (
    <main className="dc-page">
      <ModeButton onClick={handleChangeMode}>⚙ Đổi chế độ · {modeLabel}</ModeButton>

      <div className="dc-bar">
        <div className="dc-stats">
          <div className="dc-stat">
            <small>Cù bạn (RPM)</small>
            <b>{hud.pRpm}</b>
          </div>
          <div className="dc-stat">
            <small>Đối thủ (RPM)</small>
            <b>{hud.eRpm}</b>
          </div>
          {mode === 'survival' && (
            <div className="dc-stat">
              <small>Đã hạ / Kỷ lục</small>
              <b>{hud.score} / {best}</b>
            </div>
          )}
        </div>
        <SoundButton sound={sound} />
      </div>

      <div className="dc-stage">
        <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="dc-canvas" />

        {(hud.phase === 'won' || hud.phase === 'lost') && (
          <div className="dc-overlay">
            <h2>{hud.phase === 'won' ? '🎉 Thắng rồi!' : 'Thua cuộc!'}</h2>
            <p>{hud.reason}</p>
            {mode === 'survival' && <p>Hạ được: {hud.score} con quay · Kỷ lục: {best}</p>}
            <button type="button" className="primary" onClick={() => startRun(mode, diff)}>
              Chơi lại
            </button>
          </div>
        )}
      </div>

      {hud.phase === 'launch' ? (
        <div className="dc-launch-box">
          <div className="dc-gauge" aria-label="Thanh lực quấn dây">
            <div className="dc-gauge-sweet" />
            <div className="dc-gauge-fill" style={{ width: `${Math.round(hud.gauge * 100)}%` }} />
          </div>
          <button type="button" className="primary" onClick={handleLaunch}>
            Phóng cù! (Space)
          </button>
        </div>
      ) : (
        <div className="dc-dpad" role="group" aria-label="Điều hướng con quay">
          <button
            type="button"
            className="dc-dpad-btn dc-dpad-up"
            aria-label="Lên"
            onPointerDown={setPad(0, -1)}
            onPointerUp={clearPad}
            onPointerCancel={clearPad}
            onPointerLeave={clearPad}
          >▲</button>
          <button
            type="button"
            className="dc-dpad-btn dc-dpad-left"
            aria-label="Trái"
            onPointerDown={setPad(-1, 0)}
            onPointerUp={clearPad}
            onPointerCancel={clearPad}
            onPointerLeave={clearPad}
          >◀</button>
          <button
            type="button"
            className="dc-dpad-btn dc-dpad-down"
            aria-label="Xuống"
            onPointerDown={setPad(0, 1)}
            onPointerUp={clearPad}
            onPointerCancel={clearPad}
            onPointerLeave={clearPad}
          >▼</button>
          <button
            type="button"
            className="dc-dpad-btn dc-dpad-right"
            aria-label="Phải"
            onPointerDown={setPad(1, 0)}
            onPointerUp={clearPad}
            onPointerCancel={clearPad}
            onPointerLeave={clearPad}
          >▶</button>
        </div>
      )}
    </main>
  )
}
