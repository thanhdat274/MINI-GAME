import React, { useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  MAX_ROUNDS, P1, P2, ZONES,
  createState, applyKick, chooseAIShot, chooseAIKeeper,
} from './rules.mjs'
import './penalty.css'

const MODES = [
  ['ai', 'Đấu máy', 'Chơi với AI'],
  ['pvp', '2 người', 'Cùng máy'],
]

const LEVELS = [
  ['easy', 'Dễ', 'Thư giãn'],
  ['hard', 'Khó', 'Thủ môn nhạy'],
]

const CW = 480
const CH = 290
const GOAL = { x: 80, y: 46, w: 320, h: 126 }

function zoneCenter(z) {
  const col = z % 3
  const row = Math.floor(z / 3)
  return {
    x: GOAL.x + (col + 0.5) * (GOAL.w / 3),
    y: GOAL.y + (row + 0.5) * (GOAL.h / 2),
  }
}

export default function Penalty({ player }) {
  const [started, setStarted] = useState(false)
  const [mode, setMode] = useState('ai')
  const [level, setLevel] = useState('hard')
  const [state, setState] = useState(() => createState())

  // Bước chọn trong lượt: 'aim' (người sút chọn góc + lực), 'keep' (thủ môn chọn góc), 'anim' (đang bay bóng)
  const [step, setStep] = useState('aim')
  const [selectedZone, setSelectedZone] = useState(0)
  const [pvpShot, setPvpShot] = useState(null) // { zone, power } cho chế độ 2 người
  const [power, setPower] = useState(65)
  const [banner, setBanner] = useState('')

  const canvasRef = useRef(null)
  const animRef = useRef(null)
  const powerRef = useRef(65)
  const powerDirRef = useRef(1)
  const sound = useSounds('penalty')

  const recordKey = `penalty:${player?.type || 'guest'}:${player?.name || 'guest'}:${mode}:${level}`
  const [wins, setWins] = useState(() => Number(read(recordKey)) || 0)

  useEffect(() => {
    setWins(Number(read(recordKey)) || 0)
  }, [recordKey])

  // Xác định ai đang thao tác
  const isHumanShooting = state.winner === null && step === 'aim' && (mode === 'pvp' || state.kicker === P1)
  const isHumanKeeping = state.winner === null && step === 'keep' && (mode === 'pvp' || state.kicker === P2)

  // Thanh lực dao động khi người chơi đang ngắm sút
  useEffect(() => {
    if (!started || !isHumanShooting) return
    let rafId
    const speed = level === 'hard' && mode === 'ai' ? 1.9 : 1.35
    const tick = () => {
      powerRef.current += powerDirRef.current * speed
      if (powerRef.current >= 100) { powerRef.current = 100; powerDirRef.current = -1 }
      if (powerRef.current <= 0) { powerRef.current = 0; powerDirRef.current = 1 }
      setPower(Math.round(powerRef.current))
      rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [started, isHumanShooting, level, mode])

  // Vẽ khung thành tĩnh khi không chạy hoạt ảnh
  useEffect(() => {
    if (!started || step === 'anim') return
    drawScene(canvasRef.current, {
      selectedZone: isHumanShooting ? selectedZone : null,
      showZones: isHumanShooting || isHumanKeeping,
      ballPos: { x: CW / 2, y: 248, r: 14 },
      keeperPos: { x: CW / 2, y: GOAL.y + GOAL.h - 26, tilt: 0 },
    })
  }, [started, step, selectedZone, isHumanShooting, isHumanKeeping])

  // Lưu kỷ lục thắng khi đấu máy
  useEffect(() => {
    if (!started || state.winner !== P1 || mode !== 'ai') return
    setWins(prev => {
      const next = prev + 1
      save(recordKey, String(next))
      return next
    })
  }, [state.winner, started, mode, recordKey])

  function runKickAnimation(shotZone, keeperZone, kickPower) {
    setStep('anim')
    const nextState = applyKick(state, shotZone, keeperZone, kickPower)
    const outcome = nextState.lastResult.outcome
    const target = zoneCenter(shotZone)
    const finalBall = outcome === 'miss'
      ? { x: target.x, y: GOAL.y - 26 }
      : { x: target.x, y: target.y }
    const kTarget = zoneCenter(keeperZone)
    const startTime = performance.now()
    const duration = 620

    sound.play('flip')

    const frame = (now) => {
      const t = Math.min(1, (now - startTime) / duration)
      const ease = 1 - Math.pow(1 - t, 3)

      const bx = CW / 2 + (finalBall.x - CW / 2) * ease
      const arc = Math.sin(t * Math.PI) * 34
      const by = 248 + (finalBall.y - 248) * ease - arc
      const br = 14 - 5 * ease

      const kx = CW / 2 + (kTarget.x - CW / 2) * ease
      const ky = (GOAL.y + GOAL.h - 26) + (kTarget.y - (GOAL.y + GOAL.h - 26)) * ease
      const tilt = ((kTarget.x - CW / 2) / 140) * 0.65 * ease

      drawScene(canvasRef.current, {
        selectedZone: null,
        showZones: false,
        ballPos: { x: bx, y: by, r: br },
        keeperPos: { x: kx, y: ky, tilt },
      })

      if (t < 1) {
        animRef.current = requestAnimationFrame(frame)
      } else {
        setState(nextState)
        setBanner(nextState.lastResult.reason)
        if (nextState.winner === P1) sound.play('win')
        else if (nextState.winner === P2) sound.play(mode === 'ai' ? 'miss' : 'win')
        else sound.play(outcome === 'goal' ? 'match' : 'miss')

        setTimeout(() => {
          if (nextState.winner !== null) {
            setStep('done')
          } else if (mode === 'ai' && nextState.kicker === P2) {
            setStep('keep')
          } else {
            setStep('aim')
          }
        }, 700)
      }
    }
    animRef.current = requestAnimationFrame(frame)
  }

  useEffect(() => () => cancelAnimationFrame(animRef.current), [])

  function startGame() {
    cancelAnimationFrame(animRef.current)
    setState(createState())
    setStep('aim')
    setSelectedZone(0)
    setPvpShot(null)
    setBanner('')
    setStarted(true)
  }

  async function changeMode() {
    const played = state.kicks[P1].length + state.kicks[P2].length > 0
    if (played && state.winner === null) {
      const ok = await askUser('Bỏ loạt sút đang chơi để đổi chế độ?')
      if (!ok) return
    }
    cancelAnimationFrame(animRef.current)
    setStarted(false)
  }

  async function newGame() {
    const played = state.kicks[P1].length + state.kicks[P2].length > 0
    if (played && state.winner === null) {
      const ok = await askUser('Bỏ loạt sút đang chơi và đá lại từ đầu?')
      if (!ok) return
    }
    startGame()
  }

  function onShootConfirm() {
    if (!isHumanShooting) return
    const lockedPower = Math.round(powerRef.current)
    if (mode === 'ai') {
      const keeperZone = chooseAIKeeper(selectedZone, level)
      runKickAnimation(selectedZone, keeperZone, lockedPower)
    } else {
      setPvpShot({ zone: selectedZone, power: lockedPower })
      setBanner('Đến lượt Thủ môn chọn góc cản phá!')
      setStep('keep')
    }
  }

  function onKeeperDive(keeperZone) {
    if (!isHumanKeeping) return
    if (mode === 'ai') {
      const aiShot = chooseAIShot(level)
      runKickAnimation(aiShot.zone, keeperZone, aiShot.power)
    } else if (pvpShot) {
      const shot = pvpShot
      setPvpShot(null)
      runKickAnimation(shot.zone, keeperZone, shot.power)
    }
  }

  function onCanvasClick(e) {
    if (!isHumanShooting && !isHumanKeeping) return
    const rect = canvasRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * CW
    const y = ((e.clientY - rect.top) / rect.height) * CH
    if (x < GOAL.x || x > GOAL.x + GOAL.w || y < GOAL.y || y > GOAL.y + GOAL.h) return
    const col = Math.min(2, Math.floor(((x - GOAL.x) / GOAL.w) * 3))
    const row = Math.min(1, Math.floor(((y - GOAL.y) / GOAL.h) * 2))
    const z = row * 3 + col
    if (isHumanShooting) setSelectedZone(z)
    else if (isHumanKeeping) onKeeperDive(z)
  }

  if (!started) {
    return (
      <StartScreen path="da-phat-den" start={startGame}>
        <Choices title="Chế độ chơi" options={MODES} value={mode} onChange={setMode} />
        {mode === 'ai' && (
          <Choices title="Độ khó" options={LEVELS} value={level} onChange={setLevel} />
        )}
      </StartScreen>
    )
  }

  const modeLabel = mode === 'ai'
    ? `Đấu máy · ${level === 'easy' ? 'Dễ' : 'Khó'}`
    : '2 người cùng máy'

  const p1Name = mode === 'ai' ? 'Bạn' : 'Đội 1'
  const p2Name = mode === 'ai' ? 'Máy' : 'Đội 2'

  let statusText = banner
  if (state.winner === P1) statusText = `${p1Name} thắng loạt luân lưu!`
  else if (state.winner === P2) statusText = `${p2Name} thắng loạt luân lưu!`
  else if (step === 'aim') statusText = `${state.kicker === P1 ? p1Name : p2Name} sút: Chọn góc & canh lực`
  else if (step === 'keep') statusText = `${state.kicker === P1 ? p2Name : p1Name} bắt bóng: Chọn hướng đổ người`

  const dotCount = Math.max(MAX_ROUNDS, state.kicks[P1].length, state.kicks[P2].length)

  return (
    <main className="pn-wrap">
      <ModeButton onClick={changeMode}>⚙ Đổi chế độ · {modeLabel}</ModeButton>

      <div className="pn-hud">
        <div className="pn-status" aria-live="polite">
          {state.suddenDeath && state.winner === null ? '⚡ Sudden Death · ' : ''}{statusText}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {mode === 'ai' && <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ink-muted)' }}>Thắng: {wins}</span>}
          <SoundButton sound={sound} />
        </div>
      </div>

      <div className="pn-scoreboard">
        <div className="pn-team">
          <span className="pn-team-name">{p1Name}</span>
          <div className="pn-dots">
            {Array.from({ length: dotCount }, (_, i) => {
              const r = state.kicks[P1][i]
              return <span key={i} className={`pn-dot ${r || ''}`}>{r === 'goal' ? '✓' : r ? '✕' : ''}</span>
            })}
          </div>
        </div>
        <div className="pn-score-num">{state.scores[P1]} – {state.scores[P2]}</div>
        <div className="pn-team right">
          <span className="pn-team-name">{p2Name}</span>
          <div className="pn-dots">
            {Array.from({ length: dotCount }, (_, i) => {
              const r = state.kicks[P2][i]
              return <span key={i} className={`pn-dot ${r || ''}`}>{r === 'goal' ? '✓' : r ? '✕' : ''}</span>
            })}
          </div>
        </div>
      </div>

      <div className="pn-canvas-box">
        <canvas
          ref={canvasRef}
          width={CW}
          height={CH}
          className="pn-canvas"
          onClick={onCanvasClick}
          aria-label="Khung thành đá phạt đền 11m"
        />
      </div>

      {isHumanShooting && (
        <div className="pn-power-wrap">
          <div className="pn-power-bar" aria-label={`Thanh lực ${power}%`}>
            <div className="pn-power-needle" style={{ left: `${power}%` }} />
          </div>
        </div>
      )}

      <div className="pn-zones" role="group" aria-label="6 vùng khung thành">
        {ZONES.map(z => (
          <button
            key={z.id}
            type="button"
            className={`pn-zone-btn ${isHumanShooting && selectedZone === z.id ? 'active' : ''}`}
            disabled={!isHumanShooting && !isHumanKeeping}
            onClick={() => (isHumanShooting ? setSelectedZone(z.id) : onKeeperDive(z.id))}
          >
            {z.label}
          </button>
        ))}
      </div>

      <div className="pn-footer">
        {isHumanShooting && (
          <button type="button" className="primary pn-btn" onClick={onShootConfirm}>
            ⚽ Sút bóng!
          </button>
        )}
        <button type="button" className={state.winner !== null ? 'primary pn-btn' : 'pn-btn'} onClick={newGame}>
          {state.winner !== null ? '▶ Đá lại' : 'Trận mới'}
        </button>
      </div>
    </main>
  )
}

function drawScene(canvas, { selectedZone, showZones, ballPos, keeperPos }) {
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  ctx.clearRect(0, 0, CW, CH)

  // Trời
  const sky = ctx.createLinearGradient(0, 0, 0, 175)
  sky.addColorStop(0, '#0284c7')
  sky.addColorStop(1, '#7dd3fc')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, CW, 175)

  // Sân cỏ
  const grass = ctx.createLinearGradient(0, 172, 0, CH)
  grass.addColorStop(0, '#16a34a')
  grass.addColorStop(1, '#14532d')
  ctx.fillStyle = grass
  ctx.fillRect(0, 172, CW, CH - 172)

  // Vạch vôi cấm địa & chấm 11m
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(20, 174)
  ctx.lineTo(CW - 20, 174)
  ctx.stroke()
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.ellipse(CW / 2, 250, 10, 4, 0, 0, Math.PI * 2)
  ctx.fill()

  // Lưới khung thành
  ctx.fillStyle = 'rgba(255,255,255,0.16)'
  ctx.fillRect(GOAL.x, GOAL.y, GOAL.w, GOAL.h)
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'
  ctx.lineWidth = 1
  for (let x = GOAL.x + 20; x < GOAL.x + GOAL.w; x += 20) {
    ctx.beginPath(); ctx.moveTo(x, GOAL.y); ctx.lineTo(x, GOAL.y + GOAL.h); ctx.stroke()
  }
  for (let y = GOAL.y + 18; y < GOAL.y + GOAL.h; y += 18) {
    ctx.beginPath(); ctx.moveTo(GOAL.x, y); ctx.lineTo(GOAL.x + GOAL.w, y); ctx.stroke()
  }

  // Ô chọn vùng
  if (showZones) {
    for (let z = 0; z < 6; z++) {
      const col = z % 3
      const row = Math.floor(z / 3)
      const zw = GOAL.w / 3
      const zh = GOAL.h / 2
      const zx = GOAL.x + col * zw
      const zy = GOAL.y + row * zh
      if (selectedZone === z) {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.35)'
        ctx.fillRect(zx + 2, zy + 2, zw - 4, zh - 4)
        ctx.strokeStyle = '#facc15'
        ctx.lineWidth = 2.5
        ctx.strokeRect(zx + 2, zy + 2, zw - 4, zh - 4)
      }
    }
  }

  // Cột dọc & xà ngang
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 7
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(GOAL.x, GOAL.y + GOAL.h)
  ctx.lineTo(GOAL.x, GOAL.y)
  ctx.lineTo(GOAL.x + GOAL.w, GOAL.y)
  ctx.lineTo(GOAL.x + GOAL.w, GOAL.y + GOAL.h)
  ctx.stroke()

  // Thủ môn
  ctx.save()
  ctx.translate(keeperPos.x, keeperPos.y)
  ctx.rotate(keeperPos.tilt)
  ctx.fillStyle = '#f97316'
  ctx.fillRect(-14, -14, 28, 30)
  ctx.strokeStyle = '#f97316'
  ctx.lineWidth = 7
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(-14, -6); ctx.lineTo(-30, -18)
  ctx.moveTo(14, -6); ctx.lineTo(30, -18)
  ctx.stroke()
  // Găng tay
  ctx.fillStyle = '#fef08a'
  ctx.beginPath(); ctx.arc(-31, -19, 5, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.arc(31, -19, 5, 0, Math.PI * 2); ctx.fill()
  // Đầu
  ctx.fillStyle = '#fde68a'
  ctx.beginPath(); ctx.arc(0, -24, 10, 0, Math.PI * 2); ctx.fill()
  ctx.restore()

  // Quả bóng
  ctx.save()
  ctx.translate(ballPos.x, ballPos.y)
  ctx.fillStyle = '#ffffff'
  ctx.beginPath(); ctx.arc(0, 0, ballPos.r, 0, Math.PI * 2); ctx.fill()
  ctx.strokeStyle = '#0f172a'
  ctx.lineWidth = 1.8
  ctx.stroke()
  ctx.fillStyle = '#0f172a'
  ctx.beginPath(); ctx.arc(0, 0, ballPos.r * 0.36, 0, Math.PI * 2); ctx.fill()
  ctx.restore()
}
