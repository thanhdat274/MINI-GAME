import React, { useEffect, useMemo, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import useSounds from '../memory/useSounds'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import {
  PIECE_DEFS,
  PUZZLES,
  createScatteredPieces,
  getPieceVertices,
  snapCoord,
  normalizeRot,
  countMatchedPieces,
  isPuzzleSolved,
  applyHint,
} from './rules.mjs'
import './tangram.css'

const UNIT = 36
const HALF_VIEW = 180 // viewBox -180 -180 360 360 => [-5, 5] units

function progressKey(player) {
  return `tangram:solved:${player?.type || 'guest'}:${player?.name || 'local'}`
}

function loadSolved(player) {
  try {
    const arr = JSON.parse(read(progressKey(player)))
    if (Array.isArray(arr)) return new Set(arr)
  } catch {}
  return new Set()
}

function toPointsAttr(verts) {
  return verts.map(([x, y]) => `${(x * UNIT).toFixed(1)},${(y * UNIT).toFixed(1)}`).join(' ')
}

export default function Tangram({ player }) {
  const [puzzleIdx, setPuzzleIdx] = useState(0)
  const [started, setStarted] = useState(false)
  const [pieces, setPieces] = useState(() => createScatteredPieces())
  const [selectedId, setSelectedId] = useState('lg1')
  const [solvedSet, setSolvedSet] = useState(() => loadSolved(player))
  const [justSolved, setJustSolved] = useState(false)

  const svgRef = useRef(null)
  const dragRef = useRef(null)
  const sound = useSounds('tangram')

  const puzzle = PUZZLES[puzzleIdx] || PUZZLES[0]
  const matchedCount = useMemo(() => countMatchedPieces(pieces, puzzle), [pieces, puzzle])

  useEffect(() => {
    setSolvedSet(loadSolved(player))
  }, [player?.type, player?.name])

  function startPuzzle(idx) {
    setPuzzleIdx(idx)
    setPieces(createScatteredPieces())
    setSelectedId('lg1')
    setJustSolved(false)
    setStarted(true)
  }

  function updatePieces(nextPieces) {
    setPieces(nextPieces)
    if (!justSolved && isPuzzleSolved(nextPieces, puzzle)) {
      setJustSolved(true)
      sound.play('win')
      const nextSolved = new Set(solvedSet)
      nextSolved.add(puzzle.id)
      setSolvedSet(nextSolved)
      save(progressKey(player), JSON.stringify([...nextSolved]))
    }
  }

  function clientToUnits(clientX, clientY) {
    const svg = svgRef.current
    if (!svg) return [0, 0]
    const rect = svg.getBoundingClientRect()
    const sx = ((clientX - rect.left) / rect.width) * (HALF_VIEW * 2) - HALF_VIEW
    const sy = ((clientY - rect.top) / rect.height) * (HALF_VIEW * 2) - HALF_VIEW
    return [sx / UNIT, sy / UNIT]
  }

  function handlePointerDown(e, piece) {
    if (justSolved) return
    e.stopPropagation()
    setSelectedId(piece.id)
    const [ux, uy] = clientToUnits(e.clientX, e.clientY)
    dragRef.current = {
      id: piece.id,
      offsetX: piece.x - ux,
      offsetY: piece.y - uy,
    }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }

  function handlePointerMove(e) {
    if (!dragRef.current) return
    const { id, offsetX, offsetY } = dragRef.current
    const [ux, uy] = clientToUnits(e.clientX, e.clientY)
    const nx = Math.max(-4.5, Math.min(4.5, ux + offsetX))
    const ny = Math.max(-4.5, Math.min(4.5, uy + offsetY))
    setPieces(prev => prev.map(p => (p.id === id ? { ...p, x: nx, y: ny } : p)))
  }

  function handlePointerUp() {
    if (!dragRef.current) return
    const { id } = dragRef.current
    dragRef.current = null
    const snapped = pieces.map(p =>
      p.id === id ? { ...p, x: snapCoord(p.x), y: snapCoord(p.y) } : p
    )
    sound.play('flip')
    updatePieces(snapped)
  }

  function handleRotate(delta = 1) {
    if (!selectedId || justSolved) return
    const next = pieces.map(p =>
      p.id === selectedId ? { ...p, rot: normalizeRot(p.rot + delta) } : p
    )
    sound.play('flip')
    updatePieces(next)
  }

  function handleFlip() {
    if (!selectedId || justSolved) return
    const next = pieces.map(p =>
      p.id === selectedId ? { ...p, flipped: !p.flipped } : p
    )
    sound.play('flip')
    updatePieces(next)
  }

  function handleHint() {
    if (justSolved) return
    const res = applyHint(pieces, puzzle)
    if (!res) return
    setSelectedId(res.hintedId)
    sound.play('match')
    updatePieces(res.pieces)
  }

  async function handleBackToMenu() {
    if (matchedCount > 0 && !justSolved) {
      const ok = await askUser('Thoát hình đang xếp để chọn hình khác?')
      if (!ok) return
    }
    setStarted(false)
  }

  if (!started) {
    const options = PUZZLES.map((p, i) => [
      String(i),
      p.name,
      solvedSet.has(p.id) ? 'Đã xong ✓' : `Hình ${i + 1}`,
    ])
    return (
      <StartScreen
        path="xep-hinh-tangram"
        start={() => startPuzzle(puzzleIdx)}
      >
        <Choices
          title={`Chọn hình mẫu (${solvedSet.size}/${PUZZLES.length} đã xếp)`}
          options={options}
          value={String(puzzleIdx)}
          onChange={v => setPuzzleIdx(Number(v))}
          columns={2}
        />
      </StartScreen>
    )
  }

  const selectedPiece = pieces.find(p => p.id === selectedId)

  // Render selected piece last so it appears on top
  const orderedPieces = [
    ...pieces.filter(p => p.id !== selectedId),
    ...(selectedPiece ? [selectedPiece] : []),
  ]

  return (
    <main className="tg-page">
      <ModeButton onClick={handleBackToMenu}>⚙ Đổi hình · {puzzle.name}</ModeButton>

      <div className="tg-top">
        <div className={'tg-banner' + (justSolved ? ' is-win' : '')} aria-live="polite">
          <span>
            {justSolved
              ? `Tuyệt vời! Bạn đã xếp xong ${puzzle.name}!`
              : `Xếp hình: ${puzzle.name}`}
          </span>
          <span className="tg-progress">
            {matchedCount}/7 mảnh
          </span>
        </div>
        <SoundButton sound={sound} />
      </div>

      <div className="tg-board-wrap">
        <svg
          ref={svgRef}
          className="tg-svg"
          viewBox={`${-HALF_VIEW} ${-HALF_VIEW} ${HALF_VIEW * 2} ${HALF_VIEW * 2}`}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          role="application"
          aria-label={`Bảng xếp hình Tangram: ${puzzle.name}`}
        >
          {/* Snap grid lines */}
          {Array.from({ length: 9 }, (_, i) => {
            const pos = (i - 4) * UNIT
            return (
              <g key={i}>
                <line className="tg-grid-line" x1={pos} y1={-HALF_VIEW} x2={pos} y2={HALF_VIEW} />
                <line className="tg-grid-line" x1={-HALF_VIEW} y1={pos} x2={HALF_VIEW} y2={pos} />
              </g>
            )
          })}

          {/* Target silhouette */}
          <g>
            {puzzle.solution.map(t => (
              <polygon
                key={`s-${t.id}`}
                className="tg-silhouette"
                points={toPointsAttr(getPieceVertices(t))}
              />
            ))}
          </g>

          {/* Draggable pieces */}
          {orderedPieces.map(p => (
            <polygon
              key={p.id}
              className={'tg-piece' + (p.id === selectedId ? ' is-selected' : '')}
              fill={PIECE_DEFS[p.id].color}
              points={toPointsAttr(getPieceVertices(p))}
              onPointerDown={e => handlePointerDown(e, p)}
            />
          ))}
        </svg>
      </div>

      <div className="tg-controls">
        <button type="button" onClick={() => handleRotate(1)} disabled={justSolved}>
          ↻ Xoay 45°
        </button>
        <button
          type="button"
          onClick={handleFlip}
          disabled={justSolved || selectedId !== 'para'}
          title="Lật hình bình hành"
        >
          ⇄ Lật
        </button>
        <button type="button" onClick={handleHint} disabled={justSolved}>
          💡 Gợi ý 1 mảnh
        </button>
        {justSolved ? (
          <button
            type="button"
            className="primary"
            onClick={() => startPuzzle((puzzleIdx + 1) % PUZZLES.length)}
          >
            ▶ Hình tiếp theo
          </button>
        ) : (
          <button type="button" onClick={() => startPuzzle(puzzleIdx)}>
            ↺ Xếp lại
          </button>
        )}
      </div>

      <div className="tg-puzzles" role="list" aria-label="Danh sách 10 hình mẫu">
        {PUZZLES.map((p, idx) => (
          <button
            key={p.id}
            type="button"
            className={
              'tg-puz-btn' +
              (idx === puzzleIdx ? ' is-current' : '') +
              (solvedSet.has(p.id) ? ' is-done' : '')
            }
            onClick={() => startPuzzle(idx)}
          >
            <span>{p.name}</span>
            {solvedSet.has(p.id) && <span aria-hidden="true">✓</span>}
          </button>
        ))}
      </div>
    </main>
  )
}
