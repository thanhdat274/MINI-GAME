import React, { useEffect, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import { MODES, canPlace, createGame, placePiece } from './rules.mjs'
import './blockblast.css'

const COLORS = ['#f59e0b', '#3b82f6', '#10b981', '#ef4444', '#a855f7', '#06b6d4']

function PiecePreview({ piece }) {
  if (!piece) return null
  const maxR = Math.max(...piece.cells.map(([r]) => r)) + 1
  const maxC = Math.max(...piece.cells.map(([, c]) => c)) + 1
  const set = new Set(piece.cells.map(([r, c]) => `${r},${c}`))
  return (
    <div
      className="bb-mini-grid"
      style={{ gridTemplateColumns: `repeat(${maxC}, 1fr)` }}
      aria-hidden="true"
    >
      {Array.from({ length: maxR * maxC }, (_, i) => {
        const r = Math.floor(i / maxC)
        const c = i % maxC
        const on = set.has(`${r},${c}`)
        return (
          <span
            key={i}
            className="bb-mini-cell"
            style={{ background: on ? COLORS[piece.color % COLORS.length] : 'transparent' }}
          />
        )
      })}
    </div>
  )
}

export default function BlockBlast({ player }) {
  const [mode, setMode] = useState('classic')
  const [playing, setPlaying] = useState(false)
  const [game, setGame] = useState(() => createGame('classic'))
  const [selectedIdx, setSelectedIdx] = useState(0)
  const [hoverCell, setHoverCell] = useState(null)
  const [msg, setMsg] = useState('Chọn một khối bên dưới rồi bấm vào ô trên bàn để đặt.')
  const [banner, setBanner] = useState(null)
  const sound = useSounds('blockblast')

  const bestKey = JSON.stringify(['blockblast-v1', player?.type || 'guest', player?.name || '', mode])
  const best = Number(read(bestKey)) || 0

  useEffect(() => {
    if (!playing || !game.turn) return
    if (game.event === 'levelup') {
      sound.play('match')
      setMsg(`🎉 Qua màn! Sang màn ${game.level} (+${(game.level - 1) * 150} thưởng)`)
      setBanner({ text: `Màn ${game.level}!`, kind: 'levelup', key: game.turn })
    } else if (game.event === 'clear') {
      sound.play('match')
      setMsg(game.combo > 1 ? `Xóa hàng/cột · Combo ×${game.combo}!` : 'Tuyệt vời! Đã xóa hàng/cột!')
      if (game.comboBanner) {
        setBanner({ text: game.comboBanner, kind: game.lastLinesCleared >= 4 ? 'mega' : 'combo', key: game.turn })
      }
    } else if (game.event === 'place') {
      sound.play('flip')
      setMsg('')
    } else if (game.event === 'invalid') {
      sound.play('miss')
      setMsg('Không đặt vừa ở vị trí này.')
    } else if (game.event === 'lost') {
      sound.play('miss')
      setMsg('Không còn chỗ đặt khối nào!')
    }
    if (game.score > best) {
      save(bestKey, String(game.score))
    }
  }, [game.turn])

  useEffect(() => {
    if (!banner) return
    const id = setTimeout(() => setBanner(null), 1100)
    return () => clearTimeout(id)
  }, [banner])

  // Auto-select first available piece when current slot becomes empty
  useEffect(() => {
    if (game.tray[selectedIdx] === null) {
      const next = game.tray.findIndex(p => p !== null)
      if (next !== -1) setSelectedIdx(next)
    }
  }, [game.tray, selectedIdx])

  function startNew(m = mode) {
    setGame(createGame(m))
    setSelectedIdx(0)
    setHoverCell(null)
    setBanner(null)
    setMsg(m === 'gems'
      ? 'Xóa hàng/cột chứa viên 💎 để thu thập đá quý và qua màn!'
      : 'Chọn một khối bên dưới rồi bấm vào ô trên bàn để đặt.')
    setPlaying(true)
  }

  async function handleRestart() {
    if (game.status === 'playing' && game.score > 0) {
      if (!await askUser('Bỏ ván đang chơi và bắt đầu lại?')) return
    }
    startNew()
  }

  async function handleLeave() {
    if (game.status === 'playing' && game.score > 0) {
      if (!await askUser('Bỏ ván đang chơi để đổi chế độ?')) return
    }
    setPlaying(false)
    window.scrollTo(0, 0)
  }

  function onBoardClick(r, c) {
    if (game.status !== 'playing') return
    if (selectedIdx === null || !game.tray[selectedIdx]) return
    setHoverCell(null)
    setGame(g => placePiece(g, selectedIdx, r, c))
  }

  if (!playing) {
    return (
      <StartScreen path="xep-khoi-go" start={() => startNew(mode)}>
        <Choices
          title="Chế độ"
          value={mode}
          onChange={setMode}
          options={Object.values(MODES).map(m => [m.id, m.name, m.note])}
        />
        <p className="entry-note">
          🏆 {best ? `Kỷ lục ${MODES[mode].name}: ${best} điểm` : 'Chưa có kỷ lục ở chế độ này'}
        </p>
      </StartScreen>
    )
  }

  const activePiece = game.tray[selectedIdx]
  const previewSet = new Set()
  let previewOk = false
  if (hoverCell && activePiece && game.status === 'playing') {
    const [hr, hc] = hoverCell
    previewOk = canPlace(game.board, activePiece, hr, hc)
    for (const [dr, dc] of activePiece.cells) {
      previewSet.add(`${hr + dr},${hc + dc}`)
    }
  }

  return (
    <div className="bb-wrap">
      <ModeButton onClick={handleLeave}>
        ⚙ Đổi chế độ · {MODES[mode].name}
      </ModeButton>

      <div className="bb-hud">
        <div className="bb-stat">
          <small>Điểm</small>
          <strong>{game.score}</strong>
        </div>
        {game.mode === 'gems' ? (
          <div className="bb-stat">
            <small>Màn {game.level} · 💎</small>
            <strong>{game.gemsCollected}/{game.gemsTarget}</strong>
          </div>
        ) : (
          <div className="bb-stat">
            <small>Đã xóa</small>
            <strong>{game.linesCleared}</strong>
          </div>
        )}
        <div className="bb-stat">
          <small>Kỷ lục</small>
          <strong>{Math.max(best, game.score)}</strong>
        </div>
        <div className="bb-actions">
          <button type="button" className="bb-btn" onClick={handleRestart}>
            Chơi lại
          </button>
          <SoundButton sound={sound} />
        </div>
      </div>

      <div className="bb-msg" aria-live="polite">{msg}</div>

      <div className="bb-board-wrap">
        <div
          className="bb-board"
          role="grid"
          aria-label="Bàn xếp khối gỗ 8x8"
          onMouseLeave={() => setHoverCell(null)}
        >
          {game.board.map((row, r) =>
            row.map((cell, c) => {
              const key = `${r},${c}`
              const hasGem = Boolean(game.gems?.[r]?.[c])
              const inPreview = previewSet.has(key)
              const cls = [
                'bb-cell',
                cell !== null ? 'bb-filled' : '',
                hasGem ? 'bb-gem-cell' : '',
                inPreview ? (previewOk ? 'bb-preview-ok' : 'bb-preview-bad') : '',
              ]
                .filter(Boolean)
                .join(' ')
              return (
                <button
                  key={key}
                  type="button"
                  className={cls}
                  style={cell !== null ? { background: COLORS[cell % COLORS.length] } : undefined}
                  aria-label={`Ô hàng ${r + 1} cột ${c + 1}${hasGem ? ' có đá quý' : ''}`}
                  onMouseEnter={() => setHoverCell([r, c])}
                  onClick={() => onBoardClick(r, c)}
                >
                  {hasGem && <span className="bb-gem" aria-hidden="true">💎</span>}
                </button>
              )
            })
          )}
        </div>
        {banner && (
          <div key={banner.key} className={`bb-combo-pop bb-combo-${banner.kind}`} aria-live="assertive">
            {banner.text}
          </div>
        )}
      </div>

      <div className="bb-tray" role="group" aria-label="Khay khối gỗ">
        {game.tray.map((piece, idx) => (
          <button
            key={piece ? piece.uid : `empty-${idx}`}
            type="button"
            disabled={!piece || game.status !== 'playing'}
            className={`bb-piece-btn${selectedIdx === idx && piece ? ' bb-active' : ''}`}
            aria-label={piece ? `Chọn khối ${idx + 1}` : 'Ô trống'}
            aria-pressed={selectedIdx === idx && !!piece}
            onClick={() => {
              sound.play('flip')
              setSelectedIdx(idx)
            }}
          >
            <PiecePreview piece={piece} />
          </button>
        ))}
      </div>

      {game.status === 'lost' && (
        <div className="bb-over" role="status">
          <h2>Hết nước đi!</h2>
          <p>
            Điểm của bạn: <strong>{game.score}</strong> · Đã xóa: <strong>{game.linesCleared}</strong> hàng/cột
          </p>
          <button type="button" className="primary" onClick={() => startNew()}>
            ▶ Chơi lại
          </button>
        </div>
      )}
    </div>
  )
}
