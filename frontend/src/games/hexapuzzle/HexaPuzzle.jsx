import React, { useEffect, useMemo, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  BOARD_CELLS,
  MODES,
  axialToPixel,
  canPlace,
  createGame,
  hexPoints,
  keyOf,
  placePiece,
} from './rules.mjs'
import './hexapuzzle.css'

const HEX_SIZE = 21

function PiecePreview({ piece }) {
  if (!piece) return null
  const pts = piece.cells.map(([q, r]) => axialToPixel(q, r, 13))
  const xs = pts.map(p => p.x)
  const ys = pts.map(p => p.y)
  const pad = 16
  const minX = Math.min(...xs) - pad
  const maxX = Math.max(...xs) + pad
  const minY = Math.min(...ys) - pad
  const maxY = Math.max(...ys) + pad
  return (
    <svg
      className="hp-piece-svg"
      viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`}
      aria-hidden="true"
    >
      {pts.map((p, i) => (
        <polygon
          key={i}
          points={hexPoints(p.x, p.y, 11.5)}
          fill={piece.color}
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="1.2"
        />
      ))}
    </svg>
  )
}

export default function HexaPuzzle({ player }) {
  const [mode, setMode] = useState('classic')
  const [playing, setPlaying] = useState(false)
  const [game, setGame] = useState(() => createGame('classic'))
  const [selected, setSelected] = useState(null)
  const [hoverCell, setHoverCell] = useState(null)
  const sound = useSounds('hexapuzzle')

  const bestKey = JSON.stringify(['hexapuzzle-v1', player?.type || 'guest', player?.name || '', mode])
  const [best, setBest] = useState(() => Number(read(bestKey)) || 0)

  useEffect(() => {
    setBest(Number(read(bestKey)) || 0)
  }, [bestKey])

  useEffect(() => {
    if (!playing) return
    if (game.score > best) {
      setBest(game.score)
      save(bestKey, String(game.score))
    }
  }, [game.score, best, bestKey, playing])

  const selectedPiece = selected !== null ? game.tray[selected] : null

  const previewMap = useMemo(() => {
    const map = new Map()
    if (!selectedPiece || !hoverCell) return map
    const ok = canPlace(game.grid, selectedPiece, hoverCell.q, hoverCell.r)
    for (const [dq, dr] of selectedPiece.cells) {
      const k = keyOf(hoverCell.q + dq, hoverCell.r + dr)
      if (k in game.grid) map.set(k, ok ? 'ok' : 'bad')
    }
    return map
  }, [selectedPiece, hoverCell, game.grid])

  function startNew(nextMode = mode) {
    setGame(createGame(nextMode))
    setSelected(null)
    setHoverCell(null)
    setPlaying(true)
  }

  async function handleRestart() {
    if (game.status === 'playing' && game.moves > 0) {
      const ok = await askUser('Bỏ ván đang chơi và bắt đầu ván mới?')
      if (!ok) return
    }
    setGame(createGame(mode))
    setSelected(null)
    setHoverCell(null)
  }

  async function handleLeave() {
    if (game.status === 'playing' && game.moves > 0) {
      const ok = await askUser('Bỏ ván đang chơi để đổi chế độ?')
      if (!ok) return
    }
    setPlaying(false)
    setSelected(null)
    setHoverCell(null)
  }

  function handleCellClick(q, r) {
    if (game.status !== 'playing' || selected === null) return
    const piece = game.tray[selected]
    if (!piece) return
    if (!canPlace(game.grid, piece, q, r)) {
      sound.play('miss')
      return
    }
    const next = placePiece(game, selected, q, r)
    setGame(next)
    setSelected(null)
    setHoverCell(null)
    if (next.lastEvent === 'over') sound.play('miss')
    else if (next.lastEvent === 'clear') sound.play('match')
    else sound.play('flip')
  }

  const modeLabel = MODES.find(([id]) => id === mode)?.[1] || 'Cổ điển'

  if (!playing) {
    return (
      <StartScreen path="ghep-khoi-luc-giac" start={() => startNew(mode)}>
        <Choices title="Chế độ" options={MODES} value={mode} onChange={setMode} />
        <p className="entry-note">
          🏆 {best ? `Kỷ lục (${modeLabel}): ${best} điểm` : `Chưa có kỷ lục (${modeLabel})`}
        </p>
      </StartScreen>
    )
  }

  return (
    <div className="hp-wrap">
      <ModeButton onClick={handleLeave}>⚙ Đổi chế độ · {modeLabel}</ModeButton>

      <div className="hp-bar">
        <div className="hp-stats">
          <div className="hp-stat">
            <small>Điểm</small>
            <strong>{game.score}</strong>
          </div>
          <div className="hp-stat">
            <small>Kỷ lục</small>
            <strong>{best}</strong>
          </div>
          <div className="hp-stat">
            <small>Hàng xóa</small>
            <strong>{game.linesCleared}</strong>
          </div>
          {game.combo > 1 && (
            <div className="hp-stat">
              <small>Combo</small>
              <strong>×{game.combo}</strong>
            </div>
          )}
        </div>
        <div className="hp-actions">
          <SoundButton sound={sound} />
          <button type="button" onClick={handleRestart}>Ván mới</button>
        </div>
      </div>

      <div className="hp-board-box">
        <svg
          className="hp-svg"
          viewBox="-185 -180 370 360"
          role="img"
          aria-label="Bàn ghép khối lục giác"
          onMouseLeave={() => setHoverCell(null)}
        >
          {BOARD_CELLS.map(cell => {
            const { x, y } = axialToPixel(cell.q, cell.r, HEX_SIZE)
            const color = game.grid[cell.key]
            const prev = previewMap.get(cell.key)
            let cls = 'hp-cell '
            if (prev === 'ok') cls += 'hp-cell-ok'
            else if (prev === 'bad') cls += 'hp-cell-bad'
            else if (color) cls += 'hp-cell-filled'
            else cls += 'hp-cell-empty'

            return (
              <polygon
                key={cell.key}
                className={cls}
                points={hexPoints(x, y, HEX_SIZE - 1.5)}
                fill={prev ? undefined : color || undefined}
                onMouseEnter={() => setHoverCell(cell)}
                onClick={() => handleCellClick(cell.q, cell.r)}
              />
            )
          })}
        </svg>
      </div>

      <div className="hp-msg" aria-live="polite">
        {game.status === 'over'
          ? 'Hết nước đi hợp lệ!'
          : selected !== null
            ? 'Bấm vào một ô trên bàn để đặt mảnh đã chọn.'
            : 'Chọn một mảnh bên dưới rồi đặt lên bàn tổ ong.'}
      </div>

      {game.status === 'over' ? (
        <div className="hp-over">
          <strong>Kết thúc! Bạn đạt {game.score} điểm.</strong>
          <button type="button" className="primary" onClick={() => startNew(mode)}>
            Chơi lại
          </button>
        </div>
      ) : (
        <div className="hp-tray" role="group" aria-label="Khay mảnh khối">
          {game.tray.map((piece, idx) => (
            <button
              key={piece ? piece.id : `empty-${idx}`}
              type="button"
              className="hp-piece-btn"
              disabled={!piece}
              aria-pressed={selected === idx}
              aria-label={piece ? `Mảnh ${idx + 1} (${piece.cells.length} ô)` : `Ô khay ${idx + 1} trống`}
              onClick={() => setSelected(selected === idx ? null : idx)}
            >
              <PiecePreview piece={piece} />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
