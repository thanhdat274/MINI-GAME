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
  stepClue,
  getActiveEntry,
  countProgress,
} from './rules.mjs'
import { Answers, ClueBar, ClueList, Grid, Keys, useTyping } from './Board'
import './crossword.css'

function formatTime(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds || 0))
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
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
  const [mode, setMode] = useState('free')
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
    if (mode === 'daily') return location.assign('/thu-thach/crossword')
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

  useTyping(playing && game.status === 'playing', setGame, handleInputLetter, handleBackspace)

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
        <Choices title="Chế độ" value={mode} onChange={setMode} options={[
          ['free', 'Theo chủ đề', PUZZLES.length + ' bộ, tự lưu chữ đang điền'],
          ['daily', 'Ô chữ hôm nay', 'Một đề chung, có xếp hạng'],
        ]} />
        {mode === 'free' && <Choices
          title={`Chọn chủ đề (${totalSolved}/${PUZZLES.length} ★)`}
          options={puzzleOptions}
          value={choice}
          onChange={setChoice}
          columns={2}
        />}
        {mode === 'free' && drafts[choice] && (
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
          <ClueBar entry={activeEntry} step={delta => setGame(cur => stepClue(cur, delta))} />
        )}

        {/* Lưới ô chữ */}
        <Grid game={game} setGame={setGame} />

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
              <ClueList game={game} active={activeEntry} pick={next => { setGame(next); setShowClues(false) }} />
            )}

            {!showClues && <Keys letter={handleInputLetter} back={handleBackspace} />}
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

            <Answers entries={game.puzzle.entries} />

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
