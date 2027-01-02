import React, { useEffect, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  COLORS,
  DIFFICULTIES,
  createGame,
  floodFill,
  getCoverage,
  resetGame,
  undoMove,
} from './rules.mjs'
import './floodit.css'

const DIFF_OPTIONS = [
  ['easy', 'Dễ', '10×10 · 19 lượt'],
  ['normal', 'Thường', '12×12 · 22 lượt'],
  ['hard', 'Khó', '14×14 · 25 lượt'],
]

function bestKey(player, diff) {
  return JSON.stringify(['floodit:best', player?.type || 'guest', player?.name || '', diff])
}

function loadBest(player, diff) {
  try {
    const raw = read(bestKey(player, diff))
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export default function FloodIt({ player }) {
  const [difficulty, setDifficulty] = useState(() => {
    const saved = read('floodit:diff')
    return saved && DIFFICULTIES[saved] ? saved : 'easy'
  })
  const [playing, setPlaying] = useState(false)
  const [game, setGame] = useState(() => createGame(difficulty))
  const [best, setBest] = useState(() => loadBest(player, difficulty))
  const [isNewBest, setIsNewBest] = useState(false)

  const sound = useSounds('floodit')

  useEffect(() => {
    setBest(loadBest(player, difficulty))
  }, [player?.type, player?.name, difficulty])

  function startGame() {
    save('floodit:diff', difficulty)
    setGame(createGame(difficulty))
    setIsNewBest(false)
    setPlaying(true)
  }

  async function backToStart() {
    if (game.status === 'playing' && game.moves > 0) {
      const ok = await askUser('Bỏ ván đang chơi để đổi độ khó?')
      if (!ok) return
    }
    setPlaying(false)
  }

  async function handleNewGame() {
    if (game.status === 'playing' && game.moves > 0) {
      const ok = await askUser('Bỏ ván hiện tại và tạo bàn mới?')
      if (!ok) return
    }
    setGame(createGame(difficulty))
    setIsNewBest(false)
  }

  function pickColor(colorId) {
    if (game.status !== 'playing' || colorId === game.board[0]) return
    const next = floodFill(game, colorId)
    setGame(next)
    if (next.status === 'won') {
      sound.play('win')
      const prev = loadBest(player, difficulty)
      if (!prev || next.moves < prev.moves) {
        const rec = { moves: next.moves }
        save(bestKey(player, difficulty), JSON.stringify(rec))
        setBest(rec)
        setIsNewBest(true)
      }
    } else if (next.status === 'lost') {
      sound.play('miss')
    } else {
      sound.play('flip')
    }
  }

  useEffect(() => {
    if (!playing) return
    function onKeyDown(e) {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return
      if (e.key >= '1' && e.key <= '6') {
        e.preventDefault()
        pickColor(Number(e.key) - 1)
      } else if (e.key.toLowerCase() === 'z') {
        e.preventDefault()
        setGame(g => undoMove(g))
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  if (!playing) {
    return (
      <StartScreen path="do-mau-loang" start={startGame}>
        <Choices
          title="Chọn độ khó"
          options={DIFF_OPTIONS}
          value={difficulty}
          onChange={setDifficulty}
        />
      </StartScreen>
    )
  }

  const coverage = getCoverage(game.board, game.size)
  const currentColor = game.board[0]

  return (
    <div className="fi-wrap">
      <ModeButton onClick={backToStart}>
        ⚙ Đổi độ khó · {DIFFICULTIES[difficulty].label} ({game.size}×{game.size})
      </ModeButton>

      <div className="fi-bar">
        <div className="fi-stats">
          <div className="fi-stat">
            <span>Lượt</span>
            <strong>{game.moves}/{game.maxMoves}</strong>
          </div>
          <div className="fi-stat">
            <span>Đã phủ</span>
            <strong>{coverage.percent}%</strong>
          </div>
          {best && (
            <div className="fi-stat">
              <span>🏆</span>
              <strong>{best.moves} lượt</strong>
            </div>
          )}
        </div>
        <div className="fi-actions">
          <button
            type="button"
            className="fi-btn"
            disabled={game.history.length === 0 || game.status === 'won'}
            onClick={() => setGame(g => undoMove(g))}
          >
            Hoàn tác
          </button>
          <button
            type="button"
            className="fi-btn"
            disabled={game.moves === 0}
            onClick={() => { setGame(g => resetGame(g)); setIsNewBest(false) }}
          >
            Làm lại
          </button>
          <button type="button" className="fi-btn" onClick={handleNewGame}>
            Ván mới
          </button>
          <SoundButton sound={sound}/>
        </div>
      </div>

      <div className="fi-progress" aria-label={`Tiến độ phủ màu ${coverage.percent}%`}>
        <div className="fi-progress-fill" style={{ width: `${coverage.percent}%` }}/>
      </div>

      <div
        className="fi-board"
        style={{ '--fi-size': game.size }}
        role="grid"
        aria-label={`Bàn Đổ màu loang ${game.size}×${game.size}`}
      >
        {game.board.map((colorId, idx) => (
          <button
            key={idx}
            type="button"
            className="fi-cell"
            style={{ backgroundColor: COLORS[colorId].hex }}
            disabled={game.status !== 'playing'}
            aria-label={`Ô ${idx + 1}, màu ${COLORS[colorId].name}`}
            onClick={() => pickColor(colorId)}
          />
        ))}
      </div>

      <div className="fi-palette" role="group" aria-label="Chọn màu để đổ loang">
        {COLORS.map(c => (
          <button
            key={c.id}
            type="button"
            className="fi-swatch"
            style={{ backgroundColor: c.hex }}
            data-active={c.id === currentColor || undefined}
            disabled={game.status !== 'playing' || c.id === currentColor}
            aria-label={`Đổ màu ${c.name}`}
            title={c.name}
            onClick={() => pickColor(c.id)}
          />
        ))}
      </div>

      {game.status === 'won' && (
        <div className="fi-banner" role="status">
          <span>
            🎉 Phủ kín 100% trong {game.moves}/{game.maxMoves} lượt!{isNewBest ? ' · Kỷ lục mới!' : ''}
          </span>
          <button type="button" className="primary" onClick={startGame}>
            Ván mới
          </button>
        </div>
      )}

      {game.status === 'lost' && (
        <div className="fi-banner" data-lost role="status">
          <span>
            😅 Hết lượt! Đã phủ {coverage.percent}%.
          </span>
          <div className="fi-actions">
            <button type="button" className="fi-btn" onClick={() => setGame(g => undoMove(g))}>
              Hoàn tác
            </button>
            <button type="button" className="primary" onClick={startGame}>
              Chơi lại
            </button>
          </div>
        </div>
      )}

      <p className="fi-tip">
        Chọn 1 màu bên dưới (hoặc bấm trực tiếp lên ô màu) để vùng từ góc trên-trái loang rộng ra. Phủ kín toàn bộ bàn trong {game.maxMoves} lượt!
      </p>
    </div>
  )
}
