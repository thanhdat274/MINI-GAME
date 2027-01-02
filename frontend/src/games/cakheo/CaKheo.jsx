import React, { useCallback, useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  WIDTH,
  HEIGHT,
  RACE_DISTANCE,
  MODES,
  DIFFS,
  MODE_LABELS,
  DIFF_LABELS,
  createGame,
  pressFoot,
  stepGame,
} from './rules.mjs'
import './cakheo.css'

const PATH = 'dua-ca-kheo'

function bestKey(player, mode, diff) {
  return `cakheo:best:${player?.type || 'guest'}:${player?.name || 'guest'}:${mode}:${mode === 'vs' ? diff : 'solo'}`
}

function drawRunner(ctx, x, y, shirtColor, stepPhase, tilt, fallen) {
  ctx.save()
  ctx.translate(x, y)
  if (fallen) {
    ctx.rotate(Math.PI / 2.2)
    ctx.translate(10, 12)
  } else {
    ctx.rotate(tilt * 0.42)
  }

  const stride = Math.sin(stepPhase) * 10
  // Bamboo stilts
  ctx.strokeStyle = '#92400e'
  ctx.lineWidth = 4
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(-6, -4)
  ctx.lineTo(-8 - stride, 44)
  ctx.moveTo(6, -4)
  ctx.lineTo(8 + stride, 44)
  ctx.stroke()

  // Body
  ctx.fillStyle = shirtColor
  ctx.beginPath()
  ctx.roundRect(-8, -22, 16, 22, 5)
  ctx.fill()

  // Head
  ctx.fillStyle = '#fed7aa'
  ctx.strokeStyle = '#9a3412'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.arc(0, -31, 8, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  // Conical hat
  ctx.fillStyle = '#fde047'
  ctx.strokeStyle = '#a16207'
  ctx.beginPath()
  ctx.moveTo(-13, -35)
  ctx.lineTo(13, -35)
  ctx.lineTo(0, -47)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  ctx.restore()
}

function drawScene(ctx, state) {
  // Sky
  const sky = ctx.createLinearGradient(0, 0, 0, 170)
  sky.addColorStop(0, '#60a5fa')
  sky.addColorStop(1, '#fef3c7')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  const pxPerMeter = 18
  const camM = Math.max(0, state.player.distance - 6)

  // Festival bunting
  ctx.strokeStyle = '#78350f'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(0, 22)
  ctx.lineTo(WIDTH, 22)
  ctx.stroke()
  const flagColors = ['#ef4444', '#facc15', '#22c55e', '#3b82f6']
  const flagOffset = ((camM * 8) % 36 + 36) % 36
  for (let i = -1; i < 15; i++) {
    const fx = i * 36 - flagOffset
    ctx.fillStyle = flagColors[((i % 4) + 4) % 4]
    ctx.beginPath()
    ctx.moveTo(fx, 22)
    ctx.lineTo(fx + 18, 22)
    ctx.lineTo(fx + 9, 38)
    ctx.closePath()
    ctx.fill()
  }

  // Distant village hills
  ctx.fillStyle = '#65a30d'
  ctx.beginPath()
  ctx.moveTo(0, 165)
  for (let x = 0; x <= WIDTH + 80; x += 80) {
    const shift = ((camM * 4) % 80 + 80) % 80
    ctx.quadraticCurveTo(x - shift + 40, 128, x - shift + 80, 165)
  }
  ctx.lineTo(WIDTH, 200)
  ctx.lineTo(0, 200)
  ctx.fill()

  // Track ground
  ctx.fillStyle = '#d97706'
  ctx.fillRect(0, 165, WIDTH, HEIGHT - 165)
  ctx.fillStyle = '#b45309'
  ctx.fillRect(0, 228, WIDTH, 4)

  // Distance markers every 10m
  ctx.font = 'bold 12px sans-serif'
  ctx.textAlign = 'center'
  for (let m = 0; m <= RACE_DISTANCE; m += 10) {
    const mx = 80 + (m - camM) * pxPerMeter
    if (mx < -20 || mx > WIDTH + 20) continue
    ctx.fillStyle = 'rgba(255,255,255,0.6)'
    ctx.fillRect(mx - 1, 165, 2, HEIGHT - 165)
    ctx.fillStyle = '#fff'
    ctx.fillText(`${m}m`, mx, 182)
  }

  // Finish banner at 100m
  const finishX = 80 + (RACE_DISTANCE - camM) * pxPerMeter
  if (finishX >= -30 && finishX <= WIDTH + 40) {
    ctx.fillStyle = '#78350f'
    ctx.fillRect(finishX - 3, 96, 6, 175)
    ctx.fillStyle = '#ef4444'
    ctx.fillRect(finishX + 3, 96, 36, 22)
    ctx.fillStyle = '#fff'
    ctx.font = 'bold 11px sans-serif'
    ctx.fillText('ĐÍCH', finishX + 21, 111)
  }

  // Bot runner (upper lane)
  if (state.bot) {
    const bx = 80 + (state.bot.distance - camM) * pxPerMeter
    drawRunner(ctx, bx, 178, '#2563eb', state.bot.stepPhase, 0, false)
  }

  // Player runner (lower lane)
  const px = 80 + (state.player.distance - camM) * pxPerMeter
  drawRunner(
    ctx,
    px,
    state.bot ? 236 : 214,
    '#dc2626',
    state.player.stepCount * 1.6,
    state.player.tilt,
    state.player.fallenTimer > 0
  )

  if (state.player.fallenTimer > 0) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)'
    ctx.beginPath()
    ctx.roundRect(WIDTH / 2 - 90, 52, 180, 32, 10)
    ctx.fill()
    ctx.fillStyle = '#fef08a'
    ctx.font = 'bold 13px sans-serif'
    ctx.fillText('Bị ngã! Đang đứng dậy...', WIDTH / 2, 72)
  }
}

export default function CaKheo({ player }) {
  const [started, setStarted] = useState(false)
  const [mode, setMode] = useState('time')
  const [diff, setDiff] = useState('easy')
  const [hud, setHud] = useState({
    distance: 0,
    time: 0,
    tilt: 0,
    lastFoot: null,
    status: 'playing',
    winner: null,
    falls: 0,
  })
  const [best, setBest] = useState(() => read(bestKey(player, 'time', 'easy')))
  const sound = useSounds('cakheo')

  const canvasRef = useRef(null)
  const stateRef = useRef(createGame('time', 'easy'))

  useEffect(() => {
    setBest(read(bestKey(player, mode, diff)))
  }, [player, mode, diff])

  const startNewGame = useCallback(
    (m = mode, d = diff) => {
      stateRef.current = createGame(m, d)
      setHud({
        distance: 0,
        time: 0,
        tilt: 0,
        lastFoot: null,
        status: 'playing',
        winner: null,
        falls: 0,
      })
    },
    [mode, diff]
  )

  const recordWin = useCallback(
    st => {
      const key = bestKey(player, st.mode, st.diff)
      if (st.mode === 'time') {
        const cur = Number(read(key) || 0)
        if (!cur || st.time < cur) {
          save(key, st.time.toFixed(2))
          setBest(st.time.toFixed(2))
        }
      } else if (st.winner === 'player') {
        const cur = Number(read(key) || 0) + 1
        save(key, String(cur))
        setBest(String(cur))
      }
    },
    [player]
  )

  const handleFoot = useCallback(
    foot => {
      if (!started) return
      const { state: next, event } = pressFoot(stateRef.current, foot)
      if (event === 'ignored') return
      stateRef.current = next
      if (event === 'good') sound.play('flip')
      else if (event === 'wrong' || event === 'fall') sound.play('miss')
      else if (event === 'win') {
        sound.play('win')
        recordWin(next)
      }
      setHud({
        distance: next.player.distance,
        time: next.time,
        tilt: next.player.tilt,
        lastFoot: next.player.lastFoot,
        status: next.status,
        winner: next.winner,
        falls: next.player.falls,
      })
    },
    [started, sound, recordWin]
  )

  useEffect(() => {
    if (!started) return
    let rafId = 0
    let last = performance.now()

    const loop = now => {
      const dt = (now - last) / 1000
      last = now
      const { state: next, fell, finished } = stepGame(stateRef.current, dt)
      stateRef.current = next

      if (fell) sound.play('miss')
      if (finished) {
        if (next.winner === 'player') {
          sound.play('win')
          recordWin(next)
        } else {
          sound.play('miss')
        }
      }

      setHud({
        distance: next.player.distance,
        time: next.time,
        tilt: next.player.tilt,
        lastFoot: next.player.lastFoot,
        status: next.status,
        winner: next.winner,
        falls: next.player.falls,
      })

      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        if (ctx) drawScene(ctx, next)
      }
      rafId = requestAnimationFrame(loop)
    }

    rafId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafId)
  }, [started, sound, recordWin])

  useEffect(() => {
    if (!started) return
    const onKey = e => {
      if (document.querySelector('dialog[open]')) return
      if (e.repeat) return
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault()
        handleFoot('left')
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault()
        handleFoot('right')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [started, handleFoot])

  const changeMode = async () => {
    if (stateRef.current.status === 'playing' && stateRef.current.player.distance > 0) {
      const ok = await askUser('Bỏ lượt đua đang chạy để đổi chế độ?')
      if (!ok) return
    }
    setStarted(false)
  }

  if (!started) {
    return (
      <StartScreen
        path={PATH}
        start={() => {
          startNewGame(mode, diff)
          setStarted(true)
        }}
      >
        <Choices title="Chế độ chơi" options={MODES} value={mode} onChange={setMode} />
        {mode === 'vs' && <Choices title="Độ khó máy" options={DIFFS} value={diff} onChange={setDiff} />}
      </StartScreen>
    )
  }

  const modeCaption = mode === 'vs' ? `${MODE_LABELS[mode]} · ${DIFF_LABELS[diff]}` : MODE_LABELS[mode]
  const needleLeft = `${Math.max(4, Math.min(96, 50 + hud.tilt * 46))}%`

  return (
    <main className="ckh-page">
      <ModeButton onClick={changeMode}>⚙ Đổi chế độ · {modeCaption}</ModeButton>
      <div className="ckh-hud">
        <div className="ckh-stats">
          <div className="ckh-stat">
            <small>Quãng đường</small>
            <strong>
              {Math.floor(hud.distance)}/{RACE_DISTANCE}m
            </strong>
          </div>
          <div className="ckh-stat">
            <small>Thời gian</small>
            <strong>{hud.time.toFixed(1)}s</strong>
          </div>
          <div className="ckh-stat">
            <small>{mode === 'time' ? 'Kỷ lục' : 'Thắng'}</small>
            <strong>{best ? (mode === 'time' ? `${best}s` : best) : '—'}</strong>
          </div>
        </div>
        <SoundButton sound={sound} />
      </div>

      <div className="ckh-stage">
        <canvas ref={canvasRef} className="ckh-canvas" width={WIDTH} height={HEIGHT} />
        {hud.status === 'over' && (
          <div className="ckh-overlay">
            <h2>{hud.winner === 'player' ? 'Về đích thắng lợi!' : 'Máy đã về đích trước!'}</h2>
            <p>
              Thời gian: <strong>{hud.time.toFixed(2)}s</strong> · Số lần ngã: <strong>{hud.falls}</strong>
            </p>
            <button type="button" className="primary" onClick={() => startNewGame(mode, diff)}>
              Đua lại
            </button>
          </div>
        )}
      </div>

      <div className="ckh-balance">
        <div className="ckh-balance-head">
          <span>Nghiêng trái</span>
          <span>Thăng bằng</span>
          <span>Nghiêng phải</span>
        </div>
        <div className="ckh-bar">
          <div className="ckh-needle" style={{ left: needleLeft }} />
        </div>
      </div>

      <div className="ckh-feet" role="group" aria-label="Bước chân cà kheo">
        <button
          type="button"
          data-next={hud.lastFoot !== 'left'}
          onClick={() => handleFoot('left')}
        >
          ◀ Chân Trái (A)
        </button>
        <button
          type="button"
          data-next={hud.lastFoot === 'left'}
          onClick={() => handleFoot('right')}
        >
          Chân Phải (D) ▶
        </button>
      </div>
      <div className="ckh-hint">Bấm luân phiên Trái (←/A) và Phải (→/D) đều nhịp để giữ thăng bằng</div>
    </main>
  )
}
