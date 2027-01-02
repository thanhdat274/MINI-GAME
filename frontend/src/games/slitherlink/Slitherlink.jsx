import React, { useEffect, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  DIFFICULTIES,
  PUZZLES,
  applyHint,
  countCellEdges,
  createGame,
  hKey,
  toggleEdge,
  undo,
  vKey,
} from './rules.mjs'
import './slitherlink.css'

const STEP = 48
const PAD = 24

export default function Slitherlink({ player }) {
  const [difficulty, setDifficulty] = useState('easy')
  const [selectedId, setSelectedId] = useState('e1')
  const [playing, setPlaying] = useState(false)
  const [markMode, setMarkMode] = useState(false) // false = vẽ nét, true = đánh dấu X
  const [game, setGame] = useState(() => createGame('e1'))
  const sound = useSounds('slitherlink')

  const progressKey = JSON.stringify(['slitherlink-cleared-v1', player?.type || 'guest', player?.name || ''])
  const [cleared, setCleared] = useState(() => {
    try {
      const raw = read(progressKey)
      return raw ? JSON.parse(raw) : {}
    } catch {
      return {}
    }
  })

  useEffect(() => {
    try {
      const raw = read(progressKey)
      setCleared(raw ? JSON.parse(raw) : {})
    } catch {
      setCleared({})
    }
  }, [progressKey])

  const puzzlesInDiff = PUZZLES.filter(p => p.difficulty === difficulty)

  function handleDiffChange(nextDiff) {
    setDifficulty(nextDiff)
    const first = PUZZLES.find(p => p.difficulty === nextDiff)
    if (first) setSelectedId(first.id)
  }

  function startPuzzle(id) {
    setSelectedId(id)
    setGame(createGame(id))
    setMarkMode(false)
    setPlaying(true)
  }

  function handleEdge(key, forceX = false) {
    setGame(prev => {
      const next = toggleEdge(prev, key, forceX || markMode)
      if (next.status === 'won' && prev.status !== 'won') {
        sound.play('win')
        setCleared(old => {
          if (old[next.puzzle.id]) return old
          const updated = { ...old, [next.puzzle.id]: true }
          save(progressKey, JSON.stringify(updated))
          return updated
        })
      } else {
        sound.play('flip')
      }
      return next
    })
  }

  async function handleReset() {
    if (Object.keys(game.edges).length > 0 && game.status !== 'won') {
      const ok = await askUser('Xóa toàn bộ nét đã vẽ ở màn này?')
      if (!ok) return
    }
    setGame(createGame(game.puzzle.id))
  }

  async function handleLeave() {
    if (Object.keys(game.edges).length > 0 && game.status !== 'won') {
      const ok = await askUser('Bỏ màn đang chơi để chọn màn khác?')
      if (!ok) return
    }
    setPlaying(false)
  }

  const clearedCount = Object.keys(cleared).length

  if (!playing) {
    return (
      <StartScreen path="vong-khep-kin" start={() => startPuzzle(selectedId)}>
        <Choices title="Độ khó" options={DIFFICULTIES} value={difficulty} onChange={handleDiffChange} />
        <div className="entry-choices">
          <h2>Chọn màn ({clearedCount}/{PUZZLES.length} đã giải)</h2>
          <div className="slk-puzzles" role="group" aria-label="Chọn màn chơi">
            {puzzlesInDiff.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={selectedId === p.id}
                onClick={() => setSelectedId(p.id)}
              >
                Màn {idx + 1}{cleared[p.id] ? ' ★' : ''}
              </button>
            ))}
          </div>
        </div>
      </StartScreen>
    )
  }

  const { puzzle, edges, status, history } = game
  const { rows, cols, clues } = puzzle
  const width = cols * STEP + PAD * 2
  const height = rows * STEP + PAD * 2
  const curIdx = PUZZLES.findIndex(p => p.id === puzzle.id)
  const nextPuzzle = curIdx >= 0 && curIdx + 1 < PUZZLES.length ? PUZZLES[curIdx + 1] : null

  return (
    <div className="slk-wrap">
      <ModeButton onClick={handleLeave}>⚙ Chọn màn · {puzzle.name}</ModeButton>

      <div className="slk-bar">
        <div className="slk-tools">
          <button type="button" aria-pressed={!markMode} onClick={() => setMarkMode(false)}>
            ✏️ Vẽ nét
          </button>
          <button type="button" aria-pressed={markMode} onClick={() => setMarkMode(true)}>
            ✕ Đánh dấu X
          </button>
        </div>
        <div className="slk-tools">
          <SoundButton sound={sound} />
          <button type="button" disabled={history.length === 0 || status === 'won'} onClick={() => setGame(g => undo(g))}>
            Hoàn tác
          </button>
          <button type="button" disabled={status === 'won'} onClick={() => setGame(g => applyHint(g))}>
            Gợi ý
          </button>
          <button type="button" onClick={handleReset}>Làm lại</button>
        </div>
      </div>

      <div className="slk-board-box">
        <svg
          className="slk-svg"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`Bàn Slitherlink ${puzzle.name}`}
          onContextMenu={e => e.preventDefault()}
        >
          {/* Các ô số */}
          {clues.map((row, r) =>
            row.map((val, c) => {
              if (val === null) return null
              const cnt = countCellEdges(edges, r, c)
              let cls = 'slk-clue'
              if (cnt === val) cls += ' slk-clue-ok'
              else if (cnt > val) cls += ' slk-clue-over'
              return (
                <text
                  key={`c-${r}-${c}`}
                  className={cls}
                  x={PAD + c * STEP + STEP / 2}
                  y={PAD + r * STEP + STEP / 2}
                >
                  {val}
                </text>
              )
            })
          )}

          {/* Cạnh ngang */}
          {Array.from({ length: rows + 1 }, (_, r) =>
            Array.from({ length: cols }, (_, c) => {
              const k = hKey(r, c)
              const x1 = PAD + c * STEP
              const y1 = PAD + r * STEP
              const x2 = x1 + STEP
              const st = edges[k] || 0
              return (
                <g key={k}>
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y1}
                    className={st === 1 ? 'slk-edge-on' : 'slk-edge-off'}
                  />
                  {st === 2 && <text x={(x1 + x2) / 2} y={y1} className="slk-x">×</text>}
                  <line
                    x1={x1 + 5}
                    y1={y1}
                    x2={x2 - 5}
                    y2={y1}
                    className="slk-hit"
                    onClick={() => handleEdge(k, false)}
                    onContextMenu={e => {
                      e.preventDefault()
                      handleEdge(k, true)
                    }}
                  />
                </g>
              )
            })
          )}

          {/* Cạnh dọc */}
          {Array.from({ length: rows }, (_, r) =>
            Array.from({ length: cols + 1 }, (_, c) => {
              const k = vKey(r, c)
              const x1 = PAD + c * STEP
              const y1 = PAD + r * STEP
              const y2 = y1 + STEP
              const st = edges[k] || 0
              return (
                <g key={k}>
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x1}
                    y2={y2}
                    className={st === 1 ? 'slk-edge-on' : 'slk-edge-off'}
                  />
                  {st === 2 && <text x={x1} y={(y1 + y2) / 2} className="slk-x">×</text>}
                  <line
                    x1={x1}
                    y1={y1 + 5}
                    x2={x1}
                    y2={y2 - 5}
                    className="slk-hit"
                    onClick={() => handleEdge(k, false)}
                    onContextMenu={e => {
                      e.preventDefault()
                      handleEdge(k, true)
                    }}
                  />
                </g>
              )
            })
          )}

          {/* Các chấm lưới */}
          {Array.from({ length: rows + 1 }, (_, r) =>
            Array.from({ length: cols + 1 }, (_, c) => (
              <circle
                key={`d-${r}-${c}`}
                cx={PAD + c * STEP}
                cy={PAD + r * STEP}
                r="4"
                className="slk-dot"
              />
            ))
          )}
        </svg>
      </div>

      {status === 'won' ? (
        <div className="slk-won" aria-live="polite">
          <strong>🎉 Tuyệt vời! Bạn đã hoàn thành {puzzle.name}!</strong>
          <div className="slk-won-actions">
            <button type="button" onClick={() => setGame(createGame(puzzle.id))}>Chơi lại</button>
            {nextPuzzle && (
              <button
                type="button"
                className="primary"
                onClick={() => {
                  setDifficulty(nextPuzzle.difficulty)
                  startPuzzle(nextPuzzle.id)
                }}
              >
                Màn tiếp theo ▶
              </button>
            )}
          </div>
        </div>
      ) : (
        <p className="slk-tip">
          Bấm cạnh để vẽ nét · Chuột phải (hoặc nút ✕) để đánh dấu loại trừ.
        </p>
      )}
    </div>
  )
}
