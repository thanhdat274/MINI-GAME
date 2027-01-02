import React, { useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import { MODES, createRun, nextTrip, stepTrip, tiltZone } from './rules.mjs'
import './ganhnuoc.css'

const PATH = 'ganh-nuoc-cau-khi'

function bestKey(player, mode) {
  return `ganhnuoc:best:${player?.type || 'guest'}:${player?.name || 'anon'}:${mode}`
}

function drawScene(ctx, w, h, state) {
  const dark =
    document.documentElement.dataset.theme === 'dark' ||
    (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches)

  // Bầu trời
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.68)
  if (dark) {
    sky.addColorStop(0, '#1c2440')
    sky.addColorStop(1, '#3b3759')
  } else {
    sky.addColorStop(0, '#8ad8ff')
    sky.addColorStop(1, '#fff1c1')
  }
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)

  // Mặt trời / trăng
  ctx.fillStyle = dark ? '#f6e6a6' : '#ffd859'
  ctx.beginPath()
  ctx.arc(w * 0.82, h * 0.18, 22, 0, Math.PI * 2)
  ctx.fill()

  // Bờ trái & phải + bụi dừa nước
  ctx.fillStyle = dark ? '#2d5a3c' : '#53a653'
  ctx.beginPath()
  ctx.moveTo(0, h * 0.68)
  ctx.quadraticCurveTo(w * 0.08, h * 0.56, w * 0.15, h * 0.68)
  ctx.lineTo(0, h * 0.68)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(w * 0.85, h * 0.68)
  ctx.quadraticCurveTo(w * 0.92, h * 0.54, w, h * 0.68)
  ctx.lineTo(w, h * 0.68)
  ctx.fill()

  // Rạch nước miền Tây
  const waterGrad = ctx.createLinearGradient(0, h * 0.68, 0, h)
  waterGrad.addColorStop(0, dark ? '#1a4f63' : '#35a2c4')
  waterGrad.addColorStop(1, dark ? '#0f2f3d' : '#1b6480')
  ctx.fillStyle = waterGrad
  ctx.fillRect(0, h * 0.68, w, h * 0.32)

  // Sóng nước
  ctx.strokeStyle = dark ? 'rgba(147,219,245,0.28)' : 'rgba(255,255,255,0.45)'
  ctx.lineWidth = 2.5
  for (let i = 0; i < 6; i++) {
    const wy = h * (0.74 + (i % 3) * 0.08)
    const wx = ((i * 130 + state.time * 28) % (w + 90)) - 45
    ctx.beginPath()
    ctx.moveTo(wx, wy)
    ctx.quadraticCurveTo(wx + 22, wy - 4, wx + 44, wy)
    ctx.stroke()
  }

  // Chum nước ở bờ phải
  const jarX = w * 0.92
  const jarY = h * 0.64
  ctx.fillStyle = '#9c5228'
  ctx.beginPath()
  ctx.ellipse(jarX, jarY, 18, 22, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#6ecff6'
  const fillRatio = state.mode === 'classic' ? Math.min(1, state.delivered / state.targetTrips) : Math.min(1, state.delivered / 10)
  ctx.beginPath()
  ctx.ellipse(jarX, jarY - 14, 12 * (0.4 + fillRatio * 0.6), 4, 0, 0, Math.PI * 2)
  ctx.fill()

  // Cầu khỉ tre
  const startX = w * 0.08
  const endX = w * 0.88
  const bridgeY = (t) => h * 0.64 - Math.sin(t * Math.PI) * 26 + Math.sin(state.time * 5 + t * 8) * 1.8

  // Trụ chống chữ X
  ctx.strokeStyle = '#734b22'
  ctx.lineWidth = 5
  ;[0.22, 0.5, 0.78].forEach((t) => {
    const px = startX + (endX - startX) * t
    const py = bridgeY(t)
    ctx.beginPath()
    ctx.moveTo(px - 10, h * 0.92)
    ctx.lineTo(px + 8, py)
    ctx.moveTo(px + 10, h * 0.92)
    ctx.lineTo(px - 8, py)
    ctx.stroke()
  })

  // Tay vịn tre
  ctx.strokeStyle = 'rgba(168,116,47,0.75)'
  ctx.lineWidth = 3
  ctx.beginPath()
  for (let i = 0; i <= 20; i++) {
    const t = i / 20
    const x = startX + (endX - startX) * t
    const y = bridgeY(t) - 34
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.stroke()

  // Thân cầu tre
  ctx.strokeStyle = '#c88d3a'
  ctx.lineWidth = 10
  ctx.lineCap = 'round'
  ctx.beginPath()
  for (let i = 0; i <= 24; i++) {
    const t = i / 24
    const x = startX + (endX - startX) * t
    const y = bridgeY(t)
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.stroke()

  // Mũi tên gió
  if (Math.abs(state.wind) > 0.12) {
    const dir = Math.sign(state.wind)
    ctx.fillStyle = dark ? '#cbd5e1' : '#334155'
    ctx.font = 'bold 13px system-ui, sans-serif'
    ctx.fillText(dir > 0 ? 'Gió →' : '← Gió', 14, 24)
  }

  // Nhân vật gánh nước
  const px = startX + (endX - startX) * state.progress
  const py = bridgeY(state.progress) - 4
  const stepSwing = Math.sin(state.progress * 42) * 5

  ctx.save()
  ctx.translate(px, py)

  // Chân
  ctx.strokeStyle = '#1f1b2e'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(-4, -14)
  ctx.lineTo(-4 - stepSwing, 0)
  ctx.moveTo(4, -14)
  ctx.lineTo(4 + stepSwing, 0)
  ctx.stroke()

  // Áo bà ba
  ctx.fillStyle = '#6c4db8'
  ctx.beginPath()
  ctx.roundRect(-10, -40, 20, 28, 6)
  ctx.fill()

  // Đầu & nón lá
  ctx.fillStyle = '#ffd5a5'
  ctx.beginPath()
  ctx.arc(0, -48, 8, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#f3d17c'
  ctx.strokeStyle = '#9c7228'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(-18, -50)
  ctx.lineTo(0, -64)
  ctx.lineTo(18, -50)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Đòn gánh và 2 thùng nước nghiêng theo tilt
  ctx.save()
  ctx.translate(0, -37)
  ctx.rotate(state.tilt * 0.65)
  ctx.strokeStyle = '#8a5828'
  ctx.lineWidth = 4.5
  ctx.beginPath()
  ctx.moveTo(-44, 0)
  ctx.lineTo(44, 0)
  ctx.stroke()

  ;[-36, 36].forEach((bx) => {
    ctx.strokeStyle = '#5c4028'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(bx, 0)
    ctx.lineTo(bx, 20)
    ctx.stroke()

    ctx.fillStyle = '#d97736'
    ctx.beginPath()
    ctx.moveTo(bx - 10, 20)
    ctx.lineTo(bx - 8, 36)
    ctx.lineTo(bx + 8, 36)
    ctx.lineTo(bx + 10, 20)
    ctx.closePath()
    ctx.fill()

    // Mực nước trong thùng
    if (state.water > 0) {
      ctx.fillStyle = '#5cd3f7'
      ctx.beginPath()
      ctx.ellipse(bx, 21, 8.5, 3, 0, 0, Math.PI * 2)
      ctx.fill()
    }
  })
  ctx.restore()
  ctx.restore()
}

export default function GanhNuoc({ player }) {
  const [mode, setMode] = useState('classic')
  const [started, setStarted] = useState(false)
  const [run, setRun] = useState(() => createRun('classic', 1))
  const [best, setBest] = useState(() => read(bestKey(player, 'classic'), 0))
  const [held, setHeld] = useState({ left: false, right: false, boost: false })
  const inputRef = useRef({ left: false, right: false, boost: false })
  const canvasRef = useRef(null)
  const runRef = useRef(run)
  const sound = useSounds('ganhnuoc')

  runRef.current = run

  useEffect(() => {
    setBest(read(bestKey(player, mode), 0))
  }, [player, mode])

  function startNew(selectedMode = mode) {
    sound.prepare()
    const fresh = createRun(selectedMode, Math.floor(Math.random() * 1000) + 1)
    runRef.current = fresh
    setRun(fresh)
    setStarted(true)
  }

  async function backToMenu() {
    if (runRef.current.status === 'playing' && runRef.current.progress > 0.05) {
      if (!(await askUser('Bỏ ván đang chơi và quay lại chọn chế độ?'))) return
    }
    setStarted(false)
  }

  function setControl(key, val) {
    inputRef.current[key] = val
    setHeld((old) => (old[key] === val ? old : { ...old, [key]: val }))
  }

  useEffect(() => {
    if (!started) return
    const onKey = (down) => (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') setControl('left', down)
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') setControl('right', down)
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') {
        if (e.key === ' ') e.preventDefault()
        setControl('boost', down)
      }
    }
    const kd = onKey(true)
    const ku = onKey(false)
    addEventListener('keydown', kd)
    addEventListener('keyup', ku)
    return () => {
      removeEventListener('keydown', kd)
      removeEventListener('keyup', ku)
      inputRef.current = { left: false, right: false, boost: false }
    }
  }, [started])

  useEffect(() => {
    if (!started) return
    let raf = 0
    let last = performance.now()

    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const prev = runRef.current
      if (prev.status === 'playing') {
        const steer = (inputRef.current.right ? 1 : 0) - (inputRef.current.left ? 1 : 0)
        const next = stepTrip(prev, dt, { steer, boost: inputRef.current.boost })
        runRef.current = next
        setRun(next)
        if (next.status !== prev.status) {
          if (next.status === 'trip_done' || next.status === 'won') {
            sound.play(next.status === 'won' ? 'win' : 'match')
            if (next.score > read(bestKey(player, next.mode), 0)) {
              save(bestKey(player, next.mode), next.score)
              setBest(next.score)
            }
          } else if (next.status === 'spilled' || next.status === 'lost') {
            sound.play('miss')
          }
        }
      }
      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        drawScene(ctx, canvas.width, canvas.height, runRef.current)
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [started, player, sound])

  if (!started) {
    return (
      <StartScreen path={PATH} start={() => startNew(mode)}>
        <Choices
          title="Chế độ chơi"
          value={mode}
          onChange={setMode}
          options={Object.values(MODES).map((m) => [m.id, m.name, m.note])}
        />
      </StartScreen>
    )
  }

  const zone = tiltZone(run.tilt)
  const needlePos = Math.max(0, Math.min(100, (run.tilt + 1) * 50))
  const modeLabel = MODES[run.mode]?.name || 'Cổ điển'

  return (
    <main className="gn-wrap">
      <ModeButton onClick={backToMenu}>⚙ Đổi chế độ · {modeLabel}</ModeButton>

      <div className="gn-hud">
        <div className="gn-stat">
          <small>Gánh nước</small>
          <b>
            {run.delivered}
            {run.mode === 'classic' ? `/${run.targetTrips}` : ''}
          </b>
        </div>
        <div className="gn-stat">
          <small>Điểm · Kỷ lục</small>
          <b>
            {run.score} · {best}
          </b>
        </div>
        <div className="gn-stat">
          <small>Nước còn</small>
          <b>{Math.round(run.water)}%</b>
        </div>
        <div className="gn-stat">
          <small>Lượt còn</small>
          <b>{'💧'.repeat(Math.max(0, run.lives)) || '0'}</b>
        </div>
        <SoundButton sound={sound} />
      </div>

      <div className="gn-stage">
        <canvas ref={canvasRef} width={640} height={360} className="gn-canvas" />
        {run.status !== 'playing' && (
          <div className="gn-overlay" role="status">
            <div className="gn-card">
              {run.status === 'trip_done' && (
                <>
                  <h2>Đổ chum thành công!</h2>
                  <p>
                    Gánh thứ {run.trip} mang về {Math.round(run.water)}% nước (+{run.lastGain} điểm).
                  </p>
                  <div className="gn-actions">
                    <button
                      type="button"
                      className="primary"
                      onClick={() => {
                        sound.play('flip')
                        const next = nextTrip(run)
                        runRef.current = next
                        setRun(next)
                      }}
                    >
                      Gánh tiếp theo →
                    </button>
                  </div>
                </>
              )}
              {run.status === 'spilled' && (
                <>
                  <h2>Úi! Đổ nước xuống rạch</h2>
                  <p>Đòn gánh nghiêng quá đà rồi. Còn {run.lives} lượt thử lại gánh này.</p>
                  <div className="gn-actions">
                    <button
                      type="button"
                      className="primary"
                      onClick={() => {
                        sound.play('flip')
                        const next = nextTrip(run)
                        runRef.current = next
                        setRun(next)
                      }}
                    >
                      Gánh lại
                    </button>
                  </div>
                </>
              )}
              {(run.status === 'won' || run.status === 'lost') && (
                <>
                  <h2>{run.status === 'won' ? 'Hoàn thành 5 gánh nước!' : 'Hết lượt rồi!'}</h2>
                  <p>
                    Tổng điểm: <b>{run.score}</b> · Mang về: <b>{run.delivered}</b> gánh · Chuỗi tốt nhất: <b>{run.bestStreak}</b>
                  </p>
                  <div className="gn-actions">
                    <button type="button" className="primary" onClick={() => startNew(run.mode)}>
                      Chơi lại
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="gn-meter">
        <div className="gn-meter-head">
          <span>Thăng bằng đòn gánh</span>
          <span>{zone === 'safe' ? 'Vững vàng' : zone === 'warn' ? 'Hơi nghiêng!' : 'Sắp đổ!'}</span>
        </div>
        <div className="gn-bar" aria-label="Thanh thăng bằng">
          <div className="gn-needle" style={{ left: `${needlePos}%` }} />
        </div>
      </div>

      <div className="gn-controls">
        <button
          type="button"
          className="gn-btn"
          data-active={held.left}
          onPointerDown={() => setControl('left', true)}
          onPointerUp={() => setControl('left', false)}
          onPointerLeave={() => setControl('left', false)}
          onPointerCancel={() => setControl('left', false)}
        >
          ◀ Nghiêng trái (A)
        </button>
        <button
          type="button"
          className="gn-btn gn-boost"
          data-active={held.boost}
          onPointerDown={() => setControl('boost', true)}
          onPointerUp={() => setControl('boost', false)}
          onPointerLeave={() => setControl('boost', false)}
          onPointerCancel={() => setControl('boost', false)}
        >
          Bước nhanh (W)
        </button>
        <button
          type="button"
          className="gn-btn"
          data-active={held.right}
          onPointerDown={() => setControl('right', true)}
          onPointerUp={() => setControl('right', false)}
          onPointerLeave={() => setControl('right', false)}
          onPointerCancel={() => setControl('right', false)}
        >
          Nghiêng phải (D) ▶
        </button>
      </div>
      <p className="gn-tip">Giữ vạch đen trong vùng xanh để nước không sóng sánh. Dùng phím A/D hoặc mũi tên Trái/Phải.</p>
    </main>
  )
}
