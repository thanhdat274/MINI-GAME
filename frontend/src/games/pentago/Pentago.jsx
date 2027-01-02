import React, { useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  P1, P2, QUADRANTS, idx,
  createState, placeMarble, applyRotate, chooseAIMove,
} from './rules.mjs'
import './pentago.css'

const MODES = [
  ['ai', 'Đấu máy', 'Chơi với AI'],
  ['pvp', '2 người', 'Cùng máy'],
]

const LEVELS = [
  ['easy', 'Dễ', 'Thư giãn'],
  ['hard', 'Khó', 'Tính toán'],
]

export default function Pentago({ player }) {
  const [started, setStarted] = useState(false)
  const [mode, setMode] = useState('ai')
  const [level, setLevel] = useState('hard')
  const [state, setState] = useState(() => createState())
  const [spinning, setSpinning] = useState(null) // { quadrant, dir }
  const sound = useSounds('pentago')
  const aiTimer = useRef(null)

  const recordKey = `pentago:${player?.type || 'guest'}:${player?.name || 'guest'}:${mode}:${level}`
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
      const afterPlace = placeMarble(state, move.cell)
      sound.play('flip')
      setState(afterPlace)
      if (afterPlace.phase === 'rotate') {
        aiTimer.current = setTimeout(() => {
          setSpinning({ quadrant: move.quadrant, dir: move.dir })
          setTimeout(() => setSpinning(null), 220)
          const afterRot = applyRotate(afterPlace, move.quadrant, move.dir)
          sound.play(afterRot.winner ? (afterRot.winner === P1 ? 'win' : 'miss') : 'match')
          setState(afterRot)
        }, 380)
      } else if (afterPlace.winner) {
        sound.play(afterPlace.winner === P1 ? 'win' : 'miss')
      }
    }, 360)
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

  function startGame() {
    clearTimeout(aiTimer.current)
    setState(createState())
    setSpinning(null)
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

  function onPlace(cell) {
    if (aiTurn || state.phase !== 'place' || state.winner !== null) return
    const next = placeMarble(state, cell)
    if (next === state) return
    sound.play(next.winner === P1 ? 'win' : next.winner ? 'miss' : 'flip')
    setState(next)
  }

  function onRotate(quadrant, dir) {
    if (aiTurn || state.phase !== 'rotate' || state.winner !== null) return
    setSpinning({ quadrant, dir })
    setTimeout(() => setSpinning(null), 220)
    const next = applyRotate(state, quadrant, dir)
    if (next === state) return
    sound.play(next.winner === P1 ? 'win' : next.winner === P2 ? (mode === 'ai' ? 'miss' : 'win') : 'match')
    setState(next)
  }

  if (!started) {
    return (
      <StartScreen path="co-xoay-ban" start={startGame}>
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
  if (state.winner === 'draw') {
    statusText = 'Hòa! Cả hai ngang tài.'
  } else if (state.winner === P1) {
    statusText = `${p1Name} thắng!`
  } else if (state.winner === P2) {
    statusText = `${p2Name} thắng!`
  } else if (aiTurn) {
    statusText = 'Máy đang suy nghĩ...'
  } else {
    const who = state.turn === P1 ? p1Name : p2Name
    statusText = state.phase === 'place'
      ? `${who}: Đặt 1 viên bi`
      : `${who}: Xoay 1 góc 90°`
  }

  const winSet = new Set(state.winLine)

  return (
    <main className="pg-wrap">
      <ModeButton onClick={changeMode}>⚙ Đổi chế độ · {modeLabel}</ModeButton>

      <div className="pg-hud">
        <div className="pg-status" aria-live="polite">
          <span className={`pg-dot ${state.turn === P1 ? 'p1' : 'p2'}`} aria-hidden="true" />
          <span>{statusText}</span>
        </div>
        <div className="pg-actions">
          {mode === 'ai' && <span className="pg-score">Thắng: {wins}</span>}
          <SoundButton sound={sound} />
        </div>
      </div>

      <div className="pg-board-shell" role="region" aria-label="Bàn cờ Pentago 6x6">
        {QUADRANTS.map(q => {
          const isSpinning = spinning && spinning.quadrant === q.id
          const spinClass = isSpinning ? (spinning.dir === 1 ? 'spin-cw' : 'spin-ccw') : ''
          const canRotate = !aiTurn && state.phase === 'rotate' && state.winner === null
          return (
            <div key={q.id} className={`pg-quad ${canRotate ? 'rotatable' : ''} ${spinClass}`}>
              <div className="pg-grid">
                {[0, 1, 2].map(r =>
                  [0, 1, 2].map(c => {
                    const cellIdx = idx(q.r0 + r, q.c0 + c)
                    const val = state.board[cellIdx]
                    const isLast = state.lastCell === cellIdx
                    const isWin = winSet.has(cellIdx)
                    return (
                      <button
                        key={cellIdx}
                        type="button"
                        className={`pg-cell ${isLast ? 'last' : ''} ${isWin ? 'win' : ''}`}
                        disabled={aiTurn || state.phase !== 'place' || val !== 0 || state.winner !== null}
                        onClick={() => onPlace(cellIdx)}
                        aria-label={`Ô hàng ${q.r0 + r + 1} cột ${q.c0 + c + 1}${val === P1 ? ', bi trắng' : val === P2 ? ', bi đen' : ', trống'}`}
                      >
                        {val !== 0 && <span className={`pg-marble ${val === P1 ? 'p1' : 'p2'}`} />}
                      </button>
                    )
                  })
                )}
              </div>
              <div className="pg-rot-bar">
                <button
                  type="button"
                  className="pg-rot-btn"
                  disabled={!canRotate}
                  onClick={() => onRotate(q.id, -1)}
                  aria-label={`Xoay ${q.label} ngược chiều kim đồng hồ`}
                  title="Xoay trái 90°"
                >
                  ↺
                </button>
                <button
                  type="button"
                  className="pg-rot-btn"
                  disabled={!canRotate}
                  onClick={() => onRotate(q.id, 1)}
                  aria-label={`Xoay ${q.label} theo chiều kim đồng hồ`}
                  title="Xoay phải 90°"
                >
                  ↻
                </button>
              </div>
            </div>
          )
        })}
      </div>

      <div className="pg-footer">
        <button type="button" className={state.winner !== null ? 'primary pg-btn' : 'pg-btn'} onClick={newGame}>
          {state.winner !== null ? '▶ Chơi lại' : 'Ván mới'}
        </button>
      </div>
    </main>
  )
}
