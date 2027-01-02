import React, { useEffect, useMemo, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import { COLS, ROWS, bestAction, canPopCol, createGame, dropDisc, popDisc } from './rules.mjs'
import './connect4.css'

const MODES = [
  ['cpu', 'Đấu máy', '1 người'],
  ['local', 'Cùng máy', '2 người'],
]

const VARIANTS = [
  ['classic', 'Cổ điển', 'Thả xu từ trên xuống'],
  ['popout', 'Rút xu đáy', 'Có thể rút xu màu mình ở hàng đáy'],
]

const LEVELS = [
  ['easy', 'Dễ', 'Chơi thư giãn'],
  ['medium', 'Thường', 'Cân bằng'],
  ['hard', 'Khó', 'Máy tính sâu'],
]

const LEVEL_LABEL = { easy: 'Dễ', medium: 'Thường', hard: 'Khó' }
const VARIANT_LABEL = { classic: 'Cổ điển', popout: 'Rút xu đáy' }

export default function Connect4({ player }) {
  const [started, setStarted] = useState(false)
  const [mode, setMode] = useState('cpu')
  const [variant, setVariant] = useState('classic')
  const [level, setLevel] = useState('medium')
  const [history, setHistory] = useState(() => [createGame('classic')])
  const sound = useSounds('connect4')

  const state = history[history.length - 1]
  const done = Boolean(state.winner || state.draw)
  const thinking = started && mode === 'cpu' && !done && state.turn === 2

  const winKey = `connect4:wins:${player?.type || 'guest'}:${player?.name || 'guest'}:${mode === 'cpu' ? level : 'local'}:${variant}`
  const [wins, setWins] = useState(() => Number(read(winKey) || 0))

  useEffect(() => {
    setWins(Number(read(winKey) || 0))
  }, [winKey])

  useEffect(() => {
    if (!thinking) return
    const id = setTimeout(() => {
      const act = bestAction(state, level)
      if (act) {
        const next = act.type === 'pop' ? popDisc(state, act.col) : dropDisc(state, act.col)
        if (next) {
          sound.play(next.winner ? 'miss' : 'flip')
          setHistory(h => [...h, next])
        }
      }
    }, 380)
    return () => clearTimeout(id)
  }, [thinking, state, level])

  useEffect(() => {
    if (!started || !state.winner) return
    if (mode === 'cpu' && state.winner === 1) {
      sound.play('win')
      const nextWins = wins + 1
      setWins(nextWins)
      save(winKey, String(nextWins))
    } else if (mode === 'local') {
      sound.play('win')
    }
  }, [state.winner])

  const winSet = useMemo(() => {
    const s = new Set()
    if (state.winLine) {
      for (const [r, c] of state.winLine) s.add(`${r},${c}`)
    }
    return s
  }, [state.winLine])

  function startNew() {
    setHistory([createGame(variant)])
    setStarted(true)
  }

  async function handleNewGame() {
    if (state.moves > 0 && !done) {
      if (!(await askUser('Bỏ ván đang chơi để chơi ván mới?'))) return
    }
    setHistory([createGame(variant)])
  }

  async function handleChangeMode() {
    if (state.moves > 0 && !done) {
      if (!(await askUser('Bỏ ván đang chơi để đổi chế độ?'))) return
    }
    setStarted(false)
  }

  function handleDrop(col) {
    if (done || thinking) return
    const next = dropDisc(state, col)
    if (!next) {
      sound.play('miss')
      return
    }
    sound.play(next.winner ? 'win' : 'flip')
    setHistory(h => [...h, next])
  }

  function handlePop(col) {
    if (done || thinking) return
    const next = popDisc(state, col)
    if (!next) {
      sound.play('miss')
      return
    }
    sound.play(next.winner ? 'win' : 'flip')
    setHistory(h => [...h, next])
  }

  function handleUndo() {
    if (thinking || history.length <= 1) return
    const steps = mode === 'cpu' && state.turn === 1 && history.length >= 3 ? 2 : 1
    setHistory(h => h.slice(0, Math.max(1, h.length - steps)))
    sound.play('flip')
  }

  if (!started) {
    return (
      <StartScreen path="tha-xu-4-hang" start={startNew}>
        <Choices title="Chế độ chơi" options={MODES} value={mode} onChange={setMode} />
        <Choices title="Luật chơi" options={VARIANTS} value={variant} onChange={setVariant} />
        {mode === 'cpu' && (
          <Choices title="Độ khó" options={LEVELS} value={level} onChange={setLevel} />
        )}
      </StartScreen>
    )
  }

  const p1Name = mode === 'cpu' ? 'Bạn (Đỏ)' : 'Người 1 (Đỏ)'
  const p2Name = mode === 'cpu' ? `Máy (${LEVEL_LABEL[level]})` : 'Người 2 (Vàng)'
  const modeCaption = `${mode === 'cpu' ? `Đấu máy · ${LEVEL_LABEL[level]}` : '2 người'} · ${VARIANT_LABEL[variant]}`

  return (
    <div className="c4-wrap">
      <ModeButton onClick={handleChangeMode}>⚙ Đổi chế độ · {modeCaption}</ModeButton>

      <div className="c4-hud">
        <div className="c4-turn">
          <span className={'c4-dot ' + (state.turn === 1 ? 'p1' : 'p2')} aria-hidden="true" />
          <span>
            {done
              ? state.draw
                ? 'Hòa nhau!'
                : `${state.winner === 1 ? p1Name : p2Name} thắng!`
              : thinking
                ? 'Máy đang nghĩ...'
                : `Lượt: ${state.turn === 1 ? p1Name : p2Name}`}
          </span>
        </div>
        <div className="c4-actions">
          <button type="button" onClick={handleUndo} disabled={history.length <= 1 || thinking}>
            ↩ Hoàn tác
          </button>
          <button type="button" onClick={handleNewGame}>Ván mới</button>
          <SoundButton sound={sound} />
        </div>
      </div>

      {done && (
        <div className="c4-result" role="status">
          <p>
            {state.draw
              ? '🤝 Bàn đã đầy — Hai bên hòa!'
              : `🏆 ${state.winner === 1 ? p1Name : p2Name} nối đủ 4 xu!`}
          </p>
          <button type="button" className="primary" onClick={() => setHistory([createGame(variant)])}>
            Chơi lại
          </button>
        </div>
      )}

      <div className="c4-board-frame">
        <div className="c4-col-buttons">
          {Array.from({ length: COLS }, (_, c) => (
            <button
              key={c}
              type="button"
              className="c4-col-btn"
              disabled={done || thinking || state.board[0][c] !== 0}
              onClick={() => handleDrop(c)}
              aria-label={`Thả xu vào cột ${c + 1}`}
            >
              ▼
            </button>
          ))}
        </div>

        <div className="c4-grid" role="grid" aria-label="Bàn cờ Thả xu 4 hàng">
          {Array.from({ length: ROWS }, (_, r) =>
            Array.from({ length: COLS }, (_, c) => {
              const val = state.board[r][c]
              const isWin = winSet.has(`${r},${c}`)
              const isLast = state.lastMove && state.lastMove[0] === r && state.lastMove[1] === c
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  className={'c4-cell' + (isWin ? ' is-win' : '') + (isLast ? ' is-last' : '')}
                  onClick={() => handleDrop(c)}
                  disabled={done || thinking || state.board[0][c] !== 0}
                  aria-label={`Hàng ${r + 1} cột ${c + 1}${val === 1 ? ', xu đỏ' : val === 2 ? ', xu vàng' : ', trống'}`}
                >
                  {val !== 0 && <div className={'c4-disc ' + (val === 1 ? 'p1' : 'p2')} />}
                </button>
              )
            })
          )}
        </div>

        {variant === 'popout' && (
          <div className="c4-pop-buttons">
            {Array.from({ length: COLS }, (_, c) => {
              const allowed = !done && !thinking && canPopCol(state.board, c, state.turn)
              return (
                <button
                  key={c}
                  type="button"
                  className="c4-pop-btn"
                  disabled={!allowed}
                  onClick={() => handlePop(c)}
                  aria-label={`Rút xu đáy ở cột ${c + 1}`}
                  title="Rút xu đáy"
                >
                  ⬆
                </button>
              )
            })}
          </div>
        )}
      </div>

      {mode === 'cpu' && wins > 0 && (
        <div className="c4-score">Số trận thắng máy ({LEVEL_LABEL[level]}): <b>{wins}</b></div>
      )}
    </div>
  )
}
