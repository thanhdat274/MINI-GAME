import {startCode} from '../../rooms'
const Competition = React.lazy(()=>import('../../Competition'))
import React, { useEffect, useRef, useState } from 'react'
import { askUser } from '../../ask'
import ModeButton from '../../ModeButton'
import { finishGame } from '../../results'
import SoundButton from '../../SoundButton'
import StartScreen, { Choices } from '../../StartScreen'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import { LEVEL_NAMES, TOPICS } from './questions.mjs'
import {
  LADDER_PRIZES,
  OPTION_LETTERS,
  QUESTION_TIME,
  SAFE_MILESTONES,
  TOTAL_QUESTIONS,
  freshQuiz,
  nextQuestion,
  selectAnswer,
  survivorsCount,
  timeoutQuestion,
  useLifeline,
} from './rules.mjs'
import './quiz.css'

const MODES = [
  ['arena', '🔔 Đấu trường 20 người', 'Sống sót cùng 19 thí sinh'],
  ['ladder', '🏆 Leo mốc 15 câu', '3 trợ giúp · Mốc 5 & 10'],
]

const TOPIC_OPTIONS = TOPICS.map(t => [t.id, `${t.icon} ${t.short}`])

function statsKeyOf(player) {
  return JSON.stringify(['quiz-stats', player?.type || 'guest', player?.name || ''])
}

function loadStats(key) {
  try {
    const raw = JSON.parse(read(key))
    return {
      bestScore: Number(raw?.bestScore) || 0,
      bellWins: Number(raw?.bellWins) || 0,
    }
  } catch {
    return { bestScore: 0, bellWins: 0 }
  }
}

export default function Quiz({ player }) {
  const [online,setOnline]=useState(()=>Boolean(startCode('quiz')))
  const [mode, setMode] = useState('arena')
  const [topic, setTopic] = useState('all')
  const [started, setStarted] = useState(false)
  const [state, setState] = useState(null)
  const [timeLeft, setTimeLeft] = useState(QUESTION_TIME.arena)

  const sound = useSounds('quiz')
  const key = statsKeyOf(player)
  const [stats, setStats] = useState(() => loadStats(key))
  const reportedRef = useRef(false)

  useEffect(() => {
    setStats(loadStats(key))
  }, [key])

  const maxTime = QUESTION_TIME[state?.mode || mode] || 15
  const currentQ = state?.questions?.[state.at]

  function startRun(runMode = mode, runTopic = topic) {
    reportedRef.current = false
    const next = freshQuiz({
      mode: runMode,
      topic: runTopic,
      playerName: player?.name || 'Bạn',
    })
    setState(next)
    setTimeLeft(QUESTION_TIME[next.mode])
    setStarted(true)
    sound.play('flip')
  }

  async function leaveToMenu() {
    const inProgress = state && state.phase !== 'done'
    if (inProgress && !(await askUser('Bỏ lượt đang chơi để chọn chế độ khác?'))) return
    setStarted(false)
    setState(null)
    window.scrollTo(0, 0)
  }

  // Đồng hồ đếm ngược cho mỗi câu hỏi
  useEffect(() => {
    if (!started || !state || state.phase !== 'question') return
    let last = performance.now()
    const id = setInterval(() => {
      const now = performance.now()
      const dt = (now - last) / 1000
      last = now
      if (document.hidden || document.querySelector('.cv-ask')) return
      setTimeLeft(prev => {
        const next = Math.max(0, prev - dt)
        if (next === 0 && prev > 0) {
          sound.play('miss')
          setState(curr => (curr && curr.phase === 'question' ? timeoutQuestion(curr) : curr))
        }
        return next
      })
    }, 100)
    return () => clearInterval(id)
  }, [started, state?.phase, state?.at, currentQ?.id])

  // Ghi nhận kết quả & kỷ lục khi kết thúc ván
  useEffect(() => {
    if (!state || state.phase !== 'done' || reportedRef.current) return
    reportedRef.current = true
    const result = state.bellWon ? 1 : state.correctCount >= 5 ? 0 : -1
    finishGame('quiz', result)
    sound.play(state.bellWon ? 'win' : 'miss')

    setStats(prev => {
      const next = {
        bestScore: Math.max(prev.bestScore, state.score),
        bellWins: prev.bellWins + (state.bellWon ? 1 : 0),
      }
      save(key, JSON.stringify(next))
      return next
    })
  }, [state?.phase])

  function handleAnswer(idx) {
    if (!state || state.phase !== 'question') return
    if (state.hiddenOptions.includes(idx)) return
    const next = selectAnswer(state, idx, timeLeft)
    setState(next)
    sound.play(next.lastCorrect ? 'match' : 'miss')
  }

  function handleLifeline(name) {
    if (!state || !state.lifelines[name]) return
    const next = useLifeline(state, name)
    if (next === state) return
    setState(next)
    sound.play('flip')
    if (name === 'skip') {
      setTimeLeft(QUESTION_TIME[next.mode])
    }
  }

  function handleNext() {
    if (!state || state.phase !== 'reveal') return
    const next = nextQuestion(state)
    setState(next)
    if (next.phase === 'question') {
      setTimeLeft(QUESTION_TIME[next.mode])
      sound.play('flip')
    }
  }

  // Phím tắt 1-4 (hoặc A-D) để chọn đáp án, Enter/Space để qua câu tiếp
  useEffect(() => {
    if (!started || !state || state.phase === 'done') return
    const onKeyDown = e => {
      if (document.querySelector('.cv-ask, dialog[open]')) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return

      if (state.phase === 'question') {
        const idxMap = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3 }
        const idx = idxMap[e.key.toLowerCase()]
        if (idx !== undefined && !state.hiddenOptions.includes(idx)) {
          e.preventDefault()
          handleAnswer(idx)
        }
      } else if (state.phase === 'reveal' && (e.key === 'Enter' || e.key === ' ')) {
        if (tag === 'BUTTON') return
        e.preventDefault()
        handleNext()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [started, state, timeLeft])

  if(online)return <Competition game='quiz' back={()=>setOnline(false)}/>
  if (!started || !state) {
    return (
      <StartScreen path="rung-chuong-vang" start={() => startRun(mode, topic)}>
        <button className='primary' onClick={()=>setOnline(true)}>🌐 Chơi online</button>
        <Choices title="Chế độ chơi" options={MODES} value={mode} onChange={setMode} columns={2} />
        <Choices title="Chủ đề câu hỏi" options={TOPIC_OPTIONS} value={topic} onChange={setTopic} columns={3} />
        <p className="qz-start-stats">
          <span>🏆 Kỷ lục: <b>{stats.bestScore.toLocaleString('vi-VN')} điểm</b></span>
          <span>🔔 Rung chuông vàng: <b>{stats.bellWins} lần</b></span>
        </p>
      </StartScreen>
    )
  }

  const modeLabel = MODES.find(([id]) => id === state.mode)?.[1] || ''
  const topicMeta = TOPICS.find(t => t.id === state.topic) || TOPICS[0]
  const qTopicMeta = TOPICS.find(t => t.id === currentQ?.topic)
  const pct = Math.max(0, Math.min(100, (timeLeft / maxTime) * 100))
  const secDisplay = Math.ceil(timeLeft)
  const survivors = state.mode === 'arena' ? survivorsCount(state) : 0
  const playerAlive = state.mode === 'arena' ? state.contestants[0]?.alive : state.lastCorrect !== false

  return (
    <main className="qz">
      <header className="qz-head">
        <h1>🔔 Rung chuông vàng</h1>
        <SoundButton sound={sound} />
      </header>
      <ModeButton onClick={leaveToMenu}>
        ⚙ Đổi chế độ · {modeLabel} · {topicMeta.short}
      </ModeButton>

      {state.phase === 'done' ? (
        <section className="qz-summary" aria-live="polite">
          <div className={'qz-bell-hero' + (state.bellWon ? ' is-won' : '')} aria-hidden="true">
            {state.bellWon ? '🔔' : '👏'}
          </div>
          <h2>
            {state.bellWon
              ? 'Chúc mừng! Bạn đã Rung Chuông Vàng!'
              : state.mode === 'arena'
                ? 'Bạn đã dừng bước tại Đấu trường!'
                : 'Hành trình Leo mốc khép lại!'}
          </h2>
          <p className="qz-summary-sub">
            {state.winReason === 'last-standing'
              ? 'Bạn là thí sinh duy nhất trụ lại trên sàn đấu!'
              : state.winReason === 'completed'
                ? `Bạn đã vượt trọn ${TOTAL_QUESTIONS} câu cùng ${survivors - 1} thí sinh khác!`
                : state.winReason === 'ladder-clear'
                  ? `Xuất sắc chinh phục đủ ${TOTAL_QUESTIONS} mốc câu hỏi!`
                  : state.mode === 'ladder' && state.safeScore > 0
                    ? `Bạn vẫn bảo toàn mốc an toàn ${state.safeScore.toLocaleString('vi-VN')} điểm.`
                    : 'Thử sức thêm ván nữa để rung chuông vàng nhé!'}
          </p>

          <div className="qz-summary-grid">
            <div className="qz-summary-box">
              <span>Điểm đạt được</span>
              <b>{state.score.toLocaleString('vi-VN')}</b>
            </div>
            <div className="qz-summary-box">
              <span>Trả lời đúng</span>
              <b>{state.correctCount}/{TOTAL_QUESTIONS}</b>
            </div>
            <div className="qz-summary-box">
              <span>Chuỗi dài nhất</span>
              <b>🔥 {state.bestStreak}</b>
            </div>
            <div className="qz-summary-box">
              <span>Rung chuông vàng</span>
              <b>🔔 {stats.bellWins} lần</b>
            </div>
          </div>

          <div className="qz-summary-actions">
            <button type="button" className="primary" onClick={() => startRun(state.mode, state.topic)}>
              ▶ Chơi lại ngay
            </button>
            <button type="button" className="btn-secondary" onClick={leaveToMenu}>
              ⚙ Đổi chế độ / Chủ đề
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Thanh chỉ số HUD */}
          <section className="qz-hud" aria-label="Thông tin ván đấu">
            <div className="qz-stat">
              <span>Câu hỏi</span>
              <b>{state.at + 1}/{TOTAL_QUESTIONS}</b>
            </div>
            <div className="qz-stat">
              <span>Điểm</span>
              <b>{state.score.toLocaleString('vi-VN')}</b>
            </div>
            <div className={'qz-stat' + (state.streak >= 3 ? ' is-hot' : '')}>
              <span>Chuỗi đúng</span>
              <b>{state.streak >= 2 ? `🔥 ${state.streak}` : state.streak}</b>
            </div>
            {state.mode === 'arena' ? (
              <div className={'qz-stat' + (survivors <= 5 ? ' is-hot' : '')}>
                <span>Còn trụ lại</span>
                <b>{survivors}/20</b>
              </div>
            ) : (
              <div className="qz-stat">
                <span>Mốc an toàn</span>
                <b>{state.safeScore.toLocaleString('vi-VN')}</b>
              </div>
            )}
          </section>

          {/* Thanh đếm ngược */}
          <div className="qz-timer-wrap" aria-label={`Còn ${secDisplay} giây`}>
            <div className="qz-timer-track">
              <div
                className={'qz-timer-fill' + (secDisplay <= 5 ? ' is-low' : secDisplay <= 9 ? ' is-warn' : '')}
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className={'qz-timer-num' + (secDisplay <= 5 ? ' is-low' : '')}>{secDisplay}s</span>
          </div>

          {/* Mốc 15 câu (Leo mốc) hoặc Lưới 20 thí sinh (Đấu trường) */}
          {state.mode === 'ladder' ? (
            <div className="qz-ladder" aria-label="Tiến độ 15 câu hỏi">
              {LADDER_PRIZES.map((prize, idx) => {
                const step = idx + 1
                const isSafe = SAFE_MILESTONES.includes(step)
                const isDone = idx < state.at || (idx === state.at && state.phase === 'reveal' && state.lastCorrect)
                const isNow = idx === state.at
                return (
                  <div
                    key={step}
                    className={
                      'qz-rung' +
                      (isSafe ? ' is-safe' : '') +
                      (isDone ? ' is-done' : '') +
                      (isNow ? ' is-now' : '')
                    }
                    title={`Câu ${step}: ${prize.toLocaleString('vi-VN')} điểm${isSafe ? ' (Mốc an toàn)' : ''}`}
                  >
                    {isSafe ? `★${step}` : step}
                  </div>
                )
              })}
            </div>
          ) : (
            <section className="qz-arena-box" aria-label="Danh sách 20 thí sinh">
              <div className="qz-arena-head">
                <span>🏟️ Sàn đấu 20 thí sinh</span>
                <span>
                  Trụ lại: <b>{survivors}</b>
                  {state.phase === 'reveal' && state.eliminatedThisRound.length > 0 && (
                    <> · Vừa rời sàn: <b>{state.eliminatedThisRound.length}</b></>
                  )}
                </span>
              </div>
              <div className="qz-grid">
                {state.contestants.map(c => {
                  const justOut = state.eliminatedThisRound.includes(c.id)
                  const rescued = c.isPlayer && state.rescuedThisRound
                  return (
                    <div
                      key={c.id}
                      className={
                        'qz-seat' +
                        (c.isPlayer ? ' is-player' : '') +
                        (rescued ? ' is-rescued' : '') +
                        (!c.alive ? (justOut ? ' is-just-out' : ' is-out') : '')
                      }
                      title={`${c.name}${c.alive ? ' (Đang thi)' : ` (Bị loại ở câu ${c.eliminatedAt})`}`}
                    >
                      <span aria-hidden="true">{c.icon}</span>
                      <small>{c.isPlayer ? 'Bạn' : c.name.split(' ')[0]}</small>
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {/* Thẻ câu hỏi */}
          {currentQ && (
            <section className="qz-card">
              <div className="qz-meta">
                <span className="qz-badge">
                  {qTopicMeta?.icon} {qTopicMeta?.name}
                </span>
                <span className={`qz-badge lvl-${currentQ.level}`}>
                  Mức {currentQ.level}: {LEVEL_NAMES[currentQ.level]}
                </span>
              </div>
              <p className="qz-question">{currentQ.q}</p>
            </section>
          )}

          {/* Quyền trợ giúp */}
          <div className="qz-lifelines" role="group" aria-label="Quyền trợ giúp">
            {state.mode === 'ladder' ? (
              <>
                <button
                  type="button"
                  className="qz-life-btn"
                  disabled={!state.lifelines['50:50'] || state.phase !== 'question'}
                  onClick={() => handleLifeline('50:50')}
                >
                  ✂️ 50:50
                </button>
                <button
                  type="button"
                  className="qz-life-btn"
                  disabled={!state.lifelines.audience || state.phase !== 'question'}
                  onClick={() => handleLifeline('audience')}
                >
                  📊 Hỏi khán giả
                </button>
                <button
                  type="button"
                  className="qz-life-btn"
                  disabled={!state.lifelines.skip || state.phase !== 'question'}
                  onClick={() => handleLifeline('skip')}
                >
                  🔄 Đổi câu hỏi
                </button>
              </>
            ) : (
              <button
                type="button"
                className={'qz-life-btn' + (state.rescueShield ? ' is-armed' : '')}
                disabled={
                  !state.lifelines.rescue ||
                  (state.phase === 'reveal' && !state.canRescue)
                }
                onClick={() => handleLifeline('rescue')}
              >
                {state.rescueShield
                  ? '🛡️ Đã bật khiên Cứu trợ cho câu này'
                  : state.canRescue
                    ? '🛟 Dùng Cứu trợ để quay lại sàn!'
                    : state.lifelines.rescue
                      ? '🛟 Cứu trợ (còn 1 lần)'
                      : '🛟 Cứu trợ (đã dùng)'}
              </button>
            )}
          </div>

          {/* Kết quả khảo sát khán giả */}
          {state.audiencePoll && (
            <div className="qz-poll" aria-live="polite">
              <p className="qz-poll-title">📊 Ý kiến khán giả trường quay</p>
              <div className="qz-poll-bars">
                {state.audiencePoll.map((val, idx) => (
                  <div key={idx} className="qz-poll-col">
                    <span>{val}%</span>
                    <div className="qz-poll-track">
                      <div className="qz-poll-fill" style={{ height: `${val}%` }} />
                    </div>
                    <span>{OPTION_LETTERS[idx]}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4 nút đáp án */}
          {currentQ && (
            <div className="qz-options" role="group" aria-label="Các phương án trả lời">
              {currentQ.options.map((opt, idx) => {
                const isHidden = state.hiddenOptions.includes(idx)
                const isReveal = state.phase === 'reveal'
                const isCorrect = idx === currentQ.answer
                const isSelected = idx === state.selected

                let cls = 'qz-opt'
                if (isHidden) cls += ' is-hidden'
                else if (isReveal) {
                  if (isCorrect) cls += ' is-correct'
                  else if (isSelected) cls += ' is-wrong'
                  else cls += ' is-dim'
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    className={cls}
                    disabled={isHidden || isReveal}
                    onClick={() => handleAnswer(idx)}
                  >
                    <span className="qz-opt-key">{OPTION_LETTERS[idx]}</span>
                    <span className="qz-opt-text">{isHidden ? '—' : opt}</span>
                  </button>
                )
              })}
            </div>
          )}

          {/* Giải thích & nút đi tiếp */}
          {state.phase === 'reveal' && currentQ && (
            <section
              className={'qz-reveal ' + (state.lastCorrect || state.rescuedThisRound ? 'is-right' : 'is-wrong')}
              aria-live="polite"
            >
              <div className="qz-reveal-head">
                <h2 className="qz-reveal-title">
                  {state.lastCorrect
                    ? '✅ Chính xác!'
                    : state.rescuedThisRound
                      ? '🛟 Cứu trợ thành công! Bạn được ở lại sàn đấu.'
                      : state.timedOut
                        ? '⏰ Hết giờ rồi!'
                        : `❌ Tiếc quá! Đáp án đúng là ${OPTION_LETTERS[currentQ.answer]}.`}
                </h2>
              </div>
              <p className="qz-explain">💡 {currentQ.explain}</p>
              <div className="qz-reveal-actions">
                {state.canRescue && (
                  <button
                    type="button"
                    className="qz-rescue-btn"
                    onClick={() => handleLifeline('rescue')}
                  >
                    🛟 Dùng Cứu trợ ngay!
                  </button>
                )}
                <button type="button" className="primary" onClick={handleNext}>
                  {playerAlive
                    ? state.mode === 'arena' && state.contestants.filter(c => !c.isPlayer && c.alive).length === 0
                      ? '🔔 Rung chuông vàng!'
                      : state.at + 1 >= TOTAL_QUESTIONS
                        ? '🔔 Xem kết quả cuối'
                        : 'Câu tiếp theo ▶'
                    : 'Xem tổng kết'}
                </button>
              </div>
            </section>
          )}

          {state.phase === 'question' && (
            <p className="qz-kbd-hint">
              Mẹo: Nhấn phím <kbd className="game-kbd">1</kbd>–<kbd className="game-kbd">4</kbd> để chọn nhanh đáp án A–D
            </p>
          )}
        </>
      )}
    </main>
  )
}
