import React, { useEffect, useMemo, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import useSounds from '../memory/useSounds'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import {
  RED,
  BLUE,
  ANIMALS,
  terrainOf,
  createInitialState,
  countPieces,
  getValidDestinations,
  applyMove,
  chooseBotMove,
  suggestBestMove,
  undoHistory,
} from './rules.mjs'
import './junglechess.css'

const MODES = [
  ['bot', 'Đấu máy', 'Bạn cầm phe Đỏ'],
  ['local', '2 người cùng máy', 'Luân phiên đi'],
]

const LEVELS = [
  ['de', 'Dễ', 'Chơi thư giãn'],
  ['kho', 'Khó', 'Tính sâu 3 nước'],
]

const MODE_NAMES = { bot: 'Đấu máy', local: '2 người cùng máy' }
const LEVEL_NAMES = { de: 'Dễ', kho: 'Khó' }

function statsKey(player, level) {
  return `junglechess:stats:${player?.type || 'guest'}:${player?.name || 'local'}:${level}`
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

export default function JungleChess({ player }) {
  const [mode, setMode] = useState(() => (read('junglechess:mode') === 'local' ? 'local' : 'bot'))
  const [level, setLevel] = useState(() => (read('junglechess:level') === 'de' ? 'de' : 'kho'))
  const [started, setStarted] = useState(false)
  const [history, setHistory] = useState(() => [createInitialState(RED)])
  const [selected, setSelected] = useState(-1)
  const [hint, setHint] = useState(null)
  const [stats, setStats] = useState(() => loadStats(player, level))

  const sound = useSounds('junglechess')
  const state = history[history.length - 1]
  const counts = useMemo(() => countPieces(state.board), [state.board])
  const isBotTurn = started && mode === 'bot' && !state.done && state.turn === BLUE
  const playing = started && history.length > 1 && !state.done

  const validTargets = useMemo(() => {
    if (selected < 0 || state.done || isBotTurn) return new Set()
    const piece = state.board[selected]
    if (!piece || piece.side !== state.turn) return new Set()
    return new Set(getValidDestinations(state.board, selected))
  }, [selected, state, isBotTurn])

  useEffect(() => {
    setStats(loadStats(player, level))
  }, [player?.type, player?.name, level])

  function commitMove(from, to) {
    const next = applyMove(state, from, to)
    if (!next) return false
    setHistory(prev => [...prev, next])
    setSelected(-1)
    setHint(null)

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
    } else if (next.lastMove?.captured) {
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
    }, 360)
    return () => clearTimeout(timer)
  }, [isBotTurn, state, level])

  function startMatch() {
    save('junglechess:mode', mode)
    save('junglechess:level', level)
    setHistory([createInitialState(RED)])
    setSelected(-1)
    setHint(null)
    setStarted(true)
  }

  async function changeMode() {
    if (playing && !(await askUser('Bỏ ván đang chơi để đổi chế độ?'))) return
    setStarted(false)
    setSelected(-1)
    setHint(null)
  }

  async function restart() {
    if (playing && !(await askUser('Bỏ ván hiện tại để chơi ván mới?'))) return
    setHistory([createInitialState(RED)])
    setSelected(-1)
    setHint(null)
  }

  function undo() {
    if (isBotTurn || history.length <= 1) return
    setHistory(prev => undoHistory(prev, mode))
    setSelected(-1)
    setHint(null)
  }

  function handleHint() {
    if (state.done || isBotTurn) return
    const move = suggestBestMove(state)
    if (move) {
      setHint(move)
      setSelected(move.from)
    }
  }

  function handleCellClick(idx) {
    if (state.done || isBotTurn) return
    if (validTargets.has(idx)) {
      commitMove(selected, idx)
      return
    }
    const piece = state.board[idx]
    if (piece && piece.side === state.turn) {
      setSelected(idx === selected ? -1 : idx)
    } else {
      setSelected(-1)
    }
  }

  if (!started) {
    return (
      <StartScreen path="co-thu" start={startMatch}>
        <Choices title="Chế độ chơi" options={MODES} value={mode} onChange={setMode} />
        {mode === 'bot' && (
          <Choices title="Độ khó máy" options={LEVELS} value={level} onChange={setLevel} />
        )}
      </StartScreen>
    )
  }

  const redName = mode === 'bot' ? (player?.name || 'Bạn') : 'Phe Đỏ'
  const blueName = mode === 'bot' ? `Máy (${LEVEL_NAMES[level]})` : 'Phe Xanh'
  const modeLabel = mode === 'bot'
    ? `⚙ Đổi chế độ · ${MODE_NAMES[mode]} · ${LEVEL_NAMES[level]}`
    : `⚙ Đổi chế độ · ${MODE_NAMES[mode]}`

  let statusText = ''
  if (state.done) {
    const winName = state.winner === RED ? redName : blueName
    const reasonText =
      state.reason === 'den'
        ? 'vào hang đối phương'
        : state.reason === 'capture_all'
          ? 'ăn hết quân đối phương'
          : 'chặn hết nước đi'
    statusText = `🏆 ${winName} thắng (${reasonText})!`
  } else if (isBotTurn) {
    statusText = `⏳ ${blueName} đang suy nghĩ...`
  } else {
    const turnName = state.turn === RED ? redName : blueName
    const selPiece = selected >= 0 ? state.board[selected] : null
    statusText = selPiece
      ? `Đã chọn ${ANIMALS[selPiece.rank].emoji} ${ANIMALS[selPiece.rank].name} (${selPiece.rank}) — chọn ô đến`
      : `Lượt của ${turnName}`
  }

  return (
    <main className="jc">
      <ModeButton onClick={changeMode}>{modeLabel}</ModeButton>

      <header className="jc-head">
        <h1>Cờ Thú</h1>
        <SoundButton sound={sound} />
      </header>

      <section className="jc-top">
        <div className="jc-players">
          <div className={'jc-card' + (!state.done && state.turn === RED ? ' is-turn' : '') + (state.winner === RED ? ' is-won' : '')}>
            <span className="jc-badge jc-badge-r" aria-hidden="true" />
            <div className="jc-card-body">
              <strong>{redName}</strong>
              <span>Còn {counts[RED]} thú</span>
            </div>
          </div>
          <div className={'jc-card' + (!state.done && state.turn === BLUE ? ' is-turn' : '') + (state.winner === BLUE ? ' is-won' : '')}>
            <span className="jc-badge jc-badge-b" aria-hidden="true" />
            <div className="jc-card-body">
              <strong>{blueName}</strong>
              <span>Còn {counts[BLUE]} thú</span>
            </div>
          </div>
        </div>
        <p className={'jc-status' + (state.done ? ' is-win' : '')} aria-live="polite">{statusText}</p>
      </section>

      <section className="jc-board-wrap" aria-label="Bàn Cờ Thú 7 cột 9 hàng">
        <div className="jc-board">
          {state.board.map((piece, idx) => {
            const terrain = terrainOf(idx)
            const isTarget = validTargets.has(idx)
            const isSelected = idx === selected
            const isLast = state.lastMove && (state.lastMove.from === idx || state.lastMove.to === idx)
            const isHintFrom = hint && hint.from === idx
            const isHintTo = hint && hint.to === idx
            const cls = [
              'jc-cell',
              terrain !== 'land' ? `is-${terrain}` : '',
              isSelected ? 'is-selected' : '',
              isTarget ? 'is-target' : '',
              isLast ? 'is-last' : '',
              isHintFrom ? 'is-hint-from' : '',
              isHintTo ? 'is-hint-to' : '',
              piece ? 'has-piece' : '',
            ].filter(Boolean).join(' ')

            const terrainLabel =
              terrain === 'den-r' || terrain === 'den-b'
                ? 'Hang'
                : terrain === 'trap-r' || terrain === 'trap-b'
                  ? 'Bẫy'
                  : ''

            const aria = piece
              ? `${ANIMALS[piece.rank].name} cấp ${piece.rank} phe ${piece.side === RED ? 'Đỏ' : 'Xanh'}`
              : terrainLabel || (terrain === 'river' ? 'Ô sông' : 'Ô trống')

            return (
              <button
                key={idx}
                type="button"
                className={cls}
                onClick={() => handleCellClick(idx)}
                aria-label={aria}
              >
                {terrainLabel && !piece && <span className="jc-terrain-tag">{terrainLabel}</span>}
                {piece && (
                  <span className={`jc-piece is-${piece.side.toLowerCase()}`} title={`${ANIMALS[piece.rank].name} (${piece.rank})`}>
                    <span className="jc-emoji" aria-hidden="true">{ANIMALS[piece.rank].emoji}</span>
                    <span className="jc-rank">{piece.rank}</span>
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </section>

      <aside className="jc-side">
        <div className="jc-actions">
          <button type="button" onClick={undo} disabled={isBotTurn || history.length <= 1}>↩ Hoàn tác</button>
          <button type="button" onClick={handleHint} disabled={state.done || isBotTurn}>💡 Gợi ý</button>
          <button type="button" className="primary jc-restart" onClick={restart}>↻ Ván mới</button>
        </div>

        {mode === 'bot' && (
          <div className="jc-stats">
            <span>Thắng: {stats.wins}</span>
            <span>Thua: {stats.losses}</span>
          </div>
        )}

        <p className="jc-legend">
          🐘8 &gt; 🦁7 &gt; 🐯6 &gt; 🐆5 &gt; 🐺4 &gt; 🐕3 &gt; 🐱2 &gt; 🐭1 (🐭 ăn được 🐘).
          🐭 bơi sông; 🦁🐯 nhảy qua sông; vào bẫy địch bị hạ về 0.
        </p>
      </aside>
    </main>
  )
}
