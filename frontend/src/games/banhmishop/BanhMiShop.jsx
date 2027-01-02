import React, { useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  MODES,
  SAUCES,
  FILLINGS,
  VEGGIES,
  CHILI,
  createShift,
  emptyBread,
  isBreadComplete,
  serveBread,
  tickShift,
} from './rules.mjs'
import './banhmishop.css'

const PATH = 'quan-banh-mi'

function bestKey(player, mode) {
  return `banhmishop:best:${player?.type || 'guest'}:${player?.name || 'anon'}:${mode}`
}

function labelOf(list, id) {
  return list.find((item) => item.id === id)?.name || '—'
}

function BreadPreview({ bread }) {
  const sauceColor =
    bread.sauce === 'pate-bo' ? '#9e5c45' : bread.sauce === 'bo' ? '#fde047' : bread.sauce === 'tuong' ? '#5c3317' : null

  return (
    <svg viewBox="0 0 240 120" aria-label="Ổ bánh mì đang lắp">
      <ellipse cx="120" cy="98" rx="92" ry="12" fill="currentColor" opacity="0.12" />
      {/* Vỏ dưới */}
      <path d="M26 70 Q32 98 120 98 Q208 98 214 70 Z" fill="#d98c36" stroke="#7c4514" strokeWidth="2.5" />
      {/* Sốt */}
      {sauceColor && <path d="M40 68 Q120 80 200 68 L194 60 Q120 70 46 60 Z" fill={sauceColor} />}
      {/* Nhân chính */}
      {bread.filling === 'thit-nguoi' && (
        <g>
          <ellipse cx="82" cy="60" rx="26" ry="9" fill="#ef8a7a" stroke="#a6483b" strokeWidth="1.5" />
          <ellipse cx="124" cy="58" rx="28" ry="9" fill="#e67363" stroke="#a6483b" strokeWidth="1.5" />
          <ellipse cx="164" cy="60" rx="24" ry="8" fill="#ef8a7a" stroke="#a6483b" strokeWidth="1.5" />
        </g>
      )}
      {bread.filling === 'xiu-mai' && (
        <g fill="#b4432c" stroke="#782515" strokeWidth="1.5">
          <circle cx="80" cy="58" r="12" />
          <circle cx="120" cy="56" r="13" />
          <circle cx="160" cy="58" r="12" />
        </g>
      )}
      {bread.filling === 'cha-lua' && (
        <g fill="#f5e6cc" stroke="#b89f78" strokeWidth="1.5">
          <rect x="60" y="50" width="38" height="14" rx="7" />
          <rect x="102" y="48" width="38" height="14" rx="7" />
          <rect x="144" y="50" width="38" height="14" rx="7" />
        </g>
      )}
      {bread.filling === 'op-la' && (
        <g>
          <ellipse cx="120" cy="58" rx="48" ry="12" fill="#fffdf5" stroke="#d4c7a9" strokeWidth="1.5" />
          <circle cx="104" cy="57" r="9" fill="#f59e0b" />
          <circle cx="136" cy="57" r="9" fill="#f59e0b" />
        </g>
      )}
      {/* Đồ chua & ngò */}
      {bread.veggie && (
        <g>
          <path d="M58 52 L78 46 M96 50 L118 44 M134 50 L156 44 M164 52 L182 47" stroke="#fb923c" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M68 54 L86 49 M112 52 L130 47 M148 53 L166 48" stroke="#fef3c7" strokeWidth="3" strokeLinecap="round" />
          {bread.veggie === 'du' && (
            <path d="M56 54 Q72 40 88 52 M104 52 Q120 38 136 50 M150 54 Q166 40 182 52" stroke="#22c55e" strokeWidth="4" strokeLinecap="round" fill="none" />
          )}
        </g>
      )}
      {/* Ớt */}
      {bread.chili === 'cay' && (
        <g fill="#e11d48">
          <circle cx="84" cy="46" r="4.5" />
          <circle cx="120" cy="44" r="4.5" />
          <circle cx="156" cy="46" r="4.5" />
        </g>
      )}
      {/* Vỏ bánh trên */}
      <path d="M24 64 Q30 22 120 22 Q210 22 216 64 Q120 50 24 64 Z" fill="#f2b24c" stroke="#7c4514" strokeWidth="2.5" />
      <path d="M62 36 Q82 44 98 35 M112 33 Q130 41 146 33 M158 36 Q174 44 188 37" stroke="#c47824" strokeWidth="2.5" strokeLinecap="round" fill="none" />
    </svg>
  )
}

export default function BanhMiShop({ player }) {
  const [mode, setMode] = useState('shift')
  const [started, setStarted] = useState(false)
  const [shift, setShift] = useState(() => createShift('shift', 1))
  const [bread, setBread] = useState(() => emptyBread())
  const [best, setBest] = useState(() => read(bestKey(player, 'shift'), 0))
  const shiftRef = useRef(shift)
  const sound = useSounds('banhmishop')

  shiftRef.current = shift

  useEffect(() => {
    setBest(read(bestKey(player, mode), 0))
  }, [player, mode])

  function startNew(selectedMode = mode) {
    sound.prepare()
    const fresh = createShift(selectedMode, Math.floor(Math.random() * 10000) + 1)
    shiftRef.current = fresh
    setShift(fresh)
    setBread(emptyBread())
    setStarted(true)
  }

  async function backToMenu() {
    if (shiftRef.current.status === 'playing' && shiftRef.current.served > 0) {
      if (!(await askUser('Bỏ ca bán đang chơi và quay lại chọn chế độ?'))) return
    }
    setStarted(false)
  }

  useEffect(() => {
    if (!started) return
    const timer = setInterval(() => {
      setShift((prev) => {
        if (prev.status !== 'playing') return prev
        const next = tickShift(prev, 0.1)
        if (next.missed > prev.missed || next.status === 'over') {
          sound.play('miss')
        }
        return next
      })
    }, 100)
    return () => clearInterval(timer)
  }, [started, sound])

  function pickPart(field, value) {
    if (shift.status !== 'playing') return
    sound.play('flip')
    setBread((prev) => ({ ...prev, [field]: value }))
  }

  function handleServe() {
    if (shift.status !== 'playing' || !isBreadComplete(bread)) return
    const res = serveBread(shift, bread)
    setShift(res.state)
    if (res.ok) {
      sound.play('match')
      setBread(emptyBread())
      if (res.state.score > read(bestKey(player, res.state.mode), 0)) {
        save(bestKey(player, res.state.mode), res.state.score)
        setBest(res.state.score)
      }
    } else {
      sound.play('miss')
    }
  }

  if (!started) {
    return (
      <StartScreen path={PATH} start={() => startNew(mode)}>
        <Choices
          title="Chế độ chơi"
          value={mode}
          onChange={setMode}
          options={Object.values(MODES).map((m) => [m.id, m.name, m.note])}
        />
      </StartScreen>
    )
  }

  const { order } = shift
  const patiencePct = Math.max(0, Math.min(100, (order.patience / order.patienceMax) * 100))
  const patienceColor = patiencePct > 50 ? 'var(--success)' : patiencePct > 25 ? 'var(--warning)' : 'var(--error)'
  const modeLabel = MODES[shift.mode]?.name || 'Ca sáng'

  return (
    <main className="bm-wrap">
      <ModeButton onClick={backToMenu}>⚙ Đổi chế độ · {modeLabel}</ModeButton>

      <div className="bm-hud">
        <div className="bm-stat">
          <small>Điểm · Kỷ lục</small>
          <b>
            {shift.score} · {best}
          </b>
        </div>
        <div className="bm-stat">
          <small>Đã bán</small>
          <b>
            {shift.served} ổ {shift.streak >= 2 ? `🔥${shift.streak}` : ''}
          </b>
        </div>
        <div className="bm-stat">
          <small>{shift.mode === 'shift' ? 'Thời gian' : 'Tim còn'}</small>
          <b>
            {shift.mode === 'shift'
              ? `${Math.ceil(shift.timeLeft)}s`
              : '❤️'.repeat(Math.max(0, shift.lives)) || '0'}
          </b>
        </div>
        <div className="bm-stat">
          <small>Đơn số</small>
          <b>#{order.id}</b>
        </div>
        <SoundButton sound={sound} />
      </div>

      {shift.status === 'over' ? (
        <section className="bm-over" role="status">
          <h2>Hết ca bán hàng!</h2>
          <p>
            Bạn đã bán được <b>{shift.served}</b> ổ bánh mì, đạt <b>{shift.score}</b> điểm (chuỗi tốt nhất: <b>{shift.bestStreak}</b>).
          </p>
          <button type="button" className="primary" onClick={() => startNew(shift.mode)}>
            Mở ca mới
          </button>
        </section>
      ) : (
        <>
          <div className="bm-board">
            <section className="bm-order">
              <div className="bm-customer">
                <span className="bm-avatar" aria-hidden="true">
                  {order.customer.emoji}
                </span>
                <div>
                  <h2>{order.customer.name} gọi:</h2>
                  <small>Kiên nhẫn còn {Math.ceil(order.patience)}s</small>
                </div>
              </div>
              <div className="bm-patience" aria-label="Độ kiên nhẫn của khách">
                <div className="bm-patience-fill" style={{ width: `${patiencePct}%`, background: patienceColor }} />
              </div>
              <ul className="bm-ticket">
                <li data-match={bread.sauce === order.sauce}>
                  <small>1. Sốt</small>
                  <b>{labelOf(SAUCES, order.sauce)}</b>
                </li>
                <li data-match={bread.filling === order.filling}>
                  <small>2. Nhân chính</small>
                  <b>{labelOf(FILLINGS, order.filling)}</b>
                </li>
                <li data-match={bread.veggie === order.veggie}>
                  <small>3. Rau dưa</small>
                  <b>{labelOf(VEGGIES, order.veggie)}</b>
                </li>
                <li data-match={bread.chili === order.chili}>
                  <small>4. Ớt</small>
                  <b>{labelOf(CHILI, order.chili)}</b>
                </li>
              </ul>
            </section>

            <section className="bm-plate">
              <div className="bm-svg-box">
                <BreadPreview bread={bread} />
              </div>
              <p className="bm-feedback" role="status">
                {shift.feedback || 'Chọn đủ 4 phần rồi bấm Giao bánh nhé!'}
              </p>
            </section>
          </div>

          <div className="bm-stations">
            <div className="bm-group">
              <h3>1. Sốt</h3>
              <div className="bm-opts">
                {SAUCES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className="bm-opt"
                    aria-pressed={bread.sauce === s.id}
                    onClick={() => pickPart('sauce', s.id)}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="bm-group">
              <h3>2. Nhân chính</h3>
              <div className="bm-opts">
                {FILLINGS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className="bm-opt"
                    aria-pressed={bread.filling === f.id}
                    onClick={() => pickPart('filling', f.id)}
                  >
                    {f.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="bm-group">
              <h3>3. Rau dưa</h3>
              <div className="bm-opts">
                {VEGGIES.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    className="bm-opt"
                    aria-pressed={bread.veggie === v.id}
                    onClick={() => pickPart('veggie', v.id)}
                  >
                    {v.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="bm-group">
              <h3>4. Ớt</h3>
              <div className="bm-opts">
                {CHILI.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="bm-opt"
                    aria-pressed={bread.chili === c.id}
                    onClick={() => pickPart('chili', c.id)}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="bm-actions">
            <button type="button" className="bm-clear" onClick={() => setBread(emptyBread())}>
              Làm lại ổ này
            </button>
            <button type="button" className="primary" disabled={!isBreadComplete(bread)} onClick={handleServe}>
              Giao bánh mì ✓
            </button>
          </div>
        </>
      )}
    </main>
  )
}
