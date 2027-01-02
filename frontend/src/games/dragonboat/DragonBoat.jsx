import React, { useCallback, useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import useSounds from '../memory/useSounds'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import { finishGame } from '../../results'
import {
  COURSE_LENGTH,
  DIFFICULTIES,
  MODES,
  freshRace,
  getDifficulty,
  getStandings,
  hitDrum,
  steerLane,
  stepRace,
} from './rules.mjs'
import './dragonboat.css'

const JUDGMENT_LABELS = {
  perfect: '✨ Hoàn hảo!',
  good: '👍 Tốt!',
  miss: '✖ Lệch nhịp',
  whirlpool: '🌀 Dính xoáy nước!',
  lotus: '🪷 Hoa sen tăng tốc!',
}

function formatTime(seconds) {
  const s = Math.max(0, Number(seconds) || 0)
  const mins = Math.floor(s / 60)
  const rem = (s % 60).toFixed(2).padStart(5, '0')
  return mins > 0 ? `${mins}:${rem}` : `${rem}s`
}

function drawDragonBoat(ctx, x, y, boat, time, reducedMotion) {
  const { style, oarPhase, strokePulse, boostTimer, slowTimer } = boat
  const wobble = slowTimer > 0 && !reducedMotion ? Math.sin(time * 28) * 3 : 0

  ctx.save()
  ctx.translate(x + wobble, y)

  // Hào quang hoa sen tăng tốc
  if (boostTimer > 0) {
    ctx.save()
    ctx.strokeStyle = 'rgba(255, 218, 80, 0.85)'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.ellipse(0, 0, 22, 42, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }

  // Bọt sóng chữ V phía sau thuyền
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.moveTo(-6, 30)
  ctx.lineTo(-18, 54 + strokePulse * 8)
  ctx.moveTo(6, 30)
  ctx.lineTo(18, 54 + strokePulse * 8)
  ctx.stroke()

  // Mái chèo 2 bên (3 cặp tay chèo)
  const swing = reducedMotion ? 0 : Math.sin(oarPhase) * 0.45 + strokePulse * 0.25
  for (const oy of [-12, 2, 16]) {
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.translate(side * 10, oy)
      ctx.rotate(side * (0.35 + swing))
      ctx.strokeStyle = '#ffda50'
      ctx.lineWidth = 2.8
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(side * 16, 6)
      ctx.stroke()
      ctx.fillStyle = '#ff7b39'
      ctx.beginPath()
      ctx.ellipse(side * 18, 7, 4.5, 2.2, side * 0.3, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
  }

  // Thân thuyền rồng
  ctx.fillStyle = style.primary
  ctx.strokeStyle = '#201d35'
  ctx.lineWidth = 2.2
  ctx.beginPath()
  ctx.moveTo(0, -36)
  ctx.quadraticCurveTo(13, -18, 12, 10)
  ctx.quadraticCurveTo(10, 28, 0, 34)
  ctx.quadraticCurveTo(-10, 28, -12, 10)
  ctx.quadraticCurveTo(-13, -18, 0, -36)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Viền vàng thân thuyền
  ctx.strokeStyle = style.trim
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(0, -28)
  ctx.lineTo(0, 28)
  ctx.stroke()

  // Tay chèo (mũ nón vàng)
  for (const oy of [-12, 2, 16]) {
    ctx.fillStyle = '#ffda50'
    ctx.beginPath()
    ctx.arc(0, oy, 4.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#201d35'
    ctx.lineWidth = 1.2
    ctx.stroke()
  }

  // Đầu rồng phía mũi thuyền
  ctx.fillStyle = style.trim
  ctx.strokeStyle = '#201d35'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.moveTo(0, -44)
  ctx.lineTo(7, -30)
  ctx.lineTo(-7, -30)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Mắt rồng
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.arc(-3, -34, 1.8, 0, Math.PI * 2)
  ctx.arc(3, -34, 1.8, 0, Math.PI * 2)
  ctx.fill()

  // Cờ đuôi
  ctx.fillStyle = style.flag
  ctx.beginPath()
  ctx.moveTo(0, 30)
  ctx.lineTo(9, 36 + Math.sin(time * 10) * 2)
  ctx.lineTo(0, 40)
  ctx.closePath()
  ctx.fill()

  // Nhãn tên thuyền
  ctx.font = 'bold 11px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillStyle = '#201d35cc'
  const labelW = ctx.measureText(boat.name).width + 10
  ctx.fillRect(-labelW / 2, 42, labelW, 16)
  ctx.fillStyle = '#ffffff'
  ctx.fillText(boat.name, 0, 54)

  ctx.restore()
}

function drawRiver(canvas, state, reducedMotion) {
  if (!canvas || !state) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const rect = canvas.getBoundingClientRect()
  const w = Math.max(240, Math.floor(rect.width))
  const h = Math.max(180, Math.floor(rect.height))
  if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
    canvas.width = Math.floor(w * dpr)
    canvas.height = Math.floor(h * dpr)
  }

  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.save()
  ctx.scale(dpr, dpr)

  // Camera bám theo thuyền người chơi (hoặc trung bình 2 người trong chế độ duo)
  const focusDist =
    state.mode === 'duo'
      ? Math.max(state.boats[0].distance, state.boats[1].distance) - 12
      : state.boats[0].distance
  const pxPerMeter = h / 115
  const boatBaseY = h * 0.72
  const distToY = d => boatBaseY - (d - focusDist) * pxPerMeter

  const bankW = Math.max(22, w * 0.1)
  const riverX = bankW
  const riverW = w - bankW * 2
  const laneW = riverW / state.lanes
  const laneCenter = lane => riverX + laneW * (lane + 0.5)

  // Nền nước sông
  const waterGrad = ctx.createLinearGradient(riverX, 0, riverX + riverW, 0)
  waterGrad.addColorStop(0, '#0a5e8c')
  waterGrad.addColorStop(0.5, '#118ab2')
  waterGrad.addColorStop(1, '#0a5e8c')
  ctx.fillStyle = waterGrad
  ctx.fillRect(0, 0, w, h)

  // Sóng nước trôi theo khoảng cách
  ctx.strokeStyle = 'rgba(173, 232, 244, 0.25)'
  ctx.lineWidth = 2
  const waveSpacing = 18
  const startWave = Math.floor((focusDist - 50) / waveSpacing) * waveSpacing
  for (let d = startWave; d < focusDist + 140; d += waveSpacing) {
    const y = distToY(d)
    if (y < -20 || y > h + 20) continue
    const shift = reducedMotion ? 0 : Math.sin(state.time * 2.5 + d * 0.1) * 6
    ctx.beginPath()
    ctx.moveTo(riverX + 12 + shift, y)
    ctx.quadraticCurveTo(riverX + riverW * 0.25 + shift, y - 5, riverX + riverW * 0.5 + shift, y)
    ctx.quadraticCurveTo(riverX + riverW * 0.75 + shift, y + 5, riverX + riverW - 12 + shift, y)
    ctx.stroke()
  }

  // Vạch chia 3 làn sông
  ctx.save()
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)'
  ctx.lineWidth = 2
  ctx.setLineDash([10, 14])
  for (let i = 1; i < state.lanes; i++) {
    const lx = riverX + laneW * i
    ctx.beginPath()
    ctx.moveTo(lx, 0)
    ctx.lineTo(lx, h)
    ctx.stroke()
  }
  ctx.restore()

  // Hai bờ sông có cây xanh và cờ lễ hội
  ctx.fillStyle = '#2d8a4e'
  ctx.fillRect(0, 0, bankW, h)
  ctx.fillRect(w - bankW, 0, bankW, h)
  ctx.fillStyle = '#e9c46a'
  ctx.fillRect(bankW - 5, 0, 5, h)
  ctx.fillRect(w - bankW, 0, 5, h)

  const flagSpacing = 35
  const startFlag = Math.floor((focusDist - 50) / flagSpacing) * flagSpacing
  const flagColors = ['#e63946', '#ffda50', '#ff9f1c', '#9d4edd']
  for (let d = startFlag; d < focusDist + 140; d += flagSpacing) {
    const y = distToY(d)
    if (y < -20 || y > h + 20) continue
    const idx = Math.abs(Math.round(d / flagSpacing))
    ctx.fillStyle = flagColors[idx % flagColors.length]
    // Cờ bờ trái
    ctx.beginPath()
    ctx.moveTo(bankW - 8, y - 6)
    ctx.lineTo(4, y)
    ctx.lineTo(bankW - 8, y + 6)
    ctx.closePath()
    ctx.fill()
    // Cờ bờ phải
    ctx.beginPath()
    ctx.moveTo(w - bankW + 8, y - 6)
    ctx.lineTo(w - 4, y)
    ctx.lineTo(w - bankW + 8, y + 6)
    ctx.closePath()
    ctx.fill()
  }

  // Vạch đích 1000m
  const finishY = distToY(state.courseLength)
  if (finishY > -40 && finishY < h + 40) {
    const sq = 12
    const cols = Math.ceil(riverW / sq)
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#201d35'
        ctx.fillRect(riverX + c * sq, finishY - sq + r * sq, Math.min(sq, riverX + riverW - (riverX + c * sq)), sq)
      }
    }
    ctx.fillStyle = '#d92638'
    ctx.fillRect(riverX, finishY - 26, riverW, 14)
    ctx.fillStyle = '#ffda50'
    ctx.font = 'bold 11px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('🏁 ĐÍCH 1000M 🏁', riverX + riverW / 2, finishY - 15)
  }

  // Vẽ phao mốc, xoáy nước và cửa hoa sen tăng tốc
  for (const f of state.features) {
    const y = distToY(f.distance)
    if (y < -40 || y > h + 40) continue

    if (f.kind === 'buoy') {
      // Phao hai bên mép sông
      for (const bx of [riverX + 10, riverX + riverW - 10]) {
        ctx.fillStyle = '#ff595e'
        ctx.strokeStyle = '#ffffff'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(bx, y, 6, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
      }
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)'
      ctx.font = 'bold 10px system-ui, sans-serif'
      ctx.textAlign = 'left'
      ctx.fillText(`${f.distance}m`, riverX + 20, y + 3)
    } else if (f.kind === 'whirlpool') {
      const cx = laneCenter(f.lane)
      const spin = reducedMotion ? 0 : state.time * 4.2
      ctx.save()
      ctx.translate(cx, y)
      ctx.rotate(spin)
      ctx.fillStyle = 'rgba(9, 44, 76, 0.72)'
      ctx.beginPath()
      ctx.arc(0, 0, 19, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.85)'
      ctx.lineWidth = 2.4
      for (let arm = 0; arm < 3; arm++) {
        ctx.rotate((Math.PI * 2) / 3)
        ctx.beginPath()
        ctx.arc(5, 0, 10, 0, Math.PI * 1.15)
        ctx.stroke()
      }
      ctx.restore()
    } else if (f.kind === 'lotus') {
      const cx = laneCenter(f.lane)
      const pulse = reducedMotion ? 1 : 1 + Math.sin(state.time * 6) * 0.08
      ctx.save()
      ctx.translate(cx, y)
      ctx.scale(pulse, pulse)
      // Dòng chảy thuận (mũi tên hướng lên)
      ctx.strokeStyle = 'rgba(255, 218, 80, 0.85)'
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.moveTo(-10, 12)
      ctx.lineTo(0, 2)
      ctx.lineTo(10, 12)
      ctx.stroke()
      // Lá sen & hoa sen
      ctx.fillStyle = '#1b9e6e'
      ctx.beginPath()
      ctx.arc(0, -3, 14, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#ff7aa2'
      for (let p = 0; p < 6; p++) {
        ctx.save()
        ctx.rotate((p * Math.PI) / 3)
        ctx.beginPath()
        ctx.ellipse(0, -7, 4, 7, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }
      ctx.fillStyle = '#ffda50'
      ctx.beginPath()
      ctx.arc(0, -3, 4.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
  }

  // Vẽ các thuyền rồng (sắp xếp để thuyền người chơi nổi lên trên)
  const orderedBoats = [...state.boats].sort((a, b) => Number(!a.isBot) - Number(!b.isBot))
  for (const boat of orderedBoats) {
    const bx = laneCenter(boat.laneVisual)
    const by = distToY(boat.distance)
    if (by < -60 || by > h + 65) {
      // Mũi tên báo vị trí nếu thuyền ở ngoài khung hình
      const edgeY = by < 0 ? 16 : h - 16
      ctx.fillStyle = boat.style.primary
      ctx.beginPath()
      ctx.arc(bx, edgeY, 8, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 10px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(by < 0 ? '▲' : '▼', bx, edgeY + 3.5)
      continue
    }
    drawDragonBoat(ctx, bx, by, boat, state.time, reducedMotion)
  }

  // Nhịp trống góc trên phải màn hình (chỉ báo trực quan trên sông)
  const ringScale = 1 + (1 - state.beatPhase) * 0.75
  const gx = w - bankW - 26
  const gy = 28
  ctx.save()
  ctx.translate(gx, gy)
  ctx.strokeStyle = state.beatPhase <= 0.15 || state.beatPhase >= 0.85 ? '#4ade80' : '#ffda50'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(0, 0, 14 * ringScale, 0, Math.PI * 2)
  ctx.stroke()
  ctx.fillStyle = '#c92536'
  ctx.beginPath()
  ctx.arc(0, 0, 14, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#ffebc2'
  ctx.beginPath()
  ctx.arc(0, 0, 9.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#d92638'
  ctx.beginPath()
  ctx.arc(0, 0, 3, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  ctx.restore()
}

export default function DragonBoat({ player }) {
  const [mode, setMode] = useState('solo')
  const [difficulty, setDifficulty] = useState('vua')
  const [playing, setPlaying] = useState(false)
  const [paused, setPaused] = useState(false)
  const [race, setRace] = useState(() => freshRace('solo', 'vua', 1))

  const sound = useSounds('dragonboat')
  const soundRef = useRef(sound)
  soundRef.current = sound

  const stateRef = useRef(race)
  const canvasRef = useRef(null)
  const reportedRef = useRef(false)
  const running = playing && !paused && race.status === 'play'

  const bestKey = diffId =>
    JSON.stringify(['dragonboat-best', player?.type || 'guest', player?.name || '', diffId])

  const getBestTime = diffId => {
    const val = Number(read(bestKey(diffId)))
    return Number.isFinite(val) && val > 0 ? val : null
  }

  const [bestTime, setBestTime] = useState(() => getBestTime('vua'))

  useEffect(() => {
    setBestTime(getBestTime(difficulty))
  }, [difficulty, player?.type, player?.name])

  const finishIfOver = useCallback(
    next => {
      if (next.status !== 'over' || reportedRef.current) return
      reportedRef.current = true
      if (next.mode === 'solo') {
        const won = next.winner === 0
        finishGame('dragonboat', won ? 1 : -1)
        soundRef.current.play(won ? 'win' : 'miss')
        if (next.boats[0].finishTime) {
          const prev = getBestTime(next.difficulty)
          if (!prev || next.boats[0].finishTime < prev) {
            save(bestKey(next.difficulty), String(next.boats[0].finishTime.toFixed(2)))
            setBestTime(next.boats[0].finishTime)
          }
        }
      } else {
        soundRef.current.play('win')
      }
    },
    [player?.type, player?.name]
  )

  const beginRace = useCallback((nextMode, nextDiff) => {
    const seed = 1 + Math.floor(Math.random() * 1e6)
    const fresh = freshRace(nextMode, nextDiff, seed)
    stateRef.current = fresh
    reportedRef.current = false
    setRace(fresh)
    setPaused(false)
    setPlaying(true)
  }, [])

  function start() {
    sound.prepare()
    beginRace(mode, difficulty)
  }

  const pause = useCallback(() => {
    if (!playing || stateRef.current.status !== 'play') return
    soundRef.current.stop()
    setPaused(true)
  }, [playing])

  const resume = useCallback(() => {
    setPaused(false)
  }, [])

  async function leave() {
    if (stateRef.current.status === 'play') {
      pause()
      if (!(await askUser('Bỏ cuộc đua hiện tại để đổi chế độ?'))) return
    }
    sound.stop()
    setPlaying(false)
    setPaused(false)
    window.scrollTo(0, 0)
  }

  async function restart() {
    pause()
    if (await askUser('Bỏ lượt đua hiện tại và đua lại từ đầu?')) {
      beginRace(race.mode, race.difficulty)
    }
  }

  const onDrum = useCallback(boatIdx => {
    if (!playing || stateRef.current.status !== 'play') return
    const next = hitDrum(stateRef.current, boatIdx)
    if (next === stateRef.current) return
    stateRef.current = next
    const j = next.boats[boatIdx]?.lastJudgment
    if (j === 'perfect') soundRef.current.play('match')
    else if (j === 'good') soundRef.current.play('flip')
    else soundRef.current.play('miss')
  }, [playing])

  const onSteer = useCallback((boatIdx, delta) => {
    if (!playing || stateRef.current.status !== 'play') return
    const next = steerLane(stateRef.current, boatIdx, delta)
    if (next === stateRef.current) return
    stateRef.current = next
    soundRef.current.play('flip')
  }, [playing])

  // Vòng lặp requestAnimationFrame
  useEffect(() => {
    if (!running) return
    let raf = 0
    let last = performance.now()
    let uiSync = 0
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

    function frame(now) {
      if (document.querySelector('dialog[open]') || document.hidden) {
        pause()
        return
      }
      const dt = Math.max(0, Math.min(0.08, (now - last) / 1000))
      last = now

      const prev = stateRef.current
      const next = stepRace(prev, dt)
      stateRef.current = next

      // Phát âm thanh khi ăn hoa sen hoặc dính xoáy nước (chỉ cho thuyền người chơi)
      for (const b of next.boats) {
        if (b.isBot) continue
        const old = prev.boats[b.id]
        if (old.slowTimer === 0 && b.slowTimer > 0) soundRef.current.play('miss')
        if (old.boostTimer === 0 && b.boostTimer > 0) soundRef.current.play('match')
      }

      drawRiver(canvasRef.current, next, reduced)

      if (next.status === 'over') {
        setRace(next)
        finishIfOver(next)
        return
      }

      if (now - uiSync >= 50) {
        uiSync = now
        setRace(next)
      }
      raf = requestAnimationFrame(frame)
    }

    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [running, pause, finishIfOver])

  // Vẽ lại khung hình tĩnh khi tạm dừng hoặc kết thúc
  useEffect(() => {
    if (!playing || running) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    drawRiver(canvasRef.current, stateRef.current, reduced)
  }, [playing, running, race])

  // Phím tắt + tự tạm dừng khi ẩn tab hoặc mở dialog
  useEffect(() => {
    if (!playing) return
    function onKeyDown(e) {
      if (e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]')) return
      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (stateRef.current.status === 'play') {
          e.preventDefault()
          setPaused(p => !p)
        }
        return
      }
      if (!running || e.repeat) return

      const m = stateRef.current.mode
      if (m === 'solo') {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
          e.preventDefault()
          onSteer(0, -1)
        } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
          e.preventDefault()
          onSteer(0, 1)
        } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'KeyS') {
          e.preventDefault()
          onDrum(0)
        }
      } else {
        if (e.code === 'KeyA') {
          e.preventDefault()
          onSteer(0, -1)
        } else if (e.code === 'KeyD') {
          e.preventDefault()
          onSteer(0, 1)
        } else if (e.code === 'KeyS' || e.code === 'KeyW') {
          e.preventDefault()
          onDrum(0)
        } else if (e.code === 'KeyJ' || e.code === 'ArrowLeft') {
          e.preventDefault()
          onSteer(1, -1)
        } else if (e.code === 'KeyL' || e.code === 'ArrowRight') {
          e.preventDefault()
          onSteer(1, 1)
        } else if (e.code === 'KeyK' || e.code === 'ArrowUp') {
          e.preventDefault()
          onDrum(1)
        }
      }
    }

    const onHide = () => {
      if (document.hidden) pause()
    }
    const onModal = e => {
      if (e.detail?.open) pause()
    }
    window.addEventListener('keydown', onKeyDown)
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('choivui:modal', onModal)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('choivui:modal', onModal)
    }
  }, [playing, running, onDrum, onSteer, pause])

  if (!playing) {
    const diffInfo = getDifficulty(difficulty)
    return (
      <StartScreen path="dua-thuyen-rong" start={start}>
        <Choices
          title="Chế độ chơi"
          value={mode}
          onChange={setMode}
          columns={2}
          options={MODES.map(m => [m.id, m.name, m.note])}
        />
        <Choices
          title="Độ khó"
          value={difficulty}
          onChange={setDifficulty}
          options={DIFFICULTIES.map(d => [d.id, d.name, d.note])}
        />
        {mode === 'solo' && (
          <p className="entry-note">
            🏆 Kỷ lục mức {diffInfo.name}: {bestTime ? formatTime(bestTime) : 'Chưa có'}
          </p>
        )}
      </StartScreen>
    )
  }

  const standings = getStandings(race)
  const myRank = standings.findIndex(b => b.id === 0) + 1
  const ringScale = 1 + (1 - race.beatPhase) * 0.38
  const diffLabel = getDifficulty(race.difficulty).name

  const renderDeck = (boatIndex, hints) => {
    const boat = race.boats[boatIndex]
    const feedback = boat.judgmentTimer > 0 && boat.lastJudgment ? JUDGMENT_LABELS[boat.lastJudgment] : ''
    const done = boat.finishTime !== null
    const feedbackCls = boat.judgmentTimer > 0 && boat.lastJudgment ? `db-feedback-${boat.lastJudgment}` : ''

    return (
      <div key={boatIndex} className="db-deck">
        <div className="db-deck-head">
          <span className="db-deck-badge">
            <i className="db-dot" style={{ background: boat.style.primary }} aria-hidden="true" />
            {boat.name} · {Math.min(COURSE_LENGTH, Math.floor(boat.distance))}m
          </span>
          <span className="db-combo">Combo ×{boat.combo}</span>
        </div>
        <div className="db-pad-row">
          <button
            type="button"
            className="db-btn"
            disabled={!running || done}
            aria-label={`${boat.name} rẽ trái`}
            onPointerDown={e => {
              e.preventDefault()
              onSteer(boatIndex, -1)
            }}
            onClick={e => {
              if (e.detail === 0) onSteer(boatIndex, -1)
            }}
          >
            ◀
            <small>{hints.left}</small>
          </button>
          <button
            type="button"
            className={'db-btn db-btn-drum' + (boatIndex === 1 ? ' db-btn-drum-p2' : '')}
            disabled={!running || done}
            aria-label={`${boat.name} gõ trống`}
            onPointerDown={e => {
              e.preventDefault()
              onDrum(boatIndex)
            }}
            onClick={e => {
              if (e.detail === 0) onDrum(boatIndex)
            }}
          >
            <i
              className="db-ring"
              aria-hidden="true"
              style={{
                transform: `scale(${ringScale.toFixed(3)})`,
                opacity: (0.25 + (1 - race.beatPhase) * 0.75).toFixed(2),
              }}
            />
            🥁 Gõ
            <small>{hints.drum}</small>
          </button>
          <button
            type="button"
            className="db-btn"
            disabled={!running || done}
            aria-label={`${boat.name} rẽ phải`}
            onPointerDown={e => {
              e.preventDefault()
              onSteer(boatIndex, 1)
            }}
            onClick={e => {
              if (e.detail === 0) onSteer(boatIndex, 1)
            }}
          >
            ▶
            <small>{hints.right}</small>
          </button>
        </div>
        <div className={'db-feedback ' + feedbackCls} aria-live="polite">
          {done ? `🏁 Về đích ${formatTime(boat.finishTime)}${race.status === 'play' ? ', chờ thuyền còn lại' : ''}` : feedback || 'Gõ trống đúng nhịp vòng vàng chạm nút'}
        </div>
      </div>
    )
  }

  return (
    <main className="db-wrap">
      <div className="db-bar">
        <ModeButton onClick={leave}>
          ⚙ Đổi chế độ · {race.mode === 'duo' ? '2 người' : 'Đấu máy'} · {diffLabel}
        </ModeButton>
        <button
          type="button"
          className="mode-switch"
          disabled={race.status !== 'play'}
          onClick={paused ? resume : pause}
        >
          {paused ? '▶ Tiếp tục' : '⏸ Tạm dừng'}
        </button>
        <button type="button" className="mode-switch" onClick={restart}>
          Đua lại
        </button>
        <SoundButton sound={sound} />
      </div>

      <section className="db-progress" aria-label="Tiến độ cuộc đua">
        <div className="db-progress-top">
          <span>
            🏁 Hạng #{myRank}/{race.boats.length}
          </span>
          <span>⏱ {formatTime(race.time)}</span>
          <span>{Math.min(COURSE_LENGTH, Math.floor(race.boats[0].distance))}/{COURSE_LENGTH}m</span>
        </div>
        <div className="db-track">
          <span className="db-track-finish" aria-hidden="true">🏁</span>
          {race.boats.map(b => {
            const pct = Math.max(2, Math.min(98, (b.distance / COURSE_LENGTH) * 100))
            return (
              <span
                key={b.id}
                className={'db-marker' + (!b.isBot ? ' db-marker-me' : '')}
                style={{ left: `${pct}%`, background: b.style.primary }}
                title={`${b.name}: ${Math.floor(b.distance)}m`}
              />
            )
          })}
        </div>
      </section>

      <div className="db-stage">
        <canvas
          ref={canvasRef}
          className="db-canvas"
          aria-label="Đường đua thuyền rồng trên sông"
        />

        {(paused || race.status === 'over') && (
          <div className="db-overlay" role="alert">
            <h2>
              {paused
                ? 'Đang tạm dừng'
                : race.mode === 'solo'
                  ? myRank === 1
                    ? '🏆 Bạn về nhất!'
                    : `${['', '', '🥈', '🥉', '🏁'][myRank]} Bạn về thứ ${['', '', 'nhì', 'ba', 'tư'][myRank]}!`
                  : `🏆 ${race.boats[race.winner]?.name} chiến thắng!`}
            </h2>
            {!paused && (
              <>
                <p>{race.mode === 'solo' ? 'Thời gian của bạn' : 'Thời gian về nhất'}: {formatTime((race.mode === 'solo' ? race.boats[0] : standings[0]).finishTime)}</p>
                <ol className="db-standings">
                  {standings.map((b, idx) => (
                    <li key={b.id} className={!b.isBot ? 'db-me' : ''}>
                      <span>
                        #{idx + 1} {b.name}
                      </span>
                      <span>
                        {formatTime(b.finishTime)}
                      </span>
                    </li>
                  ))}
                </ol>
              </>
            )}
            <div className="db-overlay-actions">
              {paused ? (
                <button type="button" onClick={resume}>
                  ▶ Tiếp tục đua
                </button>
              ) : (
                <button type="button" onClick={() => beginRace(race.mode, race.difficulty)}>
                  🔄 Đua lại
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <section className={'db-controls' + (race.mode === 'duo' ? ' db-controls-duo' : '')}>
        {race.mode === 'solo' ? (
          renderDeck(0, { left: 'A / ◀', drum: 'Space / ▲', right: 'D / ▶' })
        ) : (
          <>
            {renderDeck(0, { left: 'A', drum: 'S', right: 'D' })}
            {renderDeck(1, { left: 'J', drum: 'K', right: 'L' })}
          </>
        )}
      </section>

      <p className="db-note">
        Né xoáy nước 🌀 · Đón hoa sen tăng tốc 🪷 · Gõ trống đúng nhịp để giữ Combo!
      </p>
    </main>
  )
}
