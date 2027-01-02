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
  pieceAttrs,
  describePiece,
  givePiece,
  placePiece,
  chooseBotPlace,
  chooseBotGive,
} from './rules.mjs'
import './quarto.css'

const MODES = [
  ['bot', 'Đấu máy', 'Bạn chọn quân đầu'],
  ['local', '2 người cùng máy', 'Đấu trí trực tiếp'],
]

const LEVELS = [
  ['de', 'Dễ', 'Chơi làm quen'],
  ['kho', 'Khó', 'Chặn nước Quarto'],
]

const MODE_NAMES = { bot: 'Đấu máy', local: '2 người' }
const LEVEL_NAMES = { de: 'Dễ', kho: 'Khó' }

function statsKey(player, level) {
  return `quarto:stats:${player?.type || 'guest'}:${player?.name || 'local'}:${level}`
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

function PieceIcon({ id }) {
  const { tall, dark, round, hollow } = pieceAttrs(id)
  const fill = dark ? '#2d3436' : '#f7d794'
  const stroke = dark ? '#0f172a' : '#8c5a2b'
  const holeFill = dark ? '#e2e8f0' : '#4a3728'
  const size = tall ? 38 : 26
  const offset = (48 - size) / 2

  return (
    <svg className="qt-piece-svg" viewBox="0 0 48 48" aria-hidden="true">
      {round ? (
        <circle cx="24" cy="24" r={size / 2} fill={fill} stroke={stroke} strokeWidth="3" />
      ) : (
        <rect
          x={offset}
          y={offset}
          width={size}
          height={size}
          rx="5"
          fill={fill}
          stroke={stroke}
          strokeWidth="3"
        />
      )}
      {tall && (
        <circle
          cx="24"
          cy="24"
          r={size / 2 - 5}
          fill="none"
          stroke={stroke}
          strokeWidth="1.4"
          strokeDasharray="3 2"
          opacity="0.55"
        />
      )}
      {hollow && <circle cx="24" cy="24" r={tall ? 6.5 : 5} fill={holeFill} />}
    </svg>
  )
}

export default function Quarto({ player }) {
  const [mode, setMode] = useState(() => (read('quarto:mode') === 'local' ? 'local' : 'bot'))
  const [level, setLevel] = useState(() => (read('quarto:level') === 'de' ? 'de' : 'kho'))
  const [started, setStarted] = useState(false)
  const [state, setState] = useState(() => createInitialState())
  const [stats, setStats] = useState(() => loadStats(player, level))

  const sound = useSounds('quarto')
  const isBotTurn = started && mode === 'bot' && !state.done && state.turn === P2
  const playing = started && !state.done && (state.available.length < 16 || state.pendingPiece !== null)

  useEffect(() => {
    setStats(loadStats(player, level))
  }, [player?.type, player?.name, level])

  function startNewGame() {
    setState(createInitialState())
    setStarted(true)
  }

  function recordOutcome(next) {
    if (!next.done) return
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
  }

  function handleGive(pieceId) {
    if (isBotTurn || state.done || state.phase !== 'give') return
    const next = givePiece(state, pieceId)
    if (!next) return
    setState(next)
    sound.play('flip')
  }

  function handlePlace(cellIndex) {
    if (isBotTurn || state.done || state.phase !== 'place') return
    const next = placePiece(state, cellIndex)
    if (!next) return
    setState(next)
    if (next.done) recordOutcome(next)
    else sound.play('match')
  }

  useEffect(() => {
    if (!isBotTurn) return
    const timer = setTimeout(() => {
      if (state.phase === 'place') {
        const cell = chooseBotPlace(state, level)
        if (cell >= 0) {
          const next = placePiece(state, cell)
          if (next) {
            setState(next)
            if (next.done) recordOutcome(next)
            else sound.play('match')
          }
        }
      } else if (state.phase === 'give') {
        const piece = chooseBotGive(state, level)
        if (piece >= 0) {
          const next = givePiece(state, piece)
          if (next) {
            setState(next)
            sound.play('flip')
          }
        }
      }
    }, 450)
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
    startNewGame()
  }

  if (!started) {
    return (
      <StartScreen
        path="co-quarto"
        start={() => {
          save('quarto:mode', mode)
          save('quarto:level', level)
          startNewGame()
        }}
      >
        <Choices title="Chế độ chơi" options={MODES} value={mode} onChange={setMode} />
        {mode === 'bot' && (
          <Choices title="Độ khó" options={LEVELS} value={level} onChange={setLevel} />
        )}
      </StartScreen>
    )
  }

  const p1Name = mode === 'bot' ? 'Bạn' : 'Người 1'
  const p2Name = mode === 'bot' ? 'Máy' : 'Người 2'
  const currentName = state.turn === P1 ? p1Name : p2Name
  const otherName = state.turn === P1 ? p2Name : p1Name

  let statusText = ''
  if (state.done) {
    if (state.winner === 0) statusText = 'Hòa! Đã hết 16 quân cờ.'
    else {
      const winnerName = state.winner === P1 ? p1Name : p2Name
      statusText = `Quarto! ${winnerName} thắng (4 quân cùng tính chất: ${state.winLabel})`
    }
  } else if (state.phase === 'place') {
    statusText = `${currentName}: đặt quân vào 1 ô trống trên bàn`
  } else {
    statusText = `${currentName}: chọn 1 quân đưa cho ${otherName}`
  }

  const winSet = new Set(state.winLine || [])
  const modeCaption = mode === 'bot' ? `${MODE_NAMES[mode]} · ${LEVEL_NAMES[level]}` : MODE_NAMES[mode]

  return (
    <main className="qt-page">
      <ModeButton onClick={handleBackToMenu}>⚙ Đổi chế độ · {modeCaption}</ModeButton>

      <div className="qt-top">
        <div className={'qt-status' + (state.done ? ' is-win' : '')} aria-live="polite">
          {statusText}
        </div>
        <SoundButton sound={sound} />
      </div>

      <div className="qt-main">
        <div className="qt-board" role="grid" aria-label="Bàn cờ Quarto 4x4">
          {state.board.map((pieceId, idx) => {
            const canPlace = !isBotTurn && !state.done && state.phase === 'place' && pieceId === null
            const cls = [
              'qt-cell',
              canPlace ? 'is-open' : '',
              state.lastCell === idx ? 'is-last' : '',
              winSet.has(idx) ? 'is-win' : '',
            ]
              .filter(Boolean)
              .join(' ')
            return (
              <button
                key={idx}
                type="button"
                className={cls}
                disabled={!canPlace}
                aria-label={
                  pieceId !== null
                    ? `Ô ${idx + 1}: quân ${describePiece(pieceId)}`
                    : `Ô trống ${idx + 1}`
                }
                onClick={() => handlePlace(idx)}
              >
                {pieceId !== null && <PieceIcon id={pieceId} />}
              </button>
            )
          })}
        </div>

        <div className="qt-side">
          <div className={'qt-pending-box' + (state.phase === 'place' && !state.done ? ' is-active' : '')}>
            <div className="qt-pending-slot">
              {state.pendingPiece !== null ? <PieceIcon id={state.pendingPiece} /> : <span>—</span>}
            </div>
            <div className="qt-pending-text">
              <strong>Quân cần đặt</strong>
              <span>
                {state.pendingPiece !== null
                  ? describePiece(state.pendingPiece)
                  : 'Chưa chọn quân'}
              </span>
            </div>
          </div>

          <div className="qt-tray-wrap">
            <div className="qt-tray-title">
              Kho quân còn lại ({state.available.length}/16)
            </div>
            <div className="qt-tray">
              {state.available.map(id => {
                const canGive = !isBotTurn && !state.done && state.phase === 'give'
                return (
                  <button
                    key={id}
                    type="button"
                    className="qt-tray-btn"
                    disabled={!canGive}
                    title={describePiece(id)}
                    aria-label={`Chọn quân ${describePiece(id)}`}
                    onClick={() => handleGive(id)}
                  >
                    <PieceIcon id={id} />
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="qt-actions">
        <button type="button" className="primary" onClick={handleRestart}>
          {state.done ? '▶ Chơi lại' : '↻ Ván mới'}
        </button>
      </div>

      {mode === 'bot' && (
        <div className="qt-stats">
          Thành tích ({LEVEL_NAMES[level]}): Thắng {stats.wins} · Hòa {stats.draws} · Thua {stats.losses}
        </div>
      )}
    </main>
  )
}
