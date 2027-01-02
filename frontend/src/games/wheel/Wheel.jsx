import React, { useEffect, useMemo, useRef, useState } from 'react'
import { askUser } from '../../ask'
import ModeButton from '../../ModeButton'
import { finishGame } from '../../results'
import SoundButton from '../../SoundButton'
import StartScreen, { Choices } from '../../StartScreen'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import { ALPHABET, stripTone } from './puzzles.mjs'
import {
  WHEEL_SEGMENTS,
  botTurn,
  countOccurrences,
  freshGame,
  getWinners,
  guessLetter,
  nextRound,
  solvePuzzle,
  spinWheel,
} from './rules.mjs'
import './wheel.css'

const MODES = [
  ['bot', '🤖 Đấu máy', '2 người · 3 vòng'],
  ['solo', '🎯 Một mình', '3 vòng tính điểm'],
  ['local', '👥 Cùng máy', '2–3 người'],
]
const LOCAL_COUNTS = [
  [2, '2 người'],
  [3, '3 người'],
]

const SEG_COUNT = WHEEL_SEGMENTS.length
const SEG_ANGLE = 360 / SEG_COUNT

const bestKeyOf = player => JSON.stringify(['wheel-best', player?.type || 'guest', player?.name || ''])

function wedgePath(cx, cy, r, idx) {
  const step = (Math.PI * 2) / SEG_COUNT
  const a0 = -Math.PI / 2 + idx * step
  const a1 = a0 + step
  const x0 = cx + r * Math.cos(a0)
  const y0 = cy + r * Math.sin(a0)
  const x1 = cx + r * Math.cos(a1)
  const y1 = cy + r * Math.sin(a1)
  return `M${cx} ${cy}L${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}Z`
}

function reducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

function WheelGraphic({ angle, canSpin, onSpin, spinning }) {
  const cx = 150, cy = 150, r = 138
  return (
    <div className="wh-wheel-wrap">
      <div className="wh-pointer" aria-hidden="true" />
      <svg
        className="wh-wheel-svg"
        viewBox="0 0 300 300"
        style={{ transform: `rotate(${angle}deg)` }}
        aria-label="Chiếc nón kỳ diệu"
      >
        <circle cx={cx} cy={cy} r={r + 8} fill="#facc15" stroke="#1e1b4b" strokeWidth="4" />
        {WHEEL_SEGMENTS.map((seg, i) => {
          const midDeg = (i + 0.5) * SEG_ANGLE
          const midRad = (-90 + midDeg) * (Math.PI / 180)
          const tx = cx + (r * 0.67) * Math.cos(midRad)
          const ty = cy + (r * 0.67) * Math.sin(midRad)
          return (
            <g key={seg.id}>
              <path d={wedgePath(cx, cy, r, i)} fill={seg.color} stroke="#1e1b4b" strokeWidth="2" />
              <text
                x={tx.toFixed(1)}
                y={ty.toFixed(1)}
                fill={seg.ink}
                fontSize={seg.label.length > 5 ? '9.5' : '12.5'}
                fontWeight="900"
                textAnchor="middle"
                dominantBaseline="central"
                transform={`rotate(${midDeg - 90} ${tx.toFixed(1)} ${ty.toFixed(1)})`}
              >
                {seg.label}
              </text>
            </g>
          )
        })}
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#1e1b4b" strokeWidth="3.5" />
        {WHEEL_SEGMENTS.map((seg, i) => {
          const a = (-90 + i * SEG_ANGLE) * (Math.PI / 180)
          return (
            <circle
              key={`pin-${seg.id}`}
              cx={cx + (r + 4) * Math.cos(a)}
              cy={cy + (r + 4) * Math.sin(a)}
              r="2.6"
              fill="#fff7cc"
            />
          )
        })}
      </svg>
      <button
        type="button"
        className="wh-hub"
        disabled={!canSpin || spinning}
        onClick={onSpin}
        aria-label="Quay chiếc nón"
      >
        {spinning ? '...' : 'QUAY'}
      </button>
    </div>
  )
}

export default function Wheel({ player }) {
  const bestKey = bestKeyOf(player)
  const [mode, setMode] = useState('bot')
  const [localCount, setLocalCount] = useState(2)
  const [started, setStarted] = useState(false)
  const [game, setGame] = useState(null)
  const [angle, setAngle] = useState(0)
  const [spinning, setSpinning] = useState(false)
  const [showHint, setShowHint] = useState(false)
  const [solving, setSolving] = useState(false)
  const [solveInput, setSolveInput] = useState('')
  const [best, setBest] = useState(() => Number(read(bestKey)) || 0)

  const sound = useSounds('wheel')
  const spinTimer = useRef(null)
  const botTimer = useRef(null)
  const reportedRef = useRef(false)
  const solveRef = useRef(null)

  function clearTimers() {
    clearTimeout(spinTimer.current)
    clearTimeout(botTimer.current)
  }

  useEffect(() => clearTimers, [])

  function startNewGame(chosenMode = mode, count = localCount) {
    clearTimers()
    sound.prepare()
    reportedRef.current = false
    setGame(freshGame({ mode: chosenMode, playerCount: count }))
    setSpinning(false)
    setShowHint(false)
    setSolving(false)
    setSolveInput('')
    setStarted(true)
    sound.play('flip')
  }

  async function leaveGame() {
    const active = game && game.phase !== 'gameover'
    if (active && !(await askUser('Bỏ ván đang chơi để đổi chế độ?'))) return
    clearTimers()
    setSpinning(false)
    setStarted(false)
    setGame(null)
    window.scrollTo(0, 0)
  }

  function animateSpinTo(nextState) {
    const segIdx = nextState.wheelIndex
    const targetMod = (360 - (segIdx + 0.5) * SEG_ANGLE + 360) % 360
    setAngle(prev => {
      const currMod = ((prev % 360) + 360) % 360
      const delta = (targetMod - currMod + 360) % 360
      return prev + 360 * 4 + delta
    })
    setSpinning(true)
    setSolving(false)
    sound.play('flip')

    const wait = reducedMotion() ? 60 : 2950
    clearTimeout(spinTimer.current)
    spinTimer.current = setTimeout(() => {
      setSpinning(false)
      setGame(nextState)
      const type = nextState.lastEvent?.type
      if (type === 'lose' || type === 'bankrupt' || type === 'half') sound.play('miss')
      else if (type === 'bonus') sound.play('match')
    }, wait)
  }

  function handleHumanSpin() {
    if (!game || spinning || game.phase !== 'spin') return
    if (game.players[game.turn]?.bot) return
    const next = spinWheel(game)
    animateSpinTo(next)
  }

  function handleGuess(letter) {
    if (!game || spinning || game.phase !== 'guess') return
    if (game.players[game.turn]?.bot) return
    if (game.guessed.includes(letter)) return
    const next = guessLetter(game, letter)
    setGame(next)
    const ev = next.lastEvent?.type
    if (ev === 'complete') sound.play('win')
    else if (ev === 'hit') sound.play('match')
    else if (ev === 'miss') sound.play('miss')
  }

  function handleSolveSubmit(e) {
    e.preventDefault()
    if (!game || spinning || !solveInput.trim()) return
    if (game.players[game.turn]?.bot) return
    const next = solvePuzzle(game, solveInput)
    setGame(next)
    setSolving(false)
    setSolveInput('')
    if (next.lastEvent?.type === 'solve') sound.play('win')
    else sound.play('miss')
  }

  function handleNextRound() {
    if (!game || game.phase !== 'roundEnd') return
    setShowHint(false)
    setSolving(false)
    setSolveInput('')
    setGame(nextRound(game))
    sound.play('flip')
  }

  // Lượt tự động của Máy
  useEffect(() => {
    if (!game || spinning) return
    if (game.phase !== 'spin' && game.phase !== 'guess') return
    if (!game.players[game.turn]?.bot) return

    clearTimeout(botTimer.current)
    botTimer.current = setTimeout(() => {
      const next = botTurn(game)
      if (game.phase === 'spin' && next.lastEvent?.type !== 'solve') {
        animateSpinTo(next)
      } else {
        setGame(next)
        const ev = next.lastEvent?.type
        if (ev === 'solve' || ev === 'complete') sound.play('win')
        else if (ev === 'hit') sound.play('match')
        else if (ev === 'miss' || ev === 'wrongSolve') sound.play('miss')
      }
    }, 850)

    return () => clearTimeout(botTimer.current)
  }, [game, spinning])

  // Ghi nhận kết quả và kỷ lục khi kết thúc 3 vòng
  useEffect(() => {
    if (!game || game.phase !== 'gameover' || reportedRef.current) return
    reportedRef.current = true
    const winners = getWinners(game)
    const humanWon = winners.some(w => w.id === 0)
    const res = game.mode === 'bot'
      ? (winners.length > 1 ? 0 : humanWon ? 1 : -1)
      : 1
    finishGame('wheel', res)
    sound.play(res >= 0 ? 'win' : 'miss')

    if (game.mode !== 'local') {
      const score = game.players[0].totalScore
      if (score > best) {
        setBest(score)
        save(bestKey, String(score))
      }
    }
  }, [game, best, bestKey])

  // Hỗ trợ phím cứng A-Z và Space
  useEffect(() => {
    if (!started || !game) return
    function onKeyDown(e) {
      if (solving || document.querySelector('dialog[open]')) return
      if (spinning || game.players[game.turn]?.bot) return
      if (game.phase === 'guess') {
        const ch = stripTone(e.key)
        if (ch.length === 1 && ALPHABET.includes(ch) && !game.guessed.includes(ch)) {
          e.preventDefault()
          handleGuess(ch)
        }
      } else if (game.phase === 'spin' && (e.key === ' ' || e.key === 'Enter')) {
        if (e.target.tagName === 'BUTTON') return
        e.preventDefault()
        handleHumanSpin()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [started, game, spinning, solving])

  useEffect(() => {
    if (solving) solveRef.current?.focus()
  }, [solving])

  const guessedSet = useMemo(() => new Set(game?.guessed || []), [game?.guessed])

  if (!started || !game) {
    return (
      <StartScreen path="chiec-non-ky-dieu" start={() => startNewGame(mode, localCount)}>
        <Choices title="Chế độ chơi" options={MODES} value={mode} onChange={setMode} columns={3} />
        {mode === 'local' && (
          <Choices title="Số người chơi" options={LOCAL_COUNTS} value={localCount} onChange={setLocalCount} columns={2} />
        )}
        <p className="entry-note">
          Quay nón, đoán chữ cái A–Z không dấu để mở toàn bộ chữ tiếng Việt tương ứng (kể cả Ă, Â, Đ, Ê, Ô, Ơ, Ư).
          {mode !== 'solo' && <> Chỉ người giải được ô chữ giữ điểm vòng đó.</>}
          {best > 0 && <> Kỷ lục cá nhân: <b>{best.toLocaleString('vi-VN')} điểm</b>.</>}
        </p>
      </StartScreen>
    )
  }

  const currentPlayer = game.players[game.turn]
  const isHumanTurn = !currentPlayer?.bot
  const canSpin = isHumanTurn && !spinning && game.phase === 'spin'
  const canGuess = isHumanTurn && !spinning && game.phase === 'guess'
  const canSolve = isHumanTurn && !spinning && (game.phase === 'spin' || game.phase === 'guess')

  const evType = game.lastEvent?.type
  const bannerTone =
    evType === 'hit' || evType === 'solve' || evType === 'complete' || evType === 'bonus'
      ? 'good'
      : evType === 'miss' || evType === 'lose' || evType === 'bankrupt' || evType === 'half' || evType === 'wrongSolve'
        ? 'bad'
        : 'special'

  const words = game.puzzle.answer.split(' ')
  const modeLabel = MODES.find(([id]) => id === game.mode)?.[1] || ''
  const winners = game.phase === 'gameover' ? getWinners(game) : []

  return (
    <main className="wh-game">
      <header className="wh-head">
        <div className="wh-head-title">
          <h1>Chiếc nón kỳ diệu</h1>
          <span className="wh-round-pill">Vòng {game.round}/{game.totalRounds}</span>
        </div>
        <SoundButton sound={sound} />
      </header>
      <ModeButton onClick={leaveGame}>⚙ Đổi chế độ · {modeLabel}</ModeButton>

      <section className="wh-scores" aria-label="Bảng điểm">
        {game.players.map((p, idx) => (
          <div key={p.id} className={'wh-player' + (idx === game.turn && (game.phase === 'spin' || game.phase === 'guess') ? ' active' : '')}>
            <div className="wh-player-top">
              <span>{p.bot ? '🤖 ' : ''}{p.name}</span>
              {idx === game.turn && game.extraTurn && <span className="wh-extra-badge">★ Thêm lượt</span>}
            </div>
            <div className="wh-player-nums">
              <span className="wh-player-round">{p.roundScore.toLocaleString('vi-VN')}</span>
              <span className="wh-player-total">Tổng: {p.totalScore.toLocaleString('vi-VN')}</span>
            </div>
          </div>
        ))}
      </section>

      <section className="wh-board-card" aria-label="Bảng ô chữ">
        <div className="wh-meta">
          <span className="wh-category">Chủ đề: {game.puzzle.category}</span>
          <button
            type="button"
            className="wh-hint-btn"
            aria-expanded={showHint}
            onClick={() => setShowHint(v => !v)}
          >
            💡 {showHint ? 'Ẩn gợi ý' : 'Xem gợi ý'}
          </button>
        </div>

        {showHint && <p className="wh-hint-text">{game.puzzle.hint}</p>}

        <div className="wh-words" role="group" aria-label="Các ô chữ cần đoán">
          {words.map((word, wi) => (
            <span key={wi} className="wh-word">
              {[...word].map((ch, ci) => {
                const open = game.phase === 'roundEnd' || game.phase === 'gameover' || guessedSet.has(stripTone(ch))
                return (
                  <span key={ci} className={'wh-tile' + (open ? ' open' : '')} aria-label={open ? ch : 'Chưa mở'}>
                    {open ? ch : '·'}
                  </span>
                )
              })}
            </span>
          ))}
        </div>
      </section>

      {game.phase === 'roundEnd' || game.phase === 'gameover' ? (
        <section className="wh-summary" aria-live="polite">
          <h2>
            {game.phase === 'gameover'
              ? winners.length > 1
                ? '🤝 Hòa chung cuộc!'
                : `🏆 ${winners[0].name} chiến thắng!`
              : `🎉 Kết thúc vòng ${game.round}!`}
          </h2>
          <p>
            {game.lastEvent?.text}
            {game.players.length > 1 && ' Người khác mất điểm vòng này.'}
          </p>
          <div className="wh-summary-answer">{game.puzzle.answer}</div>
          <div className="wh-summary-list">
            {game.players.map(p => (
              <div
                key={p.id}
                className={'wh-summary-row' + (game.phase === 'gameover' && winners.some(w => w.id === p.id) ? ' win' : '')}
              >
                <span>{p.bot ? '🤖 ' : ''}{p.name}</span>
                <span>{p.totalScore.toLocaleString('vi-VN')} điểm</span>
              </div>
            ))}
          </div>
          {game.phase === 'gameover' && game.mode !== 'local' && (
            <p className="wh-player-total">Kỷ lục cá nhân: {best.toLocaleString('vi-VN')} điểm</p>
          )}
          <div className="wh-summary-actions">
            {game.phase === 'roundEnd' ? (
              <button type="button" className="wh-btn wh-btn-primary" onClick={handleNextRound}>
                ▶ Vòng tiếp theo ({game.round + 1}/{game.totalRounds})
              </button>
            ) : (
              <>
                <button type="button" className="wh-btn wh-btn-primary" onClick={() => startNewGame(game.mode, game.players.length)}>
                  ↻ Chơi lại
                </button>
                <button type="button" className="wh-btn" onClick={leaveGame}>
                  ⚙ Đổi chế độ
                </button>
              </>
            )}
          </div>
        </section>
      ) : (
        <section className="wh-stage">
          <div className="wh-wheel-col">
            <WheelGraphic angle={angle} canSpin={canSpin} onSpin={handleHumanSpin} spinning={spinning} />
            <div className={`wh-banner ${bannerTone}`} aria-live="polite">
              {spinning ? `🎡 ${currentPlayer.name} đang quay nón...` : game.lastEvent?.text}
            </div>
          </div>

          <div className="wh-controls">
            <div className="wh-actions">
              <button
                type="button"
                className="wh-btn wh-btn-primary"
                disabled={!canSpin}
                onClick={handleHumanSpin}
              >
                🎡 Quay nón
              </button>
              <button
                type="button"
                className="wh-btn wh-btn-accent"
                disabled={!canSolve}
                onClick={() => setSolving(v => !v)}
              >
                ✨ Giải ô chữ
              </button>
            </div>

            {solving && (
              <form className="wh-solve-form" onSubmit={handleSolveSubmit}>
                <input
                  ref={solveRef}
                  type="text"
                  className="wh-solve-input"
                  value={solveInput}
                  onChange={e => setSolveInput(e.target.value)}
                  placeholder="Nhập đáp án (có dấu hoặc không dấu)..."
                  aria-label="Nhập đáp án giải ô chữ"
                />
                <div className="wh-solve-btns">
                  <button type="submit" className="wh-btn wh-btn-primary" disabled={!solveInput.trim()}>
                    Đoán
                  </button>
                  <button type="button" className="wh-btn" onClick={() => { setSolving(false); setSolveInput('') }}>
                    Hủy
                  </button>
                </div>
              </form>
            )}

            <div className="wh-keys" role="group" aria-label="Bảng chữ cái A đến Z">
              {ALPHABET.map(letter => {
                const used = guessedSet.has(letter)
                const isHit = used && countOccurrences(game.puzzle.answer, letter) > 0
                const cls = used
                  ? (isHit ? 'wh-key hit' : 'wh-key miss')
                  : (canGuess ? 'wh-key ready' : 'wh-key idle')
                return (
                  <button
                    key={letter}
                    type="button"
                    className={cls}
                    disabled={used || !canGuess}
                    onClick={() => handleGuess(letter)}
                    aria-label={`Chọn chữ ${letter}`}
                  >
                    {letter}
                  </button>
                )
              })}
            </div>
          </div>
        </section>
      )}
    </main>
  )
}
