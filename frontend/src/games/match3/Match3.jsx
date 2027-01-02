import React, { useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  DIFFICULTIES,
  MODES,
  areAdjacent,
  createGame,
  findHint,
  makeMove,
  tickTimer,
} from './rules.mjs'
import './match3.css'

const GEM_STYLES = [
  { color: '#ef4444', shape: 'diamond', name: 'Hồng ngọc' },
  { color: '#3b82f6', shape: 'hex', name: 'Lam ngọc' },
  { color: '#10b981', shape: 'tri', name: 'Lục bảo' },
  { color: '#f59e0b', shape: 'circle', name: 'Hoàng ngọc' },
  { color: '#a855f7', shape: 'square', name: 'Thạch anh' },
  { color: '#06b6d4', shape: 'star', name: 'Kim cương' },
]

function GemIcon({ color, special }) {
  if (special === 'rainbow') {
    return (
      <svg className="m3-gem" viewBox="0 0 36 36" aria-hidden="true">
        <defs>
          <linearGradient id="m3-rb" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="33%" stopColor="#f59e0b" />
            <stop offset="66%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#3b82f6" />
          </linearGradient>
        </defs>
        <circle cx="18" cy="18" r="14" fill="url(#m3-rb)" stroke="#fff" strokeWidth="2.5" />
        <polygon points="18,7 21,15 29,18 21,21 18,29 15,21 7,18 15,15" fill="#fff" opacity="0.85" />
      </svg>
    )
  }

  const g = GEM_STYLES[color % GEM_STYLES.length]
  return (
    <svg className="m3-gem" viewBox="0 0 36 36" aria-hidden="true">
      {g.shape === 'diamond' && <polygon points="18,3 33,18 18,33 3,18" fill={g.color} stroke="#fff" strokeWidth="2" />}
      {g.shape === 'hex' && <polygon points="18,3 31,10 31,26 18,33 5,26 5,10" fill={g.color} stroke="#fff" strokeWidth="2" />}
      {g.shape === 'tri' && <polygon points="18,4 33,31 3,31" fill={g.color} stroke="#fff" strokeWidth="2" strokeLinejoin="round" />}
      {g.shape === 'circle' && <circle cx="18" cy="18" r="14" fill={g.color} stroke="#fff" strokeWidth="2" />}
      {g.shape === 'square' && <rect x="5" y="5" width="26" height="26" rx="6" fill={g.color} stroke="#fff" strokeWidth="2" />}
      {g.shape === 'star' && <polygon points="18,3 22,13 33,14 25,21 27,32 18,26 9,32 11,21 3,14 14,13" fill={g.color} stroke="#fff" strokeWidth="2" strokeLinejoin="round" />}
      <polygon points="12,11 19,8 21,14 14,17" fill="#ffffff66" />
    </svg>
  )
}

export default function Match3({ player }) {
  const [mode, setMode] = useState('classic')
  const [difficulty, setDifficulty] = useState('normal')
  const [playing, setPlaying] = useState(false)
  const [game, setGame] = useState(() => createGame('classic', 'normal'))
  const [selected, setSelected] = useState(null)
  const [hint, setHint] = useState(null)
  const [message, setMessage] = useState('')
  const dragStart = useRef(null)
  const sound = useSounds('match3')

  const bestKey = JSON.stringify(['match3-v1', player?.type || 'guest', player?.name || '', mode, difficulty])
  const best = Number(read(bestKey)) || 0

  useEffect(() => {
    if (!playing || game.status !== 'playing' || game.mode !== 'classic') return
    let last = performance.now()
    const timer = setInterval(() => {
      const now = performance.now()
      const dt = now - last
      last = now
      if (!document.querySelector('.cv-ask')) {
        setGame(g => tickTimer(g, dt))
      }
    }, 200)
    return () => clearInterval(timer)
  }, [playing, game.status, game.mode])

  useEffect(() => {
    if (!playing || !game.turn) return
    if (game.event === 'match') {
      sound.play('match')
      setMessage(game.combo > 1 ? `Combo ×${game.combo}!` : '')
    } else if (game.event === 'supercombo') {
      sound.play('win')
      setMessage('💥 Siêu combo Cầu vồng + Đá nổ!')
    } else if (game.event === 'levelup') {
      sound.play('win')
      setMessage(
        game.mode === 'mission'
          ? `❄️ Phá sạch băng! Qua màn ${game.level}`
          : `Lên cấp ${game.level}! +10 lượt đi`
      )
    } else if (game.event === 'shuffle') {
      sound.play('flip')
      setMessage('Hết nước đi — đã xáo lại bàn!')
    } else if (game.event === 'invalid') {
      sound.play('miss')
    } else if (game.event === 'lost') {
      sound.play('miss')
    }
    if (game.score > best) {
      save(bestKey, String(game.score))
    }
  }, [game.turn])

  function startNew(m = mode, d = difficulty) {
    setGame(createGame(m, d))
    setSelected(null)
    setHint(null)
    setMessage('')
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

  function trySwap(r1, c1, r2, c2) {
    setHint(null)
    setSelected(null)
    setGame(g => makeMove(g, r1, c1, r2, c2))
  }

  function onCellClick(r, c) {
    if (game.status !== 'playing') return
    if (!selected) {
      sound.play('flip')
      setSelected([r, c])
      return
    }
    const [sr, sc] = selected
    if (sr === r && sc === c) {
      setSelected(null)
      return
    }
    if (areAdjacent(sr, sc, r, c)) {
      trySwap(sr, sc, r, c)
    } else {
      sound.play('flip')
      setSelected([r, c])
    }
  }

  function onPointerDown(e, r, c) {
    if (game.status !== 'playing') return
    dragStart.current = { r, c, x: e.clientX, y: e.clientY }
  }

  function onPointerUp(e) {
    if (!dragStart.current || game.status !== 'playing') return
    const { r, c, x, y } = dragStart.current
    dragStart.current = null
    const dx = e.clientX - x
    const dy = e.clientY - y
    if (Math.hypot(dx, dy) < 22) return
    if (Math.abs(dx) > Math.abs(dy)) {
      trySwap(r, c, r, c + (dx > 0 ? 1 : -1))
    } else {
      trySwap(r, c, r + (dy > 0 ? 1 : -1), c)
    }
  }

  function showHint() {
    const h = findHint(game.board)
    if (h) {
      setHint(h)
      sound.play('flip')
    }
  }

  if (!playing) {
    return (
      <StartScreen path="xep-kim-cuong" start={() => startNew(mode, difficulty)}>
        <Choices
          title="Chế độ"
          value={mode}
          onChange={setMode}
          options={Object.values(MODES).map(m => [m.id, m.name, m.note])}
        />
        <Choices
          title="Độ khó"
          value={difficulty}
          onChange={setDifficulty}
          options={Object.values(DIFFICULTIES).map(d => [d.id, d.name, d.note])}
        />
        <p className="entry-note">
          🏆 {best ? `Kỷ lục: ${best} điểm` : 'Chưa có kỷ lục ở chế độ này'}
        </p>
      </StartScreen>
    )
  }

  const secondsLeft = game.timeLeft !== null ? Math.ceil(game.timeLeft / 1000) : null
  const isHintCell = (r, c) =>
    hint && ((hint[0] === r && hint[1] === c) || (hint[2] === r && hint[3] === c))

  return (
    <div className="m3-wrap">
      <ModeButton onClick={handleLeave}>
        ⚙ Đổi chế độ · {MODES[mode].name} · {DIFFICULTIES[difficulty].name}
      </ModeButton>

      <div className="m3-hud">
        <div className="m3-stat">
          <small>Điểm</small>
          <strong>{game.score}</strong>
        </div>
        <div className="m3-stat">
          <small>{mode === 'classic' ? 'Thời gian' : 'Lượt đi'}</small>
          <strong className={(secondsLeft !== null && secondsLeft <= 10) || (game.movesLeft !== null && game.movesLeft <= 5) ? 'm3-low' : ''}>
            {mode === 'classic' ? `${secondsLeft}s` : game.movesLeft}
          </strong>
        </div>
        <div className="m3-stat">
          <small>Kỷ lục</small>
          <strong>{Math.max(best, game.score)}</strong>
        </div>
        <div className="m3-actions">
          <button type="button" className="m3-btn" onClick={showHint} disabled={game.status !== 'playing'}>
            Gợi ý
          </button>
          <button type="button" className="m3-btn" onClick={handleRestart}>
            Chơi lại
          </button>
          <SoundButton sound={sound} />
        </div>
      </div>

      {mode === 'endless' && (
        <div className="m3-progress">
          <span>Cấp {game.level}</span>
          <div className="m3-bar">
            <div
              className="m3-bar-fill"
              style={{ width: `${Math.min(100, Math.round((game.score / game.target) * 100))}%` }}
            />
          </div>
          <span>{game.target} đ</span>
        </div>
      )}

      {mode === 'mission' && (
        <div className="m3-progress">
          <span>Màn {game.level}</span>
          <div className="m3-bar">
            <div
              className="m3-bar-fill m3-bar-ice"
              style={{ width: `${Math.min(100, Math.round((game.iceLeft / Math.min(36, 10 + (game.level - 1) * 4)) * 100))}%` }}
            />
          </div>
          <span>❄️ Còn {game.iceLeft} băng</span>
        </div>
      )}

      <div className="m3-msg" aria-live="polite">{message}</div>

      <div className="m3-board" role="grid" aria-label="Bàn xếp kim cương" onPointerUp={onPointerUp}>
        {game.board.map((row, r) =>
          row.map((cell, c) => {
            const isSel = selected && selected[0] === r && selected[1] === c
            const hasIce = game.ice && game.ice[r][c] > 0
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                className={`m3-cell${isSel ? ' m3-selected' : ''}${isHintCell(r, c) ? ' m3-hint' : ''}${hasIce ? ' m3-ice' : ''}`}
                aria-label={`Ô hàng ${r + 1} cột ${c + 1}${hasIce ? ' có băng' : ''}`}
                aria-pressed={isSel}
                onClick={() => onCellClick(r, c)}
                onPointerDown={e => onPointerDown(e, r, c)}
              >
                {cell && <GemIcon color={cell.color} special={cell.special} />}
                {cell?.special === 'row' && <span className="m3-badge" aria-hidden="true">↔</span>}
                {cell?.special === 'col' && <span className="m3-badge" aria-hidden="true">↕</span>}
              </button>
            )
          })
        )}
      </div>

      {game.status === 'lost' && (
        <div className="m3-over" role="status">
          <h2>{mode === 'classic' ? 'Hết giờ!' : 'Hết lượt đi!'}</h2>
          <p>
            Điểm của bạn: <strong>{game.score}</strong> · Combo cao nhất: <strong>×{game.maxCombo}</strong>
          </p>
          <button type="button" className="primary" onClick={() => startNew()}>
            ▶ Chơi lại
          </button>
        </div>
      )}
    </div>
  )
}
