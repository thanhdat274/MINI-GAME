import React, { useCallback, useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  WORLD_W,
  GROUND_Y,
  PLAYER_W,
  STAND_H,
  DUCK_H,
  MODES,
  CHARACTERS,
  createRunnerState,
  jump,
  setDuck,
  stepRunner,
} from './rules.mjs'
import './runner.css'

const PATH = 'chay-vo-tan'
const MODE_OPTS = Object.values(MODES).map(m => [m.id, m.label, m.note])
const CHAR_OPTS = Object.values(CHARACTERS).map(c => [c.id, c.label, c.note])

export default function Runner({ player }) {
  const [modeId, setModeId] = useState('normal')
  const [characterId, setCharacterId] = useState('cat')
  const [started, setStarted] = useState(false)
  const [hud, setHud] = useState({ score: 0, coins: 0, shield: false, magnet: 0, over: false })

  const sound = useSounds('runner')
  const soundRef = useRef(sound)
  soundRef.current = sound

  const bestKey = `runner:best:${player?.type || 'guest'}:${player?.name || 'guest'}:${modeId}`
  const [bestScore, setBestScore] = useState(() => read(bestKey, 0))

  useEffect(() => {
    setBestScore(read(bestKey, 0))
  }, [bestKey])

  const canvasRef = useRef(null)
  const stateRef = useRef(null)

  const startNewGame = useCallback(() => {
    stateRef.current = createRunnerState(modeId, characterId)
    setHud({ score: 0, coins: 0, shield: false, magnet: 0, over: false })
    setStarted(true)
  }, [modeId, characterId])

  const doJump = useCallback(() => {
    const st = stateRef.current
    if (st && jump(st)) soundRef.current.play('flip')
  }, [])

  const doDuck = useCallback(active => {
    const st = stateRef.current
    if (st) setDuck(st, active)
  }, [])

  useEffect(() => {
    if (!started) return
    const onDown = e => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault()
        doJump()
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault()
        doDuck(true)
      }
    }
    const onUp = e => {
      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        doDuck(false)
      }
    }
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
    }
  }, [started, doJump, doDuck])

  useEffect(() => {
    if (!started) return
    let raf = 0
    let last = performance.now()
    let hudTimer = 0

    const loop = now => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      const st = stateRef.current
      if (!st) return

      if (!st.over) {
        stepRunner(st, dt)
        for (const ev of st.events) {
          if (ev.type === 'coin') soundRef.current.play('match')
          if (ev.type === 'shield' || ev.type === 'magnet') soundRef.current.play('win')
          if (ev.type === 'shield_break') soundRef.current.play('flip')
          if (ev.type === 'hit') {
            soundRef.current.play('miss')
            setBestScore(prev => {
              const next = Math.max(prev, st.score)
              save(bestKey, next)
              return next
            })
            setHud({ score: st.score, coins: st.coins, shield: false, magnet: 0, over: true })
          }
        }
      }

      hudTimer += dt
      if (hudTimer >= 0.1 && !st.over) {
        hudTimer = 0
        if (st.score > bestScore) {
          setBestScore(st.score)
          save(bestKey, st.score)
        }
        setHud({
          score: st.score,
          coins: st.coins,
          shield: st.player.shield,
          magnet: Math.ceil(st.player.magnetTime),
          over: false,
        })
      }

      drawRunner(canvasRef.current, st)
      raf = requestAnimationFrame(loop)
    }

    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [started, bestKey, bestScore])

  const leaveToMenu = async () => {
    const st = stateRef.current
    if (st && !st.over && !(await askUser('Bỏ ván đang chơi để đổi chế độ?'))) return
    setStarted(false)
  }

  if (!started) {
    return (
      <StartScreen path={PATH} start={startNewGame}>
        <Choices title="Chế độ chơi" options={MODE_OPTS} value={modeId} onChange={setModeId} />
        <Choices title="Nhân vật" options={CHAR_OPTS} value={characterId} onChange={setCharacterId} />
      </StartScreen>
    )
  }

  const modeLabel = `${MODES[modeId]?.label || 'Thường'} · ${CHARACTERS[characterId]?.label || 'Mèo Ninja'}`

  return (
    <main className="rn-wrap">
      <ModeButton onClick={leaveToMenu}>⚙ Đổi chế độ · {modeLabel}</ModeButton>
      <div className="rn-bar">
        <div className="rn-stats">
          <span className="rn-pill">Điểm: <b>{hud.score}</b></span>
          <span className="rn-pill">🪙 <b>{hud.coins}</b></span>
          <span className="rn-pill">Kỷ lục: <b>{bestScore}</b></span>
          {hud.shield && <span className="rn-pill">🛡️ <b>Có khiên</b></span>}
          {hud.magnet > 0 && <span className="rn-pill">🧲 <b>{hud.magnet}s</b></span>}
        </div>
        <SoundButton sound={sound} />
      </div>

      <div
        className="rn-stage"
        onPointerDown={e => {
          if (e.target.closest('button')) return
          const rect = e.currentTarget.getBoundingClientRect()
          const relY = (e.clientY - rect.top) / rect.height
          if (relY > 0.62) doDuck(true)
          else doJump()
        }}
        onPointerUp={() => doDuck(false)}
        onPointerCancel={() => doDuck(false)}
      >
        <canvas ref={canvasRef} className="rn-canvas" />

        {hud.over && (
          <div className="rn-overlay">
            <div className="rn-card">
              <h2>💥 Va chướng ngại vật!</h2>
              <p>Điểm: <b>{hud.score}</b> · Xu: <b>{hud.coins}</b></p>
              <div className="rn-actions">
                <button type="button" className="primary" onClick={startNewGame}>Chơi lại</button>
                <button type="button" onClick={() => setStarted(false)}>Đổi chế độ</button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="rn-controls">
        <button type="button" onPointerDown={doJump}>▲ Nhảy (Space)</button>
        <button type="button" onPointerDown={() => doDuck(true)} onPointerUp={() => doDuck(false)} onPointerLeave={() => doDuck(false)}>▼ Cúi trượt (↓)</button>
      </div>
    </main>
  )
}

function lerp(a, b, t) {
  return a + (b - a) * t
}

function drawRunner(canvas, st) {
  if (!canvas) return
  const dpr = window.devicePixelRatio || 1
  const rect = canvas.getBoundingClientRect()
  const cw = Math.max(1, Math.floor(rect.width))
  const ch = Math.max(1, Math.floor(rect.height))
  if (canvas.width !== Math.floor(cw * dpr) || canvas.height !== Math.floor(ch * dpr)) {
    canvas.width = Math.floor(cw * dpr)
    canvas.height = Math.floor(ch * dpr)
  }

  const ctx = canvas.getContext('2d')
  ctx.save()
  ctx.scale(dpr, dpr)

  const scaleX = cw / WORLD_W
  const scaleY = ch / 420
  ctx.scale(scaleX, scaleY)

  // Chuyển cảnh ngày / đêm mượt theo sin(timeOfDay * 2π)
  const night = (1 - Math.cos(st.timeOfDay * Math.PI * 2)) / 2 // 0 = ngày, 1 = đêm
  const skyTop = `rgb(${Math.round(lerp(56, 15, night))},${Math.round(lerp(189, 23, night))},${Math.round(lerp(248, 42, night))})`
  const skyBot = `rgb(${Math.round(lerp(224, 49, night))},${Math.round(lerp(242, 46, night))},${Math.round(lerp(254, 129, night))})`
  const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y)
  grad.addColorStop(0, skyTop)
  grad.addColorStop(1, skyBot)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, WORLD_W, 420)

  // Mặt trời / trăng
  ctx.fillStyle = night > 0.5 ? '#f8fafc' : '#fde047'
  ctx.beginPath()
  ctx.arc(660, 72, 26, 0, Math.PI * 2)
  ctx.fill()

  // Đồi parallax
  const hillOff = (st.distance * 8) % 240
  ctx.fillStyle = night > 0.5 ? '#1e1b4b' : '#93c5fd'
  ctx.beginPath()
  ctx.moveTo(0, GROUND_Y)
  for (let x = -240; x <= WORLD_W + 240; x += 240) {
    ctx.quadraticCurveTo(x - hillOff + 120, GROUND_Y - 75, x - hillOff + 240, GROUND_Y)
  }
  ctx.lineTo(WORLD_W, GROUND_Y)
  ctx.closePath()
  ctx.fill()

  // Mặt đất
  ctx.fillStyle = night > 0.5 ? '#0f172a' : '#334155'
  ctx.fillRect(0, GROUND_Y, WORLD_W, 120)
  ctx.fillStyle = '#38bdf8'
  ctx.fillRect(0, GROUND_Y, WORLD_W, 5)

  // Vạch chạy trên mặt đất
  const stripeOff = (st.distance * 20) % 60
  ctx.fillStyle = 'rgba(255,255,255,0.2)'
  for (let x = -stripeOff; x < WORLD_W; x += 60) {
    ctx.fillRect(x, GROUND_Y + 24, 28, 4)
  }

  // Xu, Khiên & Nam châm
  for (const it of st.items) {
    if (it.kind === 'coin') {
      ctx.fillStyle = '#facc15'
      ctx.strokeStyle = '#ca8a04'
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
    } else if (it.kind === 'magnet') {
      ctx.fillStyle = '#ec4899'
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 14px system-ui'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('🧲', it.x, it.y + 1)
    } else {
      ctx.fillStyle = '#38bdf8'
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 14px system-ui'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('🛡', it.x, it.y + 1)
    }
  }

  // Chướng ngại vật
  for (const ob of st.obstacles) {
    if (ob.kind === 'low') {
      ctx.fillStyle = '#ef4444'
      ctx.beginPath()
      ctx.roundRect(ob.x, ob.y, ob.w, ob.h, 6)
      ctx.fill()
      ctx.fillStyle = '#fca5a5'
      ctx.fillRect(ob.x + 5, ob.y + 6, ob.w - 10, 5)
    } else {
      // Drone bay trên cao
      ctx.fillStyle = '#a855f7'
      ctx.beginPath()
      ctx.roundRect(ob.x, ob.y, ob.w, ob.h, 10)
      ctx.fill()
      ctx.fillStyle = '#fde047'
      ctx.beginPath()
      ctx.arc(ob.x + 12, ob.y + ob.h / 2, 5, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Nhân vật
  const p = st.player
  const h = p.ducking && p.onGround ? DUCK_H : STAND_H
  const blink = p.invuln > 0 && Math.floor(p.invuln * 16) % 2 === 0
  if (!blink) {
    ctx.save()
    if (p.magnetTime > 0) {
      ctx.strokeStyle = 'rgba(236, 72, 153, 0.7)'
      ctx.lineWidth = 2.5
      ctx.setLineDash([6, 4])
      ctx.beginPath()
      ctx.arc(p.x + PLAYER_W / 2, p.y - h / 2, h * 0.88, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([])
    }
    if (p.shield) {
      ctx.strokeStyle = '#38bdf8'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.arc(p.x + PLAYER_W / 2, p.y - h / 2, h * 0.68, 0, Math.PI * 2)
      ctx.stroke()
    }
    const topY = p.y - h
    if (st.character === 'robot') {
      // Robot: giáp thép, ăng-ten, kính phát sáng
      ctx.fillStyle = '#94a3b8'
      ctx.beginPath()
      ctx.roundRect(p.x, topY, PLAYER_W, h, 6)
      ctx.fill()
      ctx.strokeStyle = '#475569'
      ctx.lineWidth = 2
      ctx.stroke()
      // Ăng-ten
      ctx.strokeStyle = '#e2e8f0'
      ctx.beginPath()
      ctx.moveTo(p.x + PLAYER_W / 2, topY)
      ctx.lineTo(p.x + PLAYER_W / 2, topY - 10)
      ctx.stroke()
      ctx.fillStyle = '#38bdf8'
      ctx.beginPath()
      ctx.arc(p.x + PLAYER_W / 2, topY - 12, 4, 0, Math.PI * 2)
      ctx.fill()
      // Kính visor
      ctx.fillStyle = '#06b6d4'
      ctx.fillRect(p.x + PLAYER_W - 16, topY + 7, 13, 8)
    } else if (st.character === 'rabbit') {
      // Thỏ Siêu Tốc: tai dài, thân trắng hồng
      ctx.fillStyle = '#f8fafc'
      ctx.beginPath()
      ctx.roundRect(p.x + 6, topY - 16, 7, 18, 4)
      ctx.roundRect(p.x + 19, topY - 14, 7, 16, 4)
      ctx.fill()
      ctx.fillStyle = '#fda4af'
      ctx.fillRect(p.x + 8, topY - 12, 3, 11)
      ctx.fillRect(p.x + 21, topY - 10, 3, 9)
      // Thân
      ctx.fillStyle = '#f8fafc'
      ctx.beginPath()
      ctx.roundRect(p.x, topY, PLAYER_W, h, 12)
      ctx.fill()
      // Mắt & mũi
      ctx.fillStyle = '#0f172a'
      ctx.beginPath()
      ctx.arc(p.x + PLAYER_W - 9, topY + 11, 3, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#fb7185'
      ctx.beginPath()
      ctx.arc(p.x + PLAYER_W - 3, topY + 16, 2.5, 0, Math.PI * 2)
      ctx.fill()
    } else {
      // Mèo Ninja: áo đen, tai nhọn, băng đô đỏ
      ctx.fillStyle = '#1e293b'
      ctx.beginPath()
      ctx.moveTo(p.x + 4, topY + 2)
      ctx.lineTo(p.x + 9, topY - 10)
      ctx.lineTo(p.x + 15, topY + 2)
      ctx.moveTo(p.x + 20, topY + 2)
      ctx.lineTo(p.x + 26, topY - 10)
      ctx.lineTo(p.x + 31, topY + 2)
      ctx.fill()
      ctx.beginPath()
      ctx.roundRect(p.x, topY, PLAYER_W, h, 8)
      ctx.fill()
      // Băng đô đỏ + đuôi bay
      ctx.fillStyle = '#ef4444'
      ctx.fillRect(p.x, topY + 7, PLAYER_W, 6)
      ctx.fillRect(p.x - 10, topY + 8, 10, 4)
      // Mắt
      ctx.fillStyle = '#fde047'
      ctx.fillRect(p.x + PLAYER_W - 12, topY + 15, 7, 5)
    }
    ctx.restore()
  }

  ctx.restore()
}
