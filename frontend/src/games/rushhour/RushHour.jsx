import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { askUser } from '../../ask'
import ModeButton from '../../ModeButton'
import { finishGame } from '../../results'
import SoundButton from '../../SoundButton'
import StartScreen, { Choices } from '../../StartScreen'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import { PUZZLES, TIERS, getPuzzle, puzzlesByTier } from './puzzles.mjs'
import {
  BOARD_SIZE,
  canSlide,
  freshPuzzle,
  getHint,
  getSlideRange,
  slideVehicle,
  starRating,
  undoMove,
} from './rules.mjs'
import './rushhour.css'

function loadProgress(key) {
  try {
    const raw = JSON.parse(read(key))
    return raw && typeof raw === 'object' ? raw : {}
  } catch {
    return {}
  }
}

function directionLabel(dir, delta) {
  if (dir === 'h') return delta > 0 ? `sang phải ${delta} ô` : `sang trái ${-delta} ô`
  return delta > 0 ? `xuống ${delta} ô` : `lên ${-delta} ô`
}

function directionArrow(dir, delta) {
  if (dir === 'h') return delta > 0 ? '→' : '←'
  return delta > 0 ? '↓' : '↑'
}

export default function RushHour({ player }) {
  const storageKey = useMemo(
    () => JSON.stringify(['rushhour-v1', player?.type || 'guest', player?.name || '']),
    [player?.type, player?.name],
  )
  const [solvedMap, setSolvedMap] = useState(() => loadProgress(storageKey))
  const [tier, setTier] = useState(() => getPuzzle(Number(read('rushhour:last')) || 1).tier)
  const [puzzleId, setPuzzleId] = useState(() => getPuzzle(Number(read('rushhour:last')) || 1).id)
  const [playing, setPlaying] = useState(false)
  const [game, setGame] = useState(() => freshPuzzle(getPuzzle(1)))
  const [selectedId, setSelectedId] = useState(null)
  const [hint, setHint] = useState(null)
  const [drag, setDrag] = useState(null)
  const [newBest, setNewBest] = useState(false)
  const [hints, setHints] = useState(0) // mỗi gợi ý tính thêm một nước khi chấm sao

  const boardRef = useRef(null)
  const wonReportedRef = useRef(false)
  const sound = useSounds('rushhour')

  useEffect(() => {
    setSolvedMap(loadProgress(storageKey))
  }, [storageKey])

  const puzzle = useMemo(() => getPuzzle(puzzleId), [puzzleId])
  const tierInfo = useMemo(() => TIERS.find(t => t.id === puzzle.tier) || TIERS[0], [puzzle.tier])
  const tierPuzzles = useMemo(() => puzzlesByTier(tier), [tier])

  const startLevel = useCallback(id => {
    const next = getPuzzle(id)
    setPuzzleId(next.id)
    save('rushhour:last', String(next.id))
    setHints(0)
    setTier(next.tier)
    setGame(freshPuzzle(next))
    setSelectedId(null)
    setHint(null)
    setDrag(null)
    setNewBest(false)
    wonReportedRef.current = false
  }, [])

  // Handle win side effects (sound, storage, finishGame)
  useEffect(() => {
    if (game.status !== 'won') {
      wonReportedRef.current = false
      return
    }
    if (wonReportedRef.current) return
    wonReportedRef.current = true
    sound.play('win')
    finishGame('rushhour', 1)

    const counted = game.moves + hints
    const saved = loadProgress(storageKey)
    if (!saved[puzzle.id] || counted < saved[puzzle.id]) {
      const updated = { ...saved, [puzzle.id]: counted }
      save(storageKey, JSON.stringify(updated))
      setSolvedMap(updated)
      setNewBest(true)
    }
  }, [game.status, game.moves, hints, puzzle.id, sound, storageKey])

  const applySlide = useCallback(
    (id, delta) => {
      if (game.status === 'won') return
      if (!canSlide(game.vehicles, id, delta)) {
        sound.play('miss')
        return
      }
      sound.play('flip')
      setHint(null)
      setGame(slideVehicle(game, id, delta))
    },
    [sound, game],
  )

  const handleUndo = useCallback(() => {
    if (game.history.length === 0 || game.status === 'won') return
    sound.play('flip')
    setHint(null)
    setGame(undoMove(game))
  }, [sound, game])

  const handleHint = useCallback(() => {
    if (game.status === 'won' || hint) return
    const step = getHint(game.vehicles)
    if (!step) {
      sound.play('miss')
      return
    }
    const car = game.vehicles.find(v => v.id === step.id)
    setHints(n => n + 1)
    setHint({ ...step, dir: car.dir, target: Boolean(car.target) })
    setSelectedId(step.id)
    sound.play('match')
  }, [game.status, game.vehicles, hint, sound])

  const handleRestart = useCallback(async () => {
    if (game.moves > 0 && game.status !== 'won') {
      const ok = await askUser('Chơi lại màn này từ đầu?')
      if (!ok) return
    }
    startLevel(puzzle.id)
  }, [game.moves, game.status, puzzle.id, startLevel])

  const handleSwitchLevel = useCallback(
    async nextId => {
      if (game.moves > 0 && game.status !== 'won') {
        const ok = await askUser('Bỏ màn đang chơi để chuyển màn khác?')
        if (!ok) return
      }
      startLevel(nextId)
    },
    [game.moves, game.status, startLevel],
  )

  const handleLeave = useCallback(async () => {
    if (game.moves > 0 && game.status !== 'won') {
      const ok = await askUser('Rời màn đang chơi để chọn màn khác?')
      if (!ok) return
    }
    setPlaying(false)
    window.scrollTo(0, 0)
  }, [game.moves, game.status])

  // Keyboard controls
  useEffect(() => {
    if (!playing) return
    const onKeyDown = e => {
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.target.closest('input,textarea,select,dialog') ||
        document.querySelector('dialog[open]')
      ) {
        return
      }
      if (e.code === 'KeyZ') {
        e.preventDefault()
        handleUndo()
        return
      }
      if (e.code === 'KeyH') {
        e.preventDefault()
        handleHint()
        return
      }
      if (e.code === 'KeyR') {
        e.preventDefault()
        handleRestart()
        return
      }
      if (!selectedId || game.status === 'won') return
      const car = game.vehicles.find(v => v.id === selectedId)
      if (!car) return
      if (car.dir === 'h' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        e.preventDefault()
        applySlide(car.id, e.key === 'ArrowRight' ? 1 : -1)
      } else if (car.dir === 'v' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        e.preventDefault()
        applySlide(car.id, e.key === 'ArrowDown' ? 1 : -1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [playing, selectedId, game.status, game.vehicles, applySlide, handleUndo, handleHint, handleRestart])

  // Pointer drag handlers
  function onCarPointerDown(e, car) {
    if (game.status === 'won') return
    if (e.button !== 0 && e.pointerType === 'mouse') return
    e.preventDefault()
    const boardEl = boardRef.current
    if (!boardEl) return
    const cellSize = boardEl.clientWidth / BOARD_SIZE
    const { minDelta, maxDelta } = getSlideRange(game.vehicles, car.id)
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setSelectedId(car.id)
    setDrag({
      id: car.id,
      dir: car.dir,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      minPx: minDelta * cellSize,
      maxPx: maxDelta * cellSize,
      offsetPx: 0,
      cellSize,
    })
  }

  function onCarPointerMove(e, car) {
    if (!drag || drag.id !== car.id || drag.pointerId !== e.pointerId) return
    const raw = drag.dir === 'h' ? e.clientX - drag.startX : e.clientY - drag.startY
    const clamped = Math.max(drag.minPx, Math.min(drag.maxPx, raw))
    setDrag(prev => (prev ? { ...prev, offsetPx: clamped } : null))
  }

  function onCarPointerUp(e, car) {
    if (!drag || drag.id !== car.id || drag.pointerId !== e.pointerId) return
    const { offsetPx, cellSize } = drag
    setDrag(null)
    const deltaCells = Math.round(offsetPx / cellSize)
    if (deltaCells !== 0) {
      applySlide(car.id, deltaCells)
    }
  }

  const totalSolved = Object.keys(solvedMap).length

  if (!playing) {
    return (
      <StartScreen
        path="giai-cuu-ket-xe"
        start={() => {
          startLevel(puzzleId)
          setPlaying(true)
        }}
      >
        <Choices
          title="Độ khó"
          value={tier}
          onChange={nextTier => {
            setTier(nextTier)
            const list = puzzlesByTier(nextTier)
            const firstUnsolved = list.find(p => !solvedMap[p.id]) || list[0]
            setPuzzleId(firstUnsolved.id)
          }}
          options={TIERS.map(t => {
            const list = puzzlesByTier(t.id)
            const done = list.filter(p => solvedMap[p.id]).length
            return [t.id, t.name, `${done}/${list.length} màn`]
          })}
        />

        <div className="rh-level-section">
          <h2>Chọn màn ({TIERS.find(t => t.id === tier)?.name})</h2>
          <div className="rh-levels" role="group" aria-label="Chọn màn chơi">
            {tierPuzzles.map(p => {
              const best = solvedMap[p.id]
              const stars = best ? starRating(best, p.optimal) : 0
              return (
                <button
                  key={p.id}
                  type="button"
                  className="rh-level-btn"
                  aria-pressed={p.id === puzzleId}
                  aria-label={`${p.name}${best ? `, đã qua trong ${best} nước` : ''}`}
                  onClick={() => setPuzzleId(p.id)}
                >
                  <span>{p.id}</span>
                  {best ? <small>{'★'.repeat(stars)}</small> : <small style={{ opacity: 0.4 }}>·</small>}
                </button>
              )
            })}
          </div>
        </div>

        <p className="entry-note">
          Đã giải {totalSolved}/{PUZZLES.length} màn · {puzzle.name} (tối ưu {puzzle.optimal} nước
          {solvedMap[puzzle.id] ? `, kỷ lục ${solvedMap[puzzle.id]} nước` : ''})
        </p>
      </StartScreen>
    )
  }

  const bestMoves = solvedMap[puzzle.id]
  const selectedCar = selectedId ? game.vehicles.find(v => v.id === selectedId) : null
  const selectedRange = selectedCar ? getSlideRange(game.vehicles, selectedCar.id) : { minDelta: 0, maxDelta: 0 }
  const starsEarned = game.status === 'won' ? starRating(game.moves + hints, puzzle.optimal) : 0
  const hasPrev = puzzle.id > 1
  const hasNext = puzzle.id < PUZZLES.length

  return (
    <main className="rh-game">
      <ModeButton onClick={handleLeave}>
        ⚙ Đổi màn · {tierInfo.name} · {puzzle.name}
      </ModeButton>

      <header className="rh-header">
        <div className="rh-title-wrap">
          <h1 className="rh-title">{puzzle.name}</h1>
          <span className="rh-tier-badge">{tierInfo.name}</span>
        </div>
        <div className="rh-nav-group">
          <button
            type="button"
            className="rh-icon-btn"
            disabled={!hasPrev}
            aria-label="Màn trước"
            onClick={() => handleSwitchLevel(puzzle.id - 1)}
          >
            ◀
          </button>
          <button
            type="button"
            className="rh-icon-btn"
            disabled={!hasNext}
            aria-label="Màn tiếp theo"
            onClick={() => handleSwitchLevel(puzzle.id + 1)}
          >
            ▶
          </button>
          <SoundButton sound={sound} />
        </div>
      </header>

      <section className="rh-stats" aria-label="Thông số màn chơi">
        <div className="rh-stat">
          <span>Số nước</span>
          <b>{game.moves}</b>
        </div>
        <div className="rh-stat">
          <span>Tối ưu</span>
          <b>{puzzle.optimal}</b>
        </div>
        <div className="rh-stat">
          <span>Kỷ lục</span>
          <b>{bestMoves || '–'}</b>
        </div>
      </section>

      <section className="rh-stage" aria-label="Bãi đỗ xe 6×6">
        <div className="rh-lot-frame">
          <div className="rh-exit-gate" aria-hidden="true">
            <span className="rh-exit-label">RA</span>
            <span className="rh-exit-arrow">➔</span>
          </div>

          <div
            ref={boardRef}
            className="rh-board"
            onClick={e => {
              if (e.target === boardRef.current) setSelectedId(null)
            }}
          >
            <div className="rh-exit-lane" aria-hidden="true" />

            {game.vehicles.map(car => {
              const isDragging = drag?.id === car.id
              const isSelected = selectedId === car.id
              const isHinted = hint?.id === car.id
              const isExited = Boolean(car.target && game.status === 'won')
              const dx = isDragging && car.dir === 'h' ? drag.offsetPx : 0
              const dy = isDragging && car.dir === 'v' ? drag.offsetPx : 0

              const classes = [
                'rh-car',
                car.dir === 'h' ? 'rh-car-h' : 'rh-car-v',
                car.len === 3 ? 'rh-truck' : 'rh-sedan',
                car.target ? 'rh-car-target' : '',
                isDragging ? 'rh-dragging' : '',
                isSelected ? 'rh-selected' : '',
                isHinted ? 'rh-hinted' : '',
                isExited ? 'rh-exited' : '',
              ]
                .filter(Boolean)
                .join(' ')

              return (
                <button
                  key={car.id}
                  type="button"
                  className={classes}
                  style={{
                    '--r': car.row,
                    '--c': car.col,
                    '--w': car.dir === 'h' ? car.len : 1,
                    '--h': car.dir === 'v' ? car.len : 1,
                    '--car-color': car.color,
                    '--dx': `${dx}px`,
                    '--dy': `${dy}px`,
                  }}
                  aria-label={
                    car.target
                      ? `Xe đỏ mục tiêu ở hàng ${car.row + 1}, cột ${car.col + 1}`
                      : `Xe ${car.id} dài ${car.len} ô hướng ${car.dir === 'h' ? 'ngang' : 'dọc'}`
                  }
                  onPointerDown={e => onCarPointerDown(e, car)}
                  onPointerMove={e => onCarPointerMove(e, car)}
                  onPointerUp={e => onCarPointerUp(e, car)}
                  onPointerCancel={() => setDrag(null)}
                >
                  <div className="rh-car-body">
                    <span className="rh-car-roof" aria-hidden="true" />
                    <span className="rh-car-glass" aria-hidden="true" />
                    {car.target && (
                      <>
                        <span className="rh-car-stripe" aria-hidden="true" />
                        <span className="rh-headlight rh-headlight-top" aria-hidden="true" />
                        <span className="rh-headlight rh-headlight-bot" aria-hidden="true" />
                      </>
                    )}
                    {isHinted && (
                      <span className="rh-hint-badge" aria-hidden="true">
                        {directionArrow(hint.dir, hint.delta)}
                        {Math.abs(hint.delta)}
                      </span>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {hint && game.status !== 'won' && (
        <div className="rh-hint-banner" role="status">
          <span>
            💡 Đẩy {hint.target ? 'xe đỏ' : `xe ${hint.id}`} {directionLabel(hint.dir, hint.delta)}
          </span>
          <button
            type="button"
            className="rh-hint-apply"
            onClick={() => applySlide(hint.id, hint.delta)}
          >
            Đi luôn
          </button>
        </div>
      )}

      {game.status === 'won' ? (
        <section className="rh-win-card" aria-live="polite">
          <div className="rh-win-stars" aria-label={`Đạt ${starsEarned} trên 3 sao`}>
            {[1, 2, 3].map(n => (
              <span key={n} className={n <= starsEarned ? 'rh-star-on' : 'rh-star-off'}>
                ★
              </span>
            ))}
          </div>
          <h2 className="rh-win-title">Thoát kẹt xe thành công!</h2>
          <p className="rh-win-sub">
            Hoàn thành {puzzle.name} trong <b>{game.moves}</b> nước (tối ưu {puzzle.optimal})
            {hints ? ` · dùng ${hints} gợi ý, chấm sao như ${game.moves + hints} nước` : ''}
            {newBest ? ' · 🏆 Kỷ lục mới!' : ''}
          </p>
          <div className="rh-win-actions">
            <button type="button" className="rh-btn-secondary" onClick={() => startLevel(puzzle.id)}>
              ↻ Chơi lại
            </button>
            {hasNext ? (
              <button
                type="button"
                className="rh-btn-primary"
                onClick={() => startLevel(puzzle.id + 1)}
              >
                Màn tiếp theo ▶
              </button>
            ) : (
              <button type="button" className="rh-btn-primary" onClick={() => setPlaying(false)}>
                Chọn màn khác
              </button>
            )}
          </div>
        </section>
      ) : (
        <>
          <div className="rh-nudge-bar">
            {selectedCar ? (
              <>
                <button
                  type="button"
                  className="rh-nudge-btn"
                  disabled={selectedRange.minDelta === 0}
                  aria-label={selectedCar.dir === 'h' ? 'Đẩy sang trái 1 ô' : 'Đẩy lên 1 ô'}
                  onClick={() => applySlide(selectedCar.id, -1)}
                >
                  {selectedCar.dir === 'h' ? '◀ Trái' : '▲ Lên'}
                </button>
                <span className="rh-nudge-info">
                  {selectedCar.target ? 'Xe đỏ' : `Xe ${selectedCar.id}`}
                </span>
                <button
                  type="button"
                  className="rh-nudge-btn"
                  disabled={selectedRange.maxDelta === 0}
                  aria-label={selectedCar.dir === 'h' ? 'Đẩy sang phải 1 ô' : 'Đẩy xuống 1 ô'}
                  onClick={() => applySlide(selectedCar.id, 1)}
                >
                  {selectedCar.dir === 'h' ? 'Phải ▶' : 'Xuống ▼'}
                </button>
              </>
            ) : (
              <span className="rh-nudge-info">
                Kéo xe theo hướng trục hoặc chạm xe để bấm mũi tên
              </span>
            )}
          </div>

          <div className="rh-controls">
            <button
              type="button"
              className="rh-ctrl-btn"
              disabled={game.history.length === 0}
              onClick={handleUndo}
              title="Hoàn tác (Z)"
            >
              ↩ Hoàn tác
            </button>
            <button
              type="button"
              className="rh-ctrl-btn rh-ctrl-hint"
              onClick={handleHint}
              title="Gợi ý 1 nước (H)"
            >
              💡 Gợi ý 1 nước
            </button>
            <button
              type="button"
              className="rh-ctrl-btn"
              onClick={handleRestart}
              title="Chơi lại (R)"
            >
              ↻ Chơi lại
            </button>
          </div>
        </>
      )}
    </main>
  )
}
