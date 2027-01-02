import React, { useEffect, useMemo, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import { finishGame } from '../../results'
import useSounds from '../memory/useSounds'
import {
  FACE_MAP,
  LAYOUTS,
  findValidPairs,
  freshGame,
  isFree,
  selectTile,
  shuffleRemaining,
  takeHint,
  undoMove,
} from './rules.mjs'
import './mahjong.css'

const TILE_ASPECT = 1.24 // height / width ratio for authentic upright Mahjong tiles

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec))
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')
}

const MESSAGES = {
  select: 'Chọn thêm một quân giống hệt đang mở để ăn cặp.',
  deselect: 'Đã bỏ chọn quân.',
  match: 'Ăn cặp thành công!',
  miss: 'Hai quân khác nhau — đã chuyển sang quân vừa chọn.',
  locked: 'Quân này đang bị chặn (có quân đè trên hoặc kẹt cả hai bên).',
  undo: 'Đã hoàn tác nước vừa đi.',
  hint: 'Hai quân phát sáng xanh có thể ăn cặp với nhau.',
  shuffle: 'Đã đảo lại các quân còn lại trên bàn.',
  stuck: 'Hết nước ăn cặp! Hãy bấm Đảo bàn hoặc Hoàn tác.',
  won: 'Tuyệt vời! Bạn đã dọn sạch toàn bộ bàn mạt chược!',
}

export default function Mahjong({ player }) {
  const [playing, setPlaying] = useState(false)
  const [layoutId, setLayoutId] = useState(LAYOUTS[0].id)
  const [game, setGame] = useState(() => freshGame(LAYOUTS[0].id))
  const [elapsed, setElapsed] = useState(0)
  const [isNewBest, setIsNewBest] = useState(false)

  const sound = useSounds('mahjong')

  const bestKey = id => JSON.stringify(['mahjong-best-v1', player.type, player.name, id])
  const winsKey = id => JSON.stringify(['mahjong-wins-v1', player.type, player.name, id])

  const readBest = id => {
    const v = Number(read(bestKey(id)))
    return Number.isFinite(v) && v > 0 ? v : 0
  }
  const readWins = id => Number(read(winsKey(id))) || 0

  const [bestTime, setBestTime] = useState(() => readBest(LAYOUTS[0].id))
  const [wins, setWins] = useState(() => readWins(LAYOUTS[0].id))

  // Sync saved stats when player or layout changes
  useEffect(() => {
    setBestTime(readBest(layoutId))
    setWins(readWins(layoutId))
  }, [layoutId, player.type, player.name])

  // Mỗi lần gợi ý hoặc đảo bàn cộng thêm 15 giây.
  const penalty = 15 * (game.hintsUsed + game.shuffles)

  // Elapsed timer while actively playing
  useEffect(() => {
    if (!playing || game.status !== 'playing') return
    const timer = setInterval(() => {
      if (!document.hidden && !document.querySelector('dialog[open]')) {
        setElapsed(s => s + 1)
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [playing, game.status])

  // Sound effects & win persistence
  const wonReported = useRef(false)
  useEffect(() => {
    if (!game.turn) return
    const soundName = {
      select: 'flip',
      deselect: 'flip',
      match: 'match',
      undo: 'flip',
      hint: 'flip',
      shuffle: 'match',
      miss: 'miss',
      locked: 'miss',
      stuck: 'miss',
      won: 'win',
    }[game.event]
    if (soundName) sound.play(soundName)
  }, [game.turn])

  useEffect(() => {
    if (game.status !== 'won') {
      wonReported.current = false
      return
    }
    if (wonReported.current) return
    wonReported.current = true
    finishGame('mahjong', 1)

    const nextWins = readWins(game.layoutId) + 1
    save(winsKey(game.layoutId), String(nextWins))
    setWins(nextWins)

    const prevBest = readBest(game.layoutId)
    const finalSec = Math.max(1, elapsed + penalty)
    if (!prevBest || finalSec < prevBest) {
      save(bestKey(game.layoutId), String(finalSec))
      setBestTime(finalSec)
      setIsNewBest(true)
    } else {
      setIsNewBest(false)
    }
  }, [game.status])

  function startNew(nextLayoutId = layoutId) {
    setLayoutId(nextLayoutId)
    setGame(freshGame(nextLayoutId))
    setElapsed(0)
    setIsNewBest(false)
  }

  async function restart(nextLayoutId = layoutId, question = 'Bỏ ván đang chơi và chia bàn mới?') {
    if ((game.status === 'playing' || game.status === 'stuck') && game.moves > 0) {
      if (!(await askUser(question))) return false
    }
    startNew(nextLayoutId)
    return true
  }

  async function leave() {
    if (!(await restart(layoutId, 'Bỏ ván đang chơi để đổi kiểu xếp bàn?'))) return
    setPlaying(false)
    window.scrollTo(0, 0)
  }

  // Keyboard shortcuts
  const keyRef = useRef()
  keyRef.current = { game, restart, layoutId }
  useEffect(() => {
    if (!playing) return
    const onKey = e => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.target.closest('input,textarea,select,dialog') || document.querySelector('dialog[open]')) return
      const { game: g, restart: doRestart, layoutId: lid } = keyRef.current
      if (e.code === 'KeyH' && g.status !== 'won') {
        e.preventDefault()
        setGame(cur => takeHint(cur))
      } else if (e.code === 'KeyZ' && g.history.length > 0 && g.status !== 'won') {
        e.preventDefault()
        setGame(cur => undoMove(cur))
      } else if (e.code === 'KeyS' && g.status !== 'won') {
        e.preventDefault()
        setGame(cur => shuffleRemaining(cur))
      } else if (e.code === 'KeyR') {
        e.preventDefault()
        doRestart(lid)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [playing])

  const activeTiles = useMemo(() => game.tiles.filter(t => !t.removed), [game.tiles])
  const freeSet = useMemo(() => {
    const set = new Set()
    for (const t of activeTiles) {
      if (isFree(game.tiles, t)) set.add(t.id)
    }
    return set
  }, [game.tiles, activeTiles])
  const validPairsCount = useMemo(() => findValidPairs(game.tiles).length, [game.tiles])
  const remainingPairs = activeTiles.length / 2

  const currentLayout = LAYOUTS.find(l => l.id === layoutId) || LAYOUTS[0]
  const currentIdx = LAYOUTS.findIndex(l => l.id === layoutId)
  const nextLayout = currentIdx >= 0 && currentIdx < LAYOUTS.length - 1 ? LAYOUTS[currentIdx + 1] : null

  if (!playing) {
    return (
      <StartScreen
        path="mat-chuoc-xep-tang"
        start={() => {
          startNew(layoutId)
          setPlaying(true)
        }}
      >
        <Choices
          title="Kiểu xếp bàn"
          value={layoutId}
          onChange={id => setLayoutId(id)}
          options={LAYOUTS.map(l => [l.id, l.name, l.note])}
        />
        <p className="entry-note">
          🏆 {bestTime ? `Kỷ lục ${currentLayout.name}: ${formatTime(bestTime)}` : `Chưa có kỷ lục ${currentLayout.name}`}
          {wins > 0 ? ` · Đã thắng ${wins} ván` : ''}
        </p>
      </StartScreen>
    )
  }

  const boardRatio = game.layout.width / (game.layout.height * TILE_ASPECT)
  const hintSet = new Set(game.hintPair || [])
  const statusText =
    game.status === 'ready'
      ? 'Chọn hai quân giống nhau đang mở (không bị đè, hở ít nhất một bên trái/phải).'
      : MESSAGES[game.event] || `Còn ${remainingPairs} cặp (${validPairsCount} nước mở).`

  return (
    <main className="mj-game">
      <section>
        <h1>Mạt chược xếp tầng</h1>
        <p className="mj-desc">Ghép từng cặp quân giống nhau đang mở ở hai bên và không bị đè phía trên.</p>

        <div className="mj-row">
          <ModeButton onClick={leave}>⚙ Đổi kiểu bàn · {game.layout.name}</ModeButton>
        </div>

        <div className="mj-stats">
          <div>
            Còn lại
            <b>{remainingPairs} cặp</b>
          </div>
          <div className={validPairsCount === 0 && game.status !== 'won' ? 'mj-low' : ''}>
            Nước mở
            <b>{validPairsCount}</b>
          </div>
          <div>
            Thời gian
            <b>{formatTime(elapsed)}</b>
          </div>
        </div>

        <div className="mj-row">
          <button
            type="button"
            disabled={game.status === 'won' || validPairsCount === 0}
            onClick={() => setGame(cur => takeHint(cur))}
            title="Gợi ý một cặp mở (H)"
          >
            💡 Gợi ý
          </button>
          <button
            type="button"
            disabled={game.status === 'won' || game.history.length === 0}
            onClick={() => setGame(cur => undoMove(cur))}
            title="Hoàn tác nước vừa đi (Z)"
          >
            ↩ Hoàn tác
          </button>
        </div>

        <div className="mj-row">
          <button
            type="button"
            className={game.status === 'stuck' ? 'mj-shuffle-urgent' : ''}
            disabled={game.status === 'won'}
            onClick={() => setGame(cur => shuffleRemaining(cur))}
            title="Đảo các quân còn lại (S)"
          >
            🔀 Đảo bàn
          </button>
          <button type="button" onClick={() => restart(layoutId)} title="Chia ván mới (R)">
            Ván mới
          </button>
          <SoundButton sound={sound} />
        </div>

        <p className="mj-note" role="status" aria-live="polite">
          {statusText}
        </p>
      </section>

      <div
        className="mj-board"
        style={{
          '--cols': game.layout.width,
          '--rows': game.layout.height,
          '--board-ratio': boardRatio,
        }}
      >
        <div className="mj-stage" role="group" aria-label={`Bàn mạt chược ${game.layout.name}`}>
          {activeTiles.map(tile => {
            const face = FACE_MAP[tile.faceId]
            const free = freeSet.has(tile.id)
            const selected = game.selectedId === tile.id
            const hinted = hintSet.has(tile.id)

            return (
              <button
                key={tile.id}
                type="button"
                data-z={tile.z}
                aria-pressed={selected}
                aria-label={`${face.label}, tầng ${tile.z + 1}${free ? ', đang mở' : ', bị chặn'}`}
                className={
                  'mj-tile' +
                  (free ? '' : ' mj-locked') +
                  (selected ? ' mj-selected' : '') +
                  (hinted ? ' mj-hint' : '')
                }
                style={{
                  '--x': tile.x,
                  '--y': tile.y,
                  '--z': tile.z,
                  '--tile-color': face.color,
                }}
                onClick={() => setGame(cur => selectTile(cur, tile.id))}
              >
                <span className="mj-face">
                  <span className="mj-sym" aria-hidden="true">
                    {face.symbol}
                  </span>
                  <span className="mj-sub" aria-hidden="true">
                    {face.sub}
                  </span>
                </span>
              </button>
            )
          })}
        </div>

        {game.status === 'stuck' && (
          <div className="mj-overlay" role="alert">
            <h2>Hết nước mở!</h2>
            <p>Không còn cặp quân nào cùng mở. Bạn có thể đảo lại các quân còn lại hoặc hoàn tác.</p>
            <div className="mj-overlay-actions">
              <button
                type="button"
                className="mj-primary"
                onClick={() => setGame(cur => shuffleRemaining(cur))}
              >
                🔀 Đảo bàn ngay
              </button>
              {game.history.length > 0 && (
                <button type="button" onClick={() => setGame(cur => undoMove(cur))}>
                  ↩ Hoàn tác
                </button>
              )}
            </div>
          </div>
        )}

        {game.status === 'won' && (
          <div className="mj-overlay" role="alert">
            <h2>★ Sạch bàn!</h2>
            <p>
              Thời gian: <strong>{formatTime(elapsed + penalty)}</strong>{penalty > 0 && ` (đã cộng ${penalty} giây vì gợi ý và đảo bàn)`}
              {isNewBest ? ' · 🏆 Kỷ lục mới!' : bestTime ? ` · Kỷ lục: ${formatTime(bestTime)}` : ''}
            </p>
            <p>
              {game.layout.name} · Đã thắng {wins} ván
            </p>
            <div className="mj-overlay-actions">
              <button type="button" className="mj-primary" onClick={() => startNew(layoutId)}>
                Chơi lại
              </button>
              {nextLayout && (
                <button type="button" onClick={() => startNew(nextLayout.id)}>
                  Thử {nextLayout.name} →
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
