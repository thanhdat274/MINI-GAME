import React, { useEffect, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  FLOWERS,
  GREENS,
  MODES,
  RIBBONS,
  WRAPS,
  createEmptyBouquet,
  createInitialState,
  deliverBouquet,
  generateOrder,
  isBouquetComplete,
} from './rules.mjs'
import './flowershop.css'

const bestKey = (player, mode) => `flowershop:${player.type}:${player.name}:${mode}:best`

function BouquetSVG({ bouquet, label }) {
  const wrap = WRAPS.find(w => w.id === bouquet.wrap)
  const flower = FLOWERS.find(f => f.id === bouquet.flower)
  const ribbon = RIBBONS.find(r => r.id === bouquet.ribbon)

  return (
    <svg className="fs-bouquet-svg" viewBox="0 0 140 156" role="img" aria-label={label}>
      {/* Giấy gói */}
      {wrap ? (
        <g>
          <polygon
            points="22,60 118,60 88,144 52,144"
            fill={wrap.color}
            stroke="#201d35"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <polygon points="34,60 106,60 84,132 56,132" fill="#ffffff" opacity="0.22" />
        </g>
      ) : (
        <polygon
          points="26,64 114,64 86,142 54,142"
          fill="none"
          stroke="#94a3b8"
          strokeWidth="2"
          strokeDasharray="5 5"
        />
      )}

      {/* Lá điểm */}
      {bouquet.green === 'eucalyptus' && (
        <g fill="#2f855a" stroke="#201d35" strokeWidth="2">
          <ellipse cx="36" cy="50" rx="12" ry="7" transform="rotate(-35 36 50)" />
          <ellipse cx="104" cy="50" rx="12" ry="7" transform="rotate(35 104 50)" />
          <ellipse cx="46" cy="34" rx="10" ry="6" transform="rotate(-20 46 34)" />
          <ellipse cx="94" cy="34" rx="10" ry="6" transform="rotate(20 94 34)" />
        </g>
      )}
      {bouquet.green === 'baby' && (
        <g fill="#ffffff" stroke="#201d35" strokeWidth="1.6">
          <circle cx="38" cy="48" r="5" />
          <circle cx="48" cy="36" r="4.5" />
          <circle cx="102" cy="48" r="5" />
          <circle cx="92" cy="36" r="4.5" />
          <circle cx="70" cy="24" r="4.5" />
        </g>
      )}

      {/* Loài hoa chính */}
      {flower && (
        <g stroke="#201d35" strokeWidth="2.4">
          {flower.id === 'tulip' ? (
            <>
              <path d="M40 62 Q40 34 52 38 Q64 34 64 62 Z" fill={flower.color} />
              <path d="M76 62 Q76 34 88 38 Q100 34 100 62 Z" fill={flower.color} />
              <path d="M58 54 Q58 22 70 28 Q82 22 82 54 Z" fill={flower.color} />
            </>
          ) : (
            <>
              <circle cx="52" cy="52" r="14" fill={flower.color} />
              <circle cx="88" cy="52" r="14" fill={flower.color} />
              <circle cx="70" cy="38" r="15" fill={flower.color} />
              <circle cx="52" cy="52" r="5.5" fill={flower.accent} stroke="none" />
              <circle cx="88" cy="52" r="5.5" fill={flower.accent} stroke="none" />
              <circle cx="70" cy="38" r="6" fill={flower.accent} stroke="none" />
            </>
          )}
        </g>
      )}

      {/* Nơ ruy băng */}
      {ribbon && (
        <g>
          <path d="M52 108 L88 108" stroke={ribbon.color} strokeWidth="7" strokeLinecap="round" />
          <path d="M70 108 L58 128 M70 108 L82 128" stroke={ribbon.color} strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="70" cy="108" r="6" fill={ribbon.color} stroke="#201d35" strokeWidth="2" />
        </g>
      )}
    </svg>
  )
}

export default function FlowerShop({ player }) {
  const sound = useSounds('flowershop')
  const [mode, setMode] = useState('shift')
  const [started, setStarted] = useState(false)
  const [state, setState] = useState(() => createInitialState('shift'))
  const [best, setBest] = useState(() => Number(read(bestKey(player, 'shift')) || 0))

  useEffect(() => {
    setBest(Number(read(bestKey(player, mode)) || 0))
  }, [player, mode])

  function updateBest(score, m) {
    const k = bestKey(player, m)
    const cur = Number(read(k) || 0)
    if (score > cur) {
      save(k, String(score))
      setBest(score)
    }
  }

  function startGame(nextMode = mode) {
    setState(createInitialState(nextMode))
    setStarted(true)
  }

  // Đếm ngược ca làm & kiên nhẫn của khách
  useEffect(() => {
    if (!started || state.status !== 'playing') return
    const id = setInterval(() => {
      if (document.querySelector('dialog[open]')) return
      setState(prev => {
        if (prev.status !== 'playing') return prev

        let nextTime = prev.timeLeft
        if (nextTime !== null) {
          nextTime = Number((nextTime - 0.25).toFixed(2))
          if (nextTime <= 0) {
            sound.play('win')
            updateBest(prev.score, prev.mode)
            return {
              ...prev,
              timeLeft: 0,
              status: 'over',
              message: `Hết ca làm! Bạn đã gói được ${prev.served} bó hoa, đạt ${prev.score} điểm.`,
            }
          }
        }

        const nextPatience = Number((prev.patience - 0.25).toFixed(2))
        if (nextPatience <= 0) {
          sound.play('miss')
          if (prev.mode === 'endless') {
            const lives = prev.lives - 1
            if (lives <= 0) {
              updateBest(prev.score, prev.mode)
              return {
                ...prev,
                lives: 0,
                patience: 0,
                status: 'over',
                message: `${prev.order.customer} chờ quá lâu nên bỏ về! Hết tim.`,
              }
            }
            const nextOrder = generateOrder(prev.served)
            return {
              ...prev,
              lives,
              combo: 0,
              order: nextOrder,
              patience: nextOrder.maxPatience,
              bouquet: createEmptyBouquet(),
              message: `${prev.order.customer} bỏ về (-1 tim)! ${nextOrder.customer} vừa vào tiệm.`,
            }
          }
          const nextOrder = generateOrder(prev.served)
          return {
            ...prev,
            timeLeft: nextTime,
            combo: 0,
            order: nextOrder,
            patience: nextOrder.maxPatience,
            bouquet: createEmptyBouquet(),
            message: `${prev.order.customer} rời đi vì chờ lâu! Khách mới: ${nextOrder.customer}.`,
          }
        }

        return { ...prev, timeLeft: nextTime, patience: nextPatience }
      })
    }, 250)
    return () => clearInterval(id)
  }, [started, state.status, sound])

  function setField(field, value) {
    if (state.status !== 'playing') return
    sound.play('flip')
    setState(prev => ({
      ...prev,
      bouquet: { ...prev.bouquet, [field]: value },
    }))
  }

  function handleDeliver() {
    if (state.status !== 'playing') return
    const next = deliverBouquet(state)
    if (next.served > state.served) {
      sound.play(next.combo >= 3 ? 'win' : 'match')
    } else {
      sound.play('miss')
    }
    if (next.status === 'over') {
      updateBest(next.score, next.mode)
    }
    setState(next)
  }

  async function handleChangeMode() {
    if (state.status === 'playing' && (state.served > 0 || state.score > 0)) {
      const ok = await askUser('Bỏ ca làm tiệm hoa hiện tại?')
      if (!ok) return
    }
    setStarted(false)
  }

  async function handleRestart() {
    if (state.status === 'playing' && (state.served > 0 || state.score > 0)) {
      const ok = await askUser('Bắt đầu lại ca làm mới?')
      if (!ok) return
    }
    startGame(mode)
  }

  if (!started) {
    return (
      <StartScreen path="tiem-hoa-tuoi" start={() => startGame(mode)}>
        <Choices title="Chế độ chơi" options={MODES} value={mode} onChange={setMode} />
      </StartScreen>
    )
  }

  const modeLabel = mode === 'shift' ? 'Ca làm 90s' : 'Vô tận'
  const patiencePct = Math.max(0, Math.min(100, (state.patience / state.order.maxPatience) * 100))
  const patienceColor = patiencePct > 50 ? '#22c55e' : patiencePct > 25 ? '#f59e0b' : '#ef4444'

  const orderWrap = WRAPS.find(w => w.id === state.order.wrap)
  const orderFlower = FLOWERS.find(f => f.id === state.order.flower)
  const orderGreen = GREENS.find(g => g.id === state.order.green)
  const orderRibbon = RIBBONS.find(r => r.id === state.order.ribbon)

  return (
    <div className="fs-wrap">
      <ModeButton onClick={handleChangeMode}>⚙ Đổi chế độ · {modeLabel}</ModeButton>

      <div className="fs-hud">
        <div className="fs-stats">
          <span className="fs-pill accent">Điểm: {state.score}</span>
          {state.timeLeft !== null && <span className="fs-pill">⏱ {Math.ceil(state.timeLeft)}s</span>}
          {state.lives !== null && <span className="fs-pill">{'❤️'.repeat(state.lives) || '💔'}</span>}
          <span className="fs-pill">Đã giao: {state.served}</span>
          <span className="fs-pill">Kỷ lục: {best}</span>
        </div>
        <div className="fs-actions">
          <SoundButton sound={sound} />
          <button type="button" onClick={handleRestart}>Ván mới</button>
        </div>
      </div>

      <div className="fs-board">
        {/* Đơn hàng của khách */}
        <div className="fs-card">
          <div className="fs-card-head">
            <span>💐 Đơn của {state.order.customer}</span>
            <span>{Math.ceil(state.patience)}s</span>
          </div>
          <div className="fs-patience-bar" aria-label="Độ kiên nhẫn của khách">
            <div className="fs-patience-fill" style={{ width: `${patiencePct}%`, background: patienceColor }} />
          </div>
          <div className="fs-preview">
            <BouquetSVG bouquet={state.order} label="Bó hoa mẫu khách đặt" />
            <ul className="fs-spec-list">
              <li><span className="fs-dot" style={{ background: orderWrap.color }} /> Giấy: <b>{orderWrap.name}</b></li>
              <li><span className="fs-dot" style={{ background: orderFlower.color }} /> Hoa: <b>{orderFlower.name}</b></li>
              <li><span className="fs-dot" style={{ background: orderGreen.color }} /> Lá: <b>{orderGreen.name}</b></li>
              <li><span className="fs-dot" style={{ background: orderRibbon.color }} /> Nơ: <b>{orderRibbon.name}</b></li>
            </ul>
          </div>
        </div>

        {/* Bó hoa đang gói */}
        <div className="fs-card">
          <div className="fs-card-head">
            <span>🎀 Bó hoa bạn đang gói</span>
            {state.combo >= 2 && <span>🔥 Chuỗi ×{state.combo}</span>}
          </div>
          <div className="fs-preview">
            <BouquetSVG bouquet={state.bouquet} label="Bó hoa bạn đang gói" />
          </div>
        </div>
      </div>

      {/* Quầy nguyên liệu */}
      <div className="fs-station">
        <div className="fs-group">
          <span className="fs-group-title">1. Chọn giấy gói</span>
          <div className="fs-btn-row">
            {WRAPS.map(w => (
              <button
                key={w.id}
                type="button"
                className="fs-choice"
                aria-pressed={state.bouquet.wrap === w.id}
                onClick={() => setField('wrap', w.id)}
                disabled={state.status !== 'playing'}
              >
                <span className="fs-dot" style={{ background: w.color }} />
                {w.name}
              </button>
            ))}
          </div>
        </div>

        <div className="fs-group">
          <span className="fs-group-title">2. Chọn loài hoa chính</span>
          <div className="fs-btn-row">
            {FLOWERS.map(f => (
              <button
                key={f.id}
                type="button"
                className="fs-choice"
                aria-pressed={state.bouquet.flower === f.id}
                onClick={() => setField('flower', f.id)}
                disabled={state.status !== 'playing'}
              >
                <span className="fs-dot" style={{ background: f.color }} />
                {f.name}
              </button>
            ))}
          </div>
        </div>

        <div className="fs-group">
          <span className="fs-group-title">3. Chọn lá điểm</span>
          <div className="fs-btn-row">
            {GREENS.map(g => (
              <button
                key={g.id}
                type="button"
                className="fs-choice"
                aria-pressed={state.bouquet.green === g.id}
                onClick={() => setField('green', g.id)}
                disabled={state.status !== 'playing'}
              >
                <span className="fs-dot" style={{ background: g.color }} />
                {g.name}
              </button>
            ))}
          </div>
        </div>

        <div className="fs-group">
          <span className="fs-group-title">4. Chọn nơ ruy băng</span>
          <div className="fs-btn-row">
            {RIBBONS.map(r => (
              <button
                key={r.id}
                type="button"
                className="fs-choice"
                aria-pressed={state.bouquet.ribbon === r.id}
                onClick={() => setField('ribbon', r.id)}
                disabled={state.status !== 'playing'}
              >
                <span className="fs-dot" style={{ background: r.color }} />
                {r.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="fs-footer">
        <span>{state.message}</span>
        <div className="fs-footer-btns">
          {state.status === 'playing' ? (
            <>
              <button
                type="button"
                onClick={() => setState(prev => ({ ...prev, bouquet: createEmptyBouquet() }))}
              >
                Làm lại bó
              </button>
              <button
                type="button"
                className="primary fs-deliver-btn"
                onClick={handleDeliver}
                disabled={!isBouquetComplete(state.bouquet)}
              >
                💐 Giao hoa
              </button>
            </>
          ) : (
            <button type="button" className="primary fs-deliver-btn" onClick={() => startGame(mode)}>
              ▶ Chơi lại
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
