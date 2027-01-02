import React, { useEffect, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  LEVELS,
  MODES,
  TEAS,
  TOPPINGS,
  calculateOrderReward,
  createEmptyCup,
  createInitialState,
  evaluateDrink,
  generateOrder,
  isRushHour,
} from './rules.mjs'
import './bobashop.css'

const bestKey = (player, mode) => `bobashop:${player.type}:${player.name}:${mode}:best`

export default function BobaShop({ player }) {
  const sound = useSounds('bobashop')
  const [mode, setMode] = useState('shift')
  const [started, setStarted] = useState(false)
  const [state, setState] = useState(() => createInitialState('shift'))
  const [best, setBest] = useState(() => Number(read(bestKey(player, 'shift')) || 0))

  useEffect(() => {
    setBest(Number(read(bestKey(player, mode)) || 0))
  }, [player, mode])

  function updateBest(score, activeMode) {
    const cur = Number(read(bestKey(player, activeMode)) || 0)
    if (score > cur) {
      save(bestKey(player, activeMode), String(score))
      setBest(score)
    }
  }

  function startGame(nextMode = mode) {
    setState(createInitialState(nextMode))
    setStarted(true)
  }

  // Đếm ngược ca làm và thanh kiên nhẫn của khách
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
              message: `Hết ca làm! Bạn đã phục vụ ${prev.served} ly trà sữa.`,
            }
          }
        }

        const rush = isRushHour({ mode: prev.mode, timeLeft: nextTime, served: prev.served })
        const drain = rush ? 0.25 * 1.25 : 0.25
        const nextPatience = Number((prev.patience - drain).toFixed(3))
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
                message: `${prev.order.customer} bỏ về vì chờ quá lâu! Hết tim.`,
              }
            }
            const nextOrder = generateOrder(prev.served)
            return {
              ...prev,
              lives,
              combo: 0,
              order: nextOrder,
              patience: nextOrder.maxPatience,
              cup: createEmptyCup(),
              message: `${prev.order.customer} bỏ về (-1 tim)! ${nextOrder.customer} vừa tới.`,
            }
          } else {
            const nextOrder = generateOrder(prev.served)
            return {
              ...prev,
              timeLeft: nextTime,
              combo: 0,
              order: nextOrder,
              patience: nextOrder.maxPatience,
              cup: createEmptyCup(),
              message: `${prev.order.customer} chờ lâu quá nên đi mất! Khách mới: ${nextOrder.customer}.`,
            }
          }
        }

        return { ...prev, timeLeft: nextTime, patience: nextPatience }
      })
    }, 250)
    return () => clearInterval(id)
  }, [started, state.status, sound])

  function setCupField(field, value) {
    if (state.status !== 'playing') return
    sound.play('flip')
    setState(prev => ({ ...prev, cup: { ...prev.cup, [field]: value } }))
  }

  function toggleTopping(id) {
    if (state.status !== 'playing') return
    sound.play('flip')
    setState(prev => {
      const has = prev.cup.toppings.includes(id)
      const next = has ? prev.cup.toppings.filter(t => t !== id) : [...prev.cup.toppings, id]
      return { ...prev, cup: { ...prev.cup, toppings: next } }
    })
  }

  function resetCup() {
    if (state.status !== 'playing') return
    sound.play('flip')
    setState(prev => ({ ...prev, cup: createEmptyCup(), message: 'Đã đổ ly làm lại!' }))
  }

  function serveOrder() {
    if (state.status !== 'playing') return
    const check = evaluateDrink(state.order, state.cup)
    if (check.exact) {
      sound.play('match')
      const nextCombo = state.combo + 1
      const rush = isRushHour({ mode: state.mode, timeLeft: state.timeLeft, served: state.served })
      const reward = calculateOrderReward({
        patienceRatio: state.patience / state.order.maxPatience,
        combo: nextCombo,
        vip: Boolean(state.order.vip),
        rushHour: rush,
      })
      const nextScore = state.score + reward.total
      const nextServed = state.served + 1
      const nextOrder = generateOrder(nextServed)
      updateBest(nextScore, state.mode)
      const tags = [
        state.order.vip ? 'VIP Tip ×3' : `Tip +${reward.tip}đ`,
        rush ? 'Giờ cao điểm ×1.5' : null,
        `Combo x${nextCombo}`,
      ].filter(Boolean).join(' · ')
      setState(prev => ({
        ...prev,
        score: nextScore,
        served: nextServed,
        combo: nextCombo,
        order: nextOrder,
        patience: nextOrder.maxPatience,
        cup: createEmptyCup(),
        message: `Chuẩn 100%! +${reward.total}đ (${tags}). Khách mới: ${nextOrder.customer}.`,
      }))
    } else {
      sound.play('miss')
      if (state.mode === 'endless') {
        const lives = state.lives - 1
        if (lives <= 0) {
          updateBest(state.score, state.mode)
          setState(prev => ({
            ...prev,
            lives: 0,
            combo: 0,
            status: 'over',
            message: `Pha sai (${check.missing.join(', ')})! Hết tim rồi.`,
          }))
          return
        }
        setState(prev => ({
          ...prev,
          lives,
          combo: 0,
          message: `Sai ${check.missing.join(', ')} (-1 tim)! Kiểm tra lại công thức nhé.`,
        }))
      } else {
        setState(prev => ({
          ...prev,
          combo: 0,
          message: `Chưa đúng ${check.missing.join(', ')}! Sửa lại rồi giao khách nhé.`,
        }))
      }
    }
  }

  async function backToMenu() {
    if (state.status === 'playing' && state.served > 0) {
      const ok = await askUser('Đóng ca pha chế đang chơi?')
      if (!ok) return
    }
    setStarted(false)
  }

  async function restart() {
    if (state.status === 'playing' && state.served > 0) {
      const ok = await askUser('Bắt đầu ca làm mới?')
      if (!ok) return
    }
    startGame(mode)
  }

  if (!started) {
    return (
      <StartScreen path="quan-tra-sua" start={() => startGame(mode)}>
        <Choices title="Chế độ chơi" options={MODES} value={mode} onChange={setMode} />
      </StartScreen>
    )
  }

  const modeLabel = MODES.find(m => m[0] === mode)?.[1] || 'Ca làm 90 giây'
  const orderTea = TEAS.find(t => t.id === state.order.tea)
  const cupTea = TEAS.find(t => t.id === state.cup.tea)
  const patiencePct = Math.max(0, Math.min(100, (state.patience / state.order.maxPatience) * 100))
  const rush = isRushHour({ mode: state.mode, timeLeft: state.timeLeft, served: state.served })

  return (
    <main className="bs-wrap">
      <ModeButton onClick={backToMenu}>⚙ Đổi chế độ · {modeLabel}</ModeButton>

      <div className="bs-hud">
        <div className="bs-stats">
          <span className="bs-stat">⭐ {state.score}</span>
          <span className="bs-stat">🏆 {best}</span>
          <span className="bs-stat">🧋 {state.served} ly</span>
          <span className="bs-stat">🔥 x{state.combo}</span>
          {state.timeLeft !== null && <span className="bs-stat">⏱ {Math.ceil(state.timeLeft)}s</span>}
          {state.lives !== null && <span className="bs-stat">❤️ {state.lives}</span>}
          {rush && <span className="bs-stat bs-rush">⚡ Cao điểm ×1.5</span>}
        </div>
        <div className="bs-hud-actions">
          <button type="button" onClick={restart}>Ván mới</button>
          <SoundButton sound={sound} />
        </div>
      </div>

      <div className="bs-msg" aria-live="polite">{state.message}</div>

      <div className="bs-counter">
        <section className={'bs-order-card' + (state.order.vip ? ' is-vip' : '')} aria-label="Đơn hàng của khách">
          <div className="bs-order-head">
            <span>
              {state.order.customer} gọi:
              {state.order.vip && <em className="bs-vip-tag">VIP · Tip ×3</em>}
            </span>
            <small>{Math.ceil(state.patience)}s</small>
          </div>
          <div className="bs-patience">
            <div className={'bs-patience-fill' + (patiencePct < 30 ? ' is-low' : '')} style={{ width: `${patiencePct}%` }} />
          </div>
          <ul className="bs-order-list">
            <li><strong>Cốt trà:</strong> {orderTea?.name}</li>
            <li><strong>Đường / Đá:</strong> {state.order.sugar}% đường · {state.order.ice}% đá</li>
            <li>
              <strong>Topping:</strong>{' '}
              {state.order.toppings.map(id => TOPPINGS.find(t => t.id === id)?.name).join(' + ')}
            </li>
          </ul>
        </section>

        <section className="bs-cup-card" aria-label="Ly đang pha">
          <div className="bs-cup-visual">
            <div className="bs-cup-liquid" style={{ background: cupTea ? cupTea.color : 'transparent' }}>
              {state.cup.toppings.includes('cheese') && <div className="bs-cup-cheese" />}
              {state.cup.toppings.filter(id => id !== 'cheese').map(id => (
                <span key={id}>{TOPPINGS.find(t => t.id === id)?.icon}</span>
              ))}
            </div>
          </div>
          <small>{cupTea ? cupTea.name : 'Chưa chọn trà'} · {state.cup.sugar}%Đ/{state.cup.ice}%Đá</small>
        </section>
      </div>

      {state.status === 'playing' ? (
        <div className="bs-station">
          <div>
            <div className="bs-group-title">1. Chọn cốt trà</div>
            <div className="bs-pills">
              {TEAS.map(t => (
                <button
                  key={t.id}
                  type="button"
                  className="bs-pill"
                  aria-pressed={state.cup.tea === t.id}
                  onClick={() => setCupField('tea', t.id)}
                >
                  <span className="bs-swatch" style={{ background: t.color }} />
                  {t.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="bs-group-title">2. Mức đường & đá</div>
            <div className="bs-pills">
              {LEVELS.map(lv => (
                <button
                  key={'s' + lv}
                  type="button"
                  className="bs-pill"
                  aria-pressed={state.cup.sugar === lv}
                  onClick={() => setCupField('sugar', lv)}
                >
                  🍬 {lv}%
                </button>
              ))}
              {LEVELS.map(lv => (
                <button
                  key={'i' + lv}
                  type="button"
                  className="bs-pill"
                  aria-pressed={state.cup.ice === lv}
                  onClick={() => setCupField('ice', lv)}
                >
                  🧊 {lv}%
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="bs-group-title">3. Chọn topping</div>
            <div className="bs-pills">
              {TOPPINGS.map(tp => (
                <button
                  key={tp.id}
                  type="button"
                  className="bs-pill"
                  aria-pressed={state.cup.toppings.includes(tp.id)}
                  onClick={() => toggleTopping(tp.id)}
                >
                  {tp.icon} {tp.name}
                </button>
              ))}
            </div>
          </div>

          <div className="bs-actions">
            <button type="button" onClick={resetCup}>🗑 Làm lại</button>
            <button type="button" className="primary" onClick={serveOrder}>🧋 Lắc & Giao khách</button>
          </div>
        </div>
      ) : (
        <div className="bs-over">
          <strong>Kết thúc ca làm!</strong>
          <span>Điểm: {state.score} · Đã phục vụ: {state.served} ly · Kỷ lục: {best}</span>
          <button type="button" className="primary" onClick={() => startGame(mode)}>Chơi lại</button>
        </div>
      )}
    </main>
  )
}
