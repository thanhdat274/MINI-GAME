import React, { useEffect, useMemo, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import { finishGame } from '../../results'
import useSounds from '../memory/useSounds'
import { PUZZLES, puzzleById } from './puzzles.mjs'
import {
  freshGame,
  setCell,
  backspaceCell,
  revealLetter,
  checkBoard,
  selectCell,
  stepClue,
  moveCursor,
  getActiveEntry,
  entryCells,
  countProgress,
} from './rules.mjs'
import './crossword.css'

const KEY_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACK'],
]

function formatTime(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds || 0))
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}

function normalizeLetter(key) {
  if (!key || key.length !== 1) return null
  const base = key
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
  return /^[A-Z]$/.test(base) ? base : null
}

function progressKey(player) {
  return JSON.stringify(['crossword:progress', player?.type || 'guest', player?.name || ''])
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

// Ô chữ đang giải dở, giữ riêng cho từng chủ đề.
function draftKey(player) {
  return JSON.stringify(['crossword:drafts', player?.type || 'guest', player?.name || ''])
}

function loadDrafts(player) {
  try {
    const parsed = JSON.parse(read(draftKey(player)))
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export default function Crossword({ player }) {
  const [progress, setProgress] = useState(() => loadProgress(player))
  const [choice, setChoice] = useState(() => PUZZLES[0].id)
  const [drafts, setDrafts] = useState(() => loadDrafts(player))
  const [begin, setBegin] = useState('resume')
  const [showClues, setShowClues] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [game, setGame] = useState(() => freshGame(PUZZLES[0]))
  const [seconds, setSeconds] = useState(0)
  const [feedback, setFeedback] = useState({ text: '', tone: '' })
  const [isNewRecord, setIsNewRecord] = useState(false)

  const sound = useSounds('crossword')
  const gameRef = useRef(game)
  gameRef.current = game
  const secondsRef = useRef(seconds)
  secondsRef.current = seconds

  // Đồng bộ tiến độ khi đổi tài khoản
  useEffect(() => {
    setProgress(loadProgress(player))
    setDrafts(loadDrafts(player))
  }, [player?.type, player?.name])

  // Ghi ván dở sau mỗi chữ để rời trang rồi quay lại vẫn chơi tiếp được.
  function keepDraft() {
    const cur = gameRef.current
    const all = loadDrafts(player)
    const { filled, total } = countProgress(cur)
    if (cur.status === 'playing' && filled > 0) {
      all[cur.puzzle.id] = {
        board: cur.board, revealed: cur.revealed, hintsLeft: cur.hintsLeft, mistakes: cur.mistakes,
        seconds: secondsRef.current, filled, total,
      }
    } else delete all[cur.puzzle.id]
    save(draftKey(player), JSON.stringify(all))
    setDrafts(all)
  }
  useEffect(() => {
    if (playing) keepDraft()
  }, [playing, game.board, game.status])

  // Đồng hồ đếm giây khi đang chơi
  useEffect(() => {
    if (!playing || game.status !== 'playing') return
    const timer = setInterval(() => {
      if (document.hidden || document.querySelector('dialog[open]')) return
      setSeconds(s => s + 1)
    }, 1000)
    return () => clearInterval(timer)
  }, [playing, game.status])

  function startPuzzle(puzzle, draft = null) {
    const fresh = freshGame(puzzle)
    setGame(draft
      ? { ...fresh, board: draft.board, revealed: draft.revealed, hintsLeft: draft.hintsLeft, mistakes: draft.mistakes }
      : fresh)
    setSeconds(draft?.seconds || 0)
    setShowClues(false)
    setFeedback({ text: '', tone: '' })
    setIsNewRecord(false)
    setPlaying(true)
  }

  function handleStart() {
    const p = puzzleById(choice) || PUZZLES[0]
    startPuzzle(p, begin === 'resume' ? drafts[p.id] : null)
  }

  function recordWin(wonGame, elapsed) {
    finishGame('crossword', 1)
    const id = wonGame.puzzle.id
    // Có dùng gợi ý thì vẫn tính đã giải nhưng không ghi kỷ lục thời gian.
    const prev = loadProgress(player)
    const improved = wonGame.hintsLeft === freshGame(wonGame.puzzle).hintsLeft && (!prev.best[id] || elapsed < prev.best[id])
    const next = {
      solved: { ...prev.solved, [id]: true },
      best: improved ? { ...prev.best, [id]: elapsed } : prev.best,
    }
    saveProgress(player, next)
    setProgress(next)
    setIsNewRecord(improved)
  }

  function handleInputLetter(letter) {
    const cur = gameRef.current
    if (cur.status !== 'playing' || !cur.active) return
    const next = setCell(cur, cur.active.r, cur.active.c, letter)
    if (next === cur) return
    setGame(next)
    setFeedback({ text: '', tone: '' })
    if (next.status === 'won') {
      sound.play('win')
      recordWin(next, secondsRef.current)
    } else {
      sound.play('flip')
    }
  }

  function handleBackspace() {
    const cur = gameRef.current
    if (cur.status !== 'playing') return
    const next = backspaceCell(cur)
    if (next === cur) return
    setGame(next)
    setFeedback({ text: '', tone: '' })
    sound.play('flip')
  }

  function handleCheck() {
    const cur = gameRef.current
    if (cur.status !== 'playing') return
    const next = checkBoard(cur)
    setGame(next)
    if (next.lastCheckWrong > 0) {
      sound.play('miss')
      setFeedback({
        text: `Có ${next.lastCheckWrong} ô chưa đúng (đã tô đỏ).`,
        tone: 'error',
      })
    } else {
      sound.play('match')
      setFeedback({
        text: 'Tất cả các chữ bạn đã điền đều chính xác!',
        tone: 'ok',
      })
    }
  }

  function handleHint() {
    const cur = gameRef.current
    if (cur.status !== 'playing' || cur.hintsLeft <= 0) return
    const next = revealLetter(cur)
    if (next === cur) return
    setGame(next)
    if (next.status === 'won') {
      sound.play('win')
      recordWin(next, secondsRef.current)
    } else {
      sound.play('match')
      setFeedback({
        text: `Đã mở 1 chữ gợi ý · Còn ${next.hintsLeft} lượt.`,
        tone: 'ok',
      })
    }
  }

  async function handleReset() {
    const { filled } = countProgress(gameRef.current)
    if (gameRef.current.status === 'playing' && filled > 0) {
      const ok = await askUser('Xóa hết các chữ đã điền để làm lại từ đầu?')
      if (!ok) return
    }
    startPuzzle(gameRef.current.puzzle)
  }

  function handleLeave() {
    // Chữ đã điền được giữ lại nên không cần hỏi.
    keepDraft()
    setBegin('resume')
    setPlaying(false)
    window.scrollTo(0, 0)
  }

  function handleNextPuzzle() {
    const idx = PUZZLES.findIndex(p => p.id === game.puzzle.id)
    const nextPuzzle = PUZZLES[(idx + 1) % PUZZLES.length]
    setChoice(nextPuzzle.id)
    startPuzzle(nextPuzzle)
  }

  // Hỗ trợ bàn phím vật lý
  useEffect(() => {
    if (!playing || game.status !== 'playing') return
    function onKeyDown(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (document.querySelector('dialog[open]')) return

      if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault()
        handleBackspace()
        return
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        setGame(cur => moveCursor(cur, 0, 1))
        return
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        setGame(cur => moveCursor(cur, 0, -1))
        return
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setGame(cur => moveCursor(cur, 1, 0))
        return
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setGame(cur => moveCursor(cur, -1, 0))
        return
      }
      if (e.key === 'Tab') {
        e.preventDefault()
        setGame(cur => stepClue(cur, e.shiftKey ? -1 : 1))
        return
      }
      if (e.key === ' ') {
        e.preventDefault()
        setGame(cur => (cur.active ? selectCell(cur, cur.active.r, cur.active.c) : cur))
        return
      }
      const ch = normalizeLetter(e.key)
      if (ch) {
        e.preventDefault()
        handleInputLetter(ch)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [playing, game.status])

  const puzzleOptions = useMemo(() => {
    return PUZZLES.map(p => {
      const done = Boolean(progress.solved[p.id])
      const best = progress.best[p.id]
      if (done) {
        return [
          p.id,
          `★ ${p.emoji} ${p.title}`,
          best != null ? `${formatTime(best)} · ${p.entries.length} từ` : `Đã giải · ${p.entries.length} từ`,
        ]
      }
      return [p.id, `${p.emoji} ${p.title}`, `${p.size}×${p.size} · ${p.entries.length} từ`]
    })
  }, [progress])

  const totalSolved = useMemo(
    () => PUZZLES.filter(p => progress.solved[p.id]).length,
    [progress]
  )

  if (!playing) {
    return (
      <StartScreen path="giai-o-chu" start={handleStart}>
        <Choices
          title={`Chọn chủ đề (${totalSolved}/${PUZZLES.length} ★)`}
          options={puzzleOptions}
          value={choice}
          onChange={setChoice}
          columns={2}
        />
        {drafts[choice] && (
          <Choices
            title="Ô chữ đang giải dở"
            options={[
              ['resume', 'Chơi tiếp', `${drafts[choice].filled}/${drafts[choice].total} chữ · ${formatTime(drafts[choice].seconds)}`],
              ['new', 'Làm lại từ đầu', 'Xóa các chữ đã điền'],
            ]}
            value={begin}
            onChange={setBegin}
          />
        )}
      </StartScreen>
    )
  }

  const activeEntry = getActiveEntry(game)
  const activeWordKeys = new Set(
    activeEntry ? entryCells(activeEntry).map(pos => `${pos.r},${pos.c}`) : []
  )
  const { filled, total } = countProgress(game)
  const bestForCurrent = progress.best[game.puzzle.id]

  return (
    <main className="cw-shell">
      <ModeButton onClick={handleLeave}>
        ⚙ Đổi chủ đề · {game.puzzle.title}
      </ModeButton>

      <div className="cw-topbar">
        <div className="cw-meta">
          <span className="cw-badge">
            {game.puzzle.emoji} {game.puzzle.title}
          </span>
          {bestForCurrent != null && (
            <span className="cw-badge" title="Kỷ lục nhanh nhất">
              ★ {formatTime(bestForCurrent)}
            </span>
          )}
        </div>
        <SoundButton sound={sound} />
      </div>

      <div className="cw-hud" aria-label="Thông số ván chơi">
        <div className="cw-progress">
          {filled}/{total} chữ
        </div>
        <div className="cw-hints-pill">
          💡 Gợi ý: {game.hintsLeft}
        </div>
        <div className="cw-timer" aria-label={`Thời gian ${formatTime(seconds)}`}>
          {formatTime(seconds)}
        </div>
      </div>

      <section className="cw-panel">
        {/* Thanh gợi ý của từ đang chọn đặt ngay phía trên lưới */}
        {game.status === 'playing' && activeEntry && (
          <div className="cw-clue-bar" role="region" aria-label="Gợi ý từ đang chọn">
            <button
              type="button"
              className="cw-clue-nav"
              aria-label="Gợi ý trước"
              onClick={() => setGame(cur => stepClue(cur, -1))}
            >
              ◀
            </button>
            <div className="cw-clue-body">
              <div className="cw-clue-head">
                <span className="cw-dir-tag">
                  {activeEntry.num} {activeEntry.dir === 'across' ? 'Ngang' : 'Dọc'}
                </span>
                <span>{activeEntry.answer.length} chữ cái</span>
              </div>
              <p className="cw-clue-text">{activeEntry.clue}</p>
            </div>
            <button
              type="button"
              className="cw-clue-nav"
              aria-label="Gợi ý tiếp theo"
              onClick={() => setGame(cur => stepClue(cur, 1))}
            >
              ▶
            </button>
          </div>
        )}

        {/* Lưới ô chữ */}
        <div className="cw-board-wrap">
          <div
            className="cw-board"
            style={{ '--cw-size': game.grid.size }}
            role="grid"
            aria-label={`Bảng Giải ô chữ ${game.puzzle.title}`}
          >
            {game.grid.cells.map((row, r) =>
              row.map((cell, c) => {
                if (!cell) {
                  return <div key={`${r}-${c}`} className="cw-cell-block" aria-hidden="true" />
                }
                const isActive =
                  game.status === 'playing' &&
                  game.active?.r === r &&
                  game.active?.c === c
                const inWord = game.status === 'playing' && activeWordKeys.has(`${r},${c}`)
                const isRevealed = game.revealed[r][c]
                const isWrong = game.wrong[r][c]
                const val = game.board[r][c]

                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    className={[
                      'cw-cell',
                      inWord && 'cw-cell-word',
                      isActive && 'cw-cell-active',
                      isRevealed && 'cw-cell-revealed',
                      isWrong && 'cw-cell-wrong',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    aria-label={`Hàng ${r + 1}, cột ${c + 1}${cell.num ? `, số ${cell.num}` : ''}${val ? `, chữ ${val}` : ', trống'}`}
                    onClick={() => {
                      if (game.status !== 'playing') return
                      setGame(cur => selectCell(cur, r, c))
                    }}
                  >
                    {cell.num != null && (
                      <span className="cw-num" aria-hidden="true">
                        {cell.num}
                      </span>
                    )}
                    <span className="cw-letter" aria-hidden="true">
                      {val}
                    </span>
                  </button>
                )
              })
            )}
          </div>
        </div>

        {/* Công cụ và bàn phím ảo khi đang chơi */}
        {game.status === 'playing' && (
          <>
            <p
              className={[
                'cw-feedback',
                feedback.tone === 'error' && 'cw-feedback-error',
                feedback.tone === 'ok' && 'cw-feedback-ok',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-live="polite"
            >
              {feedback.text || 'Chạm ô để chọn · Chạm lại ô giao điểm để đổi Ngang/Dọc.'}
            </p>

            <div className="cw-actions">
              <button type="button" className="cw-action-btn" onClick={handleCheck}>
                ✓ Kiểm tra
              </button>
              <button
                type="button"
                className="cw-action-btn"
                disabled={game.hintsLeft <= 0}
                onClick={handleHint}
              >
                💡 Gợi ý ({game.hintsLeft})
              </button>
              <button type="button" className="cw-action-btn" aria-pressed={showClues} onClick={() => setShowClues(v => !v)}>
                {showClues ? '⌨ Bàn phím' : '📋 Câu hỏi'}
              </button>
              <button type="button" className="cw-action-btn" onClick={handleReset}>
                ↻ Làm lại
              </button>
            </div>

            {showClues && (
              <div className="cw-clues">
                {[['across', 'Hàng ngang'], ['down', 'Hàng dọc']].map(([dir, title]) => (
                  <section key={dir}>
                    <h3>{title}</h3>
                    {game.puzzle.entries.filter(entry => entry.dir === dir).map(entry => {
                      const cells = entryCells(entry)
                      const full = cells.every(pos => game.board[pos.r][pos.c])
                      return (
                        <button
                          type="button"
                          key={entry.num}
                          aria-current={activeEntry === entry || undefined}
                          onClick={() => {
                            const spot = cells.find(pos => !game.board[pos.r][pos.c]) || cells[0]
                            setGame(cur => ({ ...cur, active: { r: spot.r, c: spot.c }, dir }))
                            setShowClues(false)
                          }}
                        >
                          <b>{entry.num}</b> {entry.clue} <small>({entry.answer.length} chữ{full ? ', đã điền' : ''})</small>
                        </button>
                      )
                    })}
                  </section>
                ))}
              </div>
            )}

            {!showClues && <div className="cw-keyboard" role="group" aria-label="Bàn phím chữ cái A đến Z">
              {KEY_ROWS.map((row, rowIdx) => (
                <div key={rowIdx} className="cw-kb-row">
                  {row.map(key =>
                    key === 'BACK' ? (
                      <button
                        key={key}
                        type="button"
                        className="cw-key cw-key-wide"
                        aria-label="Xóa chữ"
                        onClick={handleBackspace}
                      >
                        ⌫
                      </button>
                    ) : (
                      <button
                        key={key}
                        type="button"
                        className="cw-key"
                        onClick={() => handleInputLetter(key)}
                      >
                        {key}
                      </button>
                    )
                  )}
                </div>
              ))}
            </div>}
          </>
        )}

        {/* Màn hình hoàn thành + danh sách đáp án tiếng Việt đầy đủ dấu */}
        {game.status === 'won' && (
          <div className="cw-win" role="status">
            <div className="cw-win-emoji" aria-hidden="true">
              {game.puzzle.emoji}
            </div>
            <h2>Hoàn thành: {game.puzzle.title}!</h2>
            <p className="cw-win-sub">
              Thời gian <strong>{formatTime(seconds)}</strong>
              {game.mistakes > 0 ? ` · ${game.mistakes} lần sai` : ' · Chuẩn xác!'}
              {isNewRecord ? ' · Kỷ lục mới ★' : ''}
            </p>

            <div className="cw-answers">
              <h3>Đáp án đầy đủ ({game.puzzle.entries.length} từ)</h3>
              {game.puzzle.entries.map(entry => (
                <div key={`${entry.num}-${entry.dir}`} className="cw-answer-item">
                  <div className="cw-answer-head">
                    <span className="cw-answer-word">
                      {entry.num}. {entry.display}
                    </span>
                    <span className="cw-answer-dir">
                      ({entry.dir === 'across' ? 'Ngang' : 'Dọc'} · {entry.answer})
                    </span>
                  </div>
                  <div className="cw-answer-clue">{entry.clue}</div>
                </div>
              ))}
            </div>

            <div className="cw-win-actions">
              <button type="button" className="primary" onClick={handleNextPuzzle}>
                ▶ Chủ đề tiếp theo
              </button>
              <button type="button" onClick={() => startPuzzle(game.puzzle)}>
                ↻ Chơi lại
              </button>
              <button type="button" onClick={() => setPlaying(false)}>
                Chọn chủ đề khác
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  )
}
