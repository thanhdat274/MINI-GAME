import React, { useEffect, useMemo, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import useSounds from '../memory/useSounds'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import {
  RED,
  BLACK,
  rowOf,
  colOf,
  isDark,
  sideOf,
  isKing,
  createInitialState,
  countPieces,
  getLegalMoves,
  applyMove,
  chooseBotMove,
} from './rules.mjs'
import './checkers.css'

const MODES = [
  ['bot', 'Đấu máy', 'Bạn cầm quân Đỏ'],
  ['local', '2 người cùng máy', 'Luân phiên đi'],
]

const LEVELS = [
  ['de', 'Dễ', 'Chơi thư giãn'],
  ['kho', 'Khó', 'Minimax thông minh'],
]

const MODE_NAMES = { bot: 'Đấu máy', local: '2 người cùng máy' }
const LEVEL_NAMES = { de: 'Dễ', kho: 'Khó' }

function statsKey(player, level) {
  return `checkers:stats:${player?.type || 'guest'}:${player?.name || 'local'}:${level}`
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

export default function Checkers({ player }) {
  const [mode, setMode] = useState(() => (read('checkers:mode') === 'local' ? 'local' : 'bot'))
  const [level, setLevel] = useState(() => (read('checkers:level') === 'de' ? 'de' : 'kho'))
  const [started, setStarted] = useState(false)
  const [history, setHistory] = useState(() => [createInitialState()])
  const [selected, setSelected] = useState(-1)
  const [stats, setStats] = useState(() => loadStats(player, level))

  const sound = useSounds('checkers')
  const state = history[history.length - 1]
  const counts = useMemo(() => countPieces(state.board), [state.board])
  const isBotTurn = started && mode === 'bot' && !state.done && state.turn === BLACK
  const playing = started && history.length > 1 && !state.done

  const legalMoves = useMemo(() => (state.done || isBotTurn ? [] : getLegalMoves(state)), [state, isBotTurn])
  const hasCapture = useMemo(() => legalMoves.some(m => m.captured >= 0), [legalMoves])
  const movableFrom = useMemo(() => new Set(legalMoves.map(m => m.from)), [legalMoves])

  const activeSelected = state.chainFrom >= 0 ? state.chainFrom : selected
  const validTargets = useMemo(() => {
    if (activeSelected < 0 || state.done || isBotTurn) return new Set()
    return new Set(legalMoves.filter(m => m.from === activeSelected).map(m => m.to))
  }, [activeSelected, legalMoves, state.done, isBotTurn])

  useEffect(() => {
    setStats(loadStats(player, level))
  }, [player?.type, player?.name, level])

  function commitMove(from, to) {
    const next = applyMove(state, from, to)
    if (!next) return false
    setHistory(prev => [...prev, next])
    setSelected(next.chainFrom >= 0 ? next.chainFrom : -1)

    if (next.done) {
      if (mode === 'bot') {
        const nextStats = {
          wins: stats.wins + (next.winner === RED ? 1 : 0),
          losses: stats.losses + (next.winner === BLACK ? 1 : 0),
        }
        setStats(nextStats)
        save(statsKey(player, level), JSON.stringify(nextStats))
      }
      if (next.winner === RED || mode === 'local') sound.play('win')
      else sound.play('miss')
    } else if (next.lastMove?.captured >= 0) {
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
      if (move) commitMove(move.from, move.to)
    }, state.chainFrom >= 0 ? 360 : 420)
    return () => clearTimeout(timer)
  }, [isBotTurn, state, level])

  function startGame() {
    save('checkers:mode', mode)
    save('checkers:level', level)
    setHistory([createInitialState()])
    setSelected(-1)
    setStarted(true)
  }

  async function handleNewGame() {
    if (playing && !(await askUser('Bỏ ván đang chơi để bắt đầu ván mới?'))) return
    setHistory([createInitialState()])
    setSelected(-1)
  }

  async function handleChangeMode() {
    if (playing && !(await askUser('Bỏ ván đang chơi để đổi chế độ?'))) return
    setStarted(false)
    setSelected(-1)
  }

  function handleUndo() {
    if (history.length <= 1 || isBotTurn) return
    if (mode === 'bot') {
      let idx = history.length - 2
      while (idx > 0 && history[idx].turn === BLACK) idx--
      setHistory(history.slice(0, idx + 1))
    } else {
      setHistory(history.slice(0, -1))
    }
    setSelected(-1)
  }

  function handleCellClick(idx) {
    if (state.done || isBotTurn) return
    if (validTargets.has(idx)) {
      commitMove(activeSelected, idx)
      return
    }
    if (state.chainFrom >= 0) return
    if (movableFrom.has(idx)) {
      setSelected(prev => (prev === idx ? -1 : idx))
    } else {
      setSelected(-1)
    }
  }

  if (!started) {
    return (
      <StartScreen path="co-dam" start={startGame}>
        <Choices title="Chế độ chơi" options={MODES} value={mode} onChange={setMode} />
        {mode === 'bot' && <Choices title="Độ khó" options={LEVELS} value={level} onChange={setLevel} />}
      </StartScreen>
    )
  }

  const modeLabel = mode === 'bot' ? `${MODE_NAMES.bot} · ${LEVEL_NAMES[level]}` : MODE_NAMES.local
  let statusText = ''
  if (state.done) {
    statusText =
      state.winner === RED
        ? mode === 'bot'
          ? 'Bạn thắng rồi!'
          : 'Phe Đỏ thắng!'
        : mode === 'bot'
          ? 'Máy thắng!'
          : 'Phe Đen thắng!'
  } else if (isBotTurn) {
    statusText = 'Máy đang suy nghĩ...'
  } else if (state.chainFrom >= 0) {
    statusText = 'Ăn liên hoàn! Hãy ăn tiếp quân đối thủ.'
  } else if (hasCapture) {
    statusText = `Lượt ${state.turn === RED ? 'Đỏ' : 'Đen'} — Bắt buộc ăn quân!`
  } else {
    statusText = `Lượt ${state.turn === RED ? 'Đỏ' : 'Đen'}`
  }

  return (
    <main className="ck-wrap">
      <ModeButton onClick={handleChangeMode}>{`⚙ Đổi chế độ · ${modeLabel}`}</ModeButton>

      <div className="ck-hud">
        <div className="ck-score">
          <span className={'ck-pill' + (!state.done && state.turn === RED ? ' is-active' : '')}>
            <i className="ck-dot red" aria-hidden="true" />
            Đỏ: {counts.red}
          </span>
          <span className={'ck-pill' + (!state.done && state.turn === BLACK ? ' is-active' : '')}>
            <i className="ck-dot black" aria-hidden="true" />
            {mode === 'bot' ? 'Máy' : 'Đen'}: {counts.black}
          </span>
        </div>
        <SoundButton sound={sound} />
      </div>

      <div className="ck-status" aria-live="polite">
        {statusText}
      </div>

      <div className="ck-board-box">
        <div className="ck-board" role="grid" aria-label="Bàn cờ đam 8×8">
          {state.board.map((piece, idx) => {
            const r = rowOf(idx)
            const c = colOf(idx)
            const dark = isDark(r, c)
            const isTarget = validTargets.has(idx)
            const isSel = activeSelected === idx
            const canPick = movableFrom.has(idx)
            const isLast = state.lastMove && (state.lastMove.from === idx || state.lastMove.to === idx)
            const side = sideOf(piece)

            return (
              <button
                key={idx}
                type="button"
                className={
                  'ck-cell' +
                  (dark ? ' dark' : '') +
                  (canPick ? ' can-pick' : '') +
                  (isTarget ? ' is-target' : '') +
                  (isSel ? ' is-selected' : '') +
                  (isLast ? ' is-last' : '')
                }
                aria-label={`Hàng ${r + 1} cột ${c + 1}${side === RED ? ', quân đỏ' : side === BLACK ? ', quân đen' : ''}${isKing(piece) ? ' vua' : ''}`}
                onClick={() => handleCellClick(idx)}
              >
                {piece !== 0 && (
                  <span
                    className={
                      'ck-piece ' +
                      (side === RED ? 'red' : 'black') +
                      (hasCapture && canPick ? ' is-forced' : '')
                    }
                  >
                    {isKing(piece) && (
                      <span className="ck-crown" aria-hidden="true">
                        ♛
                      </span>
                    )}
                  </span>
                )}
                {isTarget && <span className="ck-target-dot" aria-hidden="true" />}
              </button>
            )
          })}
        </div>
      </div>

      <div className="ck-actions">
        <button type="button" onClick={handleUndo} disabled={history.length <= 1 || isBotTurn}>
          ↩ Đi lại
        </button>
        <button type="button" className="primary" onClick={handleNewGame}>
          ↻ Ván mới
        </button>
      </div>

      {mode === 'bot' && (
        <div className="ck-stats">
          Thành tích ({LEVEL_NAMES[level]}): {stats.wins} thắng · {stats.losses} thua
        </div>
      )}
    </main>
  )
}
