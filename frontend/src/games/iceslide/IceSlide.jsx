import React, { useEffect, useState } from 'react'
import StartScreen from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import { LEVELS, createGame, move, undo } from './rules.mjs'
import './iceslide.css'

export default function IceSlide({ player }) {
  const [selectedLevel, setSelectedLevel] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [game, setGame] = useState(() => createGame(0))
  const sound = useSounds('iceslide')

  const progressKey = JSON.stringify(['iceslide-cleared-v1', player?.type || 'guest', player?.name || ''])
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

  function applyMove(dir) {
    setGame(prev => {
      if (prev.status !== 'playing') return prev
      const next = move(prev, dir)
      if (next === prev) {
        sound.play('miss')
        return prev
      }
      if (next.status === 'won') {
        sound.play('win')
        const id = next.level.id
        setCleared(old => {
          const prevBest = old[id]
          if (!prevBest || next.moves < prevBest) {
            const updated = { ...old, [id]: next.moves }
            save(progressKey, JSON.stringify(updated))
            return updated
          }
          return old
        })
      } else {
        sound.play('flip')
      }
      return next
    })
  }

  useEffect(() => {
    if (!playing) return
    const onKey = e => {
      if (e.target.closest('input,textarea,select,dialog') || document.querySelector('dialog[open]')) return
      const map = {
        ArrowUp: 'up', KeyW: 'up',
        ArrowDown: 'down', KeyS: 'down',
        ArrowLeft: 'left', KeyA: 'left',
        ArrowRight: 'right', KeyD: 'right',
      }
      const dir = map[e.code] || map[e.key]
      if (dir) {
        e.preventDefault()
        applyMove(dir)
      } else if (e.code === 'KeyZ') {
        e.preventDefault()
        setGame(g => undo(g))
      } else if (e.code === 'KeyR') {
        e.preventDefault()
        setGame(g => createGame(g.levelIndex))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [playing])

  function startLevel(idx) {
    setSelectedLevel(idx)
    setGame(createGame(idx))
    setPlaying(true)
  }

  async function handleLeave() {
    if (game.status === 'playing' && game.moves > 0) {
      const ok = await askUser('Bỏ màn đang chơi để chọn màn khác?')
      if (!ok) return
    }
    setPlaying(false)
  }

  const clearedCount = Object.keys(cleared).length

  if (!playing) {
    const lv = LEVELS[selectedLevel]
    return (
      <StartScreen path="me-cung-bang-truot" start={() => startLevel(selectedLevel)}>
        <div className="entry-choices">
          <h2>Chọn màn ({clearedCount}/{LEVELS.length} đã qua)</h2>
          <div className="is-stages" role="group" aria-label="Danh sách 15 màn">
            {LEVELS.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={idx === selectedLevel}
                onClick={() => setSelectedLevel(idx)}
              >
                {item.id}{cleared[item.id] ? ' ★' : ''}
              </button>
            ))}
          </div>
        </div>
        <p className="entry-note">
          {lv.name} ({lv.difficulty}){cleared[lv.id] ? ` · Kỷ lục: ${cleared[lv.id]} bước` : ''}
        </p>
      </StartScreen>
    )
  }

  const { level, pos, moves, status, history } = game
  const hasNext = game.levelIndex + 1 < LEVELS.length

  return (
    <div className="is-wrap">
      <ModeButton onClick={handleLeave}>⚙ Chọn màn · {level.name}</ModeButton>

      <div className="is-bar">
        <div className="is-stats">
          <div className="is-stat">
            <small>Bước</small>
            <strong>{moves}</strong>
          </div>
          <div className="is-stat">
            <small>Kỷ lục</small>
            <strong>{cleared[level.id] || '—'}</strong>
          </div>
        </div>
        <div className="is-actions">
          <SoundButton sound={sound} />
          <button type="button" disabled={history.length === 0 || status === 'won'} onClick={() => setGame(g => undo(g))}>
            Hoàn tác
          </button>
          <button type="button" onClick={() => setGame(createGame(game.levelIndex))}>
            Làm lại
          </button>
        </div>
      </div>

      <div
        className="is-board"
        style={{ '--cols': level.cols }}
        role="grid"
        aria-label={`Bàn chơi ${level.name}`}
      >
        {level.grid.map((row, r) =>
          [...row].map((ch, c) => {
            const isPlayer = pos.r === r && pos.c === c
            const isExit = ch === 'E'
            const isWall = ch === '#'
            const cls = isWall ? 'is-cell is-wall' : isExit ? 'is-cell is-exit' : 'is-cell is-ice'
            return (
              <div key={`${r}-${c}`} className={cls} role="gridcell">
                {isPlayer ? <span className="is-player" aria-label="Nhân vật" /> : isExit ? '🏁' : isWall ? '🪨' : null}
              </div>
            )
          })
        )}
      </div>

      {status === 'won' ? (
        <div className="is-won" aria-live="polite">
          <strong>🎉 Qua màn {level.id} trong {moves} bước!</strong>
          <div className="is-won-actions">
            <button type="button" onClick={() => setGame(createGame(game.levelIndex))}>Chơi lại</button>
            {hasNext && (
              <button type="button" className="primary" onClick={() => startLevel(game.levelIndex + 1)}>
                Màn tiếp theo ▶
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="is-dpad" role="group" aria-label="Điều hướng trượt">
          <button type="button" className="is-dpad-up" aria-label="Trượt lên" onClick={() => applyMove('up')}>▲</button>
          <button type="button" className="is-dpad-left" aria-label="Trượt trái" onClick={() => applyMove('left')}>◀</button>
          <button type="button" className="is-dpad-down" aria-label="Trượt xuống" onClick={() => applyMove('down')}>▼</button>
          <button type="button" className="is-dpad-right" aria-label="Trượt phải" onClick={() => applyMove('right')}>▶</button>
        </div>
      )}
    </div>
  )
}
