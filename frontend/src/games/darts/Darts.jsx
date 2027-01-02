import React, { useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  RINGS,
  SECTORS,
  applyThrow,
  botChooseAim,
  createMatch,
  scoreHit,
} from './rules.mjs'
import './darts.css'

const PATH = 'nem-phi-tieu'
const SIZE = 440
const CX = SIZE / 2
const CY = SIZE / 2
const BOARD_R = 175

const SCORE_OPTIONS = [
  [301, '301 điểm', 'Nhanh gọn'],
  [501, '501 điểm', 'Chuẩn thi đấu'],
]

const OPPONENT_OPTIONS = [
  ['bot', 'Đấu máy', 'Thi đấu với máy'],
  ['pvp', '2 người', 'Chơi chung trên 1 máy'],
]

function winsKey(player, targetScore, opponent) {
  return `darts:${player.type}:${player.name}:${targetScore}:${opponent}`
}

export default function Darts({ player }) {
  const [targetScore, setTargetScore] = useState(301)
  const [opponent, setOpponent] = useState('bot')
  const [started, setStarted] = useState(false)
  const [runId, setRunId] = useState(0)

  if (!started) {
    return (
      <StartScreen path={PATH} start={() => setStarted(true)}>
        <Choices title="Mức điểm" options={SCORE_OPTIONS} value={targetScore} onChange={setTargetScore} />
        <Choices title="Chế độ" options={OPPONENT_OPTIONS} value={opponent} onChange={setOpponent} />
      </StartScreen>
    )
  }

  return (
    <DartsBoard
      key={`${targetScore}-${opponent}-${runId}`}
      player={player}
      targetScore={targetScore}
      opponent={opponent}
      onRestart={() => setRunId(r => r + 1)}
      onChangeMode={() => setStarted(false)}
    />
  )
}

function DartsBoard({ player, targetScore, opponent, onRestart, onChangeMode }) {
  const canvasRef = useRef(null)
  const sound = useSounds('darts')
  const soundRef = useRef(sound)
  soundRef.current = sound

  const [match, setMatch] = useState(() =>
    createMatch(targetScore, opponent, [player.name || 'Bạn', opponent === 'bot' ? 'Máy' : 'Người 2'])
  )
  const matchRef = useRef(match)
  matchRef.current = match

  const [wins, setWins] = useState(() => Number(read(winsKey(player, targetScore, opponent)) || 0))

  // Cơ chế canh 2 nhịp: 'aimX' -> khóa X -> 'aimY' -> khóa Y & ném
  const aimRef = useRef({
    phase: 'aimX', // 'aimX' | 'aimY'
    x: 0,
    y: 0,
    t: 0,
  })
  const [aimPhase, setAimPhase] = useState('aimX')

  const isBotTurn = match.opponent === 'bot' && match.turn === 1 && match.winner === -1

  function commitThrow(nx, ny) {
    const hit = scoreHit(nx, ny)
    const next = applyThrow(matchRef.current, hit, nx, ny)
    matchRef.current = next
    setMatch(next)

    if (next.winner !== -1) {
      soundRef.current.play(next.winner === 0 ? 'win' : 'miss')
      if (next.winner === 0) {
        const nextWins = wins + 1
        setWins(nextWins)
        save(winsKey(player, targetScore, opponent), String(nextWins))
      }
    } else if (next.busted || hit.points === 0) {
      soundRef.current.play('miss')
    } else if (hit.points >= 40) {
      soundRef.current.play('match')
    } else {
      soundRef.current.play('flip')
    }
  }

  function handleAction() {
    if (matchRef.current.winner !== -1 || isBotTurn) return
    const aim = aimRef.current
    if (aim.phase === 'aimX') {
      aim.phase = 'aimY'
      aim.t = 0
      setAimPhase('aimY')
      soundRef.current.play('flip')
    } else {
      const nx = aim.x
      const ny = aim.y
      aim.phase = 'aimX'
      aim.t = 0
      setAimPhase('aimX')
      commitThrow(nx, ny)
    }
  }

  // Lượt của máy tự động ném
  useEffect(() => {
    if (!isBotTurn) return
    const timer = setTimeout(() => {
      if (document.querySelector('dialog[open]')) return
      const botScore = matchRef.current.players[1].score
      const { nx, ny } = botChooseAim(botScore)
      commitThrow(nx, ny)
    }, 650)
    return () => clearTimeout(timer)
  }, [match, isBotTurn])

  // Phím Space để khóa tâm / ném
  useEffect(() => {
    const onKeyDown = e => {
      if (document.querySelector('dialog[open]')) return
      if (e.code === 'Space') {
        e.preventDefault()
        handleAction()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isBotTurn])

  // Vòng lặp vẽ bảng phi tiêu & tâm ngắm dao động
  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    let raf = 0
    let last = performance.now()

    function drawBoard() {
      ctx.clearRect(0, 0, SIZE, SIZE)
      ctx.fillStyle = '#0f172a'
      ctx.fillRect(0, 0, SIZE, SIZE)

      // Viền đen ngoài chứa số
      ctx.beginPath()
      ctx.arc(CX, CY, BOARD_R + 30, 0, Math.PI * 2)
      ctx.fillStyle = '#111827'
      ctx.fill()
      ctx.lineWidth = 3
      ctx.strokeStyle = '#475569'
      ctx.stroke()

      const step = (Math.PI * 2) / 20
      for (let i = 0; i < 20; i++) {
        const a0 = -Math.PI / 2 - step / 2 + i * step
        const a1 = a0 + step
        const even = i % 2 === 0

        // Single ngoài + trong
        ctx.beginPath()
        ctx.moveTo(CX, CY)
        ctx.arc(CX, CY, BOARD_R * RINGS.DOUBLE_OUT, a0, a1)
        ctx.closePath()
        ctx.fillStyle = even ? '#18181b' : '#fef3c7'
        ctx.fill()

        // Vòng Double
        ctx.beginPath()
        ctx.arc(CX, CY, BOARD_R * RINGS.DOUBLE_OUT, a0, a1)
        ctx.arc(CX, CY, BOARD_R * RINGS.DOUBLE_IN, a1, a0, true)
        ctx.closePath()
        ctx.fillStyle = even ? '#dc2626' : '#16a34a'
        ctx.fill()

        // Vòng Triple
        ctx.beginPath()
        ctx.arc(CX, CY, BOARD_R * RINGS.TRIPLE_OUT, a0, a1)
        ctx.arc(CX, CY, BOARD_R * RINGS.TRIPLE_IN, a1, a0, true)
        ctx.closePath()
        ctx.fillStyle = even ? '#dc2626' : '#16a34a'
        ctx.fill()

        // Nan chia múi
        ctx.beginPath()
        ctx.moveTo(CX, CY)
        ctx.lineTo(CX + Math.cos(a0) * BOARD_R, CY + Math.sin(a0) * BOARD_R)
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)'
        ctx.lineWidth = 1
        ctx.stroke()

        // Số múi
        const mid = (a0 + a1) / 2
        const tx = CX + Math.cos(mid) * (BOARD_R + 16)
        const ty = CY + Math.sin(mid) * (BOARD_R + 16)
        ctx.fillStyle = '#f8fafc'
        ctx.font = 'bold 13px system-ui, sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(String(SECTORS[i]), tx, ty)
      }

      // Outer Bull (25) & Inner Bull (50)
      ctx.beginPath()
      ctx.arc(CX, CY, BOARD_R * RINGS.OUTER_BULL, 0, Math.PI * 2)
      ctx.fillStyle = '#16a34a'
      ctx.fill()
      ctx.strokeStyle = '#e2e8f0'
      ctx.lineWidth = 1.5
      ctx.stroke()

      ctx.beginPath()
      ctx.arc(CX, CY, BOARD_R * RINGS.INNER_BULL, 0, Math.PI * 2)
      ctx.fillStyle = '#dc2626'
      ctx.fill()
      ctx.stroke()
    }

    function render(now) {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now

      const st = matchRef.current
      const aim = aimRef.current
      const botPlaying = st.opponent === 'bot' && st.turn === 1

      if (st.winner === -1 && !botPlaying && !document.querySelector('dialog[open]')) {
        aim.t += dt * 2.5
        if (aim.phase === 'aimX') {
          aim.x = Math.sin(aim.t) * 1.05
        } else {
          aim.y = Math.sin(aim.t * 1.15) * 1.05
        }
      }

      drawBoard()

      // Vẽ các phi tiêu đã cắm trong lượt hiện tại
      for (const h of st.turnHits) {
        const px = CX + h.nx * BOARD_R
        const py = CY + h.ny * BOARD_R
        ctx.beginPath()
        ctx.arc(px, py, 6, 0, Math.PI * 2)
        ctx.fillStyle = '#facc15'
        ctx.fill()
        ctx.lineWidth = 2
        ctx.strokeStyle = '#0f172a'
        ctx.stroke()
      }

      // Vẽ thanh ngắm 2 nhịp
      if (st.winner === -1 && !botPlaying) {
        const ax = CX + aim.x * BOARD_R
        const ay = CY + aim.y * BOARD_R

        ctx.save()
        ctx.strokeStyle = '#38bdf8'
        ctx.lineWidth = 2.5
        ctx.setLineDash([6, 5])
        ctx.beginPath()
        ctx.moveTo(ax, CY - BOARD_R - 14)
        ctx.lineTo(ax, CY + BOARD_R + 14)
        ctx.stroke()

        if (aim.phase === 'aimY') {
          ctx.strokeStyle = '#facc15'
          ctx.beginPath()
          ctx.moveTo(CX - BOARD_R - 14, ay)
          ctx.lineTo(CX + BOARD_R + 14, ay)
          ctx.stroke()

          ctx.setLineDash([])
          ctx.beginPath()
          ctx.arc(ax, ay, 9, 0, Math.PI * 2)
          ctx.strokeStyle = '#facc15'
          ctx.lineWidth = 2.5
          ctx.stroke()
        }
        ctx.restore()
      }

      raf = requestAnimationFrame(render)
    }

    raf = requestAnimationFrame(render)
    return () => cancelAnimationFrame(raf)
  }, [])

  async function askChangeMode() {
    if (match.winner === -1 && (match.players[0].darts > 0 || match.players[1].darts > 0)) {
      if (!(await askUser('Bỏ trận ném phi tiêu đang chơi?'))) return
    }
    onChangeMode()
  }

  const modeLabel = `${targetScore} · ${opponent === 'bot' ? 'Đấu máy' : '2 người'}`

  return (
    <main className="dt-wrap">
      <ModeButton onClick={askChangeMode}>⚙ Đổi chế độ · {modeLabel}</ModeButton>

      <div className="dt-bar">
        <div className="dt-scores">
          {match.players.map((p, idx) => (
            <div key={idx} className={'dt-player' + (match.turn === idx && match.winner === -1 ? ' active' : '')}>
              <div>
                <strong>{p.score}</strong>
                <small>{p.name}</small>
              </div>
              <small>{match.turn === idx && match.winner === -1 ? '🎯'.repeat(match.dartsLeft) : `${p.darts} tiêu`}</small>
            </div>
          ))}
        </div>
        <SoundButton sound={sound} />
      </div>

      <div className="dt-stage" onPointerDown={handleAction}>
        <canvas
          ref={canvasRef}
          width={SIZE}
          height={SIZE}
          className="dt-canvas"
          aria-label="Bảng ném phi tiêu"
        />

        {match.winner !== -1 && (
          <div className="dt-overlay">
            <div className="dt-card">
              <h2>🏆 {match.players[match.winner].name} thắng!</h2>
              <p>
                Hoàn thành sau <strong>{match.players[match.winner].darts}</strong> phi tiêu · Số trận thắng: <strong>{wins}</strong>
              </p>
              <div className="dt-card-actions">
                <button type="button" className="primary" onClick={onRestart}>
                  Chơi lại
                </button>
                <button type="button" onClick={onChangeMode}>
                  Đổi chế độ
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="dt-status" role="status">{match.lastEvent}</div>

      <div className="dt-actions-bar">
        <button
          type="button"
          className="primary dt-throw-btn"
          disabled={match.winner !== -1 || isBotTurn}
          onClick={handleAction}
        >
          {isBotTurn
            ? 'Máy đang ném…'
            : aimPhase === 'aimX'
              ? '1️⃣ Khóa trục ngang (Space / Chạm)'
              : '2️⃣ Khóa trục dọc & Ném!'}
        </button>
      </div>
    </main>
  )
}
