import React, { useCallback, useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  COLS,
  VISIBLE_ROWS,
  CELL,
  WIDTH,
  HEIGHT,
  MODES,
  MODE_LABELS,
  createGame,
  movePlayer,
  stepGame,
} from './rules.mjs'
import './crossy.css'

const PATH = 'vuot-duong-dong-duc'

function bestKey(player, mode) {
  return `crossy:best:${player?.type || 'guest'}:${player?.name || 'guest'}:${mode}`
}

function drawScene(ctx, state) {
  ctx.clearRect(0, 0, WIDTH, HEIGHT)

  const cam = state.cameraRow
  const startRow = Math.floor(cam) - 1
  const endRow = Math.ceil(cam + VISIBLE_ROWS) + 1

  const rowToY = r => HEIGHT - (r - cam + 1) * CELL

  // Draw lanes
  for (let r = startRow; r <= endRow; r++) {
    const lane = state.lanes[r]
    if (!lane) continue
    const y = rowToY(r)

    if (lane.type === 'grass') {
      ctx.fillStyle = r % 2 === 0 ? '#84cc16' : '#74b816'
      ctx.fillRect(0, y, WIDTH, CELL + 1)
      // Trees
      for (const tc of lane.trees) {
        const tx = tc * CELL + CELL / 2
        const ty = y + CELL / 2
        ctx.fillStyle = '#78350f'
        ctx.fillRect(tx - 5, ty + 2, 10, 14)
        ctx.fillStyle = '#15803d'
        ctx.beginPath()
        ctx.arc(tx, ty - 4, 15, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#22c55e'
        ctx.beginPath()
        ctx.arc(tx - 4, ty - 8, 7, 0, Math.PI * 2)
        ctx.fill()
      }
    } else if (lane.type === 'road') {
      ctx.fillStyle = '#334155'
      ctx.fillRect(0, y, WIDTH, CELL + 1)
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.45)'
      ctx.lineWidth = 2
      ctx.setLineDash([10, 10])
      ctx.beginPath()
      ctx.moveTo(0, y + CELL / 2)
      ctx.lineTo(WIDTH, y + CELL / 2)
      ctx.stroke()
      ctx.setLineDash([])

      // Vehicles
      for (const car of lane.items) {
        const cx = car.x * CELL
        const cw = car.len * CELL
        const cy = y + 7
        const ch = CELL - 14
        ctx.fillStyle = car.color
        ctx.beginPath()
        ctx.roundRect(cx, cy, cw, ch, 6)
        ctx.fill()
        ctx.strokeStyle = 'rgba(15,23,42,0.45)'
        ctx.lineWidth = 2
        ctx.stroke()
        // Windshield
        ctx.fillStyle = '#bae6fd'
        const wx = lane.dir > 0 ? cx + cw - 14 : cx + 5
        ctx.fillRect(wx, cy + 4, 9, ch - 8)
      }
    } else if (lane.type === 'river') {
      ctx.fillStyle = '#0284c7'
      ctx.fillRect(0, y, WIDTH, CELL + 1)
      // Subtle water wave
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.35)'
      ctx.lineWidth = 2
      const shift = (state.time * 24 * lane.dir) % 36
      ctx.beginPath()
      for (let wx = -36; wx < WIDTH + 36; wx += 36) {
        ctx.moveTo(wx + shift, y + CELL / 2)
        ctx.lineTo(wx + shift + 16, y + CELL / 2)
      }
      ctx.stroke()

      // Logs
      for (const log of lane.items) {
        const lx = log.x * CELL
        const lw = log.len * CELL
        const ly = y + 6
        const lh = CELL - 12
        ctx.fillStyle = '#92400e'
        ctx.beginPath()
        ctx.roundRect(lx, ly, lw, lh, 10)
        ctx.fill()
        ctx.strokeStyle = '#451a03'
        ctx.lineWidth = 2
        ctx.stroke()
        ctx.fillStyle = '#b45309'
        ctx.fillRect(lx + 8, ly + 5, lw - 16, 4)
      }
    }

    // Coin
    if (lane.coin !== null) {
      const cx = lane.coin * CELL + CELL / 2
      const cy = y + CELL / 2
      const pulse = 1 + Math.sin(state.time * 6) * 0.08
      ctx.fillStyle = '#facc15'
      ctx.strokeStyle = '#a16207'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(cx, cy, 9 * pulse, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
    }
  }

  // Draw duck
  const px = state.player.x * CELL + CELL / 2
  const py = rowToY(state.player.row) + CELL / 2 - Math.sin(state.player.hop * Math.PI) * 10
  ctx.save()
  ctx.translate(px, py)
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.22)'
  ctx.beginPath()
  ctx.ellipse(0, 13, 12, 5, 0, 0, Math.PI * 2)
  ctx.fill()
  // Body
  ctx.fillStyle = '#fde047'
  ctx.strokeStyle = '#854d0e'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.ellipse(0, 2, 13, 11, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  // Head
  ctx.fillStyle = '#fef08a'
  ctx.beginPath()
  ctx.arc(0, -6, 9, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  // Eyes
  ctx.fillStyle = '#0f172a'
  ctx.beginPath()
  ctx.arc(-3.5, -8, 1.8, 0, Math.PI * 2)
  ctx.arc(3.5, -8, 1.8, 0, Math.PI * 2)
  ctx.fill()
  // Beak
  ctx.fillStyle = '#f97316'
  ctx.beginPath()
  ctx.ellipse(0, -3.5, 4.5, 2.5, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

export default function Crossy({ player }) {
  const [started, setStarted] = useState(false)
  const [mode, setMode] = useState('classic')
  const [hud, setHud] = useState({ score: 0, coins: 0, status: 'playing', reason: '' })
  const [best, setBest] = useState(() => Number(read(bestKey(player, 'classic')) || 0))
  const sound = useSounds('crossy')

  const canvasRef = useRef(null)
  const stateRef = useRef(createGame('classic'))
  const touchStartRef = useRef(null)

  useEffect(() => {
    setBest(Number(read(bestKey(player, mode)) || 0))
  }, [player, mode])

  const startNewGame = useCallback(
    selectedMode => {
      const m = selectedMode || mode
      const fresh = createGame(m)
      stateRef.current = fresh
      setHud({ score: 0, coins: 0, status: 'playing', reason: '' })
    },
    [mode]
  )

  const handleMove = useCallback(
    dir => {
      if (!started) return
      const res = movePlayer(stateRef.current, dir)
      if (!res.moved) return
      stateRef.current = res.state
      if (res.collectedCoin) sound.play('match')
      else sound.play('flip')
      setHud(prev =>
        prev.score === res.state.score && prev.coins === res.state.coins
          ? prev
          : { ...prev, score: res.state.score, coins: res.state.coins }
      )
    },
    [started, sound]
  )

  useEffect(() => {
    if (!started) return
    let rafId = 0
    let last = performance.now()

    const loop = now => {
      const dt = (now - last) / 1000
      last = now
      const prevStatus = stateRef.current.status
      const next = stepGame(stateRef.current, dt)
      stateRef.current = next

      if (prevStatus === 'playing' && next.status === 'over') {
        sound.play('miss')
        setHud({ score: next.score, coins: next.coins, status: 'over', reason: next.reason })
        const key = bestKey(player, next.mode)
        const curBest = Number(read(key) || 0)
        if (next.score > curBest) {
          save(key, String(next.score))
          setBest(next.score)
        }
      } else if (next.coins !== hud.coins) {
        setHud(h => (h.coins === next.coins ? h : { ...h, coins: next.coins }))
      }

      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        if (ctx) drawScene(ctx, next)
      }
      rafId = requestAnimationFrame(loop)
    }

    rafId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafId)
  }, [started, player, sound])

  useEffect(() => {
    if (!started) return
    const onKey = e => {
      if (document.querySelector('dialog[open]')) return
      const map = {
        ArrowUp: 'up',
        KeyW: 'up',
        ArrowDown: 'down',
        KeyS: 'down',
        ArrowLeft: 'left',
        KeyA: 'left',
        ArrowRight: 'right',
        KeyD: 'right',
      }
      const dir = map[e.code]
      if (dir) {
        e.preventDefault()
        handleMove(dir)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [started, handleMove])

  const changeMode = async () => {
    if (stateRef.current.status === 'playing' && stateRef.current.score > 0) {
      const ok = await askUser('Bỏ ván đang chơi để đổi chế độ?')
      if (!ok) return
    }
    setStarted(false)
  }

  const onTouchStart = e => {
    const t = e.touches[0]
    touchStartRef.current = { x: t.clientX, y: t.clientY }
  }

  const onTouchEnd = e => {
    if (!touchStartRef.current) return
    const t = e.changedTouches[0]
    const dx = t.clientX - touchStartRef.current.x
    const dy = t.clientY - touchStartRef.current.y
    touchStartRef.current = null
    if (Math.hypot(dx, dy) < 18) {
      handleMove('up')
      return
    }
    if (Math.abs(dx) > Math.abs(dy)) handleMove(dx > 0 ? 'right' : 'left')
    else handleMove(dy > 0 ? 'down' : 'up')
  }

  if (!started) {
    return (
      <StartScreen
        path={PATH}
        start={() => {
          startNewGame(mode)
          setStarted(true)
        }}
      >
        <Choices title="Chế độ chơi" options={MODES} value={mode} onChange={setMode} />
      </StartScreen>
    )
  }

  const reasonText =
    hud.reason === 'car'
      ? 'Chú vịt bị xe đụng mất rồi!'
      : hud.reason === 'water'
        ? 'Chú vịt rơi xuống sông rồi!'
        : 'Chú vịt trôi ra khỏi bờ rồi!'

  return (
    <main className="cx-page">
      <ModeButton onClick={changeMode}>⚙ Đổi chế độ · {MODE_LABELS[mode]}</ModeButton>
      <div className="cx-hud">
        <div className="cx-stats">
          <div className="cx-stat">
            <small>Điểm</small>
            <strong>{hud.score}</strong>
          </div>
          <div className="cx-stat">
            <small>Xu</small>
            <strong>🪙 {hud.coins}</strong>
          </div>
          <div className="cx-stat">
            <small>Kỷ lục</small>
            <strong>{best}</strong>
          </div>
        </div>
        <div className="cx-actions">
          <SoundButton sound={sound} />
        </div>
      </div>

      <div className="cx-stage" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <canvas ref={canvasRef} className="cx-canvas" width={WIDTH} height={HEIGHT} />
        {hud.status === 'over' && (
          <div className="cx-overlay">
            <h2>Kết thúc!</h2>
            <p>{reasonText}</p>
            <p>
              Điểm: <strong>{hud.score}</strong> · Xu: <strong>{hud.coins}</strong>
            </p>
            <button type="button" className="primary" onClick={() => startNewGame(mode)}>
              Chơi lại
            </button>
          </div>
        )}
      </div>

      <div className="cx-dpad" role="group" aria-label="Điều khiển hướng">
        <button type="button" className="cx-up" aria-label="Lên" onClick={() => handleMove('up')}>
          ▲
        </button>
        <button type="button" className="cx-left" aria-label="Trái" onClick={() => handleMove('left')}>
          ◀
        </button>
        <button type="button" className="cx-down" aria-label="Xuống" onClick={() => handleMove('down')}>
          ▼
        </button>
        <button type="button" className="cx-right" aria-label="Phải" onClick={() => handleMove('right')}>
          ▶
        </button>
      </div>
      <div className="cx-hint">Phím mũi tên / WASD hoặc vuốt màn hình để nhảy</div>
    </main>
  )
}
