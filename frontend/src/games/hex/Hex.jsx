import React, { useEffect, useMemo, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import useSounds from '../memory/useSounds'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import {
  EMPTY,
  RED,
  BLUE,
  rowOf,
  colOf,
  createInitialState,
  applyMove,
  chooseBotMove,
} from './rules.mjs'
import './hex.css'

const MODES = [
  ['bot', 'Đấu máy', 'Bạn cầm phe Đỏ'],
  ['local', '2 người cùng máy', 'Luân phiên đi'],
]

const LEVELS = [
  ['de', 'Dễ', 'Chơi thư giãn'],
  ['kho', 'Khó', 'Tìm đường tối ưu'],
]

const SIZES = [
  ['7', '7×7', 'Ván nhanh'],
  ['9', '9×9', 'Bàn chuẩn'],
]

const MODE_NAMES = { bot: 'Đấu máy', local: '2 người cùng máy' }
const LEVEL_NAMES = { de: 'Dễ', kho: 'Khó' }

function statsKey(player, level) {
  return `hex:stats:${player?.type || 'guest'}:${player?.name || 'local'}:${level}`
}

function loadStats(player, level) {
  try {
    const raw = JSON.parse(read(statsKey(player, level)))
    if (raw && typeof raw.wins === 'number') {
      return { wins: raw.wins || 0, losses: raw.losses || 0 }
    }
  } catch {}
  return { wins: 0, losses: 0 }
}

function hexPoints(cx, cy, r) {
  const pts = []
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i - 30)
    pts.push(`${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`)
  }
  return pts.join(' ')
}

export default function Hex({ player }) {
  const [mode, setMode] = useState(() => (read('hex:mode') === 'local' ? 'local' : 'bot'))
  const [level, setLevel] = useState(() => (read('hex:level') === 'de' ? 'de' : 'kho'))
  const [sizeOpt, setSizeOpt] = useState(() => (read('hex:size') === '9' ? '9' : '7'))
  const [started, setStarted] = useState(false)
  const [history, setHistory] = useState(() => [createInitialState(7)])
  const [stats, setStats] = useState(() => loadStats(player, level))

  const sound = useSounds('hex')
  const state = history[history.length - 1]
  const size = state.size
  const isBotTurn = started && mode === 'bot' && !state.done && state.turn === BLUE
  const playing = started && history.length > 1 && !state.done
  const winSet = useMemo(() => new Set(state.winPath), [state.winPath])

  useEffect(() => {
    setStats(loadStats(player, level))
  }, [player?.type, player?.name, level])

  function commitMove(idx) {
    const next = applyMove(state, idx)
    if (!next) return false
    setHistory(prev => [...prev, next])

    if (next.done) {
      if (mode === 'bot') {
        const nextStats = {
          wins: stats.wins + (next.winner === RED ? 1 : 0),
          losses: stats.losses + (next.winner === BLUE ? 1 : 0),
        }
        setStats(nextStats)
        save(statsKey(player, level), JSON.stringify(nextStats))
      }
      if (next.winner === RED || mode === 'local') sound.play('win')
      else sound.play('miss')
    } else {
      sound.play('flip')
    }
    return true
  }

  useEffect(() => {
    if (!isBotTurn) return
    const timer = setTimeout(() => {
      const move = chooseBotMove(state, level)
      if (move >= 0) commitMove(move)
    }, 360)
    return () => clearTimeout(timer)
  }, [isBotTurn, state, level])

  function startGame() {
    save('hex:mode', mode)
    save('hex:level', level)
    save('hex:size', sizeOpt)
    setHistory([createInitialState(Number(sizeOpt))])
    setStarted(true)
  }

  async function handleNewGame() {
    if (playing && !(await askUser('Bỏ ván đang chơi để bắt đầu ván mới?'))) return
    setHistory([createInitialState(Number(sizeOpt))])
  }

  async function handleChangeMode() {
    if (playing && !(await askUser('Bỏ ván đang chơi để đổi chế độ?'))) return
    setStarted(false)
  }

  function handleUndo() {
    if (history.length <= 1 || isBotTurn) return
    if (mode === 'bot') {
      const cut = Math.max(1, history.length - 2)
      setHistory(history.slice(0, cut))
    } else {
      setHistory(history.slice(0, -1))
    }
  }

  if (!started) {
    return (
      <StartScreen path="co-luc-giac" start={startGame}>
        <Choices title="Chế độ chơi" options={MODES} value={mode} onChange={setMode} />
        {mode === 'bot' && <Choices title="Độ khó" options={LEVELS} value={level} onChange={setLevel} />}
        <Choices title="Kích thước bàn" options={SIZES} value={sizeOpt} onChange={setSizeOpt} />
      </StartScreen>
    )
  }

  const R = size === 9 ? 21 : 26
  const dx = Math.sqrt(3) * R
  const dy = 1.5 * R
  const padX = R * 1.9
  const padY = R * 1.9
  const centerOf = (r, c) => [padX + (c + r * 0.5) * dx, padY + r * dy]
  const [maxX, maxY] = centerOf(size - 1, size - 1)
  const viewW = maxX + padX
  const viewH = maxY + padY

  const [tlX, tlY] = centerOf(0, 0)
  const [trX, trY] = centerOf(0, size - 1)
  const [blX, blY] = centerOf(size - 1, 0)
  const [brX, brY] = centerOf(size - 1, size - 1)

  const modeLabel =
    mode === 'bot'
      ? `${MODE_NAMES.bot} · ${LEVEL_NAMES[level]} · ${size}×${size}`
      : `${MODE_NAMES.local} · ${size}×${size}`

  let statusText = ''
  if (state.done) {
    statusText =
      state.winner === RED
        ? mode === 'bot'
          ? 'Bạn đã nối thông trên–dưới và chiến thắng!'
          : 'Phe Đỏ nối thông trên–dưới và thắng!'
        : mode === 'bot'
          ? 'Máy đã nối thông trái–phải!'
          : 'Phe Xanh nối thông trái–phải và thắng!'
  } else if (isBotTurn) {
    statusText = 'Máy đang suy nghĩ...'
  } else {
    statusText =
      state.turn === RED
        ? 'Lượt Đỏ (nối cạnh trên – dưới)'
        : 'Lượt Xanh (nối cạnh trái – phải)'
  }

  return (
    <main className="hx-wrap">
      <ModeButton onClick={handleChangeMode}>{`⚙ Đổi chế độ · ${modeLabel}`}</ModeButton>

      <div className="hx-hud">
        <div className="hx-sides">
          <span className={'hx-pill' + (!state.done && state.turn === RED ? ' is-active' : '')}>
            <i className="hx-dot red" aria-hidden="true" />
            Đỏ (Trên–Dưới)
          </span>
          <span className={'hx-pill' + (!state.done && state.turn === BLUE ? ' is-active' : '')}>
            <i className="hx-dot blue" aria-hidden="true" />
            {mode === 'bot' ? 'Máy' : 'Xanh'} (Trái–Phải)
          </span>
        </div>
        <SoundButton sound={sound} />
      </div>

      <div className="hx-status" aria-live="polite">
        {statusText}
      </div>

      <div className="hx-board-box">
        <svg
          className="hx-svg"
          viewBox={`0 0 ${viewW.toFixed(1)} ${viewH.toFixed(1)}`}
          role="img"
          aria-label={`Bàn cờ lục giác ${size}×${size}`}
        >
          {/* Thanh viền mục tiêu 4 cạnh */}
          <line
            x1={tlX - R * 0.5}
            y1={tlY - R * 1.25}
            x2={trX + R * 0.5}
            y2={trY - R * 1.25}
            stroke="#e53935"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <line
            x1={blX - R * 0.5}
            y1={blY + R * 1.25}
            x2={brX + R * 0.5}
            y2={brY + R * 1.25}
            stroke="#e53935"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <line
            x1={tlX - R * 1.15}
            y1={tlY - R * 0.4}
            x2={blX - R * 1.15}
            y2={blY + R * 0.4}
            stroke="#1e88e5"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <line
            x1={trX + R * 1.15}
            y1={trY - R * 0.4}
            x2={brX + R * 1.15}
            y2={brY + R * 0.4}
            stroke="#1e88e5"
            strokeWidth="7"
            strokeLinecap="round"
          />

          {state.board.map((cell, idx) => {
            const r = rowOf(idx, size)
            const c = colOf(idx, size)
            const [cx, cy] = centerOf(r, c)
            const isWin = winSet.has(idx)
            const isLast = state.lastMove === idx
            const filled = cell !== EMPTY

            return (
              <g
                key={idx}
                className={'hx-cell' + (filled ? ' is-filled' : '')}
                role="button"
                tabIndex={filled || state.done || isBotTurn ? -1 : 0}
                aria-label={`Ô hàng ${r + 1} cột ${c + 1}${cell === RED ? ', quân đỏ' : cell === BLUE ? ', quân xanh' : ', trống'}`}
                onClick={() => !isBotTurn && !filled && commitMove(idx)}
                onKeyDown={e => {
                  if ((e.key === 'Enter' || e.key === ' ') && !isBotTurn && !filled) {
                    e.preventDefault()
                    commitMove(idx)
                  }
                }}
              >
                <polygon
                  points={hexPoints(cx, cy, R - 1.2)}
                  className={
                    'hx-poly' +
                    (cell === RED ? ' red' : cell === BLUE ? ' blue' : '') +
                    (isWin ? ' is-win' : '')
                  }
                />
                {isLast && !isWin && <circle cx={cx} cy={cy} r={R * 0.24} fill="#fff" opacity="0.85" />}
                {isWin && <circle cx={cx} cy={cy} r={R * 0.3} fill="#ffd54f" />}
              </g>
            )
          })}
        </svg>
      </div>

      <div className="hx-actions">
        <button type="button" onClick={handleUndo} disabled={history.length <= 1 || isBotTurn}>
          ↩ Đi lại
        </button>
        <button type="button" className="primary" onClick={handleNewGame}>
          ↻ Ván mới
        </button>
      </div>

      {mode === 'bot' && (
        <div className="hx-stats">
          Thành tích ({LEVEL_NAMES[level]}): {stats.wins} thắng · {stats.losses} thua
        </div>
      )}
    </main>
  )
}
