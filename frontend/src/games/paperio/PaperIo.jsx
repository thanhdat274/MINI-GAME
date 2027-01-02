import React, { useCallback, useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import { MODES, SKINS, POWERUP_TYPES, createGame, setDirection, stepGame, getLeaderboard, idx } from './rules.mjs'
import './paperio.css'

const PATH = 'chiem-dat'
const MODE_OPTS = Object.values(MODES).map(m => [m.id, m.label, m.note])

export default function PaperIo({ player }) {
  const [modeId, setModeId] = useState('normal')
  const [skinId, setSkinId] = useState('default')
  const [started, setStarted] = useState(false)
  const [hud, setHud] = useState({
    pct: 0,
    kills: 0,
    board: [],
    over: false,
    won: false,
    cause: '',
    speedTimer: 0,
    shieldTimer: 0,
    freezeTimer: 0,
  })

  const sound = useSounds('paperio')
  const soundRef = useRef(sound)
  soundRef.current = sound

  const bestKey = `paperio:best:${player?.type || 'guest'}:${player?.name || 'guest'}:${modeId}`
  const [bestPct, setBestPct] = useState(() => read(bestKey, 0))

  useEffect(() => {
    setBestPct(read(bestKey, 0))
  }, [bestKey])

  const canvasRef = useRef(null)
  const stateRef = useRef(null)
  const touchRef = useRef(null)

  const startNewGame = useCallback(() => {
    const st = createGame(modeId, player?.name || 'Bạn', Math.random, skinId)
    stateRef.current = st
    const board = getLeaderboard(st)
    const me = board.find(r => r.isPlayer)
    setHud({
      pct: me?.pct || 0,
      kills: 0,
      board: board.slice(0, 5),
      over: false,
      won: false,
      cause: '',
      speedTimer: 0,
      shieldTimer: 0,
      freezeTimer: 0,
    })
    setStarted(true)
  }, [modeId, skinId, player?.name])

  const handleTurn = useCallback(dir => {
    const st = stateRef.current
    if (!st || st.over) return
    setDirection(st.entities[0], dir)
  }, [])

  useEffect(() => {
    if (!started) return
    const onKey = e => {
      const map = {
        ArrowUp: 'up', KeyW: 'up',
        ArrowDown: 'down', KeyS: 'down',
        ArrowLeft: 'left', KeyA: 'left',
        ArrowRight: 'right', KeyD: 'right',
      }
      if (map[e.code]) {
        e.preventDefault()
        handleTurn(map[e.code])
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [started, handleTurn])

  useEffect(() => {
    if (!started) return
    let raf = 0
    let last = performance.now()
    let hudTimer = 0

    const render = now => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      const st = stateRef.current
      if (!st) return

      if (!st.over) {
        stepGame(st, dt)
        for (const ev of st.events) {
          if (ev.type === 'capture' && ev.id === 1 && ev.gained > 0) soundRef.current.play('match')
          if (ev.type === 'kill' && ev.killer === 1) soundRef.current.play('flip')
          if (ev.type === 'powerup' && ev.id === 1) soundRef.current.play('win')
        }
        if (st.over) {
          soundRef.current.play(st.won ? 'win' : 'miss')
          const board = getLeaderboard(st)
          const me = board.find(r => r.isPlayer)
          const pct = me?.pct || 0
          setBestPct(prev => {
            const next = Math.max(prev, pct)
            save(bestKey, next)
            return next
          })
          setHud({ pct, kills: st.entities[0].kills, board: board.slice(0, 5), over: true, won: st.won, cause: st.cause })
        }
      }

      hudTimer += dt
      if (hudTimer >= 0.15 && !st.over) {
        hudTimer = 0
        const board = getLeaderboard(st)
        const me = board.find(r => r.isPlayer)
        const pct = me?.pct || 0
        if (pct > bestPct) {
          setBestPct(pct)
          save(bestKey, pct)
        }
        setHud({
          pct,
          kills: st.entities[0].kills,
          board: board.slice(0, 5),
          over: false,
          won: false,
          cause: '',
          speedTimer: st.entities[0].speedTimer,
          shieldTimer: st.entities[0].shieldTimer,
          freezeTimer: st.freezeTimer,
        })
      }

      drawArena(canvasRef.current, st)
      raf = requestAnimationFrame(render)
    }

    raf = requestAnimationFrame(render)
    return () => cancelAnimationFrame(raf)
  }, [started, bestKey, bestPct])

  const leaveToMenu = async () => {
    const st = stateRef.current
    if (st && !st.over && !(await askUser('Bỏ ván đang chơi để đổi chế độ?'))) return
    setStarted(false)
  }

  if (!started) {
    const skinOpts = Object.values(SKINS).map(s => {
      const unlocked = Number(bestPct) >= s.unlockPct
      const note = s.unlockPct === 0
        ? 'Mở sẵn'
        : unlocked
          ? `Đã mở (≥${s.unlockPct}%)`
          : `Dùng thử · mở ở ${s.unlockPct}%`
      return [s.id, s.label, note]
    })
    return (
      <StartScreen path={PATH} start={startNewGame}>
        <Choices title="Chế độ chơi" options={MODE_OPTS} value={modeId} onChange={setModeId} />
        <Choices title="Skin nhân vật" options={skinOpts} value={skinId} onChange={setSkinId} />
      </StartScreen>
    )
  }

  const modeLabel = MODES[modeId]?.label || 'Đấu thường'

  return (
    <main className="pio-wrap">
      <ModeButton onClick={leaveToMenu}>⚙ Đổi chế độ · {modeLabel}</ModeButton>
      <div className="pio-bar">
        <div className="pio-stats">
          <span className="pio-pill">Diện tích: <b>{hud.pct.toFixed(1)}%</b></span>
          <span className="pio-pill">Hạ gục: <b>{hud.kills}</b></span>
          <span className="pio-pill">Kỷ lục: <b>{Number(bestPct).toFixed(1)}%</b></span>
          {hud.speedTimer > 0 && <span className="pio-pill pio-buff">⚡ {hud.speedTimer.toFixed(1)}s</span>}
          {hud.shieldTimer > 0 && <span className="pio-pill pio-buff">🛡️ {hud.shieldTimer.toFixed(1)}s</span>}
          {hud.freezeTimer > 0 && <span className="pio-pill pio-buff">❄️ {hud.freezeTimer.toFixed(1)}s</span>}
        </div>
        <SoundButton sound={sound} />
      </div>

      <div
        className="pio-stage"
        onTouchStart={e => {
          const t = e.touches[0]
          touchRef.current = { x: t.clientX, y: t.clientY }
        }}
        onTouchMove={e => {
          if (!touchRef.current) return
          const t = e.touches[0]
          const dx = t.clientX - touchRef.current.x
          const dy = t.clientY - touchRef.current.y
          if (Math.hypot(dx, dy) > 22) {
            if (Math.abs(dx) > Math.abs(dy)) handleTurn(dx > 0 ? 'right' : 'left')
            else handleTurn(dy > 0 ? 'down' : 'up')
            touchRef.current = { x: t.clientX, y: t.clientY }
          }
        }}
        onTouchEnd={() => { touchRef.current = null }}
      >
        <canvas ref={canvasRef} className="pio-canvas" />

        <div className="pio-board" aria-label="Bảng xếp hạng">
          {hud.board.map((row, i) => (
            <div key={row.id} className={'pio-board-row' + (row.isPlayer ? ' me' : '')}>
              <span>
                <i className="pio-dot" style={{ background: row.color }} />
                {i + 1}. {row.name}
              </span>
              <span>{row.pct.toFixed(1)}%</span>
            </div>
          ))}
        </div>

        {hud.over && (
          <div className="pio-overlay">
            <div className="pio-card">
              <h2>{hud.won ? '🏆 Chiến thắng!' : '💥 Kết thúc ván'}</h2>
              <p>{hud.cause}</p>
              <p>Diện tích: <b>{hud.pct.toFixed(1)}%</b> · Hạ gục: <b>{hud.kills}</b></p>
              <div className="pio-actions">
                <button type="button" className="primary" onClick={startNewGame}>Chơi lại</button>
                <button type="button" onClick={() => setStarted(false)}>Đổi chế độ</button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="pio-dpad" role="group" aria-label="Điều hướng">
        <button type="button" className="pio-up" aria-label="Đi lên" onClick={() => handleTurn('up')}>▲</button>
        <button type="button" className="pio-left" aria-label="Đi trái" onClick={() => handleTurn('left')}>◀</button>
        <button type="button" className="pio-down" aria-label="Đi xuống" onClick={() => handleTurn('down')}>▼</button>
        <button type="button" className="pio-right" aria-label="Đi phải" onClick={() => handleTurn('right')}>▶</button>
      </div>
    </main>
  )
}

function drawArena(canvas, st) {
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

  ctx.fillStyle = dark ? '#161524' : '#f1f5f9'
  ctx.fillRect(0, 0, w, h)

  const cell = Math.max(18, Math.min(26, Math.floor(Math.min(w, h) / 17)))
  const player = st.entities[0]
  const camX = player.x * cell - w / 2
  const camY = player.y * cell - h / 2

  ctx.save()
  ctx.translate(-camX, -camY)

  const mapPx = st.size * cell
  ctx.fillStyle = dark ? '#1e1c2e' : '#ffffff'
  ctx.fillRect(0, 0, mapPx, mapPx)

  // Lưới nền
  ctx.strokeStyle = dark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.07)'
  ctx.lineWidth = 1
  const startX = Math.max(0, Math.floor(camX / cell))
  const endX = Math.min(st.size, Math.ceil((camX + w) / cell))
  const startY = Math.max(0, Math.floor(camY / cell))
  const endY = Math.min(st.size, Math.ceil((camY + h) / cell))

  ctx.beginPath()
  for (let x = startX; x <= endX; x++) {
    ctx.moveTo(x * cell, startY * cell)
    ctx.lineTo(x * cell, endY * cell)
  }
  for (let y = startY; y <= endY; y++) {
    ctx.moveTo(startX * cell, y * cell)
    ctx.lineTo(endX * cell, y * cell)
  }
  ctx.stroke()

  // Vẽ lãnh thổ và đuôi trong vùng nhìn thấy
  const byId = new Map(st.entities.map(e => [e.id, e]))
  for (let y = startY; y < endY; y++) {
    for (let x = startX; x < endX; x++) {
      const k = idx(x, y, st.size)
      const owner = st.grid[k]
      if (owner !== 0) {
        const ent = byId.get(owner)
        if (ent) {
          ctx.fillStyle = ent.color.fill
          ctx.fillRect(x * cell, y * cell, cell + 0.5, cell + 0.5)
        }
      }
      const trail = st.trailGrid[k]
      if (trail !== 0) {
        const ent = byId.get(trail)
        if (ent) {
          ctx.fillStyle = ent.color.trail
          ctx.fillRect(x * cell + 2, y * cell + 2, cell - 4, cell - 4)
        }
      }
    }
  }

  // Viền đấu trường
  ctx.strokeStyle = '#ef4444'
  ctx.lineWidth = 4
  ctx.strokeRect(0, 0, mapPx, mapPx)

  // Vẽ vật phẩm rơi trên đấu trường
  for (const p of st.powerups || []) {
    const cfg = POWERUP_TYPES[p.type]
    if (!cfg) continue
    const px = (p.x + 0.5) * cell
    const py = (p.y + 0.5) * cell
    ctx.fillStyle = cfg.color
    ctx.beginPath()
    ctx.arc(px, py, cell * 0.55, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.font = `${Math.round(cell * 0.7)}px system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(cfg.icon, px, py + 1)
  }

  // Vẽ đầu các nhân vật
  for (const ent of st.entities) {
    if (!ent.alive) continue
    const px = ent.x * cell
    const py = ent.y * cell
    const r = cell * 0.48
    if (ent.shieldTimer > 0) {
      ctx.strokeStyle = '#38bdf8'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.arc(px, py, r * 1.55, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.fillStyle = !ent.isPlayer && st.freezeTimer > 0 ? '#93c5fd' : ent.color.head
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.roundRect(px - r, py - r, r * 2, r * 2, 5)
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = dark ? '#f8fafc' : '#0f172a'
    ctx.font = '700 11px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'alphabetic'
    ctx.fillText(ent.name, px, py - r - 5)
  }

  ctx.restore()
  ctx.restore()
}
