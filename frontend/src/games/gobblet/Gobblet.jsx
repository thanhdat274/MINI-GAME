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
  SIZES,
  SIZE_NAMES,
  createInitialState,
  topPiece,
  getValidTargetsForReserve,
  getValidTargetsForBoard,
  applyMove,
  chooseBotMove,
} from './rules.mjs'
import './gobblet.css'

const MODES = [
  ['bot', 'Đấu máy', 'Bạn đi trước'],
  ['local', '2 người cùng máy', 'Luân phiên chụp nón'],
]

const LEVELS = [
  ['de', 'Dễ', 'Chơi làm quen'],
  ['kho', 'Khó', 'Tính trước 3 nước'],
]

const MODE_NAMES = { bot: 'Đấu máy', local: '2 người' }
const LEVEL_NAMES = { de: 'Dễ', kho: 'Khó' }

function statsKey(player, level) {
  return `gobblet:stats:${player?.type || 'guest'}:${player?.name || 'local'}:${level}`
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

export default function Gobblet({ player }) {
  const [mode, setMode] = useState(() => (read('gobblet:mode') === 'local' ? 'local' : 'bot'))
  const [level, setLevel] = useState(() => (read('gobblet:level') === 'de' ? 'de' : 'kho'))
  const [started, setStarted] = useState(false)
  const [state, setState] = useState(() => createInitialState())
  // selection: null | { type: 'reserve', size } | { type: 'board', from }
  const [selection, setSelection] = useState(null)
  const [stats, setStats] = useState(() => loadStats(player, level))

  const sound = useSounds('gobblet')
  const isBotTurn = started && mode === 'bot' && !state.done && state.turn === P2
  const playing = started && !state.done && state.moves > 0

  useEffect(() => {
    setStats(loadStats(player, level))
  }, [player?.type, player?.name, level])

  function startNewGame() {
    setState(createInitialState())
    setSelection(null)
    setStarted(true)
  }

  function recordOutcome(next) {
    if (!next.done) return
    if (mode === 'bot') {
      const nextStats = {
        wins: stats.wins + (next.winner === P1 ? 1 : 0),
        losses: stats.losses + (next.winner === P2 ? 1 : 0),
      }
      setStats(nextStats)
      save(statsKey(player, level), JSON.stringify(nextStats))
    }
    if (next.winner === P1 || mode === 'local') sound.play('win')
    else sound.play('miss')
  }

  useEffect(() => {
    if (!isBotTurn) return
    const timer = setTimeout(() => {
      const move = chooseBotMove(state, level)
      if (!move) return
      const next = applyMove(state, move)
      sound.play('flip')
      setState(next)
      if (next.done) recordOutcome(next)
    }, 380)
    return () => clearTimeout(timer)
  }, [isBotTurn, state, level])

  async function handleChangeMode() {
    if (playing && !(await askUser('Bỏ ván đang chơi để đổi chế độ?'))) return
    setStarted(false)
  }

  async function handleRestart() {
    if (playing && !(await askUser('Bỏ ván đang chơi để bắt đầu ván mới?'))) return
    startNewGame()
  }

  function handleSelectReserve(owner, size) {
    if (!started || state.done || isBotTurn || owner !== state.turn) return
    if (state.reserve[owner][size] <= 0) return
    if (selection?.type === 'reserve' && selection.size === size) {
      setSelection(null)
    } else {
      setSelection({ type: 'reserve', size })
    }
  }

  function handleCellClick(idx) {
    if (!started || state.done || isBotTurn) return

    // Nếu đang chọn quân và bấm vào ô hợp lệ -> thực hiện nước đi
    if (selection) {
      const targets =
        selection.type === 'reserve'
          ? getValidTargetsForReserve(state, selection.size)
          : getValidTargetsForBoard(state, selection.from)

      if (targets.includes(idx)) {
        const move =
          selection.type === 'reserve'
            ? { type: 'place', size: selection.size, to: idx }
            : { type: 'move', from: selection.from, to: idx }
        const next = applyMove(state, move)
        sound.play('flip')
        setSelection(null)
        setState(next)
        if (next.done) recordOutcome(next)
        return
      }
    }

    // Chọn quân của mình trên bàn để di chuyển
    const top = topPiece(state.board, idx)
    if (top && top.player === state.turn) {
      if (selection?.type === 'board' && selection.from === idx) {
        setSelection(null)
      } else {
        setSelection({ type: 'board', from: idx })
      }
    } else {
      setSelection(null)
    }
  }

  if (!started) {
    return (
      <StartScreen path="co-chup-non" start={startNewGame}>
        <Choices
          title="Chế độ chơi"
          options={MODES}
          value={mode}
          onChange={v => {
            setMode(v)
            save('gobblet:mode', v)
          }}
        />
        {mode === 'bot' && (
          <Choices
            title="Độ khó"
            options={LEVELS}
            value={level}
            onChange={v => {
              setLevel(v)
              save('gobblet:level', v)
            }}
          />
        )}
      </StartScreen>
    )
  }

  const validTargets = new Set(
    selection
      ? selection.type === 'reserve'
        ? getValidTargetsForReserve(state, selection.size)
        : getValidTargetsForBoard(state, selection.from)
      : []
  )
  const winSet = new Set(state.winLine || [])

  const p1Name = mode === 'bot' ? 'Bạn (Cam)' : 'Người 1 (Cam)'
  const p2Name = mode === 'bot' ? 'Máy (Xanh)' : 'Người 2 (Xanh)'

  let statusText = ''
  if (state.done) {
    const winName = state.winner === P1 ? p1Name : p2Name
    statusText =
      state.winReason === 'uncovered'
        ? `${winName} thắng! (Đối thủ nhấc quân làm lộ hàng 3)`
        : `${winName} thắng!`
  } else if (isBotTurn) {
    statusText = 'Máy đang suy nghĩ…'
  } else {
    const who = state.turn === P1 ? p1Name : p2Name
    statusText = selection ? `${who}: chọn ô trống hoặc chụp lên quân nhỏ hơn` : `${who}: chọn quân từ khay hoặc trên bàn`
  }

  const modeLabel =
    mode === 'bot'
      ? `⚙ Đổi chế độ · ${MODE_NAMES[mode]} · ${LEVEL_NAMES[level]}`
      : `⚙ Đổi chế độ · ${MODE_NAMES[mode]}`

  function renderTray(owner, label) {
    const active = !state.done && state.turn === owner && !(mode === 'bot' && owner === P2)
    return (
      <div className={`gb-tray${active ? ' is-active' : ''}`}>
        <span className="gb-tray-label">{label}</span>
        <div className="gb-tray-items">
          {SIZES.map(size => {
            const count = state.reserve[owner][size]
            const isSel = active && selection?.type === 'reserve' && selection.size === size
            return (
              <button
                key={size}
                type="button"
                className={`gb-tray-btn${isSel ? ' is-selected' : ''}`}
                disabled={!active || count <= 0}
                onClick={() => handleSelectReserve(owner, size)}
                aria-label={`${label} quân ${SIZE_NAMES[size]}, còn ${count}`}
              >
                <span className={`gb-mini-piece ${owner === P1 ? 'p1' : 'p2'} s${size}`} aria-hidden="true" />
                <span>×{count}</span>
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <div className="gb-wrap">
      <ModeButton onClick={handleChangeMode}>{modeLabel}</ModeButton>

      <div className="gb-bar">
        <div className="gb-status" aria-live="polite">
          <span className={`gb-dot ${state.turn === P1 ? 'p1' : 'p2'}`} aria-hidden="true" />
          <span>{statusText}</span>
        </div>
        <div className="gb-actions">
          <SoundButton sound={sound} />
          <button type="button" className="gb-btn" onClick={handleRestart}>
            Ván mới
          </button>
        </div>
      </div>

      {state.done && (
        <div className="gb-banner">
          <strong>{statusText}</strong>
          <button type="button" className="primary" onClick={startNewGame}>
            Chơi lại
          </button>
        </div>
      )}

      {renderTray(P2, p2Name)}

      <div className="gb-board" role="grid" aria-label="Bàn cờ Chụp Nón 3x3">
        {state.board.map((stack, idx) => {
          const top = stack.length > 0 ? stack[stack.length - 1] : null
          const isSel = selection?.type === 'board' && selection.from === idx
          const isTarget = validTargets.has(idx)
          const isWin = winSet.has(idx)

          const cls = [
            'gb-cell',
            isSel && 'is-selected',
            isTarget && 'is-target',
            isWin && 'is-win',
          ]
            .filter(Boolean)
            .join(' ')

          return (
            <button
              key={idx}
              type="button"
              className={cls}
              onClick={() => handleCellClick(idx)}
              aria-label={`Ô ${Math.floor(idx / 3) + 1}-${(idx % 3) + 1}${top ? `, quân ${top.player === P1 ? 'Cam' : 'Xanh'} cỡ ${SIZE_NAMES[top.size]}` : ', trống'}`}
            >
              {top && (
                <span className={`gb-piece ${top.player === P1 ? 'p1' : 'p2'} s${top.size}`} aria-hidden="true">
                  {top.size}
                </span>
              )}
              {stack.length > 1 && <span className="gb-stack-badge">×{stack.length}</span>}
            </button>
          )
        })}
      </div>

      {renderTray(P1, p1Name)}

      <div className="gb-footer">
        <span>Quân lớn chụp đè quân nhỏ · Tạo hàng 3 là thắng</span>
        {mode === 'bot' && (
          <span>
            Thắng {stats.wins} · Thua {stats.losses}
          </span>
        )}
      </div>
    </div>
  )
}
