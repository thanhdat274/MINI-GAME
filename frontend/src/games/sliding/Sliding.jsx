import React, { useEffect, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import { canMove, createGame, moveByDirection, moveTile } from './rules.mjs'
import './sliding.css'

const SIZE_OPTIONS = [
  [3, '3×3', '8 ô · Dễ'],
  [4, '4×4', '15 ô · Chuẩn'],
  [5, '5×5', '24 ô · Khó'],
]

const THEME_OPTIONS = [
  ['classic', 'Số cổ điển', 'Rõ ràng'],
  ['art', 'Tranh màu', 'Sắc màu & biểu tượng'],
]

const SIZE_LABELS = {
  3: '3×3 (8 ô)',
  4: '4×4 (15 ô)',
  5: '5×5 (24 ô)',
}

const ART_ICONS = [
  '🌸', '🌺', '🌻', '🌼', '🌷',
  '🍀', '🌿', '🍃', '🌵', '🌴',
  '🦋', '🐝', '🐞', '🐢', '🐬',
  '🐳', '🦊', '🐼', '🐨', '🦁',
  '⭐', '🌙', '🌈', '🔥',
]

function tileGradient(val, total) {
  const hue = Math.round(((val - 1) / Math.max(1, total - 1)) * 300 + 180) % 360
  const hue2 = (hue + 28) % 360
  return `linear-gradient(135deg, hsl(${hue} 85% 74%), hsl(${hue2} 80% 62%))`
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0))
  const m = Math.floor(s / 60)
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

function bestKey(player, size) {
  return JSON.stringify(['sliding:best', player?.type || 'guest', player?.name || '', size])
}

function loadBest(player, size) {
  try {
    const raw = read(bestKey(player, size))
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export default function Sliding({ player }) {
  const [size, setSize] = useState(() => {
    const saved = Number(read('sliding:size'))
    return SIZE_LABELS[saved] ? saved : 4
  })
  const [theme, setTheme] = useState(() => (read('sliding:theme') === 'art' ? 'art' : 'classic'))
  const [playing, setPlaying] = useState(false)
  const [game, setGame] = useState(() => createGame(size))
  const [seconds, setSeconds] = useState(0)
  const [best, setBest] = useState(() => loadBest(player, size))
  const [isNewBest, setIsNewBest] = useState(false)

  const sound = useSounds('sliding')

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

  function applyNext(next) {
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
      sound.play('flip')
    }
  }

  // Hỗ trợ phím mũi tên và WASD
  useEffect(() => {
    if (!playing || game.status !== 'playing') return
    const onKeyDown = e => {
      if (document.querySelector('dialog[open]')) return
      const map = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right',
        w: 'up',
        s: 'down',
        a: 'left',
        d: 'right',
      }
      const dir = map[e.key]
      if (!dir) return
      e.preventDefault()
      const next = moveByDirection(game, dir)
      applyNext(next)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  function startNew(nextSize = size, nextTheme = theme) {
    save('sliding:size', String(nextSize))
    save('sliding:theme', nextTheme)
    setGame(createGame(nextSize))
    setSeconds(0)
    setIsNewBest(false)
    setPlaying(true)
  }

  async function handleBackToMenu() {
    if (game.status === 'playing' && game.moves > 0) {
      const ok = await askUser('Bỏ ván đang chơi để đổi chế độ?', 'Đổi chế độ', 'Chơi tiếp')
      if (!ok) return
    }
    setPlaying(false)
  }

  async function handleRestart() {
    if (game.status === 'playing' && game.moves > 0) {
      const ok = await askUser('Bỏ ván hiện tại và xáo bàn mới?', 'Ván mới', 'Chơi tiếp')
      if (!ok) return
    }
    startNew(size, theme)
  }

  if (!playing) {
    return (
      <StartScreen path="xep-tranh-truot" start={() => startNew(size, theme)}>
        <Choices title="Kích thước bàn" options={SIZE_OPTIONS} value={size} onChange={setSize} />
        <Choices title="Chủ đề ô" options={THEME_OPTIONS} value={theme} onChange={setTheme} />
      </StartScreen>
    )
  }

  const total = game.size * game.size

  return (
    <main className="sl-wrap">
      <ModeButton onClick={handleBackToMenu}>
        ⚙ Đổi chế độ · {SIZE_LABELS[size]} · {theme === 'art' ? 'Tranh màu' : 'Số cổ điển'}
      </ModeButton>

      <div className="sl-bar">
        <div className="sl-stats">
          <div className="sl-stat">
            <span>Bước:</span>
            <strong>{game.moves}</strong>
          </div>
          <div className="sl-stat">
            <span>Thời gian:</span>
            <strong>{formatTime(seconds)}</strong>
          </div>
          {best && (
            <div className="sl-stat">
              <span>Kỷ lục:</span>
              <strong>{best.moves} bước · {formatTime(best.seconds)}</strong>
            </div>
          )}
        </div>
        <div className="sl-actions">
          <button type="button" className="sl-btn" onClick={handleRestart}>Ván mới</button>
          <SoundButton sound={sound} />
        </div>
      </div>

      {game.status === 'won' && (
        <div className="sl-win" role="status">
          <div>
            <h2>🎉 Hoàn thành bức tranh!</h2>
            <p>
              Xếp xong sau {game.moves} bước ({formatTime(seconds)})
              {isNewBest ? ' · Kỷ lục mới!' : ''}
            </p>
          </div>
          <button type="button" className="primary" onClick={() => startNew(size, theme)}>Chơi tiếp</button>
        </div>
      )}

      <div className="sl-board" style={{ '--sl-size': game.size }} role="grid" aria-label="Bàn xếp tranh trượt">
        {game.board.map((val, idx) => {
          if (val === 0) {
            return <div key="empty" className="sl-empty" aria-hidden="true" />
          }
          const movable = canMove(game.board, game.size, idx)
          const correct = val === idx + 1
          const cls = [
            'sl-tile',
            correct ? 'sl-correct' : '',
            theme === 'art' ? 'sl-art' : '',
          ].filter(Boolean).join(' ')
          return (
            <button
              key={val}
              type="button"
              className={cls}
              style={theme === 'art' ? { background: tileGradient(val, total) } : undefined}
              disabled={!movable || game.status !== 'playing'}
              onClick={() => applyNext(moveTile(game, idx))}
              aria-label={`Ô số ${val}${correct ? ', đúng vị trí' : ''}`}
            >
              {theme === 'art' ? (
                <>
                  <span className="sl-emoji" aria-hidden="true">{ART_ICONS[(val - 1) % ART_ICONS.length]}</span>
                  <span className="sl-num">{val}</span>
                </>
              ) : (
                val
              )}
            </button>
          )
        })}
      </div>

      <p className="sl-hint">Bấm vào ô kề ô trống hoặc dùng phím mũi tên để xếp các ô theo thứ tự từ 1 đến {total - 1}.</p>
    </main>
  )
}
