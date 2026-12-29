import { launch, sudokuKey } from '../../returnPlay'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { read, save } from '../../storage'
import { post } from '../../site'
import useGameSounds from '../../useGameSounds'
import SoundButton from '../../SoundButton'
import BackToLibrary from '../../BackToLibrary'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import miss from '../memory/audio/miss.mp3'
import win from '../memory/audio/win.mp3'
import {
  DIFFICULTIES,
  DIFFICULTY_MAP,
  clearPeerNotes,
  createEmptyNotes,
  generatePuzzle,
  solveBoard,
  getCandidates,
  getConflicts,
  getHint,
  getRemainingCounts,
  isSolved,
  toggleNote,
} from './engine'
import './sudoku.css'

const SOUND_FILES = { flip, match, miss, win }
const BEST_PREFIX = 'sudoku:best:'
const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9]

function formatTime(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds || 0))
  const mins = Math.floor(s / 60)
  const secs = s % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

function getBestTime(difficulty) {
  const raw = read(BEST_PREFIX + difficulty)
  const num = Number(raw)
  return Number.isFinite(num) && num > 0 ? num : null
}

function saveBestTime(difficulty, seconds) {
  const prev = getBestTime(difficulty)
  if (!prev || seconds < prev) {
    save(BEST_PREFIX + difficulty, String(seconds))
    return true
  }
  return false
}

function createFreshState(difficulty, ranked) {
  const diff = DIFFICULTY_MAP[difficulty] ? difficulty : 'medium'
  const { puzzle, solution } = ranked ? { puzzle: ranked.puzzle, solution: solveBoard(ranked.puzzle) } : generatePuzzle(diff)
  const firstEmpty = puzzle.findIndex(v => v === 0)
  return {
    ticket: ranked?.game,
    difficulty: diff,
    puzzle,
    solution,
    board: [...puzzle],
    notes: createEmptyNotes(),
    selected: firstEmpty >= 0 ? firstEmpty : 0,
    mistakes: 0,
    hints: 0,
    seconds: 0,
    won: false,
  }
}

function loadSavedState(key) {
  const raw = read(key)
  if (!raw) return null
  try {
    const data = JSON.parse(raw)
    if (
      !data ||
      !DIFFICULTY_MAP[data.difficulty] ||
      !Array.isArray(data.puzzle) || data.puzzle.length !== 81 ||
      !Array.isArray(data.solution) || data.solution.length !== 81 ||
      !Array.isArray(data.board) || data.board.length !== 81 ||
      !Array.isArray(data.notes) || data.notes.length !== 81
    ) {
      return null
    }
    return {
      ticket: data.ticket,
      difficulty: data.difficulty,
      puzzle: data.puzzle,
      solution: data.solution,
      board: data.board,
      notes: data.notes.map(cell => (Array.isArray(cell) ? cell : [])),
      selected: typeof data.selected === 'number' && data.selected >= 0 && data.selected < 81 ? data.selected : 0,
      mistakes: Number.isFinite(data.mistakes) ? data.mistakes : 0,
      hints: Number.isFinite(data.hints) ? data.hints : 0,
      seconds: Number.isFinite(data.seconds) ? data.seconds : 0,
      won: Boolean(data.won),
    }
  } catch {
    return null
  }
}

function isPeer(a, b) {
  if (a < 0 || b < 0 || a === b) return false
  const r1 = Math.floor(a / 9)
  const c1 = a % 9
  const r2 = Math.floor(b / 9)
  const c2 = b % 9
  return (
    r1 === r2 ||
    c1 === c2 ||
    (Math.floor(r1 / 3) === Math.floor(r2 / 3) && Math.floor(c1 / 3) === Math.floor(c2 / 3))
  )
}

function VictoryDialog({ open, notice, difficulty, seconds, mistakes, hints, isNewRecord, bestTime, onNewGame, onClose }) {
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      const timer = setTimeout(() => {
        if (dialogRef.current && !dialogRef.current.open) {
          dialogRef.current.showModal()
        }
      }, 320)
      return () => clearTimeout(timer)
    }
    if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  const diffLabel = DIFFICULTY_MAP[difficulty]?.label || 'Trung bình'

  return (
    <dialog ref={dialogRef} className="sudoku-result" aria-labelledby="sudoku-win-title" onClose={onClose}>
      <button aria-label="Đóng kết quả" className="dismiss" onClick={() => dialogRef.current?.close()}>
        ×
      </button>
      <div className="trophy" aria-hidden="true">✦ 🏆 ✦</div>
      <h2 id="sudoku-win-title">Hoàn thành!</h2>
      <p>
        {isNewRecord
          ? `Kỷ lục mới ở mức ${diffLabel}!`
          : `Bạn đã giải xong bảng Sudoku mức ${diffLabel}.`}
      </p>
      <p role="status">{notice}</p>
      <dl className="sudoku-stats">
        <div>
          <dt>Thời gian</dt>
          <dd>{formatTime(seconds)}</dd>
        </div>
        <div className={mistakes > 0 ? 'stat-error' : ''}>
          <dt>Lỗi</dt>
          <dd>{mistakes}</dd>
        </div>
        <div>
          <dt>Gợi ý</dt>
          <dd>{hints}</dd>
        </div>
      </dl>
      {bestTime && (
        <div className="sudoku-best">
          <span>🏆 Kỷ lục ({diffLabel})</span>
          <span>{formatTime(bestTime)}</span>
        </div>
      )}
      <button className="primary" onClick={onNewGame}>
        ✦ Ván mới
      </button>
      <BackToLibrary />
    </dialog>
  )
}

export default function Sudoku({ player }) {
  const sound = useGameSounds('sudoku:sound', SOUND_FILES)
  const stateKey = sudokuKey(player)
  const initialSaved = useMemo(() => loadSavedState(stateKey) || loadSavedState('sudoku:state'), [stateKey])
  const [screen, setScreen] = useState(() => launch('tiep') && initialSaved && !initialSaved.won ? 'playing' : 'lobby')
  const [notice, setNotice] = useState('')
  const [selectedDiff, setSelectedDiff] = useState(() => initialSaved?.difficulty || 'medium')
  const [savedGame, setSavedGame] = useState(() => (initialSaved && !initialSaved.won ? initialSaved : null))
  const [game, setGame] = useState(() => initialSaved || null)
  const [notesMode, setNotesMode] = useState(false)
  const [paused, setPaused] = useState(false)
  const [history, setHistory] = useState([])
  const [hintInfo, setHintInfo] = useState(null)
  const [showVictory, setShowVictory] = useState(false)
  const [isNewRecord, setIsNewRecord] = useState(false)
  const [bestTime, setBestTime] = useState(() => getBestTime(initialSaved?.difficulty || 'medium'))

  const playerName = player?.name || 'Bạn'
  const difficulty = game?.difficulty || selectedDiff
  const puzzle = game?.puzzle || []
  const solution = game?.solution || []
  const board = game?.board || []
  const notes = game?.notes || []
  const selected = game?.selected ?? 0
  const mistakes = game?.mistakes ?? 0
  const hints = game?.hints ?? 0
  const seconds = game?.seconds ?? 0
  const won = game?.won ?? false

  // Sync best time when difficulty changes
  useEffect(() => {
    setBestTime(getBestTime(difficulty))
  }, [difficulty])

  // Auto-save state to localStorage when playing
  useEffect(() => {
    if (!game) return
    const serialized = JSON.stringify(game)
    save(stateKey, serialized)
    if (read(stateKey) === serialized && read('sudoku:state')) save('sudoku:state', '')
    setSavedGame(game.won ? null : game)
  }, [game])

  // Timer tick only while actively playing
  useEffect(() => {
    if (screen !== 'playing' || !game || paused || won) return
    const timer = setInterval(() => {
      setGame(prev => (!prev || prev.won ? prev : { ...prev, seconds: prev.seconds + 1 }))
    }, 1000)
    return () => clearInterval(timer)
  }, [screen, Boolean(game), paused, won])

  const conflicts = useMemo(() => (board.length === 81 ? getConflicts(board) : new Set()), [board])
  const remaining = useMemo(() => (board.length === 81 ? getRemainingCounts(board) : {}), [board])
  const selectedVal = board.length === 81 && selected >= 0 ? board[selected] : 0

  async function startNewGame(nextDifficulty = selectedDiff) {
    sound.play('flip')
    setScreen('loading')
    setShowVictory(false)
    setNotice('')
    const ranked = await post('sudoku/start', { difficulty: nextDifficulty }).catch(() => null)
    const fresh = createFreshState(nextDifficulty, ranked)
    setSelectedDiff(fresh.difficulty)
    setGame(fresh)
    setHistory([])
    setHintInfo(null)
    setPaused(false)
    setShowVictory(false)
    setIsNewRecord(false)
    setBestTime(getBestTime(fresh.difficulty))
    setScreen('playing')
  }

  function resumeSavedGame() {
    if (!savedGame) return
    sound.play('flip')
    setSelectedDiff(savedGame.difficulty)
    setGame(savedGame)
    setHistory([])
    setHintInfo(null)
    setPaused(false)
    setShowVictory(false)
    setIsNewRecord(false)
    setBestTime(getBestTime(savedGame.difficulty))
    setScreen('playing')
  }

  function returnToLobby() {
    sound.play('flip')
    setPaused(false)
    setShowVictory(false)
    setHintInfo(null)
    setScreen('lobby')
  }

  function restartCurrent() {
    sound.play('flip')
    const firstEmpty = puzzle.findIndex(v => v === 0)
    setGame(prev => ({
      ...prev,
      board: [...prev.puzzle],
      notes: createEmptyNotes(),
      selected: firstEmpty >= 0 ? firstEmpty : 0,
      mistakes: 0,
      hints: 0,
      seconds: 0,
      won: false,
    }))
    setHistory([])
    setHintInfo(null)
    setPaused(false)
    setShowVictory(false)
    setIsNewRecord(false)
  }

  function pushUndo(prev) {
    setHistory(h => [...h.slice(-49), { board: prev.board, notes: prev.notes }])
  }

  function handleWin(finalSeconds, diff, solved) {
    if (game.ticket) {
      setNotice('Đang lưu điểm…')
      post('sudoku/finish', { game: game.ticket, board: solved.join('') })
        .then(({ points }) => setNotice('Đã ghi ' + points + ' điểm vào bảng xếp hạng.'))
        .catch(() => setNotice('Chưa lưu được điểm lên bảng xếp hạng.'))
    } else setNotice('Ván ngoại tuyến chỉ lưu kỷ lục trên máy.')
    sound.play('win', 0.15)
    const record = saveBestTime(diff, finalSeconds)
    setIsNewRecord(record)
    setBestTime(getBestTime(diff))
    setShowVictory(true)
  }

  function enterDigit(digit) {
    if (paused || won || selected < 0) return
    if (puzzle[selected] !== 0) return

    if (notesMode) {
      if (board[selected] !== 0) return
      sound.play('flip')
      pushUndo(game)
      setHintInfo(null)
      setGame(prev => ({
        ...prev,
        notes: toggleNote(prev.notes, selected, digit),
      }))
      return
    }

    if (board[selected] === digit) return

    pushUndo(game)
    setHintInfo(null)
    const nextBoard = [...board]
    nextBoard[selected] = digit
    const nextNotes = clearPeerNotes(notes, selected, digit)
    const isWrong = solution[selected] !== digit
    const nextMistakes = isWrong ? mistakes + 1 : mistakes
    const solvedNow = !isWrong && isSolved(nextBoard, solution)

    if (isWrong) {
      sound.play('miss')
    } else if (!solvedNow) {
      sound.play('match')
    }

    setGame(prev => ({
      ...prev,
      board: nextBoard,
      notes: nextNotes,
      mistakes: nextMistakes,
      won: solvedNow,
    }))

    if (solvedNow) {
      handleWin(seconds, difficulty, nextBoard)
    }
  }

  function eraseCell() {
    if (paused || won || selected < 0) return
    if (puzzle[selected] !== 0) return
    if (board[selected] === 0 && notes[selected].length === 0) return

    sound.play('flip')
    pushUndo(game)
    setHintInfo(null)
    const nextBoard = [...board]
    nextBoard[selected] = 0
    const nextNotes = notes.map((cell, i) => (i === selected ? [] : cell))
    setGame(prev => ({
      ...prev,
      board: nextBoard,
      notes: nextNotes,
    }))
  }

  function undoMove() {
    if (paused || won || history.length === 0) return
    sound.play('flip')
    const last = history[history.length - 1]
    setHistory(h => h.slice(0, -1))
    setHintInfo(null)
    setGame(prev => ({
      ...prev,
      board: last.board,
      notes: last.notes,
    }))
  }

  function applyHint() {
    if (paused || won) return
    const hint = getHint(board, solution, selected)
    if (!hint) return

    pushUndo(game)
    const nextBoard = [...board]
    nextBoard[hint.index] = hint.digit
    const nextNotes = clearPeerNotes(notes, hint.index, hint.digit)
    const solvedNow = isSolved(nextBoard, solution)

    if (!solvedNow) {
      sound.play('match')
    }

    setHintInfo(hint)
    setGame(prev => ({
      ...prev,
      board: nextBoard,
      notes: nextNotes,
      selected: hint.index,
      hints: prev.hints + 1,
      won: solvedNow,
    }))

    if (solvedNow) {
      handleWin(seconds, difficulty, nextBoard)
    }
  }

  function fillAutoNotes() {
    if (paused || won) return
    sound.play('flip')
    pushUndo(game)
    const nextNotes = board.map((val, idx) => (val === 0 ? getCandidates(board, idx) : []))
    setGame(prev => ({
      ...prev,
      notes: nextNotes,
    }))
  }

  // Keyboard support
  useEffect(() => {
    function onKeyDown(e) {
      if (screen !== 'playing' || !game || showVictory) return
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return

      const key = e.key
      if ((e.ctrlKey || e.metaKey) && key.toLowerCase() === 'z') {
        e.preventDefault()
        undoMove()
        return
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return

      if (key >= '1' && key <= '9') {
        e.preventDefault()
        enterDigit(Number(key))
        return
      }

      if (key === 'Backspace' || key === 'Delete' || key === '0') {
        e.preventDefault()
        eraseCell()
        return
      }

      const lower = key.toLowerCase()
      if (lower === 'n') {
        e.preventDefault()
        setNotesMode(m => !m)
        return
      }
      if (lower === 'h') {
        e.preventDefault()
        applyHint()
        return
      }
      if (lower === 'z') {
        e.preventDefault()
        undoMove()
        return
      }
      if (lower === 'p') {
        e.preventDefault()
        if (!won) setPaused(p => !p)
        return
      }

      // Navigation: Arrow keys / WASD
      let dr = 0
      let dc = 0
      if (key === 'ArrowUp' || lower === 'w') dr = -1
      else if (key === 'ArrowDown' || lower === 's') dr = 1
      else if (key === 'ArrowLeft' || lower === 'a') dc = -1
      else if (key === 'ArrowRight' || lower === 'd') dc = 1

      if (dr !== 0 || dc !== 0) {
        e.preventDefault()
        setGame(prev => {
          const cur = prev.selected >= 0 ? prev.selected : 0
          const r = (Math.floor(cur / 9) + dr + 9) % 9
          const c = (cur % 9 + dc + 9) % 9
          return { ...prev, selected: r * 9 + c }
        })
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  const diffLabel = DIFFICULTY_MAP[difficulty]?.label || 'Trung bình'

  if (screen === 'loading') return <main role="status">Đang tạo đề Sudoku…</main>
  if (screen === 'lobby' || !game) {
    const savedLabel = savedGame ? DIFFICULTY_MAP[savedGame.difficulty]?.label || 'Trung bình' : ''
    return (
      <main className="sudoku-lobby" onClickCapture={sound.enabled ? sound.prepare : undefined}>
        <section className="sudoku-lobby-card" aria-label="Chọn chế độ chơi Sudoku">
          <div className="sudoku-lobby-head">
            <div>
              <small>✦ LOGIC · 1 NGƯỜI</small>
              <h1>Sudoku</h1>
            </div>
            <SoundButton sound={sound} />
          </div>
          <p className="sudoku-lobby-desc">
            Điền số 1–9 sao cho mỗi hàng, cột và ô vuông 3×3 đều đủ chín chữ số không trùng nhau. Chọn mức độ để bắt đầu!
          </p>

          <span className="sudoku-lobby-label">Chọn mức độ chơi</span>
          <div className="sudoku-lobby-grid" role="group" aria-label="Độ khó">
            {DIFFICULTIES.map(d => {
              const best = getBestTime(d.id)
              return (
                <button
                  key={d.id}
                  type="button"
                  className="sudoku-diff-card"
                  aria-pressed={d.id === selectedDiff}
                  onClick={() => {
                    sound.play('flip')
                    setSelectedDiff(d.id)
                  }}
                >
                  <strong>{d.label}</strong>
                  <span className="sudoku-diff-meta">
                    {d.clues} ô có sẵn{best ? ` · 🏆 ${formatTime(best)}` : ''}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="sudoku-lobby-actions">
            <button type="button" className="sudoku-start-btn" onClick={() => startNewGame(selectedDiff)}>
              ▶ Bắt đầu chơi
            </button>
            {savedGame && (
              <button type="button" className="sudoku-resume-btn" onClick={resumeSavedGame}>
                ↻ Tiếp tục ván đang chơi ({savedLabel} · {formatTime(savedGame.seconds)})
              </button>
            )}
          </div>

          <div className="sudoku-lobby-footer">
            <BackToLibrary />
          </div>
        </section>
      </main>
    )
  }

  return (
    <main className="sudoku" onClickCapture={sound.enabled ? sound.prepare : undefined}>
      <aside>
        <small>✦ LOGIC · 1 NGƯỜI</small>
        <h1>Sudoku</h1>
        <p>Điền số 1–9 sao cho mỗi hàng, cột và ô vuông 3×3 đều đủ chín chữ số không trùng nhau.</p>

        <div className="sudoku-levels" role="group" aria-label="Độ khó">
          {DIFFICULTIES.map(d => (
            <button
              key={d.id}
              aria-pressed={d.id === difficulty}
              onClick={() => d.id !== difficulty && startNewGame(d.id)}
            >
              {d.label}
            </button>
          ))}
        </div>

        <dl className="sudoku-stats">
          <div>
            <dt>Thời gian</dt>
            <dd>{formatTime(seconds)}</dd>
          </div>
          <div className={mistakes > 0 ? 'stat-error' : ''}>
            <dt>Lỗi</dt>
            <dd>{mistakes}</dd>
          </div>
          <div>
            <dt>Gợi ý</dt>
            <dd>{hints}</dd>
          </div>
        </dl>

        <div className="sudoku-aside-actions">
          <button className="primary" onClick={() => startNewGame(difficulty)}>
            ✦ Ván mới
          </button>
          <button onClick={restartCurrent}>↻ Chơi lại</button>
        </div>

        <button type="button" className="sudoku-change-btn" onClick={returnToLobby}>
          ← Chọn mức khác
        </button>

        <div className="sudoku-best">
          <span>🏆 Kỷ lục ({diffLabel})</span>
          <span>{bestTime ? formatTime(bestTime) : 'Chưa có'}</span>
        </div>

        <p className="sudoku-shortcuts">
          Phím tắt: <kbd>↑↓←→</kbd> / <kbd>WASD</kbd> di chuyển · <kbd>1–9</kbd> điền số · <kbd>N</kbd> ghi chú ·{' '}
          <kbd>H</kbd> gợi ý · <kbd>Z</kbd> hoàn tác · <kbd>Del</kbd> xóa.
        </p>
      </aside>

      <section className="sudoku-panel" aria-label="Bàn chơi Sudoku">
        <div className="sudoku-topbar">
          <span className="sudoku-player">{playerName}</span>
          <div className="sudoku-topbar-right">
            <button
              className="sudoku-pause-btn"
              onClick={() => !won && setPaused(p => !p)}
              disabled={won}
              aria-pressed={paused}
            >
              {paused ? '▶ Tiếp tục' : '⏸ Tạm dừng'}
            </button>
            <SoundButton sound={sound} />
          </div>
        </div>

        <div className="sudoku-board-wrap">
          <div className="sudoku-grid" role="grid" aria-label="Lưới Sudoku 9x9">
            {board.map((val, idx) => {
              const r = Math.floor(idx / 9)
              const c = idx % 9
              const given = puzzle[idx] !== 0
              const isSelected = idx === selected
              const peer = isPeer(idx, selected)
              const sameNum = !isSelected && selectedVal !== 0 && val === selectedVal
              const isConflict = conflicts.has(idx) || (!given && val !== 0 && val !== solution[idx])
              const isHinted = hintInfo?.index === idx

              const classes = ['sudoku-cell']
              if (c === 2 || c === 5) classes.push('box-right')
              if (r === 2 || r === 5) classes.push('box-bottom')
              if (c === 8) classes.push('col-last')
              if (r === 8) classes.push('row-last')
              if (given) classes.push('given')
              else if (val !== 0) classes.push('entered')
              if (peer) classes.push('peer')
              if (sameNum) classes.push('same-num')
              if (isHinted) classes.push('hinted')
              if (isConflict) classes.push('conflict')
              if (isSelected) classes.push('selected')

              const cellNotes = notes[idx]

              return (
                <button
                  key={idx}
                  type="button"
                  role="gridcell"
                  className={classes.join(' ')}
                  aria-selected={isSelected}
                  aria-label={`Hàng ${r + 1} cột ${c + 1}${val ? `, số ${val}` : ', trống'}${given ? ', cố định' : ''}`}
                  onClick={() => setGame(prev => ({ ...prev, selected: idx }))}
                >
                  {val !== 0 ? (
                    val
                  ) : cellNotes.length > 0 ? (
                    <span className="sudoku-notes" aria-hidden="true">
                      {DIGITS.map(d => (
                        <span key={d} className={selectedVal === d ? 'note-match' : ''}>
                          {cellNotes.includes(d) ? d : ''}
                        </span>
                      ))}
                    </span>
                  ) : null}
                </button>
              )
            })}
          </div>

          {paused && !won && (
            <div className="sudoku-paused-overlay" role="status">
              <p>⏸ Trò chơi đang tạm dừng</p>
              <button onClick={() => setPaused(false)}>▶ Tiếp tục</button>
            </div>
          )}
        </div>

        {hintInfo && (
          <div className="sudoku-hint-banner" role="status">
            <span>💡 {hintInfo.reason}</span>
            <button aria-label="Đóng gợi ý" onClick={() => setHintInfo(null)}>
              ×
            </button>
          </div>
        )}

        <div className="sudoku-tools" role="toolbar" aria-label="Công cụ">
          <button
            type="button"
            aria-pressed={notesMode}
            onClick={() => setNotesMode(m => !m)}
            disabled={paused || won}
          >
            <span className="sudoku-badge">{notesMode ? 'BẬT' : 'TẮT'}</span>
            <span className="tool-icon" aria-hidden="true">✎</span>
            Ghi chú
          </button>
          <button type="button" onClick={eraseCell} disabled={paused || won}>
            <span className="tool-icon" aria-hidden="true">⌫</span>
            Xóa
          </button>
          <button type="button" onClick={undoMove} disabled={paused || won || history.length === 0}>
            <span className="tool-icon" aria-hidden="true">↶</span>
            Hoàn tác
          </button>
          <button type="button" onClick={applyHint} disabled={paused || won}>
            <span className="tool-icon" aria-hidden="true">💡</span>
            Gợi ý
          </button>
          <button type="button" onClick={fillAutoNotes} disabled={paused || won}>
            <span className="tool-icon" aria-hidden="true">▦</span>
            Điền ghi chú
          </button>
        </div>

        <div className="sudoku-numpad" role="group" aria-label="Bàn phím số">
          {DIGITS.map(d => {
            const left = remaining[d] ?? 0
            const done = left <= 0
            return (
              <button
                key={d}
                type="button"
                className={`${done ? 'done' : ''} ${notesMode ? 'notes-active' : ''}`.trim()}
                disabled={paused || won}
                aria-label={`Số ${d}, còn ${Math.max(0, left)} ô`}
                onClick={() => enterDigit(d)}
              >
                <span className="num-digit">{d}</span>
                <span className="num-left">{Math.max(0, left)}</span>
              </button>
            )
          })}
        </div>
      </section>

      <VictoryDialog
        notice={notice}
        open={showVictory}
        difficulty={difficulty}
        seconds={seconds}
        mistakes={mistakes}
        hints={hints}
        isNewRecord={isNewRecord}
        bestTime={bestTime}
        onNewGame={() => startNewGame(difficulty)}
        onClose={() => setShowVictory(false)}
      />
    </main>
  )
}
