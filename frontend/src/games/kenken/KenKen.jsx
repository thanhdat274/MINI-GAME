import React, { useEffect, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  DIFFICULTIES,
  createGame,
  formatTime,
  getHint,
  resetBoard,
  setCell,
  validateBoard,
} from './rules.mjs'
import './kenken.css'

const SIZE_OPTIONS = [
  [4, '4×4', 'Dễ · 16 ô'],
  [5, '5×5', 'Thường · 25 ô'],
  [6, '6×6', 'Khó · 36 ô'],
]

function bestKey(player, size) {
  return JSON.stringify(['kenken:best', player?.type || 'guest', player?.name || '', size])
}

function loadBest(player, size) {
  try {
    const raw = read(bestKey(player, size))
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export default function KenKen({ player }) {
  const [size, setSize] = useState(() => {
    const saved = Number(read('kenken:size'))
    return [4, 5, 6].includes(saved) ? saved : 4
  })
  const [playing, setPlaying] = useState(false)
  const [game, setGame] = useState(() => createGame(size))
  const [selected, setSelected] = useState(0)
  const [showErrors, setShowErrors] = useState(false)
  const [usedHint, setUsedHint] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [best, setBest] = useState(() => loadBest(player, size))
  const [isNewBest, setIsNewBest] = useState(false)

  const sound = useSounds('kenken')

  useEffect(() => {
    setBest(loadBest(player, size))
  }, [player?.type, player?.name, size])

  useEffect(() => {
    if (!playing || game.status === 'won') return
    const id = setInterval(() => setSeconds(s => s + 1), 1000)
    return () => clearInterval(id)
  }, [playing, game.status])

  function startGame() {
    save('kenken:size', String(size))
    setGame(createGame(size))
    setSelected(0)
    setShowErrors(false)
    setUsedHint(false)
    setSeconds(0)
    setIsNewBest(false)
    setPlaying(true)
  }

  async function backToStart() {
    const hasProgress = game.board.some(v => v !== 0)
    if (game.status === 'playing' && hasProgress) {
      const ok = await askUser('Bỏ ván đang chơi để đổi độ khó?')
      if (!ok) return
    }
    setPlaying(false)
  }

  async function handleNewGame() {
    const hasProgress = game.board.some(v => v !== 0)
    if (game.status === 'playing' && hasProgress) {
      const ok = await askUser('Bỏ ván hiện tại và tạo đề mới?')
      if (!ok) return
    }
    setGame(createGame(size))
    setSelected(0)
    setShowErrors(false)
    setUsedHint(false)
    setSeconds(0)
    setIsNewBest(false)
  }

  function inputNumber(num) {
    if (game.status === 'won') return
    const next = setCell(game, selected, num)
    setGame(next)
    setShowErrors(false)
    if (next.status === 'won') {
      sound.play('win')
      if (!usedHint) {
        const prev = loadBest(player, size)
        if (!prev || seconds < prev.seconds) {
          const rec = { seconds }
          save(bestKey(player, size), JSON.stringify(rec))
          setBest(rec)
          setIsNewBest(true)
        }
      }
    } else {
      sound.play('flip')
    }
  }

  function handleCheck() {
    setShowErrors(true)
    const { errors } = validateBoard(game)
    sound.play(errors.size > 0 ? 'miss' : 'match')
  }

  function handleHint() {
    const h = getHint(game)
    if (!h) return
    setUsedHint(true)
    setSelected(h.idx)
    const next = setCell(game, h.idx, h.value)
    setGame(next)
    setShowErrors(false)
    sound.play(next.status === 'won' ? 'win' : 'match')
  }

  useEffect(() => {
    if (!playing) return
    function onKeyDown(e) {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return
      const n = game.size
      if (e.key >= '1' && e.key <= String(n)) {
        e.preventDefault()
        inputNumber(Number(e.key))
      } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        e.preventDefault()
        inputNumber(0)
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        setSelected(i => (i % n === n - 1 ? i : i + 1))
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        setSelected(i => (i % n === 0 ? i : i - 1))
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelected(i => (i + n < n * n ? i + n : i))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelected(i => (i - n >= 0 ? i - n : i))
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  if (!playing) {
    return (
      <StartScreen path="toan-hoc-kenken" start={startGame}>
        <Choices
          title="Chọn độ khó"
          options={SIZE_OPTIONS}
          value={size}
          onChange={setSize}
        />
      </StartScreen>
    )
  }

  const { errors } = showErrors ? validateBoard(game) : { errors: new Set() }
  const cageLabelAt = new Map()
  for (const cage of game.cages) {
    cageLabelAt.set(cage.cells[0], `${cage.target}${cage.op}`)
  }

  return (
    <div className="kk-wrap">
      <ModeButton onClick={backToStart}>
        ⚙ Đổi độ khó · {DIFFICULTIES[size].label} ({size}×{size})
      </ModeButton>

      <div className="kk-bar">
        <div className="kk-stats">
          <div className="kk-stat">
            <span>⏱</span>
            <strong>{formatTime(seconds)}</strong>
          </div>
          {best && (
            <div className="kk-stat">
              <span>🏆</span>
              <strong>{formatTime(best.seconds)}</strong>
            </div>
          )}
        </div>
        <div className="kk-actions">
          <button
            type="button"
            className="kk-btn"
            disabled={game.status === 'won'}
            onClick={handleCheck}
          >
            Kiểm tra
          </button>
          <button
            type="button"
            className="kk-btn"
            disabled={game.status === 'won'}
            onClick={handleHint}
          >
            Gợi ý
          </button>
          <button
            type="button"
            className="kk-btn"
            onClick={() => { setGame(g => resetBoard(g)); setShowErrors(false) }}
          >
            Làm lại
          </button>
          <button type="button" className="kk-btn" onClick={handleNewGame}>
            Ván mới
          </button>
          <SoundButton sound={sound}/>
        </div>
      </div>

      <div
        className="kk-board"
        style={{ '--kk-size': game.size }}
        role="grid"
        aria-label={`Bàn KenKen ${game.size}×${game.size}`}
      >
        {game.board.map((val, idx) => {
          const r = Math.floor(idx / game.size)
          const c = idx % game.size
          const cid = game.cellToCage[idx]
          const bt = r > 0 && game.cellToCage[idx - game.size] !== cid
          const bb = r < game.size - 1 && game.cellToCage[idx + game.size] !== cid
          const bl = c > 0 && game.cellToCage[idx - 1] !== cid
          const br = c < game.size - 1 && game.cellToCage[idx + 1] !== cid
          const clue = cageLabelAt.get(idx)
          return (
            <button
              key={idx}
              type="button"
              className="kk-cell"
              data-bt={bt || undefined}
              data-br={br || undefined}
              data-bb={bb || undefined}
              data-bl={bl || undefined}
              data-selected={selected === idx || undefined}
              data-error={errors.has(idx) || undefined}
              aria-label={`Hàng ${r + 1} cột ${c + 1}${clue ? `, cụm ${clue}` : ''}, giá trị ${val || 'trống'}`}
              onClick={() => setSelected(idx)}
            >
              {clue && <span className="kk-clue">{clue}</span>}
              <span>{val || ''}</span>
            </button>
          )
        })}
      </div>

      <div className="kk-pad" role="group" aria-label="Bàn phím số">
        {Array.from({ length: game.size }, (_, i) => i + 1).map(n => (
          <button
            key={n}
            type="button"
            className="kk-num"
            disabled={game.status === 'won'}
            onClick={() => inputNumber(n)}
          >
            {n}
          </button>
        ))}
        <button
          type="button"
          className="kk-num"
          data-clear
          disabled={game.status === 'won'}
          onClick={() => inputNumber(0)}
        >
          Xóa
        </button>
      </div>

      {game.status === 'won' && (
        <div className="kk-banner" role="status">
          <span>
            🎉 Hoàn thành trong {formatTime(seconds)}!{isNewBest ? ' · Kỷ lục mới!' : ''}
          </span>
          <button type="button" className="primary" onClick={startGame}>
            Ván mới
          </button>
        </div>
      )}

      <p className="kk-tip">
        Điền số từ 1 đến {game.size} không trùng hàng/cột và thỏa mãn phép tính (+, −, ×, ÷) trong mỗi cụm viền đậm.
      </p>
    </div>
  )
}
