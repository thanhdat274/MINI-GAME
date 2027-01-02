import React, { useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  COURT_ROWS,
  MODES,
  TOTAL_LEVELS,
  buildHopPath,
  checkHopAction,
  createInitialState,
  evaluateThrow,
  getThrowZone,
  scoreForLevel,
} from './rules.mjs'
import './hopscotch.css'

const bestKey = (player, mode) => `hopscotch:${player.type}:${player.name}:${mode}:best`

export default function Hopscotch({ player }) {
  const sound = useSounds('hopscotch')
  const [mode, setMode] = useState('classic')
  const [started, setStarted] = useState(false)
  const [state, setState] = useState(() => createInitialState('classic'))
  const [power, setPower] = useState(0)
  const [best, setBest] = useState(() => Number(read(bestKey(player, 'classic')) || 0))
  const rafRef = useRef(0)
  const powerRef = useRef(0)
  const dirRef = useRef(1)

  useEffect(() => {
    setBest(Number(read(bestKey(player, mode)) || 0))
  }, [player, mode])

  function updateBest(score) {
    if (score > best) {
      setBest(score)
      save(bestKey(player, mode), String(score))
    }
  }

  function startGame(nextMode = mode) {
    setState(createInitialState(nextMode))
    powerRef.current = 10
    dirRef.current = 1
    setPower(10)
    setStarted(true)
  }

  // Thanh lực chạy qua lại ở pha ném sành
  useEffect(() => {
    if (!started || state.phase !== 'throw') return
    let last = performance.now()
    const speed = state.mode === 'speed' ? 115 + state.level * 6 : 72 + state.level * 4
    function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      let next = powerRef.current + dirRef.current * speed * dt
      if (next >= 100) { next = 100; dirRef.current = -1 }
      if (next <= 0) { next = 0; dirRef.current = 1 }
      powerRef.current = next
      setPower(next)
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [started, state.phase, state.mode, state.level])

  // Đồng hồ đếm ngược cho chế độ Tốc độ
  useEffect(() => {
    if (!started || state.mode !== 'speed' || state.phase === 'win' || state.phase === 'lose') return
    const id = setInterval(() => {
      setState(prev => {
        if (prev.phase === 'win' || prev.phase === 'lose') return prev
        const nextTime = (prev.timeLeft ?? 0) - 1
        if (nextTime <= 0) {
          sound.play('miss')
          return { ...prev, timeLeft: 0, phase: 'lose', message: 'Hết giờ! Bạn dừng ở bàn ' + prev.level + '.' }
        }
        return { ...prev, timeLeft: nextTime }
      })
    }, 1000)
    return () => clearInterval(id)
  }, [started, state.mode, state.phase, sound])

  function handleThrow() {
    if (state.phase !== 'throw') return
    const res = evaluateThrow(powerRef.current, state.level, state.mode)
    if (res.hit) {
      sound.play('match')
      const path = buildHopPath(state.level)
      setState(prev => ({
        ...prev,
        phase: 'hop',
        path,
        stepIndex: 0,
        pickedUp: false,
        perfectThrow: res.perfect,
        message: res.perfect
          ? `Ném chuẩn tâm ô ${prev.level}! Bắt đầu nhảy nào.`
          : `Trúng ô ${prev.level}! Nhảy theo nhịp 1 chân / 2 chân.`,
      }))
    } else {
      sound.play('miss')
      setState(prev => {
        const lives = prev.lives - 1
        if (lives <= 0) {
          updateBest(prev.score)
          return { ...prev, lives: 0, phase: 'lose', message: `Ném trượt ô ${prev.level}! Hết lượt thử.` }
        }
        return {
          ...prev,
          lives,
          streak: 0,
          message: `Trượt ô ${prev.level}! Còn ${lives} lượt, canh lại thanh lực nhé.`,
        }
      })
    }
  }

  function handleHop(action) {
    if (state.phase !== 'hop') return
    const currentStep = state.path[state.stepIndex]
    if (!currentStep) return

    // Nếu bước hiện tại yêu cầu nhặt sành và chưa nhặt
    if (action === 'pickup') {
      if (currentStep.pickup && !state.pickedUp) {
        sound.play('flip')
        setState(prev => ({
          ...prev,
          pickedUp: true,
          message: 'Đã nhặt miếng sành! Nhảy tiếp về đích nào.',
        }))
      }
      return
    }

    // Nếu bước trước đó yêu cầu nhặt sành mà người chơi quên nhặt
    if (currentStep.pickup && !state.pickedUp) {
      sound.play('miss')
      setState(prev => ({
        ...prev,
        message: 'Khoan đã! Bấm "Nhặt sành" trước khi nhảy tiếp nhé.',
      }))
      return
    }

    if (checkHopAction(currentStep, action)) {
      sound.play('flip')
      const nextIndex = state.stepIndex + 1
      if (nextIndex >= state.path.length) {
        const gained = scoreForLevel(state.level, {
          perfectThrow: state.perfectThrow,
          streak: state.streak + 1,
          mode: state.mode,
        })
        const nextScore = state.score + gained
        updateBest(nextScore)
        if (state.level >= TOTAL_LEVELS) {
          sound.play('win')
          setState(prev => ({
            ...prev,
            score: nextScore,
            streak: prev.streak + 1,
            phase: 'win',
            message: `Xuất sắc! Hoàn thành cả 10 bàn Nhảy lò cò (+${gained} điểm).`,
          }))
        } else {
          sound.play('match')
          setState(prev => ({
            ...prev,
            level: prev.level + 1,
            score: nextScore,
            streak: prev.streak + 1,
            phase: 'throw',
            path: [],
            stepIndex: 0,
            pickedUp: false,
            message: `Qua bàn ${prev.level} (+${gained} điểm)! Ném sành vào ô ${prev.level + 1}.`,
          }))
        }
      } else {
        setState(prev => ({
          ...prev,
          stepIndex: nextIndex,
          message: prev.path[nextIndex]?.pickup && !prev.pickedUp
            ? 'Tới gần miếng sành rồi! Nhớ bấm Nhặt sành nhé.'
            : prev.path[nextIndex]?.direction === 'down'
              ? 'Đang quay về! Chọn đúng 1 chân hoặc 2 chân.'
              : 'Tốt lắm! Tiếp tục nhảy lên ô 10.',
        }))
      }
    } else {
      sound.play('miss')
      setState(prev => {
        const lives = prev.lives - 1
        if (lives <= 0) {
          updateBest(prev.score)
          return { ...prev, lives: 0, phase: 'lose', message: 'Bước hụt chân! Hết lượt thử.' }
        }
        return {
          ...prev,
          lives,
          streak: 0,
          stepIndex: 0,
          pickedUp: false,
          message: `Sai nhịp chân! Mất 1 lượt (còn ${lives}), nhảy lại từ đầu bàn ${prev.level}.`,
        }
      })
    }
  }

  // Phím tắt: Space để ném / nhặt, 1 hoặc mũi tên trái = 1 chân, 2 hoặc mũi tên phải = 2 chân
  useEffect(() => {
    if (!started) return
    function onKey(e) {
      if (document.querySelector('dialog[open]')) return
      if (e.code === 'Space') {
        e.preventDefault()
        if (state.phase === 'throw') handleThrow()
        else if (state.phase === 'hop' && state.path[state.stepIndex]?.pickup && !state.pickedUp) handleHop('pickup')
      } else if (state.phase === 'hop') {
        if (e.key === '1' || e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') handleHop('single')
        if (e.key === '2' || e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') handleHop('double')
        if (e.key === 'e' || e.key === 'E') handleHop('pickup')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  async function backToMenu() {
    if (state.phase !== 'win' && state.phase !== 'lose' && state.score > 0) {
      const ok = await askUser('Bỏ ván Nhảy lò cò đang chơi?')
      if (!ok) return
    }
    setStarted(false)
  }

  async function restart() {
    if (state.phase !== 'win' && state.phase !== 'lose' && state.score > 0) {
      const ok = await askUser('Chơi lại từ bàn 1?')
      if (!ok) return
    }
    startGame(mode)
  }

  if (!started) {
    return (
      <StartScreen path="nhay-lo-co" start={() => startGame(mode)}>
        <Choices title="Chế độ chơi" options={MODES} value={mode} onChange={setMode} />
      </StartScreen>
    )
  }

  const modeLabel = MODES.find(m => m[0] === mode)?.[1] || 'Cổ điển'
  const zone = getThrowZone(state.level, state.mode)
  const currentStep = state.phase === 'hop' ? state.path[state.stepIndex] : null
  const prevStep = state.phase === 'hop' && state.stepIndex > 0 ? state.path[state.stepIndex - 1] : null
  const needPickup = Boolean(currentStep?.pickup && !state.pickedUp)

  return (
    <main className="hs-wrap">
      <ModeButton onClick={backToMenu}>⚙ Đổi chế độ · {modeLabel}</ModeButton>

      <div className="hs-hud">
        <div className="hs-stats">
          <span className="hs-stat">🏁 Bàn {state.level}/{TOTAL_LEVELS}</span>
          <span className="hs-stat">⭐ {state.score}</span>
          <span className="hs-stat">🏆 {best}</span>
          <span className="hs-stat">❤️ {state.lives}</span>
          {state.timeLeft !== null && <span className="hs-stat">⏱ {state.timeLeft}s</span>}
        </div>
        <div className="hs-hud-actions">
          <button type="button" onClick={restart}>Ván mới</button>
          <SoundButton sound={sound} />
        </div>
      </div>

      <div className="hs-banner" aria-live="polite">{state.message}</div>

      <div className="hs-court" aria-label="Sân nhảy lò cò 10 ô">
        {COURT_ROWS.map(r => (
          <div className="hs-row" key={r.row}>
            {r.squares.map(sq => {
              const isTarget = sq === state.level
              const hasStone = isTarget && state.phase === 'hop' && !state.pickedUp
              const isPlayerHere = prevStep?.squares.includes(sq)
              const isNext = currentStep?.squares.includes(sq)
              return (
                <div
                  key={sq}
                  className={
                    'hs-cell' +
                    (sq === 10 ? ' is-top' : '') +
                    (isTarget ? ' is-target' : '') +
                    (isPlayerHere ? ' is-active' : '') +
                    (isNext ? ' is-next' : '')
                  }
                >
                  <span>{sq}</span>
                  {hasStone && <span className="hs-stone" title="Miếng sành" />}
                  {isPlayerHere && <span className="hs-player" aria-hidden="true">👟</span>}
                </div>
              )
            })}
          </div>
        ))}
      </div>

      {state.phase === 'throw' && (
        <div className="hs-controls">
          <div className="hs-meter" aria-label="Thanh lực ném sành">
            <div className="hs-zone" style={{ left: `${zone.min}%`, width: `${zone.max - zone.min}%` }} />
            <div className="hs-needle" style={{ left: `${power}%` }} />
          </div>
          <button type="button" className="hs-action-btn primary" onClick={handleThrow}>
            🪨 Ném sành vào ô {state.level} (Space)
          </button>
        </div>
      )}

      {state.phase === 'hop' && (
        <div className="hs-controls">
          <div className={'hs-btn-row' + (needPickup ? ' three' : '')}>
            <button type="button" className="hs-action-btn" onClick={() => handleHop('single')}>
              🦶 1 Chân (1)
            </button>
            <button type="button" className="hs-action-btn" onClick={() => handleHop('double')}>
              🦶🦶 2 Chân (2)
            </button>
            {needPickup && (
              <button type="button" className="hs-action-btn pickup" onClick={() => handleHop('pickup')}>
                🪨 Nhặt sành (Space)
              </button>
            )}
          </div>
        </div>
      )}

      {(state.phase === 'win' || state.phase === 'lose') && (
        <div className="hs-result">
          <strong>{state.phase === 'win' ? '🎉 Chiến thắng!' : '😢 Kết thúc lượt chơi'}</strong>
          <span>Điểm: {state.score} · Kỷ lục: {best}</span>
          <button type="button" className="primary" onClick={() => startGame(mode)}>Chơi lại</button>
        </div>
      )}
    </main>
  )
}
