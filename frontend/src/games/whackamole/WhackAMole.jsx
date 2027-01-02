import React, { useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  MODES,
  createGame,
  stepGame,
  whackHole,
} from './rules.mjs'
import './whackamole.css'

const PATH = 'dap-chuot-chui'

function bestKey(player, mode) {
  return `whackamole:best:${player?.type || 'guest'}:${player?.name || 'guest'}:${mode}`
}

export default function WhackAMole({ player }) {
  const sound = useSounds('whackamole')
  const [started, setStarted] = useState(false)
  const [mode, setMode] = useState('timed')
  const [best, setBest] = useState(() => Number(read(bestKey(player, 'timed')) || 0))
  const [view, setView] = useState(() => createGame('timed'))
  const [effects, setEffects] = useState({})

  const stateRef = useRef(null)
  const bestRef = useRef(best)
  bestRef.current = best

  useEffect(() => {
    setBest(Number(read(bestKey(player, mode)) || 0))
  }, [player, mode])

  function startRun(nextMode = mode) {
    const g = createGame(nextMode)
    stateRef.current = g
    setEffects({})
    setView({ ...g, holes: [...g.holes] })
    setStarted(true)
  }

  async function backToMenu() {
    if (stateRef.current?.phase === 'play' && stateRef.current.elapsed > 1) {
      const ok = await askUser('Bỏ ván đập chuột đang chơi?')
      if (!ok) return
    }
    stateRef.current = null
    setStarted(false)
  }

  useEffect(() => {
    if (!started) return
    let raf = 0
    let last = performance.now()

    function loop(now) {
      const dt = Math.min((now - last) / 1000, 0.1)
      last = now
      const st = stateRef.current
      if (st && st.phase === 'play') {
        stepGame(st, dt)
        if (st.lastEvent === 'miss' || st.lastEvent === 'over') {
          sound.play('miss')
        }
        setView({
          ...st,
          holes: st.holes.map(h => (h ? { ...h } : null)),
        })
      }
      raf = requestAnimationFrame(loop)
    }

    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [started, sound])

  function handleWhack(index) {
    const st = stateRef.current
    if (!st || st.phase !== 'play') return
    const res = whackHole(st, index)
    if (!res.hit) {
      sound.play('flip')
      return
    }
    if (res.kind === 'bomb') {
      sound.play('miss')
    } else if (res.kind === 'gold' || res.freezeTriggered) {
      sound.play('win')
    } else if (res.kind === 'helmet-crack') {
      sound.play('flip')
    } else {
      sound.play('match')
    }

    if (st.score > bestRef.current) {
      bestRef.current = st.score
      setBest(st.score)
      save(bestKey(player, st.mode), String(st.score))
    }

    const effId = Date.now() + Math.random()
    const text = res.kind === 'bomb'
      ? (st.mode === 'timed' ? '-15' : '-1 ❤')
      : res.kind === 'helmet-crack'
        ? '💥 Vỡ mũ!'
        : res.freezeTriggered
          ? `+${res.delta} ❄️`
          : `+${res.delta}`
    setEffects(prev => ({ ...prev, [index]: { id: effId, text, bad: res.kind === 'bomb' } }))
    setTimeout(() => {
      setEffects(prev => {
        if (prev[index]?.id !== effId) return prev
        const next = { ...prev }
        delete next[index]
        return next
      })
    }, 460)

    setView({
      ...st,
      holes: st.holes.map(h => (h ? { ...h } : null)),
    })
  }

  if (!started) {
    return (
      <StartScreen path={PATH} start={() => startRun(mode)}>
        <Choices
          title="Chế độ chơi"
          value={mode}
          onChange={setMode}
          options={[
            ['timed', MODES.timed.label, MODES.timed.note],
            ['survival', MODES.survival.label, MODES.survival.note],
          ]}
        />
      </StartScreen>
    )
  }

  return (
    <main className="wm-page">
      <ModeButton onClick={backToMenu}>⚙ Đổi chế độ · {MODES[mode].label}</ModeButton>

      <div className="wm-bar">
        <div className="wm-stats">
          <div className="wm-stat">
            <small>Điểm</small>
            <b>{view.score}</b>
          </div>
          <div className="wm-stat">
            <small>Kỷ lục</small>
            <b>{best}</b>
          </div>
          {mode === 'timed' ? (
            <div className="wm-stat">
              <small>Thời gian</small>
              <b>{view.freezeTime > 0 ? `❄️ ${Math.ceil(view.timeLeft)}s` : `${Math.ceil(view.timeLeft)}s`}</b>
            </div>
          ) : (
            <div className="wm-stat">
              <small>Mạng</small>
              <b>{'❤️'.repeat(view.lives) || '0'}</b>
            </div>
          )}
        </div>
        <div className="wm-actions">
          <SoundButton sound={sound} />
          <button type="button" onClick={() => startRun(mode)}>Chơi lại</button>
        </div>
      </div>

      <div className="wm-combo" aria-live="polite">
        {view.freezeTime > 0
          ? `❄️ Sóng đóng băng (${view.freezeTime.toFixed(1)}s)!`
          : view.combo >= 2
            ? `🔥 Combo ×${view.combo}!`
            : ''}
      </div>

      <div className="wm-board-wrap">
        <div className="wm-board" role="grid" aria-label="Bàn đập chuột chũi 3×3">
          {view.holes.map((hole, i) => {
            const eff = effects[i]
            return (
              <button
                key={i}
                type="button"
                className="wm-hole"
                aria-label={
                  hole
                    ? hole.kind === 'bomb'
                      ? `Hang ${i + 1}: Bom, tránh đập`
                      : hole.kind === 'gold'
                        ? `Hang ${i + 1}: Chuột vàng`
                        : hole.kind === 'helmet'
                          ? `Hang ${i + 1}: Chuột đội mũ bảo hiểm`
                          : `Hang ${i + 1}: Chuột chũi`
                    : `Hang ${i + 1}: Trống`
                }
                onPointerDown={e => {
                  e.preventDefault()
                  handleWhack(i)
                }}
                onClick={e => {
                  // Keyboard activation fallback
                  if (e.detail === 0) handleWhack(i)
                }}
              >
                <span className="wm-pit" aria-hidden="true" />
                {hole && (
                  <span className="wm-entity" data-whacked={hole.whacked} aria-hidden="true">
                    {hole.kind === 'gold' && <span className="wm-crown">👑</span>}
                    {hole.kind === 'helmet' && (hole.hp ?? 2) > 1 && <span className="wm-crown">⛑️</span>}
                    <span>{hole.kind === 'bomb' ? '💣' : hole.kind === 'gold' ? '🐹' : '🦫'}</span>
                  </span>
                )}
                {eff && (
                  <>
                    <span className="wm-hammer" aria-hidden="true">🔨</span>
                    <span className="wm-float" data-bad={eff.bad}>{eff.text}</span>
                  </>
                )}
              </button>
            )
          })}
        </div>

        {view.phase === 'over' && (
          <div className="wm-overlay" role="status">
            <h2>{mode === 'timed' ? 'Hết giờ!' : 'Hết mạng rồi!'}</h2>
            <p>
              Điểm: <b>{view.score}</b> · Kỷ lục: <b>{best}</b>
              {view.maxCombo >= 2 ? ` · Combo cao nhất: ×${view.maxCombo}` : ''}
            </p>
            <button type="button" className="primary" onClick={() => startRun(mode)}>
              Chơi lại
            </button>
          </div>
        )}
      </div>

      <div className="wm-legend">
        <span>🦫 Chuột thường: +10</span>
        <span>⛑️ Chuột mũ: +25 (2 lần)</span>
        <span>👑 Chuột vàng: +30</span>
        <span>💣 Bom: {mode === 'timed' ? '-15 điểm' : '-1 mạng'}</span>
      </div>
    </main>
  )
}
