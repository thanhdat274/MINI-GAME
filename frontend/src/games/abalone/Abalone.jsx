import React, { useEffect, useMemo, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  ALL_CELLS, DIRS, P1, P2, TARGET_CAPTURES, keyOf, parseKey,
  createState, isValidSelection, getValidDirections, applyMove, chooseAIMove,
} from './rules.mjs'
import './abalone.css'

const MODES = [
  ['ai', 'Đấu máy', 'Chơi với AI'],
  ['pvp', '2 người', 'Cùng máy'],
]

const LEVELS = [
  ['easy', 'Dễ', 'Thư giãn'],
  ['hard', 'Khó', 'Tính toán'],
]

const DIR_LABELS = ['→', '↗', '↖', '←', '↙', '↘']
const DIR_NAMES = ['Phải', 'Trên phải', 'Trên trái', 'Trái', 'Dưới trái', 'Dưới phải']

const HEX_SIZE = 24
const CX = 180
const CY = 166

function axialToPixel(q, r) {
  const x = CX + HEX_SIZE * Math.sqrt(3) * (q + r / 2)
  const y = CY + HEX_SIZE * 1.5 * r
  return [x, y]
}

export default function Abalone({ player }) {
  const [started, setStarted] = useState(false)
  const [mode, setMode] = useState('ai')
  const [level, setLevel] = useState('hard')
  const [state, setState] = useState(() => createState())
  const [selected, setSelected] = useState([])
  const sound = useSounds('abalone')
  const aiTimer = useRef(null)

  const recordKey = `abalone:${player?.type || 'guest'}:${player?.name || 'guest'}:${mode}:${level}`
  const [wins, setWins] = useState(() => Number(read(recordKey)) || 0)

  useEffect(() => {
    setWins(Number(read(recordKey)) || 0)
  }, [recordKey])

  const aiTurn = started && mode === 'ai' && state.turn === P2 && state.winner === null

  useEffect(() => {
    if (!aiTurn) return
    aiTimer.current = setTimeout(() => {
      const move = chooseAIMove(state, level)
      if (!move) return
      const prevCap = state.captured[P2]
      const next = applyMove(state, move.keys, move.dirIndex)
      if (next.winner === P2) sound.play('miss')
      else if (next.captured[P2] > prevCap) sound.play('match')
      else sound.play('flip')
      setSelected([])
      setState(next)
    }, 420)
    return () => clearTimeout(aiTimer.current)
  }, [aiTurn, state, level, sound])

  useEffect(() => {
    if (!started || state.winner !== P1 || mode !== 'ai') return
    setWins(prev => {
      const next = prev + 1
      save(recordKey, String(next))
      return next
    })
  }, [state.winner, started, mode, recordKey])

  const validDirs = useMemo(() => {
    if (aiTurn || state.winner !== null || selected.length === 0) return []
    return getValidDirections(state.board, selected, state.turn)
  }, [aiTurn, state, selected])

  // Bản đồ ô đích -> hướng đi để người chơi có thể bấm trực tiếp lên ô đích
  const targetDirMap = useMemo(() => {
    const map = new Map()
    for (const vd of validDirs) {
      const [dq, dr] = DIRS[vd.dirIndex]
      for (const k of selected) {
        const [q, r] = parseKey(k)
        const nk = keyOf(q + dq, r + dr)
        if (!selected.includes(nk)) {
          if (!map.has(nk)) map.set(nk, vd.dirIndex)
        }
      }
    }
    return map
  }, [validDirs, selected])

  function startGame() {
    clearTimeout(aiTimer.current)
    setState(createState())
    setSelected([])
    setStarted(true)
  }

  async function changeMode() {
    if (state.moves > 0 && state.winner === null) {
      const ok = await askUser('Bỏ ván đang chơi để đổi chế độ?')
      if (!ok) return
    }
    clearTimeout(aiTimer.current)
    setStarted(false)
  }

  async function newGame() {
    if (state.moves > 0 && state.winner === null) {
      const ok = await askUser('Bỏ ván đang chơi và bắt đầu ván mới?')
      if (!ok) return
    }
    startGame()
  }

  function executeMove(dirIndex) {
    if (aiTurn || state.winner !== null || selected.length === 0) return
    const prevCap = state.captured[state.turn]
    const next = applyMove(state, selected, dirIndex)
    if (next === state) return
    if (next.winner === P1) sound.play('win')
    else if (next.winner === P2) sound.play(mode === 'ai' ? 'miss' : 'win')
    else if (next.captured[state.turn] > prevCap) sound.play('match')
    else sound.play('flip')
    setSelected([])
    setState(next)
  }

  function onCellClick(cellKey) {
    if (aiTurn || state.winner !== null) return
    const val = state.board[cellKey]

    // Nếu bấm vào ô đích hợp lệ của nhóm đang chọn -> đẩy luôn
    if (selected.length > 0 && val !== state.turn && targetDirMap.has(cellKey)) {
      executeMove(targetDirMap.get(cellKey))
      return
    }

    // Chọn / bỏ chọn bi của mình
    if (val === state.turn) {
      if (selected.includes(cellKey)) {
        const nextSel = selected.filter(k => k !== cellKey)
        if (nextSel.length === 0 || isValidSelection(state.board, nextSel, state.turn)) {
          setSelected(nextSel)
        } else {
          setSelected([])
        }
      } else {
        const candidate = [...selected, cellKey]
        if (isValidSelection(state.board, candidate, state.turn)) {
          setSelected(candidate)
        } else {
          setSelected([cellKey])
        }
      }
      return
    }

    setSelected([])
  }

  if (!started) {
    return (
      <StartScreen path="co-day-bi" start={startGame}>
        <Choices title="Chế độ chơi" options={MODES} value={mode} onChange={setMode} />
        {mode === 'ai' && (
          <Choices title="Độ khó" options={LEVELS} value={level} onChange={setLevel} />
        )}
      </StartScreen>
    )
  }

  const modeLabel = mode === 'ai'
    ? `Đấu máy · ${level === 'easy' ? 'Dễ' : 'Khó'}`
    : '2 người cùng máy'

  const p1Name = mode === 'ai' ? 'Bạn (Trắng)' : 'Người 1 (Trắng)'
  const p2Name = mode === 'ai' ? 'Máy (Đen)' : 'Người 2 (Đen)'

  let statusText = ''
  if (state.winner === P1) statusText = `${p1Name} thắng!`
  else if (state.winner === P2) statusText = `${p2Name} thắng!`
  else if (aiTurn) statusText = 'Máy đang tính nước đẩy...'
  else statusText = `Lượt ${state.turn === P1 ? p1Name : p2Name}`

  const selectedSet = new Set(selected)
  const lastSet = new Set(state.lastMoved)

  return (
    <main className="ab-wrap">
      <ModeButton onClick={changeMode}>⚙ Đổi chế độ · {modeLabel}</ModeButton>

      <div className="ab-hud">
        <div className="ab-status" aria-live="polite">
          <span className={`ab-dot ${state.turn === P1 ? 'p1' : 'p2'}`} aria-hidden="true" />
          <span>{statusText}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {mode === 'ai' && <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ink-muted)' }}>Thắng: {wins}</span>}
          <SoundButton sound={sound} />
        </div>
      </div>

      <div className="ab-scores">
        <div className="ab-pill">
          <span>{p1Name}</span>
          <span>Ăn: {state.captured[P1]}/{TARGET_CAPTURES}</span>
        </div>
        <div className="ab-pill">
          <span>{p2Name}</span>
          <span>Ăn: {state.captured[P2]}/{TARGET_CAPTURES}</span>
        </div>
      </div>

      <div className="ab-board-box">
        <svg viewBox="0 0 360 332" className="ab-svg" role="img" aria-label="Bàn cờ lục giác Abalone">
          <defs>
            <radialGradient id="ab-marble-1" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="75%" stopColor="#cbd5e1" />
              <stop offset="100%" stopColor="#94a3b8" />
            </radialGradient>
            <radialGradient id="ab-marble-2" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#64748b" />
              <stop offset="60%" stopColor="#1e293b" />
              <stop offset="100%" stopColor="#020617" />
            </radialGradient>
          </defs>

          {/* Khung lục giác nền */}
          <polygon
            points="180,10 330,88 330,244 180,322 30,244 30,88"
            fill="var(--surface-soft)"
            stroke="var(--border)"
            strokeWidth="3"
          />

          {ALL_CELLS.map(({ q, r, key }) => {
            const [x, y] = axialToPixel(q, r)
            const val = state.board[key]
            const isSel = selectedSet.has(key)
            const isTarget = targetDirMap.has(key)
            const isLast = lastSet.has(key)
            return (
              <g
                key={key}
                className="ab-cell"
                onClick={() => onCellClick(key)}
                role="button"
                tabIndex={0}
                aria-label={`Ô ${q},${r}${val === P1 ? ', bi trắng' : val === P2 ? ', bi đen' : ', trống'}`}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onCellClick(key) } }}
              >
                <circle
                  cx={x}
                  cy={y}
                  r={18}
                  fill={isTarget ? 'var(--mint)' : 'var(--surface-subtle)'}
                  stroke={isSel ? 'var(--brand)' : isTarget ? 'var(--success)' : 'var(--divider)'}
                  strokeWidth={isSel ? 3 : isTarget ? 2.5 : 1.5}
                />
                {val !== 0 && (
                  <circle
                    cx={x}
                    cy={y}
                    r={14.5}
                    fill={val === P1 ? 'url(#ab-marble-1)' : 'url(#ab-marble-2)'}
                    stroke={isSel ? 'var(--accent)' : isLast ? 'var(--brand)' : (val === P1 ? '#64748b' : '#475569')}
                    strokeWidth={isSel ? 3 : 1.6}
                  />
                )}
              </g>
            )
          })}
        </svg>
      </div>

      <div className="ab-dir-pad" role="group" aria-label="Chọn hướng đẩy bi">
        {DIRS.map((_, idx) => {
          const match = validDirs.find(v => v.dirIndex === idx)
          return (
            <button
              key={idx}
              type="button"
              className={`ab-dir-btn ${match?.pushedOut ? 'push' : ''}`}
              disabled={!match}
              onClick={() => executeMove(idx)}
              aria-label={`Đẩy hướng ${DIR_NAMES[idx]}`}
              title={`Đẩy ${DIR_NAMES[idx]}`}
            >
              {DIR_LABELS[idx]}
            </button>
          )
        })}
      </div>

      <p className="ab-hint">
        Chọn 1–3 viên bi thẳng hàng rồi bấm hướng đẩy (hoặc bấm ô đích màu xanh).
      </p>

      <div className="ab-footer">
        {selected.length > 0 && (
          <button type="button" className="ab-btn" onClick={() => setSelected([])}>
            Bỏ chọn
          </button>
        )}
        <button type="button" className={state.winner !== null ? 'primary ab-btn' : 'ab-btn'} onClick={newGame}>
          {state.winner !== null ? '▶ Chơi lại' : 'Ván mới'}
        </button>
      </div>
    </main>
  )
}
