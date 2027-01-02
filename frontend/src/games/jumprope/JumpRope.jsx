import React, { useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  MODES,
  calculateJumpPoints,
  createInitialState,
  evaluateJumpClearance,
  getJumperCount,
  getRopeSpeed,
} from './rules.mjs'
import './jumprope.css'

const bestKey = (player, mode) => `jumprope:${player.type}:${player.name}:${mode}:best`

const SHIRT_COLORS = ['#f59e0b', '#10b981', '#3b82f6', '#ec4899']

export default function JumpRope({ player }) {
  const sound = useSounds('jumprope')
  const [mode, setMode] = useState('classic')
  const [started, setStarted] = useState(false)
  const [ui, setUi] = useState(() => createInitialState('classic'))
  const [best, setBest] = useState(() => Number(read(bestKey(player, 'classic')) || 0))

  const canvasRef = useRef(null)
  const gameRef = useRef({
    phase: -Math.PI / 2, // bắt đầu ở trên cao
    jumpTimer: 0,
    jumpDuration: 0.48,
    state: createInitialState('classic'),
  })

  useEffect(() => {
    setBest(Number(read(bestKey(player, mode)) || 0))
  }, [player, mode])

  function updateBest(score, activeMode) {
    const currentBest = Number(read(bestKey(player, activeMode)) || 0)
    if (score > currentBest) {
      save(bestKey(player, activeMode), String(score))
      setBest(score)
    }
  }

  function startGame(nextMode = mode) {
    const init = createInitialState(nextMode)
    gameRef.current = {
      phase: -Math.PI / 2,
      jumpTimer: 0,
      jumpDuration: nextMode === 'turbo' ? 0.38 : 0.48,
      state: init,
    }
    setUi(init)
    setStarted(true)
  }

  function triggerJump() {
    const g = gameRef.current
    if (g.state.status !== 'playing') return
    if (g.jumpTimer <= 0) {
      g.jumpTimer = g.jumpDuration
      sound.play('flip')
    }
  }

  useEffect(() => {
    if (!started) return
    function onKey(e) {
      if (document.querySelector('dialog[open]')) return
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault()
        triggerJump()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  useEffect(() => {
    if (!started) return
    let raf = 0
    let last = performance.now()

    function drawPerson(ctx, x, y, shirt, isJumping, isTurner = false) {
      // Bóng
      ctx.fillStyle = 'rgba(0,0,0,0.18)'
      ctx.beginPath()
      ctx.ellipse(x, 224, isJumping ? 12 : 16, 4.5, 0, 0, Math.PI * 2)
      ctx.fill()

      // Chân
      ctx.strokeStyle = '#201d35'
      ctx.lineWidth = 4
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(x - 5, y + 18)
      ctx.lineTo(x - 7, y + (isJumping ? 28 : 34))
      ctx.moveTo(x + 5, y + 18)
      ctx.lineTo(x + 7, y + (isJumping ? 28 : 34))
      ctx.stroke()

      // Thân
      ctx.fillStyle = shirt
      ctx.strokeStyle = '#201d35'
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.roundRect(x - 11, y - 6, 22, 26, 7)
      ctx.fill()
      ctx.stroke()

      // Đầu
      ctx.fillStyle = '#ffcdb2'
      ctx.beginPath()
      ctx.arc(x, y - 18, 11, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()

      // Mắt
      ctx.fillStyle = '#201d35'
      ctx.beginPath()
      ctx.arc(x - 3.5, y - 19, 1.5, 0, Math.PI * 2)
      ctx.arc(x + 3.5, y - 19, 1.5, 0, Math.PI * 2)
      ctx.fill()

      if (isTurner) {
        ctx.fillStyle = '#201d35'
        ctx.font = '700 11px sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText('Quay', x, y + 48)
      }
    }

    function drawRope(ctx, phase, w) {
      const midY = 148 + Math.sin(phase) * 86
      ctx.strokeStyle = '#ffda50'
      ctx.lineWidth = 4.5
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(64, 168)
      ctx.quadraticCurveTo(w / 2, midY, w - 64, 168)
      ctx.stroke()
    }

    function loop(now) {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const g = gameRef.current
      const st = g.state

      if (st.status === 'playing') {
        if (g.jumpTimer > 0) {
          g.jumpTimer = Math.max(0, g.jumpTimer - dt)
        }
        const prevPhase = g.phase
        const speed = getRopeSpeed(st.jumps, st.mode)
        g.phase += speed * dt

        // Kiểm tra thời điểm dây quét qua chân (phase đi qua PI/2 + 2k*PI)
        const prevCycles = Math.floor((prevPhase - Math.PI / 2) / (Math.PI * 2))
        const currCycles = Math.floor((g.phase - Math.PI / 2) / (Math.PI * 2))
        if (currCycles > prevCycles) {
          const progress = g.jumpTimer > 0 ? 1 - g.jumpTimer / g.jumpDuration : 0
          const res = evaluateJumpClearance(progress)
          if (res.cleared) {
            const nextJumps = st.jumps + 1
            const nextCombo = res.grade === 'perfect' ? st.combo + 1 : 0
            const nextJumpers = getJumperCount(nextJumps)
            const gained = calculateJumpPoints({
              grade: res.grade,
              combo: nextCombo,
              jumpers: nextJumpers,
              mode: st.mode,
            })
            const nextScore = st.score + gained
            const addedFriend = nextJumpers > st.jumpers
            sound.play(addedFriend ? 'win' : 'match')
            updateBest(nextScore, st.mode)
            g.state = {
              ...st,
              score: nextScore,
              jumps: nextJumps,
              combo: nextCombo,
              maxCombo: Math.max(st.maxCombo, nextCombo),
              jumpers: nextJumpers,
              lastGrade: res.grade,
              feedback: addedFriend
                ? `🎉 Bạn thứ ${nextJumpers} vừa nhảy vào cùng! (+${gained})`
                : res.grade === 'perfect'
                  ? `✨ Chuẩn nhịp! Combo x${nextCombo} (+${gained})`
                  : `👍 Nhảy tốt! (+${gained})`,
            }
            setUi(g.state)
          } else {
            sound.play('miss')
            const lives = st.lives - 1
            if (lives <= 0) {
              updateBest(st.score, st.mode)
              g.state = {
                ...st,
                lives: 0,
                combo: 0,
                status: 'over',
                lastGrade: 'miss',
                feedback: `Vướng dây rồi! Bạn nhảy được ${st.jumps} nhịp.`,
              }
            } else {
              g.state = {
                ...st,
                lives,
                combo: 0,
                lastGrade: 'miss',
                feedback: `Vướng dây! Còn ${lives} tim, canh lại nhịp nhé.`,
              }
            }
            setUi(g.state)
          }
        }
      }

      const canvas = canvasRef.current
      if (canvas) {
        const ctx = canvas.getContext('2d')
        const w = canvas.width
        const h = canvas.height

        // Nền sân trường
        ctx.fillStyle = '#9bd5f5'
        ctx.fillRect(0, 0, w, 170)
        ctx.fillStyle = '#e7c294'
        ctx.fillRect(0, 170, w, h - 170)
        ctx.strokeStyle = '#c59862'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(0, 170)
        ctx.lineTo(w, 170)
        ctx.stroke()

        // Mây nhẹ
        ctx.fillStyle = 'rgba(255,255,255,0.75)'
        ctx.beginPath()
        ctx.arc(95, 42, 16, 0, Math.PI * 2)
        ctx.arc(114, 38, 20, 0, Math.PI * 2)
        ctx.arc(134, 44, 15, 0, Math.PI * 2)
        ctx.fill()

        const ropeBehind = Math.cos(g.phase) < 0
        if (ropeBehind) drawRope(ctx, g.phase, w)

        // 2 người quay dây
        drawPerson(ctx, 50, 186, '#7444eb', false, true)
        drawPerson(ctx, w - 50, 186, '#ef4444', false, true)

        // Nhóm bạn nhảy ở giữa (1..4 người)
        const progress = g.jumpTimer > 0 ? 1 - g.jumpTimer / g.jumpDuration : 0
        const jumpOffset = progress > 0 && progress < 1 ? Math.sin(progress * Math.PI) * 56 : 0
        const count = g.state.jumpers
        const spacing = 54
        const startX = w / 2 - ((count - 1) * spacing) / 2
        for (let i = 0; i < count; i++) {
          drawPerson(ctx, startX + i * spacing, 186 - jumpOffset, SHIRT_COLORS[i % SHIRT_COLORS.length], jumpOffset > 4)
        }

        if (!ropeBehind) drawRope(ctx, g.phase, w)
      }

      raf = requestAnimationFrame(loop)
    }

    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [started, sound])

  async function backToMenu() {
    if (ui.status === 'playing' && ui.jumps > 0) {
      const ok = await askUser('Bỏ ván Nhảy dây đang chơi?')
      if (!ok) return
    }
    setStarted(false)
  }

  async function restart() {
    if (ui.status === 'playing' && ui.jumps > 0) {
      const ok = await askUser('Chơi lại từ đầu?')
      if (!ok) return
    }
    startGame(mode)
  }

  if (!started) {
    return (
      <StartScreen path="nhay-day" start={() => startGame(mode)}>
        <Choices title="Chế độ chơi" options={MODES} value={mode} onChange={setMode} />
      </StartScreen>
    )
  }

  const modeLabel = MODES.find(m => m[0] === mode)?.[1] || 'Cổ điển'

  return (
    <main className="jr-wrap">
      <ModeButton onClick={backToMenu}>⚙ Đổi chế độ · {modeLabel}</ModeButton>

      <div className="jr-hud">
        <div className="jr-stats">
          <span className="jr-stat">⭐ {ui.score}</span>
          <span className="jr-stat">🏆 {best}</span>
          <span className="jr-stat">🪢 {ui.jumps} nhịp</span>
          <span className="jr-stat">👥 {ui.jumpers}/4</span>
          <span className="jr-stat">❤️ {ui.lives}</span>
        </div>
        <div className="jr-hud-actions">
          <button type="button" onClick={restart}>Ván mới</button>
          <SoundButton sound={sound} />
        </div>
      </div>

      <div
        className={
          'jr-feedback' +
          (ui.lastGrade === 'perfect' ? ' is-perfect' : '') +
          (ui.lastGrade === 'miss' ? ' is-miss' : '')
        }
        aria-live="polite"
      >
        {ui.feedback}
      </div>

      <div className="jr-stage" onPointerDown={triggerJump}>
        <canvas ref={canvasRef} width={520} height={260} className="jr-canvas" />
      </div>

      {ui.status === 'playing' ? (
        <button type="button" className="jr-jump-btn" onClick={triggerJump}>
          🦘 NHẢY! (Space / Chạm)
        </button>
      ) : (
        <div className="jr-over">
          <strong>Kết thúc lượt nhảy!</strong>
          <span>Điểm: {ui.score} · Nhịp: {ui.jumps} · Combo cao nhất: {ui.maxCombo}</span>
          <button type="button" className="primary" onClick={() => startGame(mode)}>Chơi lại</button>
        </div>
      )}
    </main>
  )
}
