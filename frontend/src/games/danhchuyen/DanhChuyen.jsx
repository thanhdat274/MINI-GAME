import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import useSounds from '../memory/useSounds'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import { finishGame } from '../../results'
import {
  DIFFICULTIES,
  MAX_HEARTS,
  MAX_STAGE,
  catchBall,
  freshGame,
  inCatchWindow,
  pickStick,
  remainingSticks,
  stepGame,
  tossBall
} from './rules.mjs'
import './danhchuyen.css'

const MODES = [
  ['classic', '🎋 Qua 10 bàn', 'Chinh phục từ Bàn 1 đến Bàn 10'],
  ['endless', '🔥 Vô tận', 'Chuyền liên tục tính điểm combo']
]

const DIFF_OPTIONS = [
  ['de', 'Dễ', 'Banh chậm, dễ bắt'],
  ['vua', 'Vừa', 'Nhịp chuyền chuẩn'],
  ['kho', 'Khó', 'Banh nhanh, khung hẹp'],
  ['master', 'Cao thủ', 'Bắt bóng sát giờ']
]

const MISS_LABELS = {
  dropped: 'Rơi banh mất rồi! Mất 1 tim.',
  over_pick: 'Nhặt thừa que rồi! Mất 1 tim.',
  under_pick: 'Chưa nhặt đủ que đã bắt! Mất 1 tim.',
  early_catch: 'Bắt sớm quá, đợi banh rơi vào vùng xanh!'
}

function readBest(key) {
  try {
    const parsed = JSON.parse(read(key))
    if (parsed && typeof parsed === 'object') {
      return { bestStage: Number(parsed.bestStage) || 0, bestScore: Number(parsed.bestScore) || 0 }
    }
  } catch {}
  return { bestStage: 0, bestScore: 0 }
}

export default function DanhChuyen({ player }) {
  const sound = useSounds('danhchuyen')
  const [playing, setPlaying] = useState(false)
  const [mode, setMode] = useState(() => {
    const saved = read('danhchuyen-mode')
    return saved === 'endless' ? 'endless' : 'classic'
  })
  const [difficulty, setDifficulty] = useState(() => {
    const saved = read('danhchuyen-diff')
    return DIFFICULTIES[saved] ? saved : 'vua'
  })

  const bestKey = useMemo(
    () => JSON.stringify(['danhchuyen-best', player?.type || 'guest', player?.name || '', mode, difficulty]),
    [player?.type, player?.name, mode, difficulty]
  )
  const [best, setBest] = useState(() => readBest(bestKey))
  useEffect(() => setBest(readBest(bestKey)), [bestKey])

  const [game, setGame] = useState(() => freshGame({ mode, difficulty, seed: Date.now() & 0xffff }))
  const gameRef = useRef(game)
  gameRef.current = game
  // Ghi vào ref ngay để hai lần chạm trong cùng một khung hình không tính trên ván cũ.
  const change = useCallback(next => {
    gameRef.current = next
    setGame(next)
  }, [])
  const reportedRef = useRef(false)

  const startNewGame = useCallback((nextMode = mode, nextDiff = difficulty) => {
    reportedRef.current = false
    setGame(freshGame({ mode: nextMode, difficulty: nextDiff, seed: (Date.now() ^ Math.floor(Math.random() * 65535)) >>> 0 }))
  }, [mode, difficulty])

  function enter() {
    save('danhchuyen-mode', mode)
    save('danhchuyen-diff', difficulty)
    sound.prepare()
    startNewGame(mode, difficulty)
    setPlaying(true)
  }

  async function leave() {
    const g = gameRef.current
    const inProgress = (g.phase === 'ready' || g.phase === 'air') && (g.tosses > 0 || g.stage > 1)
    if (inProgress && !await askUser('Bỏ ván đánh chuyền đang chơi để chọn chế độ khác?')) return
    setPlaying(false)
    window.scrollTo(0, 0)
  }

  // Vòng lặp bước vật lý trái banh, tự tạm dừng khi có dialog[open] hoặc tab ẩn.
  useEffect(() => {
    if (!playing || game.phase !== 'air') return
    let rafId = 0
    let last = performance.now()
    const tick = now => {
      const paused = document.hidden || Boolean(document.querySelector('dialog[open]'))
      const dt = paused ? 0 : Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now
      if (dt > 0) {
        const prev = gameRef.current
        if (prev.phase === 'air') {
          const next = stepGame(prev, dt)
          if (next.lastEvent !== prev.lastEvent && next.lastEvent?.type === 'miss') sound.play('miss')
          change(next)
        }
      }
      rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [playing, game.phase, sound, change])

  // Lưu kỷ lục & báo kết quả ván.
  useEffect(() => {
    if (!playing) return
    const clearedStage = game.phase === 'won' ? MAX_STAGE : Math.max(0, game.stage - 1)
    if (clearedStage > best.bestStage || game.score > best.bestScore) {
      const updated = {
        bestStage: Math.max(best.bestStage, clearedStage),
        bestScore: Math.max(best.bestScore, game.score)
      }
      setBest(updated)
      save(bestKey, JSON.stringify(updated))
    }
    if ((game.phase === 'won' || game.phase === 'lost') && !reportedRef.current) {
      reportedRef.current = true
      const won = game.phase === 'won' || (game.mode === 'endless' && game.stage > MAX_STAGE)
      finishGame('danhchuyen', won ? 1 : -1)
    }
  }, [playing, game.phase, game.stage, game.score, game.mode, best.bestStage, best.bestScore, bestKey])

  const handleToss = useCallback(() => {
    const prev = gameRef.current
    if (prev.phase !== 'ready') return
    sound.play('flip')
    change(tossBall(prev))
  }, [sound, change])

  const handlePick = useCallback(stickId => {
    const prev = gameRef.current
    if (prev.phase !== 'air') return
    const next = pickStick(prev, stickId)
    if (next === prev) return
    sound.play(next.lastEvent?.type === 'miss' ? 'miss' : 'flip')
    change(next)
  }, [sound, change])

  const handleCatch = useCallback(() => {
    const prev = gameRef.current
    if (prev.phase !== 'air') return
    const next = catchBall(prev)
    const type = next.lastEvent?.type
    if (type === 'win') sound.play('win')
    else if (type === 'stage_clear' || type === 'catch') sound.play('match')
    else if (type === 'miss') sound.play('miss')
    change(next)
  }, [sound, change])

  // Phím tắt: Space/Enter tung hoặc bắt banh; phím 1..9, 0 nhặt que tương ứng.
  useEffect(() => {
    if (!playing) return
    const onKey = e => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return
      if (e.target?.closest?.('input,select,textarea')) return
      const g = gameRef.current
      if (e.code === 'Space' || e.code === 'Enter') {
        if (g.phase === 'ready') {
          e.preventDefault()
          handleToss()
        } else if (g.phase === 'air') {
          e.preventDefault()
          handleCatch()
        }
        return
      }
      if (g.phase === 'air' && /^Digit[0-9]$/.test(e.code)) {
        const num = Number(e.code.slice(5))
        const id = num === 0 ? 9 : num - 1
        e.preventDefault()
        handlePick(id)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [playing, handleToss, handleCatch, handlePick])

  if (!playing) {
    return <StartScreen path="danh-chuyen" start={enter}>
      <Choices title="Chế độ" options={MODES} value={mode} onChange={setMode} />
      <Choices title="Độ khó" options={DIFF_OPTIONS} value={difficulty} onChange={setDifficulty} />
      {(best.bestStage > 0 || best.bestScore > 0) && (
        <p className="dc-best-note">
          Kỷ lục: {best.bestStage > 0 ? `Qua Bàn ${best.bestStage}` : 'Chưa qua bàn'} · {best.bestScore} điểm
        </p>
      )}
    </StartScreen>
  }

  const rem = remainingSticks(game)
  const canCatchNow = inCatchWindow(game)
  const enoughPicked = game.pickedThisToss === game.need
  const readyToCatch = game.phase === 'air' && enoughPicked && canCatchNow

  let statusText = `Tung banh và nhặt đúng ${game.need} que rồi bắt banh!`
  let statusTone = ''
  if (game.phase === 'air') {
    if (!enoughPicked) {
      statusText = `Đang nhặt: ${game.pickedThisToss}/${game.need} que — chạm nhanh lên chiếu!`
      statusTone = 'warn'
    } else if (canCatchNow) {
      statusText = 'Đủ que rồi — BẮT BANH NGAY!'
      statusTone = 'good'
    } else {
      statusText = 'Đủ que rồi! Chờ banh rơi vào vùng xanh để bắt...'
      statusTone = 'warn'
    }
  } else if (game.lastEvent?.type === 'miss') {
    statusText = MISS_LABELS[game.lastEvent.reason] || 'Hụt nhịp rồi! Mất 1 tim.'
    statusTone = 'bad'
  } else if (game.lastEvent?.type === 'stage_clear') {
    statusText = `Qua Bàn ${game.lastEvent.clearedStage}! Sang Bàn ${game.stage} nào!`
    statusTone = 'good'
  } else if (game.lastEvent?.type === 'catch') {
    statusText = game.lastEvent.perfect
      ? `Bắt chuẩn đẹp! Combo x${game.combo} · Còn ${rem} que.`
      : `Bắt gọn! Combo x${game.combo} · Còn ${rem} que.`
    statusTone = 'good'
  } else if (game.phase === 'won') {
    statusText = 'Xuất sắc! Bạn đã chuyền trọn 10 bàn!'
    statusTone = 'good'
  } else if (game.phase === 'lost') {
    statusText = 'Hết tim rồi! Chơi lại bàn mới nhé.'
    statusTone = 'bad'
  }

  // Tính tọa độ trái banh trên cung parabol SVG (viewBox 320 x 110)
  const ballX = 28 + game.ballT * 264
  const ballY = 92 - game.ballHeight * 72
  const zoneX1 = 28 + game.catchStart * 264
  const zoneX2 = 28 + game.catchEnd * 264
  const zoneY1 = 92 - 4 * game.catchStart * (1 - game.catchStart) * 72
  const zoneY2 = 92 - 4 * game.catchEnd * (1 - game.catchEnd) * 72
  const modeLabel = `${mode === 'classic' ? 'Qua 10 bàn' : 'Vô tận'} · ${DIFFICULTIES[difficulty].label}`

  return <main className="dc-page">
    <ModeButton onClick={leave}>⚙ Đổi chế độ · {modeLabel}</ModeButton>

    <div className="dc-bar">
      <div className="dc-stats">
        <span className="dc-pill dc-pill-accent">
          {mode === 'classic' ? `Bàn ${game.stage}/${MAX_STAGE}` : `Bàn ${game.stage}`}
        </span>
        <span className="dc-pill">Điểm: {game.score}</span>
        {game.combo > 1 && <span className="dc-pill">🔥 x{game.combo}</span>}
        <span className="dc-hearts" aria-label={`Còn ${game.hearts} trên ${MAX_HEARTS} tim`}>
          {Array.from({ length: MAX_HEARTS }, (_, i) => (
            <span key={i} className={i < game.hearts ? '' : 'dc-heart-lost'} aria-hidden="true">❤️</span>
          ))}
        </span>
      </div>
      <div className="dc-actions-top">
        <SoundButton sound={sound} />
      </div>
    </div>

    <div className="dc-rhyme" aria-live="polite">“{game.rhyme}”</div>

    <section className="dc-sky" aria-label="Quỹ đạo trái banh và vùng bắt">
      <div className="dc-sky-head">
        <span className="dc-status" data-tone={statusTone}>{statusText}</span>
        <span>Còn {rem}/10 que</span>
      </div>

      <svg className="dc-arc-wrap" viewBox="0 0 320 110" aria-hidden="true">
        {/* Mặt chiếu đáy */}
        <line x1="16" y1="96" x2="304" y2="96" stroke="var(--divider)" strokeWidth="2" strokeLinecap="round" />

        {/* Đường cung quỹ đạo parabol */}
        <path d="M28 92 Q160 -52 292 92" fill="none" stroke="var(--divider)" strokeWidth="3" strokeDasharray="6 6" />

        {/* Vùng bắt banh trên nhánh rơi xuống */}
        <rect
          x={zoneX1}
          y="10"
          width={Math.max(8, zoneX2 - zoneX1)}
          height="86"
          rx="8"
          fill={readyToCatch ? 'var(--success)' : 'var(--accent)'}
          opacity={readyToCatch ? '0.28' : '0.18'}
        />
        <line
          x1={zoneX1}
          y1={zoneY1}
          x2={zoneX2}
          y2={zoneY2}
          stroke={readyToCatch ? 'var(--success)' : 'var(--warning)'}
          strokeWidth="6"
          strokeLinecap="round"
          opacity="0.7"
        />
        <text x={(zoneX1 + zoneX2) / 2} y="22" textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--ink-muted)">
          Vùng bắt
        </text>

        {/* Bóng đổ trên chiếu */}
        <ellipse
          cx={ballX}
          cy="96"
          rx={14 - game.ballHeight * 6}
          ry={4 - game.ballHeight * 1.5}
          fill="var(--shadow)"
          opacity="0.22"
        />

        {/* Trái banh */}
        <g transform={`translate(${ballX} ${ballY})`}>
          <circle r="13" fill="var(--dc-ball)" stroke="#201d35" strokeWidth="2.6" />
          <path d="M-11 -4 Q0 3 11 -4" fill="none" stroke="var(--dc-ball-stripe)" strokeWidth="3.5" strokeLinecap="round" />
          <circle r="13" fill="none" stroke="#201d35" strokeWidth="2.6" />
          <circle cx="-4" cy="-5" r="2.5" fill="#ffffff" opacity="0.7" />
        </g>
      </svg>

      {/* Thanh đo nhịp rơi & khung bắt */}
      <div className="dc-gauge" aria-hidden="true">
        <div
          className="dc-gauge-zone"
          data-active={readyToCatch ? 'true' : 'false'}
          style={{
            left: `${game.catchStart * 100}%`,
            width: `${(game.catchEnd - game.catchStart) * 100}%`
          }}
        />
        <div
          className="dc-gauge-marker"
          style={{ left: `${Math.min(100, Math.max(0, game.ballT * 100))}%` }}
        />
      </div>
    </section>

    <section className="dc-mat" aria-label="Chiếu que chuyền">
      <div className="dc-mat-inner" />
      <div className="dc-mat-hint">
        {game.phase === 'air'
          ? `Nhặt ${game.pickedThisToss}/${game.need} que`
          : `Lượt này nhặt ${game.need} que`}
      </div>

      {game.sticks.map(stick => (
        <button
          key={stick.id}
          type="button"
          className="dc-stick"
          data-picked={stick.picked ? 'true' : 'false'}
          disabled={game.phase !== 'air' || stick.picked}
          aria-label={`Que chuyền số ${stick.id + 1}`}
          style={{
            left: `${stick.x}%`,
            top: `${stick.y}%`,
            '--dc-ang': `${stick.angle}deg`,
            '--dc-band': stick.band
          }}
          onPointerDown={e => {
            if (e.button === 0 || e.pointerType !== 'mouse') {
              e.preventDefault()
              handlePick(stick.id)
            }
          }}
          onClick={e => {
            // Hỗ trợ kích hoạt bằng bàn phím (detail === 0)
            if (e.detail === 0) handlePick(stick.id)
          }}
        >
          <span className="dc-stick-body">
            <span className="dc-stick-band" />
          </span>
          <span className="dc-stick-num" aria-hidden="true">{stick.id + 1}</span>
        </button>
      ))}

      {(game.phase === 'won' || game.phase === 'lost') && (
        <div className="dc-overlay" role="status">
          <div className="dc-card">
            <h2>{game.phase === 'won' ? '🏆 Phá đảo 10 bàn!' : '💔 Hết lượt rồi!'}</h2>
            <p>
              {game.phase === 'won'
                ? 'Bạn đã hoàn thành trọn vẹn 10 bàn đánh chuyền tuổi thơ!'
                : `Bạn dừng ở Bàn ${game.stage} với ${game.score} điểm.`}
            </p>
            <p>
              Điểm: <strong>{game.score}</strong> · Combo cao nhất: <strong>x{game.maxCombo}</strong>
            </p>
            <div className="dc-card-actions">
              <button type="button" className="dc-main-btn" onClick={() => startNewGame(mode, difficulty)}>
                Chơi lại
              </button>
              <button type="button" className="dc-sub-btn" onClick={leave}>
                Chế độ
              </button>
            </div>
          </div>
        </div>
      )}
    </section>

    <div className="dc-controls">
      {game.phase === 'air' ? (
        <button
          type="button"
          className="dc-main-btn"
          data-catch={readyToCatch ? 'ready' : enoughPicked ? 'wait' : undefined}
          onClick={handleCatch}
        >
          {readyToCatch ? '🖐 Bắt banh ngay!' : enoughPicked ? '⏳ Chờ vùng xanh...' : `🖐 Bắt banh (${game.pickedThisToss}/${game.need})`}
        </button>
      ) : (
        <button
          type="button"
          className="dc-main-btn"
          disabled={game.phase !== 'ready'}
          onClick={handleToss}
        >
          🔴 Tung banh (Bàn {game.stage})
        </button>
      )}
      <button
        type="button"
        className="dc-sub-btn"
        aria-label="Chơi lại từ đầu"
        title="Chơi lại từ đầu"
        onClick={async () => {
          if (game.tosses > 0 && (game.phase === 'ready' || game.phase === 'air')) {
            if (!await askUser('Chơi lại từ Bàn 1?')) return
          }
          startNewGame(mode, difficulty)
        }}
      >
        ↻
      </button>
    </div>
  </main>
}
