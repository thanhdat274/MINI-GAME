import React, { useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  MODES,
  PEEK_MS,
  createGame,
  evaluateStrike,
  getBeepInterval,
  getCompassSignal,
  getPotX,
  movePlayer,
  nextRound,
} from './rules.mjs'
import './dapnieu.css'

const MODE_OPTIONS = Object.values(MODES).map(m => [m.id, m.name, m.note])

export default function DapNieu({ player }) {
  const [mode, setMode] = useState('festival')
  const [playing, setPlaying] = useState(false)
  const [game, setGame] = useState(() => createGame('festival'))
  const sound = useSounds('dapnieu')

  const bestKey = JSON.stringify(['dapnieu-v1', player?.type || 'guest', player?.name || 'guest', mode])
  const [best, setBest] = useState(() => Number(read(bestKey)) || 0)

  const canvasRef = useRef(null)
  const stateRef = useRef(game)
  stateRef.current = game

  const roundStartRef = useRef(performance.now())
  const powerRef = useRef({ val: 50, dir: 1 })
  const holdDirRef = useRef(0)
  const shardsRef = useRef([])
  const lastBeepRef = useRef(0)
  const [signalUI, setSignalUI] = useState({ proximity: 0, direction: 'center', peekLeft: 2 })

  useEffect(() => {
    setBest(Number(read(bestKey)) || 0)
  }, [bestKey])

  useEffect(() => {
    if (game.phase === 'over' && game.score > best) {
      save(bestKey, String(game.score))
      setBest(game.score)
    }
  }, [game.phase, game.score, best, bestKey])

  function startNew(selectedMode = mode) {
    const fresh = createGame(selectedMode)
    roundStartRef.current = performance.now()
    powerRef.current = { val: 50, dir: 1 }
    shardsRef.current = []
    setGame(fresh)
    setPlaying(true)
  }

  async function leave() {
    if (game.phase !== 'over' && (game.round > 1 || game.score > 0)) {
      if (!(await askUser('Bỏ lượt chơi hiện tại để đổi chế độ?'))) return
    }
    setPlaying(false)
  }

  function triggerAction() {
    const g = stateRef.current
    if (g.phase === 'blind') {
      powerRef.current = { val: 20, dir: 1 }
      setGame(cur => (cur.phase === 'blind' ? { ...cur, phase: 'power' } : cur))
    } else if (g.phase === 'power') {
      const elapsed = performance.now() - roundStartRef.current
      const potX = getPotX(g.pot, elapsed)
      const res = evaluateStrike(g, potX, powerRef.current.val)
      if (res.lastResult.hit) {
        sound.play(res.lastResult.gold ? 'win' : 'match')
        shardsRef.current = Array.from({ length: 14 }, (_, i) => ({
          x: (potX / 100) * 640,
          y: 168,
          vx: (Math.cos((i / 14) * Math.PI * 2) + (Math.random() - 0.5) * 0.6) * (3 + Math.random() * 4),
          vy: -2 - Math.random() * 5,
          size: 5 + Math.random() * 6,
          gold: g.pot.gold,
          life: 1,
        }))
      } else {
        sound.play('miss')
      }
      setGame(res)
    } else if (g.phase === 'result') {
      const next = nextRound(g)
      roundStartRef.current = performance.now()
      shardsRef.current = []
      setGame(next)
      if (next.phase === 'over') sound.play('win')
    }
  }

  // Keyboard controls
  useEffect(() => {
    if (!playing) return
    const onDown = e => {
      if (document.querySelector('dialog[open]')) return
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault()
        holdDirRef.current = -1
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault()
        holdDirRef.current = 1
      } else if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) {
        e.preventDefault()
        triggerAction()
      }
    }
    const onUp = e => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        if (holdDirRef.current === -1) holdDirRef.current = 0
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        if (holdDirRef.current === 1) holdDirRef.current = 0
      }
    }
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
    }
  }, [playing])

  // Main animation loop
  useEffect(() => {
    if (!playing) return
    let rafId = 0
    let lastTs = performance.now()

    const loop = ts => {
      const dt = Math.min(50, ts - lastTs)
      lastTs = ts
      const g = stateRef.current
      const elapsed = ts - roundStartRef.current

      // Transition peek -> blind
      if (g.phase === 'peek') {
        const left = Math.max(0, (PEEK_MS - elapsed) / 1000)
        setSignalUI(s => (Math.abs(s.peekLeft - left) > 0.1 ? { ...s, peekLeft: left } : s))
        if (elapsed >= PEEK_MS) {
          setGame(cur => (cur.phase === 'peek' ? { ...cur, phase: 'blind' } : cur))
        }
      }

      // Move player when blind
      if (g.phase === 'blind' && holdDirRef.current !== 0) {
        const step = (dt / 1000) * 44 * holdDirRef.current
        setGame(cur => (cur.phase === 'blind' ? movePlayer(cur, step) : cur))
      }

      // Proximity beep when blind
      const potX = g.phase === 'result' && g.lastResult ? g.lastResult.potX : getPotX(g.pot, elapsed)
      if (g.phase === 'blind') {
        const sig = getCompassSignal(g.playerX, potX)
        setSignalUI(s =>
          Math.abs(s.proximity - sig.proximity) > 0.04 || s.direction !== sig.direction
            ? { ...s, proximity: sig.proximity, direction: sig.direction }
            : s
        )
        const interval = getBeepInterval(sig.proximity)
        if (ts - lastBeepRef.current >= interval) {
          lastBeepRef.current = ts
          sound.play('flip')
        }
      }

      // Power bar oscillation
      if (g.phase === 'power') {
        const speed = 135 + Math.min(90, g.round * 10)
        let nextVal = powerRef.current.val + (dt / 1000) * speed * powerRef.current.dir
        if (nextVal >= 100) {
          nextVal = 100
          powerRef.current.dir = -1
        } else if (nextVal <= 0) {
          nextVal = 0
          powerRef.current.dir = 1
        }
        powerRef.current.val = nextVal
      }

      // Update shards
      for (const s of shardsRef.current) {
        s.x += s.vx
        s.y += s.vy
        s.vy += 0.28
        s.life = Math.max(0, s.life - 0.025)
      }

      drawScene(canvasRef.current, g, potX, powerRef.current.val, shardsRef.current)
      rafId = requestAnimationFrame(loop)
    }

    rafId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafId)
  }, [playing, sound])

  if (!playing) {
    return (
      <StartScreen path="dap-nieu" start={() => startNew(mode)}>
        <Choices title="Chế độ chơi" options={MODE_OPTIONS} value={mode} onChange={setMode} />
      </StartScreen>
    )
  }

  const modeLabel = MODES[mode].name
  const turnPrefix = mode === 'versus' ? `[Người chơi ${game.turnPlayer + 1}] ` : ''
  const statusText =
    game.phase === 'peek'
      ? `${turnPrefix}Ghi nhớ vị trí niêu! (${Math.ceil(signalUI.peekLeft)}s)`
      : game.phase === 'blind'
        ? `${turnPrefix}Đã bịt mắt! Di chuyển trái/phải theo nhịp la bàn rồi bấm Canh lực.`
        : game.phase === 'power'
          ? `${turnPrefix}Canh thanh lực vào vùng xanh lá rồi bấm Vung gậy!`
          : game.phase === 'result' && game.lastResult
            ? game.lastResult.hit
              ? `${turnPrefix}${game.lastResult.perfect ? 'Đập chuẩn xác!' : 'Trúng niêu!'}${game.lastResult.gold ? ' (Niêu vàng x2)' : ''} +${game.lastResult.gained} điểm`
              : `${turnPrefix}Đập hụt rồi! Bấm Tiếp tục cho lượt sau.`
            : 'Kết thúc lễ hội!'

  const actionLabel =
    game.phase === 'blind'
      ? '🎯 Canh lực'
      : game.phase === 'power'
        ? '💥 Vung gậy!'
        : game.phase === 'result'
          ? '▶ Lượt tiếp'
          : 'Đang chuẩn bị...'

  return (
    <div className="dn-wrap">
      <ModeButton onClick={leave}>⚙ Đổi chế độ · {modeLabel}</ModeButton>

      <div className="dn-hud">
        <div className="dn-stats">
          <div className="dn-stat">
            <small>{mode === 'endless' ? 'Mạng' : 'Vòng'}</small>
            <strong>{mode === 'endless' ? ('❤️'.repeat(game.lives || 0) || '0') : `${game.round}/${game.maxRounds}`}</strong>
          </div>
          {mode === 'versus' ? (
            <>
              <div className="dn-stat">
                <small>Người 1 {game.turnPlayer === 0 ? '●' : ''}</small>
                <strong>{game.scores[0]}</strong>
              </div>
              <div className="dn-stat">
                <small>Người 2 {game.turnPlayer === 1 ? '●' : ''}</small>
                <strong>{game.scores[1]}</strong>
              </div>
            </>
          ) : (
            <>
              <div className="dn-stat">
                <small>Điểm</small>
                <strong>{game.score}</strong>
              </div>
              <div className="dn-stat">
                <small>Chuỗi</small>
                <strong>{game.streak}</strong>
              </div>
              <div className="dn-stat">
                <small>Kỷ lục</small>
                <strong>{Math.max(best, game.score)}</strong>
              </div>
            </>
          )}
        </div>
        <SoundButton sound={sound} />
      </div>

      <div className="dn-stage-box">
        <canvas ref={canvasRef} width={640} height={400} className="dn-canvas" />
        {game.phase === 'over' && (
          <div className="dn-over">
            <div className="dn-over-card">
              <h2>
                {mode === 'versus'
                  ? game.scores[0] > game.scores[1]
                    ? '🏆 Người chơi 1 thắng!'
                    : game.scores[1] > game.scores[0]
                      ? '🏆 Người chơi 2 thắng!'
                      : '🤝 Hòa nhau!'
                  : 'Hết lượt đập niêu!'}
              </h2>
              {mode === 'versus' ? (
                <p>
                  Người chơi 1: <strong>{game.scores[0]} đ</strong> · Người chơi 2: <strong>{game.scores[1]} đ</strong>
                </p>
              ) : (
                <p>
                  Tổng điểm: <strong>{game.score}</strong> · Đập trúng: <strong>{game.hits}</strong>
                  {game.goldHits > 0 ? ` · Niêu vàng: ${game.goldHits}` : ''}
                </p>
              )}
              <button type="button" className="primary" onClick={() => startNew(mode)}>
                Chơi lại
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="dn-banner" aria-live="polite">
        <span>{statusText}</span>
        {game.phase === 'blind' && (
          <span className="dn-compass">
            <span
              className="dn-dot"
              style={{
                transform: `scale(${0.8 + signalUI.proximity * 0.9})`,
                background: signalUI.proximity > 0.78 ? 'var(--success)' : signalUI.proximity > 0.45 ? 'var(--warning)' : 'var(--brand)',
              }}
            />
            {signalUI.proximity > 0.8 ? 'Rất gần!' : signalUI.proximity > 0.5 ? 'Khá gần' : 'Còn xa'}
          </span>
        )}
      </div>

      <div className="dn-controls">
        <button
          type="button"
          className="dn-btn"
          disabled={game.phase !== 'blind'}
          onPointerDown={() => { holdDirRef.current = -1 }}
          onPointerUp={() => { holdDirRef.current = 0 }}
          onPointerLeave={() => { holdDirRef.current = 0 }}
        >
          ◀ Trái
        </button>
        <button
          type="button"
          className="dn-btn primary"
          disabled={game.phase === 'peek' || game.phase === 'over'}
          onClick={triggerAction}
        >
          {actionLabel}
        </button>
        <button
          type="button"
          className="dn-btn"
          disabled={game.phase !== 'blind'}
          onPointerDown={() => { holdDirRef.current = 1 }}
          onPointerUp={() => { holdDirRef.current = 0 }}
          onPointerLeave={() => { holdDirRef.current = 0 }}
        >
          Phải ▶
        </button>
      </div>
    </div>
  )
}

function drawScene(canvas, g, potXNorm, powerVal, shards) {
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  const W = canvas.width
  const H = canvas.height

  // Sky
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.72)
  sky.addColorStop(0, '#ffedd5')
  sky.addColorStop(1, '#fed7aa')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, W, H)

  // Courtyard ground
  ctx.fillStyle = '#d6b28c'
  ctx.fillRect(0, H * 0.72, W, H * 0.28)
  ctx.strokeStyle = '#9a6b3e'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(0, H * 0.72)
  ctx.lineTo(W, H * 0.72)
  ctx.stroke()

  // Temple roof silhouette
  ctx.fillStyle = 'rgba(185, 28, 28, 0.2)'
  ctx.beginPath()
  ctx.moveTo(70, H * 0.72)
  ctx.lineTo(130, H * 0.48)
  ctx.lineTo(510, H * 0.48)
  ctx.lineTo(570, H * 0.72)
  ctx.closePath()
  ctx.fill()

  // Bamboo poles & rope
  ctx.fillStyle = '#65a30d'
  ctx.fillRect(28, 42, 14, H * 0.65)
  ctx.fillRect(W - 42, 42, 14, H * 0.65)

  // Wind streaks & indicator
  if (g.pot.wind) {
    const dir = g.pot.wind > 0 ? 1 : -1
    const shift = ((performance.now() * 0.08 * dir) % W + W) % W
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)'
    ctx.lineWidth = 2
    for (let i = 0; i < 4; i++) {
      const wx = (shift + i * 170) % W
      const wy = 40 + i * 38
      ctx.beginPath()
      ctx.moveTo(wx, wy)
      ctx.lineTo(wx + dir * 48, wy)
      ctx.stroke()
    }
    ctx.fillStyle = 'rgba(30, 28, 46, 0.72)'
    ctx.beginPath()
    ctx.roundRect(W - 144, 12, 132, 26, 8)
    ctx.fill()
    ctx.fillStyle = '#f8fafc'
    ctx.font = '700 12px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(`🌬️ Gió ${dir > 0 ? '→' : '←'} ${Math.abs(g.pot.wind).toFixed(1)}`, W - 78, 29)
  }
  ctx.strokeStyle = '#78350f'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(35, 72)
  ctx.quadraticCurveTo(W / 2, 102, W - 35, 72)
  ctx.stroke()

  // Festival flags
  const flagColors = ['#dc2626', '#eab308', '#2563eb', '#16a34a', '#dc2626']
  for (let i = 0; i < 9; i++) {
    const fx = 80 + i * 60
    const fy = 82 + Math.sin((i / 8) * Math.PI) * 14
    ctx.fillStyle = flagColors[i % flagColors.length]
    ctx.beginPath()
    ctx.moveTo(fx - 10, fy)
    ctx.lineTo(fx + 10, fy)
    ctx.lineTo(fx, fy + 20)
    ctx.closePath()
    ctx.fill()
  }

  // Hanging pot (hide if already broken)
  const potPx = (potXNorm / 100) * W
  const broken = g.phase === 'result' && g.lastResult?.hit
  if (!broken) {
    ctx.strokeStyle = '#78350f'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(potPx, 86)
    ctx.lineTo(potPx, 138)
    ctx.stroke()

    ctx.fillStyle = g.pot.gold ? '#facc15' : '#c2410c'
    ctx.strokeStyle = g.pot.gold ? '#854d0e' : '#7c2d12'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.ellipse(potPx, 168, 28, 25, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = g.pot.gold ? '#a16207' : '#7c2d12'
    ctx.beginPath()
    ctx.ellipse(potPx, 144, 15, 5, 0, 0, Math.PI * 2)
    ctx.fill()

    if (g.pot.gold) {
      ctx.fillStyle = '#713f12'
      ctx.font = 'bold 16px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('x2', potPx, 174)
    }
  }

  // Flying shards
  for (const s of shards) {
    if (s.life <= 0) continue
    ctx.globalAlpha = s.life
    ctx.fillStyle = s.gold ? '#facc15' : '#c2410c'
    ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size)
  }
  ctx.globalAlpha = 1

  // Blindfold overlay during blind & power phases
  if (g.phase === 'blind' || g.phase === 'power') {
    ctx.fillStyle = 'rgba(18, 15, 32, 0.88)'
    ctx.fillRect(0, 0, W, H)
  }

  // Player (always visible silhouette so user sees where they stand)
  const playerPx = (g.playerX / 100) * W
  const py = H * 0.72
  ctx.fillStyle = '#7444eb'
  ctx.strokeStyle = '#201d35'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.roundRect(playerPx - 18, py - 42, 36, 54, 10)
  ctx.fill()
  ctx.stroke()

  // Head + red blindfold
  ctx.fillStyle = '#fde68a'
  ctx.beginPath()
  ctx.arc(playerPx, py - 58, 18, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#dc2626'
  ctx.fillRect(playerPx - 18, py - 64, 36, 9)

  // Bamboo stick
  ctx.strokeStyle = '#ca8a04'
  ctx.lineWidth = 7
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(playerPx + 14, py - 24)
  if (g.phase === 'result') {
    ctx.lineTo(playerPx, 155)
  } else {
    ctx.lineTo(playerPx + 36, py - 92)
  }
  ctx.stroke()

  // Power bar during power phase
  if (g.phase === 'power') {
    const bx = 120
    const by = 42
    const bw = W - 240
    const bh = 22
    ctx.fillStyle = '#1e1c2e'
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 2
    ctx.fillRect(bx, by, bw, bh)
    // Sweet spot zone (50..85)
    ctx.fillStyle = '#22c55e'
    ctx.fillRect(bx + bw * 0.5, by + 2, bw * 0.35, bh - 4)
    // Pointer
    const px = bx + (powerVal / 100) * bw
    ctx.fillStyle = '#ffda50'
    ctx.fillRect(px - 4, by - 5, 8, bh + 10)
    ctx.strokeRect(bx, by, bw, bh)
  }
}
