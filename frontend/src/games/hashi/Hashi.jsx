import React, { useState } from 'react'
import StartScreen from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  PUZZLES,
  parseEdgeKey,
  islandDegree,
  createGame,
  toggleBridge,
  resetBoard,
} from './rules.mjs'
import './hashi.css'

const STEP = 56
const PAD = 34

export default function Hashi({ player }) {
  const storageKey = JSON.stringify(['hashi-v1', player.type, player.name])
  const [cleared, setCleared] = useState(() => {
    try {
      const raw = read(storageKey)
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  })
  const [puzzleIdx, setPuzzleIdx] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [game, setGame] = useState(() => createGame(0))
  const [notice, setNotice] = useState('')
  const sound = useSounds('hashi')

  function markCleared(id) {
    if (cleared.includes(id)) return
    const next = [...cleared, id]
    setCleared(next)
    save(storageKey, JSON.stringify(next))
  }

  function startPuzzle(idx) {
    setPuzzleIdx(idx)
    setGame(createGame(idx))
    setNotice('')
    setPlaying(true)
  }

  async function handleReset() {
    if (game.status === 'playing' && Object.keys(game.bridges).length > 0) {
      if (!await askUser('Xóa toàn bộ cầu đã xây ở màn này?')) return
    }
    setGame(g => resetBoard(g))
    setNotice('')
  }

  async function leave() {
    if (game.status === 'playing' && Object.keys(game.bridges).length > 0) {
      if (!await askUser('Rời màn đang chơi để chọn màn khác?')) return
    }
    setPlaying(false)
    window.scrollTo(0, 0)
  }

  function applyToggle(a, b) {
    const res = toggleBridge(game, a, b)
    if (!res.ok) {
      sound.play('miss')
      if (res.reason === 'crossing') setNotice('Không thể xây cầu cắt ngang cầu khác.')
      else if (res.reason === 'blocked') setNotice('Có đảo khác nằm chắn giữa hai đảo này.')
      else if (res.reason === 'not-aligned') setNotice('Chỉ nối được hai đảo thẳng hàng ngang hoặc dọc.')
      return
    }
    setGame(res.state)
    setNotice('')
    if (res.state.status === 'won') {
      sound.play('win')
      markCleared(res.state.puzzle.id)
    } else {
      sound.play(res.count === 0 ? 'flip' : 'match')
    }
  }

  function handleIslandClick(id) {
    if (game.status === 'won') return
    if (game.selected === null) {
      sound.play('flip')
      setNotice('')
      setGame(g => ({ ...g, selected: id }))
      return
    }
    if (game.selected === id) {
      setGame(g => ({ ...g, selected: null }))
      return
    }
    applyToggle(game.selected, id)
  }

  if (!playing) {
    return (
      <StartScreen path="cau-noi-dao" start={() => startPuzzle(puzzleIdx)}>
        <div className="entry-choices">
          <h2>Chọn màn ({cleared.length}/{PUZZLES.length} đã qua)</h2>
          <div className="ha-levels" role="group" aria-label="Danh sách màn chơi">
            {PUZZLES.map((p, i) => {
              const done = cleared.includes(p.id)
              return (
                <button
                  key={p.id}
                  type="button"
                  className={'ha-level-btn' + (done ? ' is-cleared' : '')}
                  aria-pressed={i === puzzleIdx}
                  onClick={() => setPuzzleIdx(i)}
                >
                  <span>{done ? '✓ ' : ''}{p.name}</span>
                  <small>{p.difficulty} · {p.rows}×{p.cols}</small>
                </button>
              )
            })}
          </div>
        </div>
      </StartScreen>
    )
  }

  const { puzzle, bridges, selected, status } = game
  const width = PAD * 2 + (puzzle.cols - 1) * STEP
  const height = PAD * 2 + (puzzle.rows - 1) * STEP
  const posOf = isl => ({ x: PAD + isl.c * STEP, y: PAD + isl.r * STEP })

  return (
    <div className="ha-wrap">
      <ModeButton onClick={leave}>⚙ Chọn màn · {puzzle.name} ({puzzle.difficulty})</ModeButton>
      <div className="ha-bar">
        <div className="ha-stats">
          <span>Bàn: <strong>{puzzle.rows}×{puzzle.cols}</strong></span>
          <span>Đã qua: <strong>{cleared.length}/{PUZZLES.length}</strong></span>
        </div>
        <div className="ha-actions">
          <SoundButton sound={sound} />
          <button type="button" onClick={handleReset}>Xóa cầu</button>
        </div>
      </div>

      <div className="ha-board-box">
        <svg className="ha-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Bàn chơi ${puzzle.name}`}>
          {/* Grid guide dots */}
          {Array.from({ length: puzzle.rows }, (_, r) =>
            Array.from({ length: puzzle.cols }, (_, c) => (
              <circle
                key={`${r}-${c}`}
                className="ha-grid-dot"
                cx={PAD + c * STEP}
                cy={PAD + r * STEP}
                r="2.2"
              />
            ))
          )}

          {/* Bridges */}
          {Object.entries(bridges).map(([key, count]) => {
            const [u, v] = parseEdgeKey(key)
            const p1 = posOf(puzzle.islands[u])
            const p2 = posOf(puzzle.islands[v])
            const horiz = p1.y === p2.y
            const offset = count === 2 ? 4.5 : 0
            return (
              <g key={key} onClick={() => applyToggle(u, v)}>
                <line className="ha-bridge-hit" x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} />
                {count === 1 ? (
                  <line className="ha-bridge" x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} />
                ) : (
                  <>
                    <line
                      className="ha-bridge"
                      x1={horiz ? p1.x : p1.x - offset}
                      y1={horiz ? p1.y - offset : p1.y}
                      x2={horiz ? p2.x : p2.x - offset}
                      y2={horiz ? p2.y - offset : p2.y}
                    />
                    <line
                      className="ha-bridge"
                      x1={horiz ? p1.x : p1.x + offset}
                      y1={horiz ? p1.y + offset : p1.y}
                      x2={horiz ? p2.x : p2.x + offset}
                      y2={horiz ? p2.y + offset : p2.y}
                    />
                  </>
                )}
              </g>
            )
          })}

          {/* Islands */}
          {puzzle.islands.map(isl => {
            const { x, y } = posOf(isl)
            const deg = islandDegree(bridges, isl.id)
            const cls =
              'ha-island' +
              (selected === isl.id ? ' is-selected' : '') +
              (deg === isl.target ? ' is-done' : deg > isl.target ? ' is-over' : '')
            return (
              <g
                key={isl.id}
                className={cls}
                role="button"
                tabIndex={0}
                aria-label={`Đảo cần ${isl.target} cầu, hiện có ${deg} cầu`}
                onClick={() => handleIslandClick(isl.id)}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    handleIslandClick(isl.id)
                  }
                }}
              >
                <circle cx={x} cy={y} r="18" />
                <text x={x} y={y + 6} textAnchor="middle">{isl.target}</text>
              </g>
            )
          })}
        </svg>
      </div>

      <div className={'ha-msg' + (status === 'won' ? ' is-win' : notice ? ' is-error' : '')} aria-live="polite">
        {status === 'won'
          ? `🎉 Hoàn thành ${puzzle.name}! Tất cả các đảo đã liên thông.`
          : notice || (selected !== null ? 'Bấm một đảo thẳng hàng để xây/đổi cầu.' : 'Bấm đảo thứ nhất rồi bấm đảo thứ hai thẳng hàng để xây cầu.')}
      </div>

      {status === 'won' && (
        <div className="ha-btn-row">
          {puzzleIdx < PUZZLES.length - 1 ? (
            <button type="button" className="primary" onClick={() => startPuzzle(puzzleIdx + 1)}>
              Màn tiếp theo →
            </button>
          ) : (
            <button type="button" className="primary" onClick={leave}>
              Chọn màn khác
            </button>
          )}
        </div>
      )}
    </div>
  )
}
