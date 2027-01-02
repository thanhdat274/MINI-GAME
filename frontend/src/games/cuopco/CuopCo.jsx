import React, { useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import { bestKey, createMatch, DIFFICULTIES, FIELD, stepMatch } from './rules.mjs'
import './cuopco.css'

const DIFF_OPTIONS = [
  ['easy', 'Dễ', 'Máy chạy vừa phải'],
  ['hard', 'Khó', 'Máy phản xạ nhanh'],
]

const ROUND_OPTIONS = [
  [5, '5 hiệp', 'Chạm 3 thắng'],
  [7, '7 hiệp', 'Chạm 4 thắng'],
]

function drawCourt(ctx, state) {
  const { width, height, playerHomeX, botHomeX, flagX, flagY, playerRadius } = FIELD

  // Nền sân gạch đình làng
  const bg = ctx.createLinearGradient(0, 0, 0, height)
  bg.addColorStop(0, '#fde68a')
  bg.addColorStop(1, '#f59e0b')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, width, height)

  // Lưới gạch sân đình nhẹ
  ctx.strokeStyle = 'rgba(180, 83, 9, 0.14)'
  ctx.lineWidth = 1
  for (let x = 0; x < width; x += 35) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, height)
    ctx.stroke()
  }
  for (let y = 0; y < height; y += 35) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(width, y)
    ctx.stroke()
  }

  // Vùng nhà 2 đội
  ctx.fillStyle = 'rgba(37, 99, 235, 0.16)'
  ctx.fillRect(0, 0, playerHomeX, height)
  ctx.fillStyle = 'rgba(220, 38, 38, 0.16)'
  ctx.fillRect(botHomeX, 0, width - botHomeX, height)

  // Vạch vôi trắng
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 4
  ctx.setLineDash([10, 6])
  ctx.beginPath()
  ctx.moveTo(playerHomeX, 0)
  ctx.lineTo(playerHomeX, height)
  ctx.moveTo(botHomeX, 0)
  ctx.lineTo(botHomeX, height)
  ctx.stroke()
  ctx.setLineDash([])

  // Vòng tròn giữa sân
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(flagX, flagY, 44, 0, Math.PI * 2)
  ctx.stroke()

  // Cờ (nếu chưa ai lấy thì cắm ở giữa)
  const flagPos =
    state.flagHolder === 'player'
      ? { x: state.player.x + 12, y: state.player.y - 16 }
      : state.flagHolder === 'bot'
        ? { x: state.bot.x - 12, y: state.bot.y - 16 }
        : { x: flagX, y: flagY }

  // Vẽ 2 người chơi
  const drawRunner = (pos, fill, label) => {
    ctx.save()
    ctx.fillStyle = 'rgba(0,0,0,0.18)'
    ctx.beginPath()
    ctx.ellipse(pos.x, pos.y + playerRadius - 2, playerRadius * 0.85, 6, 0, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = fill
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(pos.x, pos.y, playerRadius, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()

    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 11px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(label, pos.x, pos.y)
    ctx.restore()
  }

  drawRunner(state.player, '#2563eb', 'BẠN')
  drawRunner(state.bot, '#dc2626', 'MÁY')

  // Vẽ lá cờ đỏ sao vàng / cờ lễ hội
  ctx.save()
  ctx.strokeStyle = '#78350f'
  ctx.lineWidth = 3.5
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(flagPos.x, flagPos.y + 12)
  ctx.lineTo(flagPos.x, flagPos.y - 22)
  ctx.stroke()

  ctx.fillStyle = '#ef4444'
  ctx.strokeStyle = '#facc15'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(flagPos.x, flagPos.y - 22)
  ctx.lineTo(flagPos.x + 26, flagPos.y - 13)
  ctx.lineTo(flagPos.x, flagPos.y - 4)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.restore()
}

export default function CuopCo({ player }) {
  const [started, setStarted] = useState(false)
  const [difficulty, setDifficulty] = useState('easy')
  const [totalRounds, setTotalRounds] = useState(5)
  const [wins, setWins] = useState(0)
  const [hud, setHud] = useState(() => ({
    round: 1,
    totalRounds: 5,
    playerScore: 0,
    botScore: 0,
    phase: 'ready',
    banner: 'CHUẨN BỊ...',
    winner: null,
  }))
  const sound = useSounds('cuopco')

  const canvasRef = useRef(null)
  const stateRef = useRef(createMatch('easy', 5))
  const keysRef = useRef({ up: false, down: false, left: false, right: false })
  const soundRef = useRef(sound)
  soundRef.current = sound

  useEffect(() => {
    setWins(Number(read(bestKey(player, difficulty, totalRounds), 0)) || 0)
  }, [player, difficulty, totalRounds])

  function startNewMatch(nextDiff = difficulty, nextRounds = totalRounds) {
    const initial = createMatch(nextDiff, nextRounds)
    stateRef.current = initial
    keysRef.current = { up: false, down: false, left: false, right: false }
    setHud({
      round: initial.round,
      totalRounds: initial.totalRounds,
      playerScore: 0,
      botScore: 0,
      phase: initial.phase,
      banner: initial.banner,
      winner: null,
    })
    setStarted(true)
  }

  useEffect(() => {
    if (!started) return
    let raf = 0
    let last = performance.now()
    let savedMatch = false

    const setKey = (code, down) => {
      if (code === 'ArrowUp' || code === 'KeyW') keysRef.current.up = down
      if (code === 'ArrowDown' || code === 'KeyS') keysRef.current.down = down
      if (code === 'ArrowLeft' || code === 'KeyA') keysRef.current.left = down
      if (code === 'ArrowRight' || code === 'KeyD') keysRef.current.right = down
    }
    const onKeyDown = e => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
        e.preventDefault()
        setKey(e.code, true)
      }
    }
    const onKeyUp = e => setKey(e.code, false)

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)

    const loop = now => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const k = keysRef.current
      const input = {
        dx: (k.right ? 1 : 0) - (k.left ? 1 : 0),
        dy: (k.down ? 1 : 0) - (k.up ? 1 : 0),
      }
      const next = stepMatch(stateRef.current, dt, input)
      stateRef.current = next

      if (next.lastEvent) {
        soundRef.current.play(next.lastEvent)
      }

      const canvas = canvasRef.current
      if (canvas) {
        drawCourt(canvas.getContext('2d'), next)
      }

      setHud(prev => {
        if (
          prev.round === next.round &&
          prev.playerScore === next.playerScore &&
          prev.botScore === next.botScore &&
          prev.phase === next.phase &&
          prev.banner === next.banner &&
          prev.winner === next.winner
        ) {
          return prev
        }
        return {
          round: next.round,
          totalRounds: next.totalRounds,
          playerScore: next.playerScore,
          botScore: next.botScore,
          phase: next.phase,
          banner: next.banner,
          winner: next.winner,
        }
      })

      if (next.phase === 'match_end' && !savedMatch) {
        savedMatch = true
        if (next.winner === 'player') {
          const key = bestKey(player, next.difficulty, next.totalRounds)
          const nextWins = (Number(read(key, 0)) || 0) + 1
          save(key, nextWins)
          setWins(nextWins)
        }
      }

      raf = requestAnimationFrame(loop)
    }

    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [started, player])

  async function handleChangeMode() {
    if (stateRef.current.phase !== 'match_end') {
      const ok = await askUser('Bỏ trận cướp cờ đang chơi để đổi chế độ?')
      if (!ok) return
    }
    setStarted(false)
  }

  const bindPad = dir => ({
    onPointerDown: e => {
      e.preventDefault()
      keysRef.current[dir] = true
    },
    onPointerUp: () => { keysRef.current[dir] = false },
    onPointerLeave: () => { keysRef.current[dir] = false },
    onPointerCancel: () => { keysRef.current[dir] = false },
  })

  if (!started) {
    return (
      <StartScreen path="cuop-co" start={() => startNewMatch(difficulty, totalRounds)}>
        <Choices title="Độ khó" options={DIFF_OPTIONS} value={difficulty} onChange={setDifficulty} />
        <Choices title="Số hiệp" options={ROUND_OPTIONS} value={totalRounds} onChange={setTotalRounds} />
      </StartScreen>
    )
  }

  return (
    <main className="cc2-page">
      <ModeButton onClick={handleChangeMode}>
        ⚙ Đổi chế độ · {DIFFICULTIES[difficulty].name} · {totalRounds} hiệp
      </ModeButton>

      <div className="cc2-hud">
        <div className="cc2-scores">
          <span className="cc2-team"><i className="cc2-dot player" /> Bạn: {hud.playerScore}</span>
          <span className="cc2-team"><i className="cc2-dot bot" /> Máy: {hud.botScore}</span>
        </div>
        <div className="cc2-round">Hiệp {hud.round}/{hud.totalRounds} · Thắng: {wins}</div>
        <SoundButton sound={sound} />
      </div>

      <div className={`cc2-banner ${hud.phase === 'go' ? 'go' : hud.phase === 'ready' ? 'ready' : ''}`}>
        {hud.banner}
      </div>

      <div className="cc2-stage">
        <canvas ref={canvasRef} width={FIELD.width} height={FIELD.height} className="cc2-canvas" />
        {hud.phase === 'match_end' && (
          <div className="cc2-overlay">
            <div className="cc2-card">
              <h2>
                {hud.winner === 'player'
                  ? '🏆 Bạn thắng trận!'
                  : hud.winner === 'bot'
                    ? 'Đội máy thắng rồi!'
                    : 'Hòa nhau!'}
              </h2>
              <p>Tỉ số chung cuộc: Bạn {hud.playerScore} – {hud.botScore} Máy</p>
              <button type="button" className="primary" onClick={() => startNewMatch(difficulty, totalRounds)}>
                Chơi lại
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="cc2-controls">
        <div className="cc2-hint">
          Đợi lệnh <strong>CƯỚP!</strong> rồi dùng WASD / mũi tên chạy lấy cờ về vạch xanh (hoặc chạm đối thủ nếu máy lấy trước).
        </div>
        <div className="cc2-pad" aria-label="Phím điều hướng">
          <span />
          <button type="button" aria-label="Lên" {...bindPad('up')}>▲</button>
          <span />
          <button type="button" aria-label="Trái" {...bindPad('left')}>◀</button>
          <button type="button" aria-label="Xuống" {...bindPad('down')}>▼</button>
          <button type="button" aria-label="Phải" {...bindPad('right')}>▶</button>
        </div>
      </div>
    </main>
  )
}
