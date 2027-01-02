import React, { useEffect, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import { DIFFICULTIES, LEVELS, createLevelState, rotateMirror } from './rules.mjs'
import './lasermaze.css'

const DIR_ARROW = { U: '▲', R: '▶', D: '▼', L: '◀' }

export default function LaserMaze({ player }) {
  const [difficulty, setDifficulty] = useState('easy')
  const [levelId, setLevelId] = useState(1)
  const [playing, setPlaying] = useState(false)
  const [game, setGame] = useState(() => createLevelState(1))
  const sound = useSounds('lasermaze')

  const clearedKey = JSON.stringify(['lasermaze-cleared-v1', player?.type || 'guest', player?.name || ''])
  const [cleared, setCleared] = useState(() => {
    try {
      return new Set(JSON.parse(read(clearedKey) || '[]'))
    } catch {
      return new Set()
    }
  })

  useEffect(() => {
    if (!playing) return
    if (game.status === 'won') {
      sound.play('win')
      if (!cleared.has(game.level.id)) {
        const next = new Set(cleared)
        next.add(game.level.id)
        setCleared(next)
        save(clearedKey, JSON.stringify([...next]))
      }
    }
  }, [game.status, game.level.id, playing])

  function startLevel(id) {
    setLevelId(id)
    setGame(createLevelState(id))
    setPlaying(true)
  }

  function selectDifficulty(diff) {
    setDifficulty(diff)
    const first = LEVELS.find(l => l.difficulty === diff)
    if (first) setLevelId(first.id)
  }

  async function handleReset() {
    if (game.status === 'playing' && game.moves > 0) {
      if (!await askUser('Đặt lại các gương về vị trí ban đầu?')) return
    }
    setGame(createLevelState(game.level.id))
  }

  async function handleLeave() {
    if (game.status === 'playing' && game.moves > 0) {
      if (!await askUser('Rời màn đang chơi để chọn màn khác?')) return
    }
    setPlaying(false)
    window.scrollTo(0, 0)
  }

  function onMirrorClick(r, c) {
    if (game.status === 'won') return
    sound.play('flip')
    setGame(g => rotateMirror(g, r, c))
  }

  if (!playing) {
    const groupLevels = LEVELS.filter(l => l.difficulty === difficulty)
    return (
      <StartScreen path="phan-xa-laser" start={() => startLevel(levelId)}>
        <Choices
          title="Độ khó"
          value={difficulty}
          onChange={selectDifficulty}
          options={Object.values(DIFFICULTIES).map(d => [d.id, d.name, d.note])}
        />
        <div className="lm-levels" role="group" aria-label="Chọn màn">
          {groupLevels.map(l => (
            <button
              key={l.id}
              type="button"
              className="lm-lvl-btn"
              aria-pressed={levelId === l.id}
              onClick={() => setLevelId(l.id)}
            >
              <span>{l.id}</span>
              {cleared.has(l.id) && <small aria-label="Đã qua">★</small>}
            </button>
          ))}
        </div>
        <p className="entry-note">
          Đã hoàn thành {cleared.size}/{LEVELS.length} màn · Bấm vào gương để xoay 90°
        </p>
      </StartScreen>
    )
  }

  const { level, mirrors, trace } = game
  const size = level.size
  const wallSet = new Set(level.walls.map(([r, c]) => `${r},${c}`))
  const mirrorMap = new Map(mirrors.map(m => [`${m.r},${m.c}`, m.type]))

  const pointsStr = trace.path
    .map(p => `${((p.c + 0.5) / size) * 100},${((p.r + 0.5) / size) * 100}`)
    .join(' ')

  const nextLevel = LEVELS.find(l => l.id === level.id + 1)

  return (
    <div className="lm-wrap">
      <ModeButton onClick={handleLeave}>
        ⚙ Đổi màn · {level.name} ({DIFFICULTIES[level.difficulty].name})
      </ModeButton>

      <div className="lm-hud">
        <div className="lm-stat">
          <small>Màn</small>
          <strong>{level.id}/{LEVELS.length}</strong>
        </div>
        <div className="lm-stat">
          <small>Lượt xoay</small>
          <strong>{game.moves}</strong>
        </div>
        <div className="lm-stat">
          <small>Đã qua</small>
          <strong>{cleared.size}/{LEVELS.length}</strong>
        </div>
        <div className="lm-actions">
          <button type="button" className="lm-btn" onClick={handleReset}>
            Đặt lại
          </button>
          <SoundButton sound={sound} />
        </div>
      </div>

      <div className="lm-board-box">
        <div
          className="lm-grid"
          style={{
            gridTemplateColumns: `repeat(${size}, 1fr)`,
            gridTemplateRows: `repeat(${size}, 1fr)`,
          }}
          role="grid"
          aria-label={`Bàn phản xạ laser ${size}x${size}`}
        >
          {Array.from({ length: size * size }, (_, idx) => {
            const r = Math.floor(idx / size)
            const c = idx % size
            const key = `${r},${c}`
            const isSource = level.source.r === r && level.source.c === c
            const isTarget = level.target.r === r && level.target.c === c
            const isWall = wallSet.has(key)
            const mType = mirrorMap.get(key)

            if (mType) {
              return (
                <button
                  key={key}
                  type="button"
                  className="lm-cell lm-mirror"
                  aria-label={`Gương ở hàng ${r + 1} cột ${c + 1}, hướng ${mType === '/' ? 'chéo phải' : 'chéo trái'}`}
                  onClick={() => onMirrorClick(r, c)}
                >
                  <span
                    className={`lm-mirror-bar ${mType === '/' ? 'lm-slash' : 'lm-backslash'}`}
                    aria-hidden="true"
                  />
                </button>
              )
            }

            const cls = [
              'lm-cell',
              isSource ? 'lm-source' : '',
              isTarget ? `lm-target${trace.hitTarget ? ' lm-hit' : ''}` : '',
              isWall ? 'lm-wall' : '',
            ]
              .filter(Boolean)
              .join(' ')

            return (
              <div key={key} className={cls} aria-hidden={!isSource && !isTarget}>
                {isSource && <span aria-label="Nguồn phát laser">{DIR_ARROW[level.source.dir]}</span>}
                {isTarget && <span aria-label="Đích nhận laser">◎</span>}
              </div>
            )
          })}
        </div>

        <svg className="lm-svg-overlay" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polyline
            points={pointsStr}
            fill="none"
            stroke="#f43f5e"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.45"
          />
          <polyline
            points={pointsStr}
            fill="none"
            stroke="#fda4af"
            strokeWidth="1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {game.status === 'won' && (
        <div className="lm-win" role="status">
          <h2>⚡ Tia laser đã tới đích!</h2>
          <p>Hoàn thành {level.name} sau {game.moves} lượt xoay.</p>
          {nextLevel ? (
            <button type="button" className="primary" onClick={() => startLevel(nextLevel.id)}>
              ▶ Sang {nextLevel.name}
            </button>
          ) : (
            <button type="button" className="primary" onClick={() => startLevel(1)}>
              ▶ Chơi lại từ Màn 1
            </button>
          )}
        </div>
      )}
    </div>
  )
}
