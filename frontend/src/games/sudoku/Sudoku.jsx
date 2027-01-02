import { launch, sudokuKey } from '../../returnPlay'
import ModeButton from '../../ModeButton'
import { askUser } from '../../ask'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { read, save } from '../../storage'
import { post } from '../../site'
import useGameSounds from '../../useGameSounds'
import SoundButton from '../../SoundButton'
import BackToLibrary from '../../BackToLibrary'
import StartScreen, { Choices } from '../../StartScreen'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import miss from '../memory/audio/miss.mp3'
import win from '../memory/audio/win.mp3'
import { DIFFICULTIES, DIFFICULTY_MAP, ENGINES, KINDS, KIND_MAP, cluesOf } from './engine'
import './sudoku.css'
import Duel from './Duel'
import { startCode } from '../../rooms'

const SOUND_FILES = { flip, match, miss, win }
const BEST_PREFIX = 'sudoku:best:'
// Kỷ lục của bàn 9×9 giữ khóa cũ để không mất.
const bestKey = (kind, difficulty) => BEST_PREFIX + (kind === 'classic' ? '' : kind + ':') + difficulty

function formatTime(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds || 0))
  const mins = Math.floor(s / 60)
  const secs = s % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

function getBestTime(kind, difficulty) {
  const raw = read(bestKey(kind, difficulty))
  const num = Number(raw)
  return Number.isFinite(num) && num > 0 ? num : null
}

function saveBestTime(kind, difficulty, seconds) {
  const prev = getBestTime(kind, difficulty)
  if (!prev || seconds < prev) {
    save(bestKey(kind, difficulty), String(seconds))
    return true
  }
  return false
}

function createFreshState(kind, difficulty, ranked) {
  const engine = ENGINES[kind]
  const diff = DIFFICULTY_MAP[difficulty] ? difficulty : 'medium'
  const { puzzle, solution } = ranked ? { puzzle: ranked.puzzle, solution: engine.solveBoard(ranked.puzzle) } : engine.generatePuzzle(diff)
  const firstEmpty = puzzle.findIndex(v => v === 0)
  return {
    kind,
    ticket: ranked?.game,
    difficulty: diff,
    puzzle,
    solution,
    board: [...puzzle],
    notes: engine.createEmptyNotes(),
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
    const kind = data?.kind || 'classic', cells = KIND_MAP[kind]?.size ** 2
    if (
      !data || !cells ||
      !DIFFICULTY_MAP[data.difficulty] ||
      !Array.isArray(data.puzzle) || data.puzzle.length !== cells ||
      !Array.isArray(data.solution) || data.solution.length !== cells ||
      !Array.isArray(data.board) || data.board.length !== cells ||
      !Array.isArray(data.notes) || data.notes.length !== cells
    ) {
      return null
    }
    return {
      kind,
      ticket: data.ticket,
      difficulty: data.difficulty,
      puzzle: data.puzzle,
      solution: data.solution,
      board: data.board,
      notes: data.notes.map(cell => (Array.isArray(cell) ? cell : [])),
      selected: typeof data.selected === 'number' && data.selected >= 0 && data.selected < cells ? data.selected : 0,
      mistakes: Number.isFinite(data.mistakes) ? data.mistakes : 0,
      hints: Number.isFinite(data.hints) ? data.hints : 0,
      seconds: Number.isFinite(data.seconds) ? data.seconds : 0,
      won: Boolean(data.won),
      replay: Boolean(data.replay),
    }
  } catch {
    return null
  }
}

function VictoryDialog({ open, notice, kind, difficulty, seconds, mistakes, hints, isNewRecord, bestTime, onNewGame, onClose }) {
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

  const diffLabel = KIND_MAP[kind].label + ' · ' + (DIFFICULTY_MAP[difficulty]?.label || 'Trung bình')

  return (
    <dialog ref={dialogRef} className="sudoku-result" aria-labelledby="sudoku-win-title" onClose={onClose}>
      <button aria-label="Đóng kết quả" className="dismiss" onClick={() => dialogRef.current?.close()}>
        ×
      </button>
      <div className="trophy" aria-hidden="true">✦ 🏆 ✦</div>
      <h2 id="sudoku-win-title">Hoàn thành!</h2>
      <p>
        {isNewRecord
          ? `Kỷ lục mới ở ${diffLabel}!`
          : `Bạn đã giải xong bảng Sudoku ${diffLabel}.`}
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
  const [selectedKind, setSelectedKind] = useState(() => initialSaved?.kind || 'classic')
  const [selectedDiff, setSelectedDiff] = useState(() => initialSaved?.difficulty || 'medium')
  const [savedGame, setSavedGame] = useState(() => (initialSaved && !initialSaved.won ? initialSaved : null))
  const [game, setGame] = useState(() => initialSaved || null)
  const [notesMode, setNotesMode] = useState(false)
  const [checkAnswer, setCheckAnswer] = useState(() => read('sudoku:checkAnswer') !== 'false')
  const [paused, setPaused] = useState(false)
  const [history, setHistory] = useState([])
  const [hintInfo, setHintInfo] = useState(null)
  const [showVictory, setShowVictory] = useState(false)
  const [isNewRecord, setIsNewRecord] = useState(false)
  const [bestTime, setBestTime] = useState(() => getBestTime(initialSaved?.kind || 'classic', initialSaved?.difficulty || 'medium'))

  // Có link mời hoặc đang giữ ghế thì vào thẳng phòng đua.
  const [duel, setDuel] = useState(() => startCode('sudoku') ? 'in' : '')
  const [mode, setMode] = useState('solo')
  const playerName = player?.name || 'Bạn'
  const difficulty = game?.difficulty || selectedDiff
  const kind = game?.kind || selectedKind
  const engine = ENGINES[kind], size = engine.size
  const { boxRows, boxCols, diagonal } = KIND_MAP[kind]
  const digits = Array.from({ length: size }, (_, i) => i + 1)
  const { clearPeerNotes, createEmptyNotes, getCandidates, getConflicts, getHint, getRemainingCounts, isPeer, isSolved, toggleNote } = engine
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
    setBestTime(getBestTime(kind, difficulty))
  }, [kind, difficulty])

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

  const conflicts = useMemo(() => (board.length === size * size ? getConflicts(board) : new Set()), [board])
  const remaining = useMemo(() => (board.length === size * size ? getRemainingCounts(board) : {}), [board])
  const selectedVal = board.length === size * size && selected >= 0 ? board[selected] : 0

  async function startNewGame(nextDifficulty = selectedDiff, nextKind = kind) {
    sound.play('flip')
    setScreen('loading')
    setShowVictory(false)
    setNotice('')
    // Chỉ bàn 9×9 thường được máy chủ ra đề và tính điểm xếp hạng.
    const ranked = nextKind === 'classic' ? await post('sudoku/start', { difficulty: nextDifficulty }).catch(() => null) : null
    const fresh = createFreshState(nextKind, nextDifficulty, ranked)
    setSelectedDiff(fresh.difficulty)
    setGame(fresh)
    setHistory([])
    setHintInfo(null)
    setPaused(false)
    setShowVictory(false)
    setIsNewRecord(false)
    setBestTime(getBestTime(fresh.kind, fresh.difficulty))
    setScreen('playing')
  }

  // Bỏ ván đang chơi dở thì phải hỏi lại.
  const candidates = notesMode && !paused && !won && selected>=0 && board[selected]===0
    ? getCandidates(board,selected) : null
  const mayDrop = async text => won || !(history.length || seconds > 5) || await askUser(text)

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
    setBestTime(getBestTime(savedGame.kind, savedGame.difficulty))
    setScreen('playing')
  }

  function returnToLobby() {
    setSelectedKind(kind)
    setSelectedDiff(difficulty)
    sound.play('flip')
    setPaused(false)
    setShowVictory(false)
    setHintInfo(null)
    setScreen('lobby')
  }

  async function restartCurrent() {
    if (!await mayDrop('Xóa hết số đã điền và làm lại đề này?')) return
    sound.play('flip')
    const firstEmpty = puzzle.findIndex(v => v === 0)
    setGame(prev => ({
      ...prev,
      board: [...prev.puzzle],
      notes: createEmptyNotes(),
      selected: firstEmpty >= 0 ? firstEmpty : 0,
      mistakes: 0,
      hints: 0,
      // Làm lại giữa chừng thì đồng hồ chạy tiếp; giải lại đề đã biết đáp án thì không tính điểm hay kỷ lục.
      seconds: prev.won ? 0 : prev.seconds,
      replay: prev.won || prev.replay,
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
    if (game.replay) setNotice('Bạn đã giải đề này trước đó nên lần này không tính điểm và kỷ lục.')
    else if (game.ticket) {
      setNotice('Đang lưu điểm…')
      post('sudoku/finish', { game: game.ticket, board: solved.join('') })
        .then(({ points }) => setNotice('Đã ghi ' + points + ' điểm vào bảng xếp hạng.'))
        .catch(() => setNotice('Chưa lưu được điểm lên bảng xếp hạng.'))
    } else setNotice(kind === 'classic' ? 'Ván ngoại tuyến chỉ lưu kỷ lục trên máy.' : 'Bàn 6×6 và Sudoku X chỉ lưu kỷ lục trên máy.')
    sound.play('win', 0.15)
    const record = !game.replay && saveBestTime(kind, diff, finalSeconds)
    setIsNewRecord(record)
    setBestTime(getBestTime(kind, diff))
    setShowVictory(true)
  }

  function enterDigit(digit, forceNote = false) {
    if (paused || won || selected < 0) return
    if (puzzle[selected] !== 0) return

    if (notesMode || forceNote) {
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

      if (e.shiftKey && /^Digit[1-9]$/.test(e.code)) {
        const d = Number(e.code.slice(5))
        if (d <= size) {
          e.preventDefault()
          enterDigit(d, true)
          return
        }
      }

      if (key >= '1' && key <= String(size)) {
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
          const r = (Math.floor(cur / size) + dr + size) % size
          const c = (cur % size + dc + size) % size
          return { ...prev, selected: r * size + c }
        })
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  const diffLabel = KIND_MAP[kind].label + ' · ' + (DIFFICULTY_MAP[difficulty]?.label || 'Trung bình')

  if (duel === 'in') return <Duel difficulty={selectedDiff} back={() => setDuel('')}/>
  if (screen === 'loading') return <main role="status">Đang tạo đề Sudoku…</main>
  if (screen === 'lobby' || !game) {
    const best = getBestTime(selectedKind, selectedDiff)
    const start = async () => {
      if (mode === 'duel') return setDuel('in')
      if (savedGame && !await askUser('Bỏ ván đang chơi dở để bắt đầu ván mới?')) return
      startNewGame(selectedDiff, selectedKind)
    }
    return <StartScreen path="sudoku" start={start} label={mode === 'duel' ? '🌐 Vào sảnh đua' : savedGame ? '✦ Ván mới' : undefined}>
      <Choices title="Chế độ" options={[['solo', 'Một mình'], ['duel', 'Đua 2 người', 'Cùng một đề 9×9']]} value={mode} onChange={setMode}/>
      {mode === 'solo' && savedGame && <button type="button" className="primary" onClick={resumeSavedGame}>
        ▶ Chơi tiếp · {KIND_MAP[savedGame.kind].label} {DIFFICULTY_MAP[savedGame.difficulty].label} · {formatTime(savedGame.seconds)}</button>}
      {mode === 'solo' && <Choices title="Kiểu bàn" value={selectedKind} onChange={setSelectedKind} options={KINDS.map(k => [k.id, k.label, k.note])}/>}
      <Choices title="Độ khó" value={selectedDiff} onChange={setSelectedDiff} columns={2}
        options={DIFFICULTIES.map(d => [d.id, d.label, cluesOf(selectedKind, d.id) + ' ô có sẵn'])}/>
      <p className="entry-note">🏆 {best ? 'Kỷ lục: ' + formatTime(best) : 'Chưa có kỷ lục ở mức này'}</p>
      <p className="entry-note entry-link"><a href="/thu-thach/sudoku">📅 Đề chung hôm nay, mỗi người một lượt</a></p>
    </StartScreen>
  }

  return (
    <main className="sudoku" onClickCapture={sound.enabled ? sound.prepare : undefined}>
      <aside>
        <small>✦ LOGIC · 1 NGƯỜI</small>
        <h1>Sudoku</h1>
        <p>Điền số 1–{size} sao cho mỗi hàng, cột và khối {boxRows}×{boxCols}{diagonal ? ', cả hai đường chéo,' : ''} đều đủ các số, không trùng nhau.</p>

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
          <button className="primary" onClick={async () => await mayDrop('Bỏ ván đang chơi dở để bắt đầu ván mới?') && startNewGame(difficulty)}>
            ✦ Ván mới
          </button>
          <button onClick={restartCurrent}>↻ Chơi lại</button>
        </div>

        <ModeButton onClick={returnToLobby}>
          ⚙ Đổi chế độ
        </ModeButton>

        <div className="sudoku-best">
          <span>🏆 Kỷ lục ({diffLabel})</span>
          <span>{bestTime ? formatTime(bestTime) : 'Chưa có'}</span>
        </div>

        <p className="sudoku-shortcuts">
          Phím tắt: <kbd>↑↓←→</kbd> / <kbd>WASD</kbd> di chuyển · <kbd>1–{size}</kbd> điền số · <kbd>Shift+1–{size}</kbd> ghi chú nhanh · <kbd>N</kbd> bật ghi chú ·{' '}
          <kbd>H</kbd> gợi ý · <kbd>Z</kbd> hoàn tác · <kbd>P</kbd> tạm dừng · <kbd>Del</kbd> xóa.
        </p>
      </aside>

      <section className="sudoku-panel" aria-label="Bàn chơi Sudoku">
        <div className="sudoku-topbar">
          <span className="sudoku-player">{playerName}</span>
          <div className="sudoku-topbar-right">
            <button
              type="button"
              className="sudoku-pause-btn"
              aria-pressed={checkAnswer}
              onClick={() => { const next = !checkAnswer; setCheckAnswer(next); save('sudoku:checkAnswer', String(next)) }}
              title="Bật để báo đỏ ngay khi điền khác đáp án; tắt để chỉ báo trùng hàng/cột/khối"
            >
              {checkAnswer ? '✓ Báo sai' : 'Chỉ báo trùng'}
            </button>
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
          <div className="sudoku-grid" role="grid" aria-label={`Lưới Sudoku ${size}×${size}`} style={{ '--size': size, '--note-cols': boxCols }}>
            {board.map((val, idx) => {
              const r = Math.floor(idx / size)
              const c = idx % size
              const given = puzzle[idx] !== 0
              const isSelected = idx === selected
              const peer = isPeer(idx, selected)
              const sameNum = !isSelected && selectedVal !== 0 && val === selectedVal
              const isConflict = conflicts.has(idx) || (checkAnswer && !given && val !== 0 && val !== solution[idx])
              const isHinted = hintInfo?.index === idx

              const classes = ['sudoku-cell']
              if (c < size - 1 && (c + 1) % boxCols === 0) classes.push('box-right')
              if (r < size - 1 && (r + 1) % boxRows === 0) classes.push('box-bottom')
              if (c === size - 1) classes.push('col-last')
              if (r === size - 1) classes.push('row-last')
              if (diagonal && (r === c || r + c === size - 1)) classes.push('diagonal')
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
                      {digits.map(d => (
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

        <div className="sudoku-numpad" role="group" aria-label="Bàn phím số" style={{ '--size': size }}>
          {digits.map(d => {
            const left = remaining[d] ?? 0
            const done = left <= 0
            return (
              <button
                key={d}
                type="button"
                className={`${done ? 'done' : ''} ${notesMode ? 'notes-active' : ''}${candidates?.includes(d) ? ' possible-digit' : ''}`.trim()}
                disabled={paused || won}
                aria-label={`Số ${d}, còn ${Math.max(0, left)} ô${candidates?.includes(d)?', có thể ghi chú':''}`}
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
        kind={kind}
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
