import React, { useEffect, useMemo, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import { finishGame } from '../../results'
import useSounds from '../memory/useSounds'
import { COLORS, PUZZLES, puzzlesBySize, puzzleById } from './puzzles.mjs'
import {
  freshGame,
  startPath,
  extendPath,
  endPath,
  useHint,
  isColorConnected,
  connectedCount,
  coveragePercent,
} from './rules.mjs'
import './flowfree.css'

const SIZE_OPTIONS = [
  [5, '5×5', 'Dễ'],
  [6, '6×6', 'Vừa'],
  [7, '7×7', 'Khó'],
]

const SIZE_LABELS = { 5: '5×5 · Dễ', 6: '6×6 · Vừa', 7: '7×7 · Khó' }

function formatTime(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds || 0))
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}

function progressKey(player) {
  return JSON.stringify(['flowfree:progress', player?.type || 'guest', player?.name || ''])
}

function loadProgress(player) {
  try {
    const raw = read(progressKey(player))
    if (!raw) return { solved: {}, best: {} }
    const parsed = JSON.parse(raw)
    return {
      solved: parsed?.solved && typeof parsed.solved === 'object' ? parsed.solved : {},
      best: parsed?.best && typeof parsed.best === 'object' ? parsed.best : {},
    }
  } catch {
    return { solved: {}, best: {} }
  }
}

function saveProgress(player, data) {
  save(progressKey(player), JSON.stringify(data))
}

// Tính tọa độ ô (r, c) từ vị trí con trỏ bên trong vùng lưới
function cellFromPointer(e, gridEl, size) {
  if (!gridEl) return null
  const rect = gridEl.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return null
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top
  if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) return null
  const c = Math.min(size - 1, Math.max(0, Math.floor((x / rect.width) * size)))
  const r = Math.min(size - 1, Math.max(0, Math.floor((y / rect.height) * size)))
  return { r, c }
}

export default function FlowFree({ player }) {
  const [progress, setProgress] = useState(() => loadProgress(player))
  const [size, setSize] = useState(() => (SIZE_LABELS[read('flowfree:size')] ? Number(read('flowfree:size')) : 5))
  const [choice, setChoice] = useState(() => {
    const list = puzzlesBySize(size)
    return (list.find(p => !progress.solved[p.id]) || list[0]).id
  })
  const [playing, setPlaying] = useState(false)
  const [game, setGame] = useState(() => freshGame(puzzlesBySize(5)[0]))
  const [seconds, setSeconds] = useState(0)
  const [isNewRecord, setIsNewRecord] = useState(false)

  const sound = useSounds('flowfree')
  const gridRef = useRef(null)
  const dragRef = useRef({ active: false, pointerId: null })
  const gameRef = useRef(game)
  gameRef.current = game
  const secondsRef = useRef(seconds)
  secondsRef.current = seconds

  // Đồng bộ tiến độ khi đổi tài khoản
  useEffect(() => {
    setProgress(loadProgress(player))
  }, [player?.type, player?.name])

  // Đếm thời gian khi đang chơi
  useEffect(() => {
    if (!playing || game.status !== 'playing') return
    const timer = setInterval(() => {
      if (document.hidden || document.querySelector('dialog[open]')) return
      setSeconds(s => s + 1)
    }, 1000)
    return () => clearInterval(timer)
  }, [playing, game.status])

  // Đảm bảo kết thúc kéo khi nhả chuột / hủy chạm ở ngoài bảng
  useEffect(() => {
    const finishDrag = () => {
      if (!dragRef.current.active) return
      dragRef.current.active = false
      dragRef.current.pointerId = null
      setGame(cur => endPath(cur))
    }
    window.addEventListener('pointerup', finishDrag)
    window.addEventListener('pointercancel', finishDrag)
    return () => {
      window.removeEventListener('pointerup', finishDrag)
      window.removeEventListener('pointercancel', finishDrag)
    }
  }, [])

  function handleSizeChange(nextSize) {
    setSize(nextSize)
    save('flowfree:size', String(nextSize))
    const list = puzzlesBySize(nextSize)
    const firstUnsolved = list.find(p => !progress.solved[p.id])
    setChoice(firstUnsolved ? firstUnsolved.id : list[0].id)
  }

  function startPuzzle(puzzle) {
    dragRef.current = { active: false, pointerId: null }
    setGame(freshGame(puzzle))
    setSeconds(0)
    setIsNewRecord(false)
    setPlaying(true)
  }

  function handleStart() {
    const p = puzzleById(choice) || puzzlesBySize(size)[0]
    startPuzzle(p)
  }

  function recordWin(wonGame, elapsed) {
    finishGame('flowfree', 1)
    const id = wonGame.puzzle.id
    // Có dùng gợi ý thì vẫn tính đã giải nhưng không ghi kỷ lục thời gian.
    const prev = loadProgress(player)
    const improved = !wonGame.hints && (!prev.best[id] || elapsed < prev.best[id])
    const next = {
      solved: { ...prev.solved, [id]: true },
      best: improved ? { ...prev.best, [id]: elapsed } : prev.best,
    }
    saveProgress(player, next)
    setProgress(next)
    setIsNewRecord(improved)
  }

  function applyStep(r, c) {
    const cur = gameRef.current
    if (!cur.activeColor || cur.status !== 'playing') return

    const active = cur.activeColor
    const wasConnected = isColorConnected(cur, active)
    const path = cur.paths[active]
    const head = path[path.length - 1]
    if (!head || (head[0] === r && head[1] === c)) return

    let next = cur
    const dist = Math.abs(head[0] - r) + Math.abs(head[1] - c)

    if (dist === 1) {
      next = extendPath(cur, r, c)
    } else if (dist === 2) {
      // Kéo nhanh qua góc hoặc đi thẳng 2 ô: thử đi qua 1 ô trung gian hợp lệ
      const candidates = head[0] === r || head[1] === c
        ? [[(head[0] + r) / 2, (head[1] + c) / 2]]
        : [[head[0], c], [r, head[1]]]
      for (const [mr, mc] of candidates) {
        const mid = extendPath(cur, mr, mc)
        if (mid !== cur) {
          const fin = extendPath(mid, r, c)
          if (fin !== mid) {
            next = fin
            break
          }
        }
      }
    }

    if (next === cur) return

    gameRef.current = next
    setGame(next)

    if (next.status === 'won') {
      dragRef.current.active = false
      sound.play('win')
      recordWin(next, secondsRef.current)
    } else if (!wasConnected && isColorConnected(next, active)) {
      sound.play('match')
    } else {
      sound.play('flip')
    }
  }

  function handleBoardPointerDown(e) {
    if (gameRef.current.status !== 'playing') return
    if (e.button && e.button !== 0) return
    const pos = cellFromPointer(e, gridRef.current, gameRef.current.size)
    if (!pos) return

    e.preventDefault()
    const next = startPath(gameRef.current, pos.r, pos.c)
    if (!next.activeColor) return

    dragRef.current = { active: true, pointerId: e.pointerId }
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // Bỏ qua nếu trình duyệt không hỗ trợ capture
    }

    gameRef.current = next
    setGame(next)
    sound.play('flip')
  }

  function handleBoardPointerMove(e) {
    if (!dragRef.current.active || gameRef.current.status !== 'playing') return
    const pos = cellFromPointer(e, gridRef.current, gameRef.current.size)
    if (!pos) return
    applyStep(pos.r, pos.c)
  }

  function handleBoardPointerUp() {
    if (!dragRef.current.active) return
    dragRef.current.active = false
    dragRef.current.pointerId = null
    const next = endPath(gameRef.current)
    gameRef.current = next
    setGame(next)
  }

  function handleHint() {
    const cur = gameRef.current
    if (cur.status !== 'playing') return
    const next = useHint(cur)
    if (next === cur) return
    gameRef.current = next
    setGame(next)
    if (next.status === 'won') {
      sound.play('win')
      recordWin(next, secondsRef.current)
    } else {
      sound.play('match')
    }
  }

  // Đã vẽ dở thì hỏi lại trước khi xóa.
  async function canDrop(question) {
    const cur = gameRef.current
    const drawn = cur.colors.some(c => cur.paths[c].length >= 2)
    return cur.status !== 'playing' || !drawn || askUser(question)
  }

  async function handleReset() {
    if (!await canDrop('Xóa hết đường đã nối để làm lại?')) return
    startPuzzle(game.puzzle)
    sound.play('flip')
  }

  async function handleNextLevel() {
    if (!await canDrop('Bỏ màn đang giải để sang màn sau?')) return
    const list = puzzlesBySize(game.size)
    const idx = list.findIndex(p => p.id === game.puzzle.id)
    const nextPuzzle = list[(idx + 1) % list.length]
    setChoice(nextPuzzle.id)
    startPuzzle(nextPuzzle)
  }

  async function handleLeave() {
    if (!await canDrop('Bỏ màn đang giải để chọn màn khác?')) return
    setPlaying(false)
    window.scrollTo(0, 0)
  }

  const levelOptions = useMemo(() => {
    const list = puzzlesBySize(size)
    return list.map((p, idx) => {
      const done = Boolean(progress.solved[p.id])
      const best = progress.best[p.id]
      const pairs = Object.keys(p.solution).length
      if (done) {
        return [p.id, `★ Màn ${idx + 1}`, best != null ? formatTime(best) : 'Đã giải']
      }
      return [p.id, `Màn ${idx + 1}`, `${pairs} màu`]
    })
  }, [size, progress])

  const totalSolved = useMemo(
    () => PUZZLES.filter(p => progress.solved[p.id]).length,
    [progress]
  )

  if (!playing) {
    return (
      <StartScreen path="noi-dong-mau" start={handleStart}>
        <Choices
          title="Kích thước bảng"
          options={SIZE_OPTIONS}
          value={size}
          onChange={handleSizeChange}
        />
        <Choices
          title={`Chọn màn (${totalSolved}/${PUZZLES.length} ★)`}
          options={levelOptions}
          value={choice}
          onChange={setChoice}
          columns={3}
        />
      </StartScreen>
    )
  }

  const connected = connectedCount(game)
  const totalColors = game.colors.length
  const coverage = coveragePercent(game)
  const bestForCurrent = progress.best[game.puzzle.id]
  const levelIndex = puzzlesBySize(game.size).findIndex(p => p.id === game.puzzle.id) + 1

  // Bản đồ màu tô nền nhẹ cho từng ô đang có ống đi qua
  const cellColorMap = {}
  for (const color of game.colors) {
    const path = game.paths[color]
    if (path.length >= 2 || (game.activeColor === color && path.length >= 1)) {
      for (const [r, c] of path) {
        cellColorMap[`${r},${c}`] = color
      }
    }
  }

  // Tọa độ chuẩn hóa trên viewBox 100×100 theo từng ô
  const cellUnit = 100 / game.size
  const center = idx => (idx + 0.5) * cellUnit
  const pipeWidth = cellUnit * 0.36
  const glowWidth = cellUnit * 0.56
  const coreWidth = cellUnit * 0.11
  const dotRadius = cellUnit * 0.32

  return (
    <main className="ff-shell">
      <ModeButton onClick={handleLeave}>⚙ Đổi màn · {SIZE_LABELS[game.size]}</ModeButton>

      <div className="ff-topbar">
        <div className="ff-meta">
          <span className="ff-badge">
            ⚡ {game.size}×{game.size} · Màn #{levelIndex}
          </span>
          {bestForCurrent != null && (
            <span className="ff-badge" title="Kỷ lục nhanh nhất">
              ★ {formatTime(bestForCurrent)}
            </span>
          )}
        </div>
        <div className="ff-topbar-right">
          <SoundButton sound={sound} />
        </div>
      </div>

      <div className="ff-hud" aria-label="Thông số ván chơi">
        <div className={`ff-stat ${connected === totalColors ? 'ff-stat-done' : ''}`}>
          🔗 {connected}/{totalColors} cặp
        </div>
        <div className={`ff-stat ff-stat-center ${coverage === 100 ? 'ff-stat-done' : ''}`}>
          🧩 {coverage}%
        </div>
        <div className="ff-timer" aria-label={`Thời gian ${formatTime(seconds)}`}>
          {formatTime(seconds)}
        </div>
      </div>

      <section className="ff-panel">
        <div className="ff-board-wrap">
          <div
            className="ff-board"
            data-won={game.status === 'won' ? 'true' : undefined}
            style={{ '--ff-size': game.size }}
            role="application"
            aria-label={`Bảng Nối dòng màu ${game.size}×${game.size}, đã nối ${connected} trên ${totalColors} cặp, phủ ${coverage}%`}
            onPointerDown={handleBoardPointerDown}
            onPointerMove={handleBoardPointerMove}
            onPointerUp={handleBoardPointerUp}
            onContextMenu={e => e.preventDefault()}
          >
            <div className="ff-grid" ref={gridRef}>
              {Array.from({ length: game.size }, (_, r) =>
                Array.from({ length: game.size }, (_, c) => {
                  const fillColor = cellColorMap[`${r},${c}`]
                  const hex = fillColor ? COLORS[fillColor].hex : undefined
                  return (
                    <div
                      key={`${r}-${c}`}
                      className={[
                        'ff-cell',
                        fillColor && 'ff-cell-filled',
                        fillColor && fillColor === game.activeColor && 'ff-cell-active',
                      ].filter(Boolean).join(' ')}
                      style={hex ? { '--ff-cell-color': hex } : undefined}
                    />
                  )
                })
              )}
            </div>

            {/* Lớp SVG vẽ đường ống phát sáng và các chấm tròn đầu mút */}
            <svg className="ff-svg" viewBox="0 0 100 100" aria-hidden="true">
              {/* Các đường ống */}
              {game.colors.map(color => {
                const path = game.paths[color]
                if (!path || path.length < 2) return null
                const palette = COLORS[color]
                const d = path
                  .map(([r, c], i) => `${i === 0 ? 'M' : 'L'}${center(c)} ${center(r)}`)
                  .join(' ')
                return (
                  <g key={`pipe-${color}`}>
                    <path
                      d={d}
                      className="ff-pipe-glow"
                      stroke={palette.glow}
                      strokeWidth={glowWidth}
                    />
                    <path
                      d={d}
                      className="ff-pipe-main"
                      stroke={palette.hex}
                      strokeWidth={pipeWidth}
                    />
                    <path
                      d={d}
                      className="ff-pipe-core"
                      stroke={palette.light}
                      strokeWidth={coreWidth}
                    />
                  </g>
                )
              })}

              {/* Các chấm tròn đầu mút */}
              {game.colors.map(color => {
                const palette = COLORS[color]
                const connectedColor = isColorConnected(game, color)
                const isActive = game.activeColor === color
                return game.endpoints[color].map(([r, c], idx) => {
                  const cx = center(c)
                  const cy = center(r)
                  return (
                    <g key={`ep-${color}-${idx}`}>
                      {(connectedColor || isActive) && (
                        <circle
                          cx={cx}
                          cy={cy}
                          r={dotRadius * 1.18}
                          className="ff-dot-ring"
                          stroke={palette.glow}
                        />
                      )}
                      {connectedColor && (
                        <circle
                          cx={cx}
                          cy={cy}
                          r={dotRadius * 1.25}
                          fill="none"
                          stroke={palette.light}
                          strokeWidth="1.2"
                          className="ff-dot-pulse"
                        />
                      )}
                      <circle
                        cx={cx}
                        cy={cy}
                        r={dotRadius}
                        fill={palette.hex}
                        stroke="#0d0f1f"
                        strokeWidth="1.1"
                      />
                      <circle
                        cx={cx - dotRadius * 0.28}
                        cy={cy - dotRadius * 0.28}
                        r={dotRadius * 0.28}
                        fill="#ffffff"
                        opacity="0.72"
                      />
                    </g>
                  )
                })
              })}
            </svg>
          </div>
        </div>

        {/* Nút điều khiển khi đang chơi */}
        {game.status === 'playing' && (
          <>
            <div className="ff-controls">
              <button
                type="button"
                className="ff-btn ff-btn-hint"
                onClick={handleHint}
                title="Tự nối hoàn chỉnh một màu chưa xong"
              >
                💡 Gợi ý{game.hints > 0 ? ` (${game.hints})` : ''}
              </button>
              <button
                type="button"
                className="ff-btn"
                onClick={handleReset}
                title="Xóa toàn bộ đường ống và chơi lại màn này"
              >
                ↻ Làm lại
              </button>
              <button
                type="button"
                className="ff-btn ff-btn-next"
                onClick={handleNextLevel}
                title="Chuyển sang màn kế tiếp"
              >
                ▶ Màn sau
              </button>
            </div>
            <p className="ff-tip">
              Kéo từ chấm màu để nối cặp cùng màu · Phủ kín 100% ô lưới để thắng.
            </p>
          </>
        )}

        {/* Banner thắng */}
        {game.status === 'won' && (
          <div className="ff-banner" role="status">
            <div className="ff-banner-emoji" aria-hidden="true">🌈</div>
            <h2>Hoàn thành Màn #{levelIndex}!</h2>
            <p>
              Phủ kín <strong>100%</strong> lưới trong <strong>{formatTime(seconds)}</strong>
              {game.hints > 0 ? ` · ${game.hints} gợi ý` : ' · Không dùng gợi ý!'}
              {isNewRecord ? ' · Kỷ lục mới ★' : ''}
            </p>
            <div className="ff-banner-actions">
              <button type="button" className="primary" onClick={handleNextLevel}>
                ▶ Màn tiếp theo
              </button>
              <button type="button" onClick={handleReset}>
                ↻ Chơi lại
              </button>
              <button type="button" onClick={() => setPlaying(false)}>
                Chọn màn khác
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  )
}
