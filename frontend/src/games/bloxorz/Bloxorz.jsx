import React, { useCallback, useEffect, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  LEVELS,
  bridgeKey,
  createGame,
  getOccupiedCells,
  resetLevel,
  stepGame,
  undoMove,
} from './rules.mjs'
import './bloxorz.css'

const LEVEL_OPTIONS = LEVELS.map((lv, idx) => [
  idx,
  `Màn ${lv.id}`,
  lv.difficulty,
])

function bestKey(player, levelId) {
  return JSON.stringify(['bloxorz:best', player?.type || 'guest', player?.name || '', levelId])
}

function loadBest(player, levelId) {
  try {
    const raw = read(bestKey(player, levelId))
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export default function Bloxorz({ player }) {
  const [selectedLevel, setSelectedLevel] = useState(() => {
    const saved = Number(read('bloxorz:level'))
    return Number.isInteger(saved) && saved >= 0 && saved < LEVELS.length ? saved : 0
  })
  const [playing, setPlaying] = useState(false)
  const [game, setGame] = useState(() => createGame(selectedLevel))
  const [best, setBest] = useState(() => loadBest(player, LEVELS[selectedLevel].id))
  const [isNewBest, setIsNewBest] = useState(false)

  const sound = useSounds('bloxorz')

  useEffect(() => {
    setBest(loadBest(player, game.level.id))
  }, [player?.type, player?.name, game.level.id])

  function startGame(idx = selectedLevel) {
    save('bloxorz:level', String(idx))
    setSelectedLevel(idx)
    setGame(createGame(idx))
    setIsNewBest(false)
    setPlaying(true)
  }

  async function backToStart() {
    if (game.status === 'playing' && game.moves > 0) {
      const ok = await askUser('Bỏ màn đang chơi để chọn màn khác?')
      if (!ok) return
    }
    setPlaying(false)
  }

  const move = useCallback((dir) => {
    setGame(prev => {
      if (prev.status !== 'playing') return prev
      const next = stepGame(prev, dir)
      if (next.status === 'won') {
        sound.play('win')
        const prevBest = loadBest(player, next.level.id)
        if (!prevBest || next.moves < prevBest.moves) {
          const rec = { moves: next.moves }
          save(bestKey(player, next.level.id), JSON.stringify(rec))
          setBest(rec)
          setIsNewBest(true)
        }
      } else if (next.status === 'fell') {
        sound.play('miss')
      } else {
        sound.play('flip')
      }
      return next
    })
  }, [player, sound])

  useEffect(() => {
    if (!playing) return
    function onKeyDown(e) {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return
      const key = e.key.toLowerCase()
      if (key === 'arrowup' || key === 'w') { e.preventDefault(); move('up') }
      else if (key === 'arrowdown' || key === 's') { e.preventDefault(); move('down') }
      else if (key === 'arrowleft' || key === 'a') { e.preventDefault(); move('left') }
      else if (key === 'arrowright' || key === 'd') { e.preventDefault(); move('right') }
      else if (key === 'z') { e.preventDefault(); setGame(g => undoMove(g)) }
      else if (key === 'r') { e.preventDefault(); setGame(g => resetLevel(g)); setIsNewBest(false) }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [playing, move])

  if (!playing) {
    return (
      <StartScreen path="lan-khoi-go" start={() => startGame(selectedLevel)}>
        <Choices
          title="Chọn màn chơi (12 màn)"
          options={LEVEL_OPTIONS}
          value={selectedLevel}
          onChange={setSelectedLevel}
          columns={4}
        />
      </StartScreen>
    )
  }

  const occupied = new Set(getOccupiedCells(game.block).map(([r, c]) => `${r},${c}`))
  const openSet = new Set(game.openBridges)
  const hasNext = game.levelIndex < LEVELS.length - 1

  return (
    <div className="bx-wrap">
      <ModeButton onClick={backToStart}>
        ⚙ Chọn màn · Màn {game.level.id} ({game.level.difficulty})
      </ModeButton>

      <div className="bx-bar">
        <div className="bx-stats">
          <div className="bx-stat">
            <span>Màn</span>
            <strong>{game.level.id}/{LEVELS.length}</strong>
          </div>
          <div className="bx-stat">
            <span>Bước</span>
            <strong>{game.moves}</strong>
          </div>
          {best && (
            <div className="bx-stat">
              <span>🏆</span>
              <strong>{best.moves}</strong>
            </div>
          )}
        </div>
        <div className="bx-actions">
          <button
            type="button"
            className="bx-btn"
            disabled={game.history.length === 0}
            onClick={() => setGame(g => undoMove(g))}
          >
            Hoàn tác
          </button>
          <button
            type="button"
            className="bx-btn"
            disabled={game.moves === 0}
            onClick={() => { setGame(g => resetLevel(g)); setIsNewBest(false) }}
          >
            Làm lại
          </button>
          <SoundButton sound={sound}/>
        </div>
      </div>

      <div className="bx-stage">
        <div
          className="bx-grid"
          style={{ '--bx-cols': game.cols }}
          role="grid"
          aria-label={`Bàn chơi màn ${game.level.id}: ${game.level.name}`}
        >
          {game.grid.map((row, r) =>
            row.map((tile, c) => {
              const key = `${r},${c}`
              const hasBlock = occupied.has(key)
              const isOpen = tile === 'B' && openSet.has(bridgeKey(r, c))
              return (
                <div
                  key={key}
                  className="bx-cell"
                  data-tile={tile}
                  data-open={isOpen || undefined}
                >
                  {(tile === 'x' || tile === 'X') && (
                    <span className="bx-switch-mark" data-hard={tile === 'X' || undefined} aria-hidden="true"/>
                  )}
                  {hasBlock && (
                    <span
                      className="bx-block"
                      data-orient={game.block.orient}
                      data-fell={game.status === 'fell' || undefined}
                      aria-hidden="true"
                    />
                  )}
                </div>
              )
            })
          )}
        </div>
      </div>

      {game.status === 'won' && (
        <div className="bx-banner" role="status">
          <span>
            🎉 Qua màn {game.level.id} trong {game.moves} bước!{isNewBest ? ' · Kỷ lục mới!' : ''}
          </span>
          {hasNext ? (
            <button type="button" className="primary" onClick={() => startGame(game.levelIndex + 1)}>
              Màn tiếp theo ▶
            </button>
          ) : (
            <button type="button" className="primary" onClick={() => startGame(0)}>
              Chơi lại từ Màn 1
            </button>
          )}
        </div>
      )}

      {game.status === 'fell' && (
        <div className="bx-banner" data-fell role="status">
          <span>
            {game.fellReason === 'fragile'
              ? '💥 Gạch cam vỡ khi khối gỗ đứng thẳng!'
              : '💥 Khối gỗ rơi khỏi sàn!'}
          </span>
          <div className="bx-actions">
            <button type="button" className="bx-btn" onClick={() => setGame(g => undoMove(g))}>
              Hoàn tác
            </button>
            <button type="button" className="primary" onClick={() => setGame(g => resetLevel(g))}>
              Thử lại
            </button>
          </div>
        </div>
      )}

      <div className="bx-dpad" role="group" aria-label="Điều khiển hướng lăn">
        <button type="button" className="bx-dir bx-dir-up" aria-label="Lăn lên" disabled={game.status !== 'playing'} onClick={() => move('up')}>▲</button>
        <button type="button" className="bx-dir bx-dir-left" aria-label="Lăn trái" disabled={game.status !== 'playing'} onClick={() => move('left')}>◀</button>
        <button type="button" className="bx-dir bx-dir-down" aria-label="Lăn xuống" disabled={game.status !== 'playing'} onClick={() => move('down')}>▼</button>
        <button type="button" className="bx-dir bx-dir-right" aria-label="Lăn phải" disabled={game.status !== 'playing'} onClick={() => move('right')}>▶</button>
      </div>

      <p className="bx-tip">
        Dùng phím mũi tên / WASD hoặc nút điều hướng. Đứng thẳng vào ô viền xanh để thắng; tránh đứng thẳng trên gạch cam.
      </p>
    </div>
  )
}
