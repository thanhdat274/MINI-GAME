import React, { useEffect, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import { N, E, S, W, createGame, rotateCell } from './rules.mjs'
import './pipeconnect.css'

const SIZE_OPTIONS = [
  [5, '5×5', 'Dễ'],
  [6, '6×6', 'Thường'],
  [7, '7×7', 'Khó'],
]

const SIZE_LABELS = {
  5: '5×5 · Dễ',
  6: '6×6 · Thường',
  7: '7×7 · Khó',
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0))
  const m = Math.floor(s / 60)
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

function bestKey(player, size) {
  return JSON.stringify(['pipeconnect:best', player?.type || 'guest', player?.name || '', size])
}

function loadBest(player, size) {
  try {
    const raw = read(bestKey(player, size))
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function PipeSvg({ cell }) {
  const m = cell.mask
  const segs = []
  if (m & N) segs.push('M50 50 L50 0')
  if (m & E) segs.push('M50 50 L100 50')
  if (m & S) segs.push('M50 50 L50 100')
  if (m & W) segs.push('M50 50 L0 50')
  const d = segs.join(' ')

  return (
    <svg className="pc-svg" viewBox="0 0 100 100" aria-hidden="true">
      <path className="pc-pipe-outer" d={d} />
      <circle cx="50" cy="50" r="12" className="pc-pipe-outer" strokeWidth="0" fill="currentColor" style={{ opacity: 0 }} />
      <path className="pc-pipe-inner" d={d} />
      <circle cx="50" cy="50" r="7" fill={cell.isSource ? '#0284c7' : cell.isSink ? '#10b981' : 'none'} />
      {cell.isSource && (
        <g>
          <circle cx="50" cy="50" r="24" fill="#0284c7" stroke="#bae6fd" strokeWidth="4" />
          <path d="M50 36c6 8 9 13 9 17a9 9 0 1 1-18 0c0-4 3-9 9-17z" fill="#e0f2fe" />
        </g>
      )}
      {cell.isSink && (
        <g>
          <circle cx="50" cy="50" r="24" fill="#10b981" stroke="#a7f3d0" strokeWidth="4" />
          <path d="M40 50l7 7 13-14" fill="none" stroke="#ecfdf5" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </svg>
  )
}

export default function PipeConnect({ player }) {
  const [size, setSize] = useState(() => {
    const saved = Number(read('pipeconnect:size'))
    return SIZE_LABELS[saved] ? saved : 5
  })
  const [playing, setPlaying] = useState(false)
  const [game, setGame] = useState(() => createGame(size))
  const [seconds, setSeconds] = useState(0)
  const [best, setBest] = useState(() => loadBest(player, size))
  const [isNewBest, setIsNewBest] = useState(false)

  const sound = useSounds('pipeconnect')

  useEffect(() => {
    setBest(loadBest(player, size))
  }, [player?.type, player?.name, size])

  useEffect(() => {
    if (!playing || game.status !== 'playing') return
    const id = setInterval(() => {
      if (document.hidden || document.querySelector('dialog[open]')) return
      setSeconds(s => s + 1)
    }, 1000)
    return () => clearInterval(id)
  }, [playing, game.status])

  function startNew(nextSize = size) {
    save('pipeconnect:size', String(nextSize))
    setGame(createGame(nextSize))
    setSeconds(0)
    setIsNewBest(false)
    setPlaying(true)
  }

  async function handleBackToMenu() {
    if (game.status === 'playing' && game.moves > 0) {
      const ok = await askUser('Bỏ ván đang chơi để đổi độ khó?', 'Đổi độ khó', 'Chơi tiếp')
      if (!ok) return
    }
    setPlaying(false)
  }

  async function handleRestart() {
    if (game.status === 'playing' && game.moves > 0) {
      const ok = await askUser('Bỏ ván hiện tại và tạo bàn mới?', 'Ván mới', 'Chơi tiếp')
      if (!ok) return
    }
    startNew(size)
  }

  function handleCellClick(r, c) {
    if (game.status !== 'playing') return
    const next = rotateCell(game, r, c)
    if (next === game) return
    setGame(next)
    if (next.status === 'won') {
      sound.play('win')
      const prev = loadBest(player, size)
      const better = !prev || next.moves < prev.moves || (next.moves === prev.moves && seconds < prev.seconds)
      if (better) {
        const rec = { moves: next.moves, seconds }
        save(bestKey(player, size), JSON.stringify(rec))
        setBest(rec)
        setIsNewBest(true)
      }
    } else {
      sound.play(next.watered.size > game.watered.size ? 'match' : 'flip')
    }
  }

  if (!playing) {
    return (
      <StartScreen path="noi-ong-nuoc" start={() => startNew(size)}>
        <Choices title="Kích thước bàn" options={SIZE_OPTIONS} value={size} onChange={setSize} />
      </StartScreen>
    )
  }

  return (
    <main className="pc-wrap">
      <ModeButton onClick={handleBackToMenu}>⚙ Đổi độ khó · {SIZE_LABELS[size]}</ModeButton>

      <div className="pc-bar">
        <div className="pc-stats">
          <div className="pc-stat">
            <span>Bước:</span>
            <strong>{game.moves}</strong>
          </div>
          <div className="pc-stat">
            <span>Thời gian:</span>
            <strong>{formatTime(seconds)}</strong>
          </div>
          {best && (
            <div className="pc-stat">
              <span>Kỷ lục:</span>
              <strong>{best.moves} bước · {formatTime(best.seconds)}</strong>
            </div>
          )}
        </div>
        <div className="pc-actions">
          <button type="button" className="pc-btn" onClick={handleRestart}>Ván mới</button>
          <SoundButton sound={sound} />
        </div>
      </div>

      {game.status === 'won' && (
        <div className="pc-win" role="status">
          <div>
            <h2>🎉 Đã nối thông dòng nước!</h2>
            <p>
              Hoàn thành sau {game.moves} bước ({formatTime(seconds)})
              {isNewBest ? ' · Kỷ lục mới!' : ''}
            </p>
          </div>
          <button type="button" className="primary" onClick={() => startNew(size)}>Chơi tiếp</button>
        </div>
      )}

      <div className="pc-board" style={{ '--pc-size': game.size }} role="grid" aria-label="Bàn nối ống nước">
        {game.board.map((row, r) =>
          row.map((cell, c) => {
            const watered = game.watered.has(`${r},${c}`)
            const cls = [
              'pc-cell',
              watered ? 'pc-watered' : '',
              cell.isSource ? 'pc-source' : '',
              cell.isSink ? 'pc-sink' : '',
            ].filter(Boolean).join(' ')
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                className={cls}
                disabled={cell.fixed || game.status !== 'playing'}
                onClick={() => handleCellClick(r, c)}
                aria-label={
                  cell.isSource
                    ? `Nguồn nước hàng ${r + 1} cột ${c + 1}`
                    : cell.isSink
                      ? `Đích nước hàng ${r + 1} cột ${c + 1}`
                      : `Ống nước hàng ${r + 1} cột ${c + 1}${watered ? ', có nước' : ''}`
                }
              >
                <PipeSvg cell={cell} />
              </button>
            )
          })
        )}
      </div>

      <p className="pc-hint">Bấm vào từng đoạn ống để xoay 90° và dẫn nước từ nguồn xanh dương tới đích xanh lá.</p>
    </main>
  )
}
