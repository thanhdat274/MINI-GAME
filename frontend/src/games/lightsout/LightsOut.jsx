import React, { useEffect, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  countLit,
  createGame,
  getHint,
  pressCell,
  resetGame,
  undoPress,
} from './rules.mjs'
import './lightsout.css'

const SIZE_OPTIONS = [
  [4, '4×4', 'Dễ · 16 ô'],
  [5, '5×5', 'Chuẩn · 25 ô'],
  [6, '6×6', 'Khó · 36 ô'],
]

function bestKey(player, size) {
  return JSON.stringify(['lightsout:best', player?.type || 'guest', player?.name || '', size])
}

function loadBest(player, size) {
  try {
    const raw = read(bestKey(player, size))
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export default function LightsOut({ player }) {
  const [size, setSize] = useState(() => {
    const saved = Number(read('lightsout:size'))
    return saved >= 4 && saved <= 6 ? saved : 5
  })
  const [playing, setPlaying] = useState(false)
  const [game, setGame] = useState(() => createGame(size))
  const [hintIdx, setHintIdx] = useState(null)
  const [usedHint, setUsedHint] = useState(false)
  const [best, setBest] = useState(() => loadBest(player, size))
  const [isNewBest, setIsNewBest] = useState(false)

  const sound = useSounds('lightsout')

  useEffect(() => {
    setBest(loadBest(player, size))
  }, [player?.type, player?.name, size])

  function startGame() {
    save('lightsout:size', String(size))
    setGame(createGame(size))
    setHintIdx(null)
    setUsedHint(false)
    setIsNewBest(false)
    setPlaying(true)
  }

  async function backToStart() {
    if (game.status === 'playing' && game.moves > 0) {
      const ok = await askUser('Bỏ ván đang chơi để đổi kích thước bàn?')
      if (!ok) return
    }
    setPlaying(false)
  }

  async function handleNewGame() {
    if (game.status === 'playing' && game.moves > 0) {
      const ok = await askUser('Bỏ ván hiện tại và tạo màn mới?')
      if (!ok) return
    }
    setGame(createGame(size))
    setHintIdx(null)
    setUsedHint(false)
    setIsNewBest(false)
  }

  function handlePress(idx) {
    if (game.status === 'won') return
    const next = pressCell(game, idx)
    setGame(next)
    setHintIdx(null)

    if (next.status === 'won') {
      sound.play('win')
      if (!usedHint) {
        const prev = loadBest(player, size)
        if (!prev || next.moves < prev.moves) {
          const rec = { moves: next.moves }
          save(bestKey(player, size), JSON.stringify(rec))
          setBest(rec)
          setIsNewBest(true)
        }
      }
    } else {
      sound.play('flip')
    }
  }

  function handleHint() {
    const h = getHint(game)
    if (h !== null) {
      setHintIdx(h)
      setUsedHint(true)
    }
  }

  if (!playing) {
    return (
      <StartScreen path="co-den-tat" start={startGame}>
        <Choices
          title="Kích thước bàn"
          options={SIZE_OPTIONS}
          value={size}
          onChange={setSize}
        />
      </StartScreen>
    )
  }

  const lit = countLit(game.board)

  return (
    <div className="lo-wrap">
      <ModeButton onClick={backToStart}>
        ⚙ Đổi cỡ bàn · {size}×{size}
      </ModeButton>

      <div className="lo-bar">
        <div className="lo-stats">
          <div className="lo-stat">
            <span>Bước</span>
            <strong>{game.moves}</strong>
          </div>
          <div className="lo-stat">
            <span>Đèn sáng</span>
            <strong>{lit}</strong>
          </div>
          {best && (
            <div className="lo-stat">
              <span>🏆</span>
              <strong>{best.moves} bước</strong>
            </div>
          )}
        </div>
        <div className="lo-actions">
          <button
            type="button"
            className="lo-btn"
            disabled={game.history.length === 0 || game.status === 'won'}
            onClick={() => { setGame(g => undoPress(g)); setHintIdx(null) }}
          >
            Hoàn tác
          </button>
          <button
            type="button"
            className="lo-btn"
            disabled={game.moves === 0}
            onClick={() => { setGame(g => resetGame(g)); setHintIdx(null) }}
          >
            Làm lại
          </button>
          <button
            type="button"
            className="lo-btn"
            disabled={game.status === 'won'}
            onClick={handleHint}
          >
            Gợi ý
          </button>
          <button type="button" className="lo-btn" onClick={handleNewGame}>
            Ván mới
          </button>
          <SoundButton sound={sound}/>
        </div>
      </div>

      <div
        className="lo-board"
        style={{ '--lo-size': size }}
        role="grid"
        aria-label={`Bàn Cờ Đèn Tắt ${size}×${size}`}
      >
        {game.board.map((isLit, idx) => {
          const r = Math.floor(idx / size) + 1
          const c = (idx % size) + 1
          return (
            <button
              key={idx}
              type="button"
              className="lo-cell"
              data-lit={isLit || undefined}
              data-hint={hintIdx === idx || undefined}
              disabled={game.status === 'won'}
              aria-label={`Hàng ${r} cột ${c}, ${isLit ? 'đang sáng' : 'đang tắt'}`}
              onClick={() => handlePress(idx)}
            />
          )
        })}
      </div>

      {game.status === 'won' && (
        <div className="lo-banner" role="status">
          <span>
            🎉 Đã tắt hết đèn trong {game.moves} bước!{isNewBest ? ' · Kỷ lục mới!' : ''}
          </span>
          <button type="button" className="primary" onClick={startGame}>
            Ván mới
          </button>
        </div>
      )}

      <p className="lo-tip">
        Bấm một ô để đảo trạng thái sáng/tắt của ô đó và 4 ô kề cạnh. Tắt hết tất cả đèn để thắng!
      </p>
    </div>
  )
}
