import React, { useEffect, useMemo, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  BOARD_CELLS,
  bestMove,
  countInTarget,
  createGame,
  currentPlayer,
  getValidMoves,
  keyOf,
  makeMove,
  tipOf,
} from './rules.mjs'
import './chinesecheckers.css'

const MODES = [
  ['cpu2', 'Đấu máy 1v1', '2 phe đối diện'],
  ['cpu3', 'Đấu máy 3 phe', 'Tam giác 3 bên'],
  ['local2', '2 người cùng máy', 'Chơi luân phiên'],
]

const LEVELS = [
  ['easy', 'Dễ', 'Thư giãn'],
  ['hard', 'Khó', 'Tính nước sâu'],
]

const PLAYER_COLORS = {
  1: { fill: '#ef4444', stroke: '#991b1b', name: 'Đỏ' },
  2: { fill: '#2563eb', stroke: '#1e3a8a', name: 'Xanh dương' },
  3: { fill: '#10b981', stroke: '#065f46', name: 'Xanh lá' },
}

const TIP_TINT = {
  0: 'rgba(239, 68, 68, 0.14)',
  1: 'rgba(16, 185, 129, 0.12)',
  2: 'rgba(37, 99, 235, 0.12)',
  3: 'rgba(37, 99, 235, 0.14)',
  4: 'rgba(16, 185, 129, 0.14)',
  5: 'rgba(37, 99, 235, 0.12)',
}

const HEX_SIZE = 16
const SQRT3 = Math.sqrt(3)
const toXY = (q, r) => [HEX_SIZE * SQRT3 * (q + r / 2), HEX_SIZE * 1.5 * r]

export default function ChineseCheckers({ player }) {
  const [started, setStarted] = useState(false)
  const [mode, setMode] = useState('cpu2')
  const [level, setLevel] = useState('hard')
  const [history, setHistory] = useState(() => [createGame(2)])
  const [selected, setSelected] = useState(null)
  const sound = useSounds('chinesecheckers')

  const state = history[history.length - 1]
  const cur = currentPlayer(state)
  const isCpuMode = mode === 'cpu2' || mode === 'cpu3'
  const thinking = started && isCpuMode && !state.winner && cur.id !== 1

  const winKey = `cc:wins:${player?.type || 'guest'}:${player?.name || 'guest'}:${mode}:${level}`
  const [wins, setWins] = useState(() => Number(read(winKey) || 0))

  useEffect(() => {
    setWins(Number(read(winKey) || 0))
  }, [winKey])

  useEffect(() => {
    if (!thinking) return
    const id = setTimeout(() => {
      const m = bestMove(state, level)
      if (m) {
        const next = makeMove(state, m.from, m.to)
        if (next) {
          sound.play(next.winner ? 'miss' : 'flip')
          setHistory(h => [...h, next])
          setSelected(null)
        }
      }
    }, 420)
    return () => clearTimeout(id)
  }, [thinking, state, level])

  useEffect(() => {
    if (!started || !state.winner) return
    if (isCpuMode && state.winner === 1) {
      sound.play('win')
      const nextWins = wins + 1
      setWins(nextWins)
      save(winKey, String(nextWins))
    } else if (!isCpuMode) {
      sound.play('win')
    }
  }, [state.winner])

  const validTargets = useMemo(() => {
    if (!selected || thinking || state.winner) return new Set()
    return new Set(getValidMoves(state, selected))
  }, [selected, state, thinking])

  function startNew() {
    const count = mode === 'cpu3' ? 3 : 2
    setHistory([createGame(count)])
    setSelected(null)
    setStarted(true)
  }

  async function handleNewGame() {
    if (state.moves > 0 && !state.winner) {
      if (!(await askUser('Bỏ ván đang chơi để chơi ván mới?'))) return
    }
    startNew()
  }

  async function handleChangeMode() {
    if (state.moves > 0 && !state.winner) {
      if (!(await askUser('Bỏ ván đang chơi để đổi chế độ?'))) return
    }
    setStarted(false)
  }

  function handleCellClick(k) {
    if (thinking || state.winner) return
    if (selected && validTargets.has(k)) {
      const next = makeMove(state, selected, k)
      if (next) {
        sound.play(next.winner ? 'win' : 'match')
        setHistory(h => [...h, next])
        setSelected(null)
        return
      }
    }
    if (state.board[k] === cur.id) {
      setSelected(selected === k ? null : k)
      sound.play('flip')
    } else {
      setSelected(null)
    }
  }

  function handleUndo() {
    if (thinking || history.length <= 1) return
    if (isCpuMode) {
      let idx = history.length - 2
      while (idx > 0 && currentPlayer(history[idx]).id !== 1) idx--
      setHistory(h => h.slice(0, idx + 1))
    } else {
      setHistory(h => h.slice(0, -1))
    }
    setSelected(null)
    sound.play('flip')
  }

  if (!started) {
    return (
      <StartScreen path="co-nhay-ngoi-sao" start={startNew}>
        <Choices title="Chế độ chơi" options={MODES} value={mode} onChange={setMode} />
        {isCpuMode && (
          <Choices title="Độ khó máy" options={LEVELS} value={level} onChange={setLevel} />
        )}
      </StartScreen>
    )
  }

  const labelOf = id => {
    if (isCpuMode) return id === 1 ? 'Bạn (Đỏ)' : `Máy ${id === 2 ? 'Xanh dương' : 'Xanh lá'}`
    return `Người ${id} (${PLAYER_COLORS[id].name})`
  }

  const modeCaption =
    mode === 'local2'
      ? '2 người cùng máy'
      : `${mode === 'cpu3' ? 'Đấu máy 3 phe' : 'Đấu máy 1v1'} · ${level === 'hard' ? 'Khó' : 'Dễ'}`

  return (
    <div className="cc-wrap">
      <ModeButton onClick={handleChangeMode}>⚙ Đổi chế độ · {modeCaption}</ModeButton>

      <div className="cc-hud">
        <div className="cc-turn">
          <span
            className="cc-dot"
            style={{ background: PLAYER_COLORS[state.winner || cur.id].fill }}
            aria-hidden="true"
          />
          <span>
            {state.winner
              ? `${labelOf(state.winner)} chiến thắng!`
              : thinking
                ? `${labelOf(cur.id)} đang đi...`
                : `Lượt: ${labelOf(cur.id)}`}
          </span>
        </div>
        <div className="cc-actions">
          <button type="button" onClick={handleUndo} disabled={history.length <= 1 || thinking}>
            ↩ Hoàn tác
          </button>
          <button type="button" onClick={handleNewGame}>Ván mới</button>
          <SoundButton sound={sound} />
        </div>
      </div>

      <div className="cc-progress">
        {state.players.map(p => (
          <span key={p.id} className="cc-pill">
            <span className="cc-dot" style={{ width: 12, height: 12, background: PLAYER_COLORS[p.id].fill }} />
            {labelOf(p.id)}: <b>{countInTarget(state, p)}/10</b>
          </span>
        ))}
      </div>

      {state.winner !== 0 && (
        <div className="cc-result" role="status">
          <p>🏆 {labelOf(state.winner)} đã đưa đủ 10 quân về đích!</p>
          <button type="button" className="primary" onClick={startNew}>Chơi lại</button>
        </div>
      )}

      <div className="cc-board-box">
        <svg className="cc-svg" viewBox="-210 -220 420 440" role="img" aria-label="Bàn cờ nhảy ngôi sao 6 cánh">
          {state.lastMove && (() => {
            const [q1, r1] = state.lastMove.from.split(',').map(Number)
            const [q2, r2] = state.lastMove.to.split(',').map(Number)
            const [x1, y1] = toXY(q1, r1)
            const [x2, y2] = toXY(q2, r2)
            return (
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={PLAYER_COLORS[state.lastMove.player].fill}
                strokeWidth="3"
                strokeDasharray="4 4"
                opacity="0.65"
              />
            )
          })()}

          {BOARD_CELLS.map(([q, r]) => {
            const k = keyOf(q, r)
            const [x, y] = toXY(q, r)
            const val = state.board[k]
            const isSel = selected === k
            const isTarget = validTargets.has(k)
            const tip = tipOf(q, r)
            const emptyFill = tip >= 0 ? TIP_TINT[tip] : 'var(--surface-subtle)'
            return (
              <g key={k} className="cc-hole" onClick={() => handleCellClick(k)}>
                <circle
                  cx={x}
                  cy={y}
                  r={11.5}
                  fill={val ? PLAYER_COLORS[val].fill : emptyFill}
                  stroke={isSel ? 'var(--accent)' : isTarget ? '#16a34a' : val ? PLAYER_COLORS[val].stroke : 'var(--border)'}
                  strokeWidth={isSel || isTarget ? 3 : 1.4}
                />
                {isTarget && <circle cx={x} cy={y} r={4.5} fill="#22c55e" />}
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}
