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
  GROUND_H,
  PLAY_H,
  BIRD_R,
  PIPE_W,
  COIN_R,
  MODES,
  SKINS,
  getSkyTheme,
  createGame,
  flapBird,
  stepGame,
  getMedal,
} from './rules.mjs'
import './flappy.css'

const PATH = 'vo-canh-vuot-ong'

function bestKey(player, mode) {
  return `flappy:best:${player?.type || 'guest'}:${player?.name || 'guest'}:${mode}`
}

function drawScene(ctx, state) {
  const theme = getSkyTheme(state.score)
  // Dynamic sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, PLAY_H)
  if (theme === 'sunset') {
    sky.addColorStop(0, '#c2410c')
    sky.addColorStop(0.55, '#fb923c')
    sky.addColorStop(1, '#fde68a')
  } else if (theme === 'night') {
    sky.addColorStop(0, '#0f172a')
    sky.addColorStop(1, '#1e3a8a')
  } else {
    sky.addColorStop(0, '#38bdf8')
    sky.addColorStop(1, '#e0f7ff')
  }
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  // Stars & moon at night, sun at sunset
  if (theme === 'night') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)'
    for (let i = 0; i < 18; i++) {
      const sx = (i * 67 + 23) % WIDTH
      const sy = (i * 43 + 19) % (PLAY_H * 0.65)
      const r = (i % 3 === 0 ? 1.8 : 1.1) + Math.sin(state.time * 3 + i) * 0.35
      ctx.beginPath()
      ctx.arc(sx, sy, Math.max(0.5, r), 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.fillStyle = '#fef08a'
    ctx.beginPath()
    ctx.arc(WIDTH - 56, 66, 18, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#172554'
    ctx.beginPath()
    ctx.arc(WIDTH - 48, 62, 16, 0, Math.PI * 2)
    ctx.fill()
  } else if (theme === 'sunset') {
    ctx.fillStyle = 'rgba(254, 240, 138, 0.85)'
    ctx.beginPath()
    ctx.arc(WIDTH - 64, PLAY_H - 95, 28, 0, Math.PI * 2)
    ctx.fill()
  }

  // Clouds
  ctx.fillStyle =
    theme === 'night'
      ? 'rgba(148,163,184,0.22)'
      : theme === 'sunset'
        ? 'rgba(254,215,170,0.65)'
        : 'rgba(255,255,255,0.75)'
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 115 - state.time * 14) % (WIDTH + 90) + (WIDTH + 90)) % (WIDTH + 90) - 45
    const cy = 58 + (i % 3) * 44
    ctx.beginPath()
    ctx.arc(cx, cy, 16, 0, Math.PI * 2)
    ctx.arc(cx + 16, cy - 5, 20, 0, Math.PI * 2)
    ctx.arc(cx + 34, cy, 15, 0, Math.PI * 2)
    ctx.fill()
  }

  // Distant hills
  ctx.fillStyle = theme === 'night' ? '#14532d' : theme === 'sunset' ? '#65a30d' : '#86efac'
  ctx.beginPath()
  ctx.moveTo(0, PLAY_H)
  for (let x = 0; x <= WIDTH; x += 60) {
    ctx.quadraticCurveTo(x + 30, PLAY_H - 38 - (x % 120 === 0 ? 12 : 0), x + 60, PLAY_H)
  }
  ctx.fill()

  // Pipes
  for (const pipe of state.pipes) {
    const topH = pipe.gapY - pipe.gap / 2
    const botY = pipe.gapY + pipe.gap / 2
    const grad = ctx.createLinearGradient(pipe.x, 0, pipe.x + PIPE_W, 0)
    grad.addColorStop(0, '#22993a')
    grad.addColorStop(0.32, '#6ee774')
    grad.addColorStop(1, '#156c2a')

    ctx.fillStyle = grad
    ctx.strokeStyle = '#14532d'
    ctx.lineWidth = 2.5

    // Top pipe
    if (topH > 0) {
      ctx.fillRect(pipe.x, 0, PIPE_W, topH)
      ctx.strokeRect(pipe.x, -2, PIPE_W, topH + 2)
      ctx.fillRect(pipe.x - 4, topH - 22, PIPE_W + 8, 22)
      ctx.strokeRect(pipe.x - 4, topH - 22, PIPE_W + 8, 22)
    }

    // Bottom pipe
    const botH = PLAY_H - botY
    if (botH > 0) {
      ctx.fillRect(pipe.x, botY, PIPE_W, botH)
      ctx.strokeRect(pipe.x, botY, PIPE_W, botH + 2)
      ctx.fillRect(pipe.x - 4, botY, PIPE_W + 8, 22)
      ctx.strokeRect(pipe.x - 4, botY, PIPE_W + 8, 22)
    }

    // Gold coin inside pipe gap
    if (pipe.coin && !pipe.coin.collected) {
      const cx = pipe.x + PIPE_W / 2
      const cy = pipe.gapY + pipe.coin.offsetY
      const pulse = 1 + Math.sin(state.time * 7 + pipe.id) * 0.08
      ctx.save()
      ctx.translate(cx, cy)
      ctx.scale(pulse, pulse)
      ctx.fillStyle = '#facc15'
      ctx.strokeStyle = '#a16207'
      ctx.lineWidth = 2.2
      ctx.beginPath()
      ctx.arc(0, 0, COIN_R, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#fef08a'
      ctx.font = '800 10px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('+2', 0, 0.5)
      ctx.restore()
    }
  }

  // Ground
  ctx.fillStyle = '#e6c77a'
  ctx.fillRect(0, PLAY_H, WIDTH, GROUND_H)
  ctx.fillStyle = '#4ade80'
  ctx.fillRect(0, PLAY_H, WIDTH, 14)
  ctx.fillStyle = '#22c55e'
  for (let x = -state.groundOffset; x < WIDTH + 48; x += 24) {
    ctx.beginPath()
    ctx.moveTo(x, PLAY_H)
    ctx.lineTo(x + 12, PLAY_H)
    ctx.lineTo(x + 6, PLAY_H + 14)
    ctx.lineTo(x - 6, PLAY_H + 14)
    ctx.closePath()
    ctx.fill()
  }
  ctx.strokeStyle = '#166534'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(0, PLAY_H)
  ctx.lineTo(WIDTH, PLAY_H)
  ctx.stroke()

  // Bird
  const { bird } = state
  const skin = SKINS[state.skin] || SKINS.yellow
  ctx.save()
  ctx.translate(bird.x, bird.y)
  ctx.rotate(bird.rot)

  // Phoenix crest
  if (skin.crest) {
    ctx.fillStyle = skin.crest
    ctx.beginPath()
    ctx.moveTo(-6, -12)
    ctx.lineTo(-14, -20)
    ctx.lineTo(-2, -15)
    ctx.lineTo(-6, -22)
    ctx.lineTo(4, -12)
    ctx.closePath()
    ctx.fill()
  }

  // Body
  ctx.fillStyle = skin.body
  ctx.strokeStyle = skin.stroke
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.ellipse(0, 0, BIRD_R + 2, BIRD_R - 1, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  // Wing
  const wingY = Math.sin(bird.wingPhase) * 4
  ctx.fillStyle = skin.wing
  ctx.beginPath()
  ctx.ellipse(-4, 2 + wingY * 0.4, 8, 5, wingY * 0.08, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  // Eye
  ctx.fillStyle = '#ffffff'
  ctx.strokeStyle = '#1e293b'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.arc(6, -4, 4.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#0f172a'
  ctx.beginPath()
  ctx.arc(7.5, -4, 2, 0, Math.PI * 2)
  ctx.fill()

  // Beak
  ctx.fillStyle = '#f97316'
  ctx.strokeStyle = '#9a3412'
  ctx.lineWidth = 1.8
  ctx.beginPath()
  ctx.moveTo(13, -2)
  ctx.lineTo(22, 2)
  ctx.lineTo(13, 6)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  ctx.restore()

  // Floating score
  if (state.status !== 'over') {
    ctx.save()
    ctx.font = '800 38px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.lineWidth = 5
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)'
    ctx.fillStyle = '#ffffff'
    ctx.strokeText(String(state.score), WIDTH / 2, 56)
    ctx.fillText(String(state.score), WIDTH / 2, 56)
    ctx.restore()
  }
}

export default function Flappy({ player }) {
  const [started, setStarted] = useState(false)
  const [mode, setMode] = useState('classic')
  const [skin, setSkin] = useState('yellow')
  const [score, setScore] = useState(0)
  const [status, setStatus] = useState('ready')
  const [best, setBest] = useState(() => Number(read(bestKey(player, 'classic'), 0)) || 0)

  const sounds = useSounds()
  const canvasRef = useRef(null)
  const stateRef = useRef(createGame('classic'))
  const bestRef = useRef(best)

  useEffect(() => {
    const saved = Number(read(bestKey(player, mode), 0)) || 0
    setBest(saved)
    bestRef.current = saved
  }, [player, mode])

  const resetGame = (nextMode = mode, nextSkin = skin) => {
    const fresh = createGame(nextMode, Math.random, nextSkin)
    stateRef.current = fresh
    setScore(0)
    setStatus('ready')
  }

  const doFlap = () => {
    const cur = stateRef.current
    if (cur.status === 'over') return
    stateRef.current = flapBird(cur)
    setStatus('playing')
    sounds.playFlip()
  }

  useEffect(() => {
    if (!started) return
    let rafId = 0
    let last = performance.now()

    const tick = (now) => {
      const dt = (now - last) / 1000
      last = now
      const { state, events } = stepGame(stateRef.current, dt)
      stateRef.current = state

      if (events.scored) {
        setScore(state.score)
        sounds.playMatch()
        if (state.score > bestRef.current) {
          bestRef.current = state.score
          setBest(state.score)
          save(bestKey(player, state.mode), state.score)
        }
      }
      if (events.hit) {
        setStatus('over')
        sounds.playMiss()
      }

      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        if (ctx) drawScene(ctx, state)
      }
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [started, player, sounds])

  useEffect(() => {
    if (!started) return
    const onKeyDown = (e) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault()
        if (stateRef.current.status === 'over') {
          resetGame(mode)
        } else {
          doFlap()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [started, mode])

  const handleChangeMode = async () => {
    if (stateRef.current.status === 'playing' && stateRef.current.score > 0) {
      const ok = await askUser('Bỏ ván đang chơi để đổi chế độ?')
      if (!ok) return
    }
    setStarted(false)
  }

  if (!started) {
    return (
      <StartScreen
        path={PATH}
        onStart={() => {
          resetGame(mode)
          setStarted(true)
        }}
      >
        <Choices
          label="Chế độ"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'classic', label: 'Cổ điển' },
            { value: 'hard', label: 'Khó (Ống di chuyển)' },
          ]}
        />
        <Choices
          label="Skin chim"
          value={skin}
          onChange={setSkin}
          options={[
            { value: 'yellow', label: 'Chim Vàng' },
            { value: 'blue', label: 'Chim Xanh' },
            { value: 'phoenix', label: 'Chim Phượng Hoàng' },
          ]}
        />
      </StartScreen>
    )
  }

  const medal = getMedal(score)

  return (
    <div className="fl-page">
      <ModeButton onClick={handleChangeMode}>
        ⚙ Đổi chế độ · {MODES[mode].label}
      </ModeButton>

      <div className="fl-bar">
        <div className="fl-stats">
          <div className="fl-stat">
            <small>Điểm</small>
            <b>{score}</b>
          </div>
          <div className="fl-stat">
            <small>Kỷ lục</small>
            <b>{best}</b>
          </div>
        </div>
        <div className="fl-actions">
          <SoundButton sound={sounds} />
        </div>
      </div>

      <div
        className="fl-stage"
        onPointerDown={(e) => {
          if (status === 'over') return
          e.preventDefault()
          doFlap()
        }}
      >
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="fl-canvas"
        />

        {status === 'ready' && (
          <div className="fl-hint">Chạm màn hình hoặc bấm Space để bay</div>
        )}

        {status === 'over' && (
          <div className="fl-overlay">
            <h2>Hết lượt!</h2>
            <p>
              Điểm: <b>{score}</b> · Kỷ lục: <b>{best}</b>
            </p>
            {medal && (
              <div className="fl-medal">
                <span>{medal.emoji}</span>
                <span>Huy chương {medal.label}</span>
              </div>
            )}
            <button
              type="button"
              className="primary"
              onClick={() => resetGame(mode)}
            >
              Chơi lại
            </button>
          </div>
        )}
      </div>

      <button
        type="button"
        className="fl-flap-btn"
        onPointerDown={(e) => {
          e.preventDefault()
          if (status === 'over') resetGame(mode)
          else doFlap()
        }}
      >
        🕊️ Vỗ cánh
      </button>
    </div>
  )
}
