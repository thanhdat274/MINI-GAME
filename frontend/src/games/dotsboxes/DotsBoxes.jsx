import React, { useEffect, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import useSounds from '../memory/useSounds'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import {
  P1,
  P2,
  createInitialState,
  hIndex,
  vIndex,
  boxIndex,
  applyMove,
  chooseBotMove,
} from './rules.mjs'
import './dotsboxes.css'

const MODES = [
  ['bot', 'Đấu máy', 'Bạn đi trước'],
  ['local', '2 người cùng máy', 'Luân phiên nối'],
]

const LEVELS = [
  ['de', 'Dễ', 'Chơi thoải mái'],
  ['kho', 'Khó', 'Tránh mở ô 3 cạnh'],
]

const SIZES = [
  ['4', '4×4 ô', 'Ván nhanh'],
  ['5', '5×5 ô', 'Bàn chuẩn'],
]

const MODE_NAMES = { bot: 'Đấu máy', local: '2 người' }
const LEVEL_NAMES = { de: 'Dễ', kho: 'Khó' }

function statsKey(player, level) {
  return `dotsboxes:stats:${player?.type || 'guest'}:${player?.name || 'local'}:${level}`
}

function loadStats(player, level) {
  try {
    const raw = JSON.parse(read(statsKey(player, level)))
    if (raw && typeof raw.wins === 'number') {
      return { wins: raw.wins || 0, losses: raw.losses || 0, draws: raw.draws || 0 }
    }
  } catch {}
  return { wins: 0, losses: 0, draws: 0 }
}

export default function DotsBoxes({ player }) {
  const [mode, setMode] = useState(() => (read('dotsboxes:mode') === 'local' ? 'local' : 'bot'))
  const [level, setLevel] = useState(() => (read('dotsboxes:level') === 'de' ? 'de' : 'kho'))
  const [sizeStr, setSizeStr] = useState(() => (read('dotsboxes:size') === '5' ? '5' : '4'))
  const [started, setStarted] = useState(false)
  const [history, setHistory] = useState(() => [createInitialState(4)])
  const [stats, setStats] = useState(() => loadStats(player, level))

  const sound = useSounds('dotsboxes')
  const state = history[history.length - 1]
  const size = Number(sizeStr)
  const isBotTurn = started && mode === 'bot' && !state.done && state.turn === P2
  const playing = started && history.length > 1 && !state.done

  useEffect(() => {
    setStats(loadStats(player, level))
  }, [player?.type, player?.name, level])

  function startNewGame(nextSize = size) {
    setHistory([createInitialState(nextSize)])
    setStarted(true)
  }

  function commitMove(move) {
    const next = applyMove(state, move)
    if (!next) return false
    setHistory(prev => [...prev, next])

    if (next.done) {
      if (mode === 'bot') {
        const nextStats = {
          wins: stats.wins + (next.winner === P1 ? 1 : 0),
          losses: stats.losses + (next.winner === P2 ? 1 : 0),
          draws: stats.draws + (next.winner === 0 ? 1 : 0),
        }
        setStats(nextStats)
        save(statsKey(player, level), JSON.stringify(nextStats))
      }
      if (next.winner === P1 || (mode === 'local' && next.winner !== 0)) sound.play('win')
      else sound.play('miss')
    } else if (next.lastBoxes.length > 0) {
      sound.play('match')
    } else {
      sound.play('flip')
    }
    return true
  }

  useEffect(() => {
    if (!isBotTurn) return
    const timer = setTimeout(() => {
      const move = chooseBotMove(state, level)
      if (move) commitMove(move)
    }, 340)
    return () => clearTimeout(timer)
  }, [isBotTurn, state, level])

  async function handleBackToMenu() {
    if (playing) {
      const ok = await askUser('Bỏ ván đang chơi để đổi chế độ?')
      if (!ok) return
    }
    setStarted(false)
  }

  async function handleRestart() {
    if (playing) {
      const ok = await askUser('Chơi lại ván mới?')
      if (!ok) return
    }
    startNewGame(size)
  }

  function handleUndo() {
    if (history.length <= 1 || isBotTurn) return
    if (mode === 'bot') {
      let idx = history.length - 2
      while (idx > 0 && history[idx].turn === P2) idx--
      setHistory(history.slice(0, idx + 1))
    } else {
      setHistory(history.slice(0, -1))
    }
  }

  if (!started) {
    return (
      <StartScreen
        path="noi-diem-dong-o"
        start={() => {
          save('dotsboxes:mode', mode)
          save('dotsboxes:level', level)
          save('dotsboxes:size', sizeStr)
          startNewGame(size)
        }}
      >
        <Choices title="Chế độ chơi" options={MODES} value={mode} onChange={setMode} />
        {mode === 'bot' && (
          <Choices title="Độ khó" options={LEVELS} value={level} onChange={setLevel} />
        )}
        <Choices title="Kích thước bàn" options={SIZES} value={sizeStr} onChange={setSizeStr} />
      </StartScreen>
    )
  }

  const p1Name = mode === 'bot' ? 'Bạn' : 'Người 1'
  const p2Name = mode === 'bot' ? 'Máy' : 'Người 2'
  const step = 64
  const pad = 28
  const boardPx = state.size * step + pad * 2

  let statusText = ''
  if (state.done) {
    if (state.winner === 0) statusText = 'Hòa nhau! Cân tài cân sức.'
    else if (state.winner === P1) statusText = mode === 'bot' ? 'Bạn thắng!' : 'Người 1 thắng!'
    else statusText = mode === 'bot' ? 'Máy thắng! Thử lại nhé.' : 'Người 2 thắng!'
  } else {
    const who = state.turn === P1 ? p1Name : p2Name
    statusText =
      state.lastBoxes.length > 0
        ? `Đóng được ${state.lastBoxes.length} ô! Lượt tiếp của ${who}`
        : `Lượt của ${who}`
  }

  const modeCaption =
    mode === 'bot'
      ? `${MODE_NAMES[mode]} · ${LEVEL_NAMES[level]} · ${state.size}×${state.size}`
      : `${MODE_NAMES[mode]} · ${state.size}×${state.size}`

  return (
    <main className="db-page">
      <ModeButton onClick={handleBackToMenu}>⚙ Đổi chế độ · {modeCaption}</ModeButton>

      <div className="db-hud">
        <div className="db-scores">
          <div className={'db-pill' + (!state.done && state.turn === P1 ? ' is-active' : '')}>
            <span className="db-pill-name">
              <i className="db-dot p1" aria-hidden="true" />
              {p1Name}
            </span>
            <span className="db-pill-val">{state.scores[P1]}</span>
          </div>
          <div className={'db-pill' + (!state.done && state.turn === P2 ? ' is-active' : '')}>
            <span className="db-pill-name">
              <i className="db-dot p2" aria-hidden="true" />
              {p2Name}
            </span>
            <span className="db-pill-val">{state.scores[P2]}</span>
          </div>
        </div>
        <SoundButton sound={sound} />
      </div>

      <div className={'db-status' + (state.done ? ' is-win' : '')} aria-live="polite">
        {statusText}
      </div>

      <div className="db-board-wrap">
        <svg
          className="db-svg"
          viewBox={`0 0 ${boardPx} ${boardPx}`}
          role="group"
          aria-label={`Bàn Nối điểm đóng ô ${state.size}x${state.size}`}
        >
          {/* Boxes */}
          {Array.from({ length: state.size }, (_, r) =>
            Array.from({ length: state.size }, (_, c) => {
              const owner = state.boxes[boxIndex(state.size, r, c)]
              if (!owner) return null
              const cls = owner === P1 ? 'p1' : 'p2'
              const x = pad + c * step
              const y = pad + r * step
              return (
                <g key={`b-${r}-${c}`}>
                  <rect
                    className={`db-box-fill ${cls}`}
                    x={x + 6}
                    y={y + 6}
                    width={step - 12}
                    height={step - 12}
                    rx="8"
                  />
                  <text className={`db-box-label ${cls}`} x={x + step / 2} y={y + step / 2}>
                    {owner === P1 ? 'Đ' : 'X'}
                  </text>
                </g>
              )
            })
          )}

          {/* Horizontal edges */}
          {Array.from({ length: state.size + 1 }, (_, r) =>
            Array.from({ length: state.size }, (_, c) => {
              const owner = state.h[hIndex(state.size, r, c)]
              const x1 = pad + c * step
              const y1 = pad + r * step
              const x2 = x1 + step
              const isLast =
                state.lastMove?.dir === 'h' && state.lastMove.r === r && state.lastMove.c === c
              if (owner) {
                return (
                  <line
                    key={`h-${r}-${c}`}
                    className={`db-edge-line ${owner === P1 ? 'p1' : 'p2'}${isLast ? ' is-last' : ''}`}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y1}
                  />
                )
              }
              return (
                <g
                  key={`h-${r}-${c}`}
                  className="db-edge-group"
                  onClick={() => !isBotTurn && !state.done && commitMove({ dir: 'h', r, c })}
                >
                  <line className="db-edge-guide" x1={x1 + 8} y1={y1} x2={x2 - 8} y2={y1} />
                  <line className="db-edge-hit" x1={x1} y1={y1} x2={x2} y2={y1} />
                </g>
              )
            })
          )}

          {/* Vertical edges */}
          {Array.from({ length: state.size }, (_, r) =>
            Array.from({ length: state.size + 1 }, (_, c) => {
              const owner = state.v[vIndex(state.size, r, c)]
              const x1 = pad + c * step
              const y1 = pad + r * step
              const y2 = y1 + step
              const isLast =
                state.lastMove?.dir === 'v' && state.lastMove.r === r && state.lastMove.c === c
              if (owner) {
                return (
                  <line
                    key={`v-${r}-${c}`}
                    className={`db-edge-line ${owner === P1 ? 'p1' : 'p2'}${isLast ? ' is-last' : ''}`}
                    x1={x1}
                    y1={y1}
                    x2={x1}
                    y2={y2}
                  />
                )
              }
              return (
                <g
                  key={`v-${r}-${c}`}
                  className="db-edge-group"
                  onClick={() => !isBotTurn && !state.done && commitMove({ dir: 'v', r, c })}
                >
                  <line className="db-edge-guide" x1={x1} y1={y1 + 8} x2={x1} y2={y2 - 8} />
                  <line className="db-edge-hit" x1={x1} y1={y1} x2={x1} y2={y2} />
                </g>
              )
            })
          )}

          {/* Dots */}
          {Array.from({ length: state.size + 1 }, (_, r) =>
            Array.from({ length: state.size + 1 }, (_, c) => (
              <circle
                key={`d-${r}-${c}`}
                className="db-node"
                cx={pad + c * step}
                cy={pad + r * step}
                r="6.5"
              />
            ))
          )}
        </svg>
      </div>

      <div className="db-actions">
        <button type="button" onClick={handleUndo} disabled={history.length <= 1 || isBotTurn}>
          ↩ Đi lại
        </button>
        <button type="button" className="primary" onClick={handleRestart}>
          {state.done ? '▶ Chơi lại' : '↻ Ván mới'}
        </button>
      </div>

      {mode === 'bot' && (
        <div className="db-stats">
          Thành tích ({LEVEL_NAMES[level]}): Thắng {stats.wins} · Hòa {stats.draws} · Thua {stats.losses}
        </div>
      )}
    </main>
  )
}
