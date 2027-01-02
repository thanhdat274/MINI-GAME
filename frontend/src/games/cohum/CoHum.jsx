import React, { useEffect, useMemo, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  GOAT,
  SIZE,
  TIGER,
  WIN_EATEN,
  applyMove,
  createGame,
  getAllEdges,
  getLegalMoves,
  pickAiMove,
  toRC,
} from './rules.mjs'
import './cohum.css'

const MODE_OPTIONS = [
  ['ai', 'Đấu máy', 'Thử sức với AI'],
  ['pvp', '2 người', 'Chơi chung một máy'],
]

const SIDE_OPTIONS = [
  [GOAT, 'Cầm Dê', 'Đặt 20 con vây Hổ'],
  [TIGER, 'Cầm Hổ', 'Nhảy ăn 5 con Dê'],
]

const DIFF_OPTIONS = [
  ['easy', 'Dễ', 'Máy đi thoải mái'],
  ['hard', 'Khó', 'Máy tính trước nước đi'],
]

const EDGES = getAllEdges()
const PAD = 38
const STEP = 76
const posOf = idx => {
  const [r, c] = toRC(idx)
  return [PAD + c * STEP, PAD + r * STEP]
}

export default function CoHum({ player }) {
  const [mode, setMode] = useState('ai')
  const [side, setSide] = useState(GOAT)
  const [diff, setDiff] = useState('hard')
  const [playing, setPlaying] = useState(false)
  const [game, setGame] = useState(() => createGame())
  const [selected, setSelected] = useState(null)
  const sound = useSounds('cohum')

  const winKey = JSON.stringify(['cohum-wins', player?.type || 'guest', player?.name || 'guest', mode, side, diff])
  const [wins, setWins] = useState(() => Number(read(winKey)) || 0)

  useEffect(() => {
    setWins(Number(read(winKey)) || 0)
  }, [winKey])

  const isAiTurn = playing && mode === 'ai' && !game.winner && game.turn !== side
  const legalMoves = useMemo(() => getLegalMoves(game), [game])

  const targetsForSelected = useMemo(() => {
    if (selected === null) return new Map()
    const map = new Map()
    for (const m of legalMoves) {
      if ((m.type === 'move' || m.type === 'jump') && m.from === selected) {
        map.set(m.to, m)
      }
    }
    return map
  }, [legalMoves, selected])

  // AI turn effect
  useEffect(() => {
    if (!isAiTurn) return
    const t = setTimeout(() => {
      const m = pickAiMove(game, diff)
      if (!m) return
      const next = applyMove(game, m)
      sound.play(m.type === 'jump' ? 'miss' : 'flip')
      setGame(next)
      setSelected(null)
      if (next.winner) {
        if (next.winner === side) {
          sound.play('win')
          const nw = wins + 1
          save(winKey, String(nw))
          setWins(nw)
        } else {
          sound.play('miss')
        }
      }
    }, 420)
    return () => clearTimeout(t)
  }, [isAiTurn, game, diff, side, sound, wins, winKey])

  function startNew() {
    setGame(createGame())
    setSelected(null)
    setPlaying(true)
  }

  async function restart() {
    if (!game.winner && game.movesCount > 0) {
      if (!(await askUser('Bỏ ván cờ hiện tại và chơi ván mới?'))) return
    }
    setGame(createGame())
    setSelected(null)
  }

  async function leave() {
    if (!game.winner && game.movesCount > 0) {
      if (!(await askUser('Bỏ ván cờ hiện tại để đổi chế độ?'))) return
    }
    setPlaying(false)
  }

  function handleNodeClick(idx) {
    if (game.winner || isAiTurn) return

    // Goat placement phase
    if (game.turn === GOAT && game.goatsLeft > 0) {
      const place = legalMoves.find(m => m.type === 'place' && m.to === idx)
      if (place) {
        const next = applyMove(game, place)
        sound.play('flip')
        setGame(next)
        setSelected(null)
        if (next.winner) {
          sound.play(mode === 'pvp' || next.winner === side ? 'win' : 'miss')
          if (mode === 'ai' && next.winner === side) {
            const nw = wins + 1
            save(winKey, String(nw))
            setWins(nw)
          }
        }
      }
      return
    }

    // Moving or jumping
    if (selected !== null && targetsForSelected.has(idx)) {
      const move = targetsForSelected.get(idx)
      const next = applyMove(game, move)
      sound.play(move.type === 'jump' ? 'match' : 'flip')
      setGame(next)
      setSelected(null)
      if (next.winner) {
        sound.play(mode === 'pvp' || next.winner === side ? 'win' : 'miss')
        if (mode === 'ai' && next.winner === side) {
          const nw = wins + 1
          save(winKey, String(nw))
          setWins(nw)
        }
      }
      return
    }

    if (game.board[idx] === game.turn) {
      setSelected(selected === idx ? null : idx)
    } else {
      setSelected(null)
    }
  }

  if (!playing) {
    return (
      <StartScreen path="co-hum" start={startNew}>
        <Choices title="Chế độ" options={MODE_OPTIONS} value={mode} onChange={setMode} />
        {mode === 'ai' && (
          <>
            <Choices title="Chọn phe" options={SIDE_OPTIONS} value={side} onChange={setSide} />
            <Choices title="Độ khó" options={DIFF_OPTIONS} value={diff} onChange={setDiff} />
          </>
        )}
      </StartScreen>
    )
  }

  const modeCaption =
    mode === 'ai'
      ? `Đấu máy · ${side === GOAT ? 'Dê' : 'Hổ'} · ${diff === 'easy' ? 'Dễ' : 'Khó'}`
      : '2 người cùng máy'

  const statusText = game.winner
    ? game.winner === TIGER
      ? '🐯 Phe Hổ thắng! Đã ăn đủ 5 con Dê.'
      : '🐐 Phe Dê thắng! Đã vây kín toàn bộ Hổ.'
    : isAiTurn
      ? 'Máy đang suy nghĩ...'
      : game.turn === GOAT
        ? game.goatsLeft > 0
          ? `Lượt Dê: chọn ô trống để đặt Dê (còn ${game.goatsLeft} con)`
          : 'Lượt Dê: chọn một con Dê để di chuyển'
        : 'Lượt Hổ: chọn một con Hổ để đi hoặc nhảy ăn Dê'

  return (
    <div className="ch-wrap">
      <ModeButton onClick={leave}>⚙ Đổi chế độ · {modeCaption}</ModeButton>

      <div className="ch-hud">
        <div className="ch-stats">
          <div className="ch-stat">
            <small>Dê dự bị</small>
            <strong>{game.goatsLeft}</strong>
          </div>
          <div className="ch-stat">
            <small>Dê bị ăn</small>
            <strong>
              {game.goatsEaten}/{WIN_EATEN}
            </strong>
          </div>
          {mode === 'ai' && (
            <div className="ch-stat">
              <small>Thắng máy</small>
              <strong>{wins}</strong>
            </div>
          )}
        </div>
        <SoundButton sound={sound} />
      </div>

      <div className="ch-status" aria-live="polite">
        {statusText}
      </div>

      <div className="ch-board-box">
        <svg viewBox="0 0 380 380" className="ch-svg" role="grid" aria-label="Bàn cờ hùm 5x5">
          {/* Board lines */}
          {EDGES.map(([a, b]) => {
            const [x1, y1] = posOf(a)
            const [x2, y2] = posOf(b)
            return <line key={`${a}-${b}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--border)" strokeWidth="2.5" opacity="0.65" />
          })}

          {/* Intersections & pieces */}
          {game.board.map((cell, idx) => {
            const [x, y] = posOf(idx)
            const isSel = selected === idx
            const targetMove = targetsForSelected.get(idx)
            const isLast = game.lastMove && (game.lastMove.to === idx || game.lastMove.from === idx)
            const canPlace = !game.winner && !isAiTurn && game.turn === GOAT && game.goatsLeft > 0 && cell === null

            return (
              <g key={idx} className="ch-node" onClick={() => handleNodeClick(idx)}>
                {/* Invisible hit target for 44px touch feel */}
                <circle cx={x} cy={y} r="28" fill="transparent" />
                {/* Intersection dot */}
                <circle cx={x} cy={y} r="5" fill="var(--border)" opacity="0.55" />

                {isLast && <circle cx={x} cy={y} r="24" fill="none" stroke="var(--accent)" strokeWidth="3" />}

                {targetMove && (
                  <circle
                    cx={x}
                    cy={y}
                    r="16"
                    fill={targetMove.type === 'jump' ? 'var(--error)' : 'var(--success)'}
                    opacity="0.32"
                    stroke={targetMove.type === 'jump' ? 'var(--error)' : 'var(--success)'}
                    strokeWidth="2.5"
                  />
                )}

                {canPlace && (
                  <circle cx={x} cy={y} r="10" fill="var(--brand)" opacity="0.16" />
                )}

                {cell === TIGER && (
                  <g>
                    <circle
                      cx={x}
                      cy={y}
                      r={isSel ? 22 : 20}
                      fill="#ea580c"
                      stroke={isSel ? 'var(--accent)' : '#431407'}
                      strokeWidth={isSel ? 4 : 2.5}
                    />
                    <text x={x} y={y + 6} textAnchor="middle" fontSize="18" pointerEvents="none">
                      🐯
                    </text>
                  </g>
                )}

                {cell === GOAT && (
                  <g>
                    <circle
                      cx={x}
                      cy={y}
                      r={isSel ? 20 : 18}
                      fill="#f8fafc"
                      stroke={isSel ? 'var(--brand)' : '#334155'}
                      strokeWidth={isSel ? 4 : 2.5}
                    />
                    <text x={x} y={y + 6} textAnchor="middle" fontSize="16" pointerEvents="none">
                      🐐
                    </text>
                  </g>
                )}
              </g>
            )
          })}
        </svg>
      </div>

      <div className="ch-actions">
        <button type="button" className={game.winner ? 'primary' : ''} onClick={restart}>
          {game.winner ? 'Chơi ván mới' : 'Làm mới bàn cờ'}
        </button>
      </div>
    </div>
  )
}
