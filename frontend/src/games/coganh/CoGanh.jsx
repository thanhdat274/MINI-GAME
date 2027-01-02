import React, { useEffect, useMemo, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import useSounds from '../memory/useSounds'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import { finishGame } from '../../results'
import {
  RED,
  BLUE,
  POINTS,
  EDGES,
  rowOf,
  colOf,
  createInitialState,
  countPieces,
  getValidDestinations,
  getTurnMoves,
  applyMove,
  chooseBotMove,
} from './rules.mjs'
import './coganh.css'

const MODES = [
  ['bot', 'Đấu máy', 'Chơi với AI'],
  ['local', '2 người cùng máy', 'Luân phiên đi'],
]

const LEVELS = [
  ['de', 'Dễ', 'Chơi thư giãn'],
  ['vua', 'Vừa', 'Biết gánh quân'],
  ['kho', 'Khó', 'Tính sâu 3 nước'],
]

const OPEN_RULES = [
  ['on', 'Có', 'Bị mở là phải vào gánh'],
  ['off', 'Không', 'Được đi tự do'],
]

const LEVEL_NAMES = { de: 'Dễ', vua: 'Vừa', kho: 'Khó' }
const MODE_NAMES = { bot: 'Đấu máy', local: '2 người cùng máy' }

// Tọa độ SVG 500×500: khoảng cách 95 đơn vị (~64px trên màn 375px), bán kính chạm 42 (~57px > 44px).
const PAD = 60
const STEP = 95
const posX = idx => PAD + colOf(idx) * STEP
const posY = idx => PAD + rowOf(idx) * STEP

function statsKey(player) {
  return `coganh:stats:${player?.type || 'guest'}:${player?.name || 'local'}`
}

function loadStats(player) {
  try {
    const raw = JSON.parse(read(statsKey(player)))
    if (raw && typeof raw.wins === 'number') {
      return { wins: raw.wins || 0, losses: raw.losses || 0, draws: raw.draws || 0 }
    }
  } catch {}
  return { wins: 0, losses: 0, draws: 0 }
}

function captureSummary(lastMove) {
  if (!lastMove || lastMove.captured.length === 0) return ''
  const parts = []
  if (lastMove.ganh.length > 0) parts.push(`Gánh ${lastMove.ganh.length} quân`)
  if (lastMove.vay.length > 0) parts.push(`Vây ${lastMove.vay.length} quân`)
  return parts.join(' + ') + '!'
}

export default function CoGanh({ player }) {
  const [mode, setMode] = useState(() => (read('coganh:mode') === 'local' ? 'local' : 'bot'))
  const [level, setLevel] = useState(() => {
    const saved = read('coganh:level')
    return saved && LEVEL_NAMES[saved] ? saved : 'vua'
  })
  const [open, setOpen] = useState(() => (read('coganh:open') === 'off' ? 'off' : 'on'))
  const [started, setStarted] = useState(false)
  const [history, setHistory] = useState(() => [createInitialState(RED, open === 'on')])
  const [selected, setSelected] = useState(-1)
  const [stats, setStats] = useState(() => loadStats(player))

  const sound = useSounds('coganh')
  const reportedRef = useRef(false)

  const state = history[history.length - 1]
  const counts = useMemo(() => countPieces(state.board), [state.board])
  const isBotTurn = started && mode === 'bot' && !state.done && state.turn === BLUE
  const playing = started && history.length > 1 && !state.done

  const validTargets = useMemo(() => {
    if (selected < 0 || state.done || isBotTurn) return new Set()
    if (state.board[selected] !== state.turn) return new Set()
    if (state.forced.length > 0) return new Set(getTurnMoves(state).filter(move => move.from === selected).map(move => move.to))
    return new Set(getValidDestinations(state.board, selected))
  }, [selected, state, isBotTurn])

  // Quân phải đi khi đối phương vừa mở (không tính lượt của máy)
  const forcedFrom = useMemo(
    () => new Set(state.done || isBotTurn ? [] : state.forced.map(move => move.from)),
    [state, isBotTurn]
  )

  useEffect(() => {
    setStats(loadStats(player))
  }, [player?.type, player?.name])

  function commitMove(from, to) {
    const next = applyMove(state, from, to)
    if (!next) return false

    setHistory(prev => [...prev, next])
    setSelected(-1)

    if (next.done) {
      if (next.winner === RED || (mode === 'local' && next.winner !== null)) {
        sound.play('win')
      } else {
        sound.play('miss')
      }
    } else if (next.lastMove.captured.length > 0) {
      sound.play('match')
    } else {
      sound.play('flip')
    }
    return true
  }

  // Lượt của máy
  useEffect(() => {
    if (!isBotTurn) return
    const timer = setTimeout(() => {
      const move = chooseBotMove(state, level)
      if (move) {
        setHistory(prev => {
          const cur = prev[prev.length - 1]
          if (cur !== state || cur.done) return prev
          const next = applyMove(cur, move.from, move.to)
          if (!next) return prev
          if (next.done) {
            sound.play(next.winner === RED ? 'win' : 'miss')
          } else if (next.lastMove.captured.length > 0) {
            sound.play('match')
          } else {
            sound.play('flip')
          }
          return [...prev, next]
        })
      }
    }, 420)
    return () => clearTimeout(timer)
  }, [isBotTurn, state, level, sound])

  // Lưu kết quả & thống kê khi kết thúc ván
  useEffect(() => {
    if (!started || !state.done) {
      reportedRef.current = false
      return
    }
    if (reportedRef.current) return
    reportedRef.current = true

    const res = state.winner === null ? 0 : state.winner === RED ? 1 : -1
    finishGame('coganh', res)

    if (mode === 'bot') {
      setStats(prev => {
        const next = {
          wins: prev.wins + (res > 0 ? 1 : 0),
          losses: prev.losses + (res < 0 ? 1 : 0),
          draws: prev.draws + (res === 0 ? 1 : 0),
        }
        save(statsKey(player), JSON.stringify(next))
        return next
      })
    }
  }, [started, state.done, state.winner, mode, player])

  function startNewGame() {
    reportedRef.current = false
    setHistory([createInitialState(RED, open === 'on')])
    setSelected(-1)
  }

  async function handleRestart() {
    if (playing && !(await askUser('Bỏ ván đang chơi để bắt đầu ván mới?'))) return
    startNewGame()
  }

  async function handleLeave() {
    if (playing && !(await askUser('Bỏ ván đang chơi để đổi chế độ?'))) return
    startNewGame()
    setStarted(false)
    window.scrollTo(0, 0)
  }

  // Đi lại: nếu đấu máy thì lùi về lượt gần nhất của người chơi (Đỏ)
  const undoTarget = useMemo(() => {
    if (history.length <= 1 || isBotTurn) return -1
    if (mode === 'bot') {
      for (let i = history.length - 2; i >= 0; i--) {
        if (history[i].turn === RED) return i
      }
      return -1
    }
    return history.length - 2
  }, [history, mode, isBotTurn])

  function handleUndo() {
    if (undoTarget < 0) return
    reportedRef.current = false
    setHistory(prev => prev.slice(0, undoTarget + 1))
    setSelected(-1)
    sound.play('flip')
  }

  function handleNodeClick(idx) {
    if (state.done || isBotTurn) return
    const piece = state.board[idx]

    if (piece === state.turn) {
      if (forcedFrom.size > 0 && !forcedFrom.has(idx)) return
      setSelected(prev => (prev === idx ? -1 : idx))
      return
    }

    if (selected >= 0 && validTargets.has(idx)) {
      commitMove(selected, idx)
    } else if (selected >= 0) {
      setSelected(-1)
    }
  }

  if (!started) {
    return (
      <StartScreen
        path="co-ganh"
        start={() => {
          startNewGame()
          setStarted(true)
        }}
      >
        <Choices
          title="Chế độ chơi"
          options={MODES}
          value={mode}
          onChange={next => {
            setMode(next)
            save('coganh:mode', next)
          }}
        />
        {mode === 'bot' && (
          <Choices
            title="Độ khó"
            options={LEVELS}
            value={level}
            onChange={next => {
              setLevel(next)
              save('coganh:level', next)
            }}
          />
        )}
        <Choices
          title="Luật thế mở"
          options={OPEN_RULES}
          value={open}
          onChange={next => {
            setOpen(next)
            save('coganh:open', next)
          }}
        />
      </StartScreen>
    )
  }

  const redName = mode === 'bot' ? (player?.nick || 'Bạn') : 'Quân Đỏ'
  const blueName = mode === 'bot' ? `Máy (${LEVEL_NAMES[level]})` : 'Quân Xanh'
  const redPct = counts.R + counts.B > 0 ? (counts.R / (counts.R + counts.B)) * 100 : 50
  const capText = captureSummary(state.lastMove)

  const statusText = state.done
    ? state.winner === null
      ? 'Hòa cờ! (100 nước không ăn quân)'
      : mode === 'bot'
        ? state.winner === RED
          ? 'Bạn thắng!'
          : 'Máy thắng!'
        : `${state.winner === RED ? redName : blueName} thắng!`
    : isBotTurn
      ? `${blueName} đang tính nước…`
      : selected < 0 && forcedFrom.size > 0
      ? `Thế mở! ${state.turn === RED ? redName : blueName} phải vào gánh`
      : selected >= 0
        ? 'Chọn giao điểm xanh lá để di chuyển'
        : `Lượt của ${state.turn === RED ? redName : blueName}`

  const flippedSet = new Set(state.lastMove?.captured || [])

  return (
    <main className="cg" onClickCapture={sound.enabled ? sound.prepare : undefined}>
      <div className="cg-head">
        <h1>Cờ gánh</h1>
        <SoundButton sound={sound} />
        <ModeButton onClick={handleLeave}>
          ⚙ Đổi chế độ · {MODE_NAMES[mode]}
          {mode === 'bot' ? ' · ' + LEVEL_NAMES[level] : ''}
        </ModeButton>
      </div>

      <div className="cg-top">
        <div className="cg-players">
          <div className={'cg-card' + (!state.done && state.turn === RED ? ' is-turn' : '') + (state.winner === RED ? ' is-won' : '')}>
            <span className="cg-dot cg-dot-r" aria-hidden="true" />
            <div className="cg-card-info">
              <strong>{redName}</strong>
              <small>Đi trước</small>
            </div>
            <span className="cg-count" aria-label={`Quân đỏ: ${counts.R}`}>{counts.R}</span>
          </div>

          <div className={'cg-card' + (!state.done && state.turn === BLUE ? ' is-turn' : '') + (state.winner === BLUE ? ' is-won' : '')}>
            <span className="cg-dot cg-dot-b" aria-hidden="true" />
            <div className="cg-card-info">
              <strong>{blueName}</strong>
              <small>Đi sau</small>
            </div>
            <span className="cg-count" aria-label={`Quân xanh: ${counts.B}`}>{counts.B}</span>
          </div>
        </div>

        <div className="cg-bar" aria-hidden="true">
          <i style={{ width: `${redPct}%` }} />
        </div>

        <p className="cg-status" role="status">{statusText}</p>
        {capText && <p className="cg-banner" role="status">✦ {capText}</p>}
      </div>

      <div className="cg-board-wrap">
        <svg
          className="cg-svg"
          viewBox="0 0 500 500"
          role="grid"
          aria-label="Bàn cờ gánh 5 nhân 5"
        >
          <defs>
            <radialGradient id="cg-stone-r" cx="34%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#ffa8ab" />
              <stop offset="45%" stopColor="#e5484d" />
              <stop offset="100%" stopColor="#9f1e24" />
            </radialGradient>
            <radialGradient id="cg-stone-b" cx="34%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#a7ccff" />
              <stop offset="45%" stopColor="#2f7df6" />
              <stop offset="100%" stopColor="#18479c" />
            </radialGradient>
          </defs>

          {/* Các đường kẻ nối giao điểm */}
          <g aria-hidden="true">
            {EDGES.map(([a, b]) => (
              <line
                key={`${a}-${b}`}
                className="cg-line"
                x1={posX(a)}
                y1={posY(a)}
                x2={posX(b)}
                y2={posY(b)}
              />
            ))}
          </g>

          {/* 25 giao điểm */}
          {Array.from({ length: POINTS }, (_, idx) => {
            const x = posX(idx)
            const y = posY(idx)
            const piece = state.board[idx]
            const isSelected = selected === idx
            const isValid = validTargets.has(idx)
            const isLastFrom = state.lastMove?.from === idx
            const isLastTo = state.lastMove?.to === idx
            const isFlipped = flippedSet.has(idx)
            const interactive = !state.done && !isBotTurn && (isValid || (piece === state.turn && (forcedFrom.size === 0 || forcedFrom.has(idx))))
            const label = `Hàng ${rowOf(idx) + 1} cột ${colOf(idx) + 1}, ${
              piece === RED ? 'quân Đỏ' : piece === BLUE ? 'quân Xanh' : isValid ? 'ô trống đi được' : 'ô trống'
            }`

            return (
              <g
                key={idx}
                className={'cg-node' + (interactive ? '' : ' is-disabled')}
                role="button"
                tabIndex={interactive ? 0 : -1}
                aria-label={label}
                aria-pressed={isSelected}
                onClick={() => handleNodeClick(idx)}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    handleNodeClick(idx)
                  }
                }}
              >
                {/* Vùng chạm rộng (>= 44px trên màn 375px) */}
                <circle className="cg-hit" cx={x} cy={y} r="42" />
                <circle className="cg-focus-ring" cx={x} cy={y} r="36" />
                <circle className="cg-joint" cx={x} cy={y} r="5.5" />

                {isLastFrom && !piece && <circle className="cg-last-from" cx={x} cy={y} r="17" />}

                {isValid && (
                  <>
                    <circle className="cg-valid-dot" cx={x} cy={y} r="19" />
                    <circle className="cg-valid-core" cx={x} cy={y} r="7.5" />
                  </>
                )}

                {piece && (
                  <g
                    key={`p-${idx}-${isFlipped ? 'f' + state.movesCount : isLastTo ? 'm' + state.movesCount : 's'}`}
                    className={
                      'cg-piece' +
                      (isSelected ? ' is-selected' : '') +
                      (isFlipped ? ' is-flipped' : '') +
                      (isLastTo ? ' is-moved' : '')
                    }
                  >
                    {forcedFrom.has(idx) && !isSelected && <circle className="cg-forced" cx={x} cy={y} r="34" />}
                    {isSelected && <circle className="cg-selected-ring" cx={x} cy={y} r="33" />}
                    {isLastTo && !isSelected && <circle className="cg-last-to" cx={x} cy={y} r="32" />}
                    <circle cx={x} cy={y + 4} r="27" fill="rgba(32, 29, 53, 0.34)" />
                    <circle
                      cx={x}
                      cy={y}
                      r="27"
                      fill={piece === RED ? 'url(#cg-stone-r)' : 'url(#cg-stone-b)'}
                      stroke="#201d35"
                      strokeWidth="3.2"
                    />
                    <path
                      d={`M${x - 14} ${y - 8}a16 16 0 0 1 15 -9`}
                      fill="none"
                      stroke="rgba(255,255,255,0.65)"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                  </g>
                )}

                {isFlipped && (
                  <circle
                    key={`burst-${idx}-${state.movesCount}`}
                    className="cg-flip-burst"
                    cx={x}
                    cy={y}
                    r="29"
                  />
                )}
              </g>
            )
          })}
        </svg>
      </div>

      <div className="cg-side">
        {state.done && (
          <section className="cg-result" aria-live="polite">
            <h2>{statusText}</h2>
            <p>
              Tỉ số quân: Đỏ {counts.R} – {counts.B} Xanh · {state.movesCount} nước
            </p>
            <button type="button" className="primary" onClick={startNewGame}>
              ↻ Chơi ván mới
            </button>
          </section>
        )}

        <div className="cg-actions">
          <button type="button" disabled={undoTarget < 0} onClick={handleUndo}>
            ↶ Đi lại
          </button>
          <button type="button" onClick={handleRestart}>
            ↻ Ván mới
          </button>
        </div>

        {mode === 'bot' && (
          <section className="cg-stats" aria-label="Thống kê đấu máy">
            <div>
              <strong>{stats.wins}</strong>
              <small>Thắng</small>
            </div>
            <div>
              <strong>{stats.draws}</strong>
              <small>Hòa</small>
            </div>
            <div>
              <strong>{stats.losses}</strong>
              <small>Thua</small>
            </div>
          </section>
        )}

        <p className="cg-tip">
          <strong>Luật nhanh:</strong> Di chuyển 1 quân theo đường nối sang giao điểm trống kề bên.
          Đi vào giữa 2 quân địch đối xứng trên cùng đường thẳng để <strong>Gánh</strong>;
          vây kín cụm quân địch hết đường đi để <strong>Vây</strong> và lật toàn bộ sang màu mình.
          {state.open && <> Dời quân để lại khe cho đối phương gánh là <strong>Mở</strong>: đối phương bắt buộc phải vào gánh.</>}
        </p>
      </div>
    </main>
  )
}
