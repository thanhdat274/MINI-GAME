import React, { useEffect, useMemo, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import { finishGame } from '../../results'
import useSounds from '../memory/useSounds'
import { PUZZLES, puzzlesBySize, puzzleById, generatePuzzle } from './puzzles.mjs'
import {
  freshGame,
  applyCell,
  useHint,
  isLineSatisfied,
  getCol,
  countProgress,
} from './rules.mjs'
import './nonogram.css'

const SIZE_OPTIONS = [
  [5, '5×5', 'Dễ'],
  [8, '8×8', 'Vừa'],
  [10, '10×10', 'Khó'],
]

const SIZE_LABELS = { 5: '5×5 · Dễ', 8: '8×8 · Vừa', 10: '10×10 · Khó' }

function formatTime(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds || 0))
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}

function progressKey(player) {
  return JSON.stringify(['nonogram:progress', player?.type || 'guest', player?.name || ''])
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

export default function Nonogram({ player }) {
  const [progress, setProgress] = useState(() => loadProgress(player))
  const [size, setSize] = useState(5)
  const [choice, setChoice] = useState(() => puzzlesBySize(5)[0].id)
  const [playing, setPlaying] = useState(false)
  const [game, setGame] = useState(() => freshGame(puzzlesBySize(5)[0]))
  const [tool, setTool] = useState('fill') // 'fill' | 'cross'
  const [seconds, setSeconds] = useState(0)
  const [hoverCell, setHoverCell] = useState(null)
  const [isNewRecord, setIsNewRecord] = useState(false)

  const sound = useSounds('nonogram')
  const dragRef = useRef({ active: false, tool: 'fill', crossVal: null, lastKey: null })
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
      if (document.querySelector('dialog[open]')) return
      setSeconds(s => s + 1)
    }, 1000)
    return () => clearInterval(timer)
  }, [playing, game.status])

  // Kết thúc kéo khi nhả chuột/ngón tay ở bất kỳ đâu
  useEffect(() => {
    const endDrag = () => {
      dragRef.current.active = false
      dragRef.current.lastKey = null
    }
    window.addEventListener('pointerup', endDrag)
    window.addEventListener('pointercancel', endDrag)
    return () => {
      window.removeEventListener('pointerup', endDrag)
      window.removeEventListener('pointercancel', endDrag)
    }
  }, [])

  // Đổi kích thước -> tự chọn tranh đầu tiên chưa giải của cỡ đó
  function handleSizeChange(nextSize) {
    setSize(nextSize)
    const list = puzzlesBySize(nextSize)
    const firstUnsolved = list.find(p => !progress.solved[p.id])
    setChoice(firstUnsolved ? firstUnsolved.id : list[0].id)
  }

  function startPuzzle(puzzle) {
    setGame(freshGame(puzzle, 3))
    setTool('fill')
    setSeconds(0)
    setHoverCell(null)
    setIsNewRecord(false)
    setPlaying(true)
  }

  function handleStart() {
    if (choice === 'random') {
      startPuzzle(generatePuzzle(size))
    } else {
      const p = puzzleById(choice) || puzzlesBySize(size)[0]
      startPuzzle(p)
    }
  }

  function recordWin(wonGame, elapsed) {
    finishGame('nonogram', 1)
    if (wonGame.puzzle.random) return
    const id = wonGame.puzzle.id
    setProgress(prev => {
      const prevBest = prev.best[id]
      const improved = !prevBest || elapsed < prevBest
      setIsNewRecord(improved)
      const next = {
        solved: { ...prev.solved, [id]: true },
        best: improved ? { ...prev.best, [id]: elapsed } : prev.best,
      }
      saveProgress(player, next)
      return next
    })
  }

  function commitMove(r, c, moveTool, forceCross = null) {
    const cur = gameRef.current
    const next = applyCell(cur, r, c, moveTool, forceCross)
    if (next === cur) return next

    setGame(next)
    if (next.lastMistake) {
      sound.play('miss')
      // Ngừng kéo ngay khi tô nhầm để tránh mất thêm tim ngoài ý muốn
      dragRef.current.active = false
      if (next.status === 'lost') {
        finishGame('nonogram', -1)
      }
    } else if (next.status === 'won') {
      sound.play('win')
      recordWin(next, secondsRef.current)
    } else {
      sound.play(moveTool === 'fill' ? 'match' : 'flip')
    }
    return next
  }

  function handleCellPointerDown(e, r, c) {
    if (gameRef.current.status !== 'playing') return
    if (e.button === 1) return
    e.preventDefault()

    const isRightClick = e.button === 2
    const activeTool = isRightClick ? 'cross' : tool
    let crossVal = null
    if (activeTool === 'cross') {
      crossVal = gameRef.current.board[r][c] === 2 ? 0 : 2
    }

    dragRef.current = {
      active: true,
      tool: activeTool,
      crossVal,
      lastKey: `${r},${c}`,
    }
    setHoverCell({ r, c })
    commitMove(r, c, activeTool, crossVal)
  }

  function handleBoardPointerMove(e) {
    if (!dragRef.current.active || gameRef.current.status !== 'playing') return
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-ng-cell]')
    if (!el) return
    const r = Number(el.dataset.r)
    const c = Number(el.dataset.c)
    const key = `${r},${c}`
    if (key === dragRef.current.lastKey) return
    dragRef.current.lastKey = key
    setHoverCell({ r, c })
    commitMove(r, c, dragRef.current.tool, dragRef.current.crossVal)
  }

  function handleHint() {
    const cur = gameRef.current
    if (cur.status !== 'playing') return
    const next = useHint(cur)
    if (next === cur) return
    setGame(next)
    if (next.status === 'won') {
      sound.play('win')
      recordWin(next, secondsRef.current)
    } else {
      sound.play('match')
    }
  }

  function handleNextPuzzle() {
    if (game.puzzle.random) {
      startPuzzle(generatePuzzle(game.size))
      return
    }
    const list = puzzlesBySize(game.size)
    const idx = list.findIndex(p => p.id === game.puzzle.id)
    const nextPuzzle = list[(idx + 1) % list.length]
    setChoice(nextPuzzle.id)
    startPuzzle(nextPuzzle)
  }

  async function handleLeave() {
    const hasMoves = game.board.some(row => row.some(v => v !== 0))
    if (game.status === 'playing' && hasMoves) {
      const ok = await askUser('Bỏ bức tranh đang giải để chọn tranh khác?')
      if (!ok) return
    }
    setPlaying(false)
    window.scrollTo(0, 0)
  }

  const puzzleOptions = useMemo(() => {
    const list = puzzlesBySize(size)
    const items = list.map((p, idx) => {
      const done = Boolean(progress.solved[p.id])
      const best = progress.best[p.id]
      if (done) {
        return [p.id, `★ ${p.emoji} ${p.name}`, best != null ? formatTime(best) : 'Đã giải']
      }
      return [p.id, `Tranh ${idx + 1}`, 'Chưa giải']
    })
    items.push(['random', '🎲 Ngẫu nhiên', 'Vô hạn'])
    return items
  }, [size, progress])

  const totalSolved = useMemo(
    () => PUZZLES.filter(p => progress.solved[p.id]).length,
    [progress]
  )

  if (!playing) {
    return (
      <StartScreen path="giai-tranh-so" start={handleStart}>
        <Choices
          title="Kích thước bảng"
          options={SIZE_OPTIONS}
          value={size}
          onChange={handleSizeChange}
        />
        <Choices
          title={`Chọn tranh (${totalSolved}/${PUZZLES.length} ★)`}
          options={puzzleOptions}
          value={choice}
          onChange={setChoice}
          columns={3}
        />
      </StartScreen>
    )
  }

  const { filled, total } = countProgress(game)
  const rowSatisfied = game.clues.rows.map((clue, r) => isLineSatisfied(game.board[r], clue))
  const colSatisfied = game.clues.cols.map((clue, c) => isLineSatisfied(getCol(game.board, c), clue))
  const bestForCurrent = !game.puzzle.random ? progress.best[game.puzzle.id] : null
  const puzzleIndex = !game.puzzle.random
    ? puzzlesBySize(game.size).findIndex(p => p.id === game.puzzle.id) + 1
    : null

  return (
    <main className="ng-shell">
      <ModeButton onClick={handleLeave}>Đổi tranh · {SIZE_LABELS[game.size]}</ModeButton>

      <div className="ng-topbar">
        <div className="ng-meta">
          <span className="ng-badge">
            {game.status === 'won'
              ? `${game.puzzle.emoji} ${game.puzzle.name}`
              : game.puzzle.random
                ? `🎲 Ngẫu nhiên ${game.size}×${game.size}`
                : `🖼️ Tranh #${puzzleIndex} (${game.size}×${game.size})`}
          </span>
          {bestForCurrent != null && (
            <span className="ng-badge" title="Kỷ lục nhanh nhất">
              ★ {formatTime(bestForCurrent)}
            </span>
          )}
        </div>
        <div className="ng-topbar-right">
          <SoundButton sound={sound} />
        </div>
      </div>

      <div className="ng-hud" aria-label="Thông số ván chơi">
        <div className="ng-lives" aria-label={`Còn ${game.lives} trên ${game.maxLives} mạng`}>
          {Array.from({ length: game.maxLives }, (_, i) => (
            <span
              key={i}
              className={i < game.lives ? '' : 'ng-heart-lost'}
              aria-hidden="true"
            >
              ❤️
            </span>
          ))}
        </div>
        <div className="ng-progress">
          {filled}/{total} ô
        </div>
        <div className="ng-timer" aria-label={`Thời gian ${formatTime(seconds)}`}>
          {formatTime(seconds)}
        </div>
      </div>

      <section className="ng-panel">
        <div className="ng-board-wrap">
          <div
            className="ng-board"
            data-size={game.size}
            data-won={game.status === 'won' ? 'true' : undefined}
            style={{
              '--ng-size': game.size,
              '--ng-win-color': game.puzzle.color || 'var(--brand)',
            }}
            role="grid"
            aria-label={`Bảng Giải tranh số ${game.size}×${game.size}`}
            onPointerMove={handleBoardPointerMove}
            onPointerLeave={() => setHoverCell(null)}
            onContextMenu={e => e.preventDefault()}
          >
            {/* Ô góc trên trái */}
            <div className="ng-corner" aria-hidden="true">
              {game.status === 'won' ? game.puzzle.emoji : tool === 'fill' ? '■' : '✕'}
            </div>

            {/* Gợi ý cột */}
            {game.clues.cols.map((clue, c) => {
              const active = hoverCell?.c === c && game.status === 'playing'
              const subRight = game.size >= 10 && c === 4
              const lastCol = c === game.size - 1
              return (
                <div
                  key={`col-${c}`}
                  className={[
                    'ng-col-clue',
                    active && 'ng-clue-active',
                    colSatisfied[c] && 'ng-clue-done',
                    subRight && 'ng-sub-right',
                    lastCol && 'ng-last-col',
                  ].filter(Boolean).join(' ')}
                  aria-label={`Cột ${c + 1}: ${clue.join(', ')}`}
                >
                  {clue.map((n, i) => (
                    <span key={i}>{n}</span>
                  ))}
                </div>
              )
            })}

            {/* Các hàng: gợi ý hàng + các ô */}
            {game.board.map((row, r) => {
              const activeRow = hoverCell?.r === r && game.status === 'playing'
              const subBottom = game.size >= 10 && r === 4
              const lastRow = r === game.size - 1
              return (
                <React.Fragment key={`row-${r}`}>
                  <div
                    className={[
                      'ng-row-clue',
                      activeRow && 'ng-clue-active',
                      rowSatisfied[r] && 'ng-clue-done',
                      subBottom && 'ng-sub-bottom',
                      lastRow && 'ng-last-row',
                    ].filter(Boolean).join(' ')}
                    aria-label={`Hàng ${r + 1}: ${game.clues.rows[r].join(', ')}`}
                  >
                    {game.clues.rows[r].map((n, i) => (
                      <span key={i}>{n}</span>
                    ))}
                  </div>

                  {row.map((val, c) => {
                    const isMistake = game.lastMistake?.r === r && game.lastMistake?.c === c
                    const isHint = game.lastHint?.r === r && game.lastHint?.c === c
                    const subRight = game.size >= 10 && c === 4
                    const lastCol = c === game.size - 1
                    const stateLabel = val === 1 ? 'đã tô' : val === 2 ? 'đánh dấu X' : 'trống'

                    return (
                      <button
                        key={`cell-${r}-${c}`}
                        type="button"
                        data-ng-cell=""
                        data-r={r}
                        data-c={c}
                        className={[
                          'ng-cell',
                          val === 1 && 'ng-cell-filled',
                          val === 2 && 'ng-cell-cross',
                          isMistake && 'ng-cell-mistake',
                          isHint && 'ng-cell-hint',
                          subRight && 'ng-sub-right',
                          subBottom && 'ng-sub-bottom',
                          lastCol && 'ng-last-col',
                          lastRow && 'ng-last-row',
                        ].filter(Boolean).join(' ')}
                        aria-label={`Hàng ${r + 1}, cột ${c + 1}, ${stateLabel}`}
                        onPointerDown={e => handleCellPointerDown(e, r, c)}
                        onPointerEnter={() => setHoverCell({ r, c })}
                      />
                    )
                  })}
                </React.Fragment>
              )
            })}
          </div>
        </div>

        {/* Bộ công cụ khi đang chơi */}
        {game.status === 'playing' && (
          <>
            <div className="ng-tools" role="group" aria-label="Công cụ tô ô">
              <button
                type="button"
                className="ng-tool-btn"
                aria-pressed={tool === 'fill'}
                onClick={() => setTool('fill')}
              >
                <span aria-hidden="true">■</span> Tô ô
              </button>
              <button
                type="button"
                className="ng-tool-btn"
                aria-pressed={tool === 'cross'}
                onClick={() => setTool('cross')}
              >
                <span aria-hidden="true">✕</span> Đánh dấu
              </button>
              <button
                type="button"
                className="ng-hint-btn"
                onClick={handleHint}
                title="Mở một ô đúng ngẫu nhiên"
              >
                💡 Gợi ý{game.hints > 0 ? ` (${game.hints})` : ''}
              </button>
            </div>
            <p className="ng-tip">
              Kéo để tô nhiều ô liên tiếp · Chuột phải để đánh dấu ✕ nhanh.
            </p>
          </>
        )}

        {/* Kết quả thắng */}
        {game.status === 'won' && (
          <div className="ng-banner ng-banner-won" role="status">
            <div className="ng-reveal-emoji" aria-hidden="true">{game.puzzle.emoji}</div>
            <h2>{game.puzzle.name}!</h2>
            <p>
              Hoàn thành trong <strong>{formatTime(seconds)}</strong>
              {game.mistakes > 0 ? ` · ${game.mistakes} lỗi` : ' · Không sai lỗi nào!'}
              {isNewRecord ? ' · Kỷ lục mới ★' : ''}
            </p>
            <div className="ng-banner-actions">
              <button type="button" className="primary" onClick={handleNextPuzzle}>
                {game.puzzle.random ? '🎲 Bàn ngẫu nhiên mới' : '▶ Tranh tiếp theo'}
              </button>
              <button type="button" onClick={() => startPuzzle(game.puzzle)}>
                ↻ Chơi lại
              </button>
              <button type="button" onClick={() => setPlaying(false)}>
                Chọn tranh khác
              </button>
            </div>
          </div>
        )}

        {/* Kết quả thua */}
        {game.status === 'lost' && (
          <div className="ng-banner ng-banner-lost" role="status">
            <div className="ng-reveal-emoji" aria-hidden="true">💔</div>
            <h2>Hết tim mất rồi!</h2>
            <p>Bạn đã tô nhầm {game.mistakes} lần. Thử lại nhé!</p>
            <div className="ng-banner-actions">
              <button type="button" className="primary" onClick={() => startPuzzle(game.puzzle)}>
                ↻ Thử lại bức tranh này
              </button>
              <button type="button" onClick={() => setPlaying(false)}>
                Chọn tranh khác
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  )
}
