import React, { useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  BASES,
  bestKey,
  clearDraft,
  createState,
  FROSTINGS,
  MODES,
  serveCake,
  setLayer,
  tickGame,
  TOPPERS,
  TOPPINGS,
} from './rules.mjs'
import './cakestudio.css'

const MODE_OPTIONS = [
  ['shift', 'Ca làm 90 giây', 'Giao nhiều bánh nhất'],
  ['endless', 'Vô tận', '3 tim, sai hoặc trễ mất tim'],
  ['free', 'Tự do sáng tạo', 'Không giới hạn, tự thiết kế và lưu bánh'],
]

const byId = (list, id) => list.find(item => item.id === id)

function CakePreview({ cake, svgRef }) {
  const base = byId(BASES, cake.base)
  const tier2 = byId(BASES, cake.tier2)
  const frosting = byId(FROSTINGS, cake.frosting)
  const topping = byId(TOPPINGS, cake.topping)
  const topper = byId(TOPPERS, cake.topper)
  const hasTier2 = Boolean(tier2)

  return (
    <svg ref={svgRef} viewBox="0 0 180 164" className="cs-cake-svg" aria-hidden="true">
      {/* Đế bánh */}
      <ellipse cx="90" cy="140" rx="64" ry="11" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2" />
      <rect x="78" y="140" width="24" height="12" rx="4" fill="#cbd5e1" />

      {/* Cốt bánh tầng 1 */}
      {base ? (
        <rect x="36" y="92" width="108" height="46" rx="12" fill={base.color} stroke={base.shade} strokeWidth="2" />
      ) : (
        <rect
          x="36"
          y="92"
          width="108"
          height="46"
          rx="12"
          fill="none"
          stroke="#94a3b8"
          strokeWidth="2"
          strokeDasharray="5 4"
        />
      )}

      {/* Cốt bánh tầng 2 (nếu có) */}
      {hasTier2 && (
        <rect x="52" y="56" width="76" height="38" rx="10" fill={tier2.color} stroke={tier2.shade} strokeWidth="2" />
      )}

      {/* Lớp kem phủ */}
      {frosting && (
        hasTier2 ? (
          <path
            d="M50 62 Q50 50 62 50 L118 50 Q130 50 130 62 L130 70 Q122 76 114 70 Q106 78 98 70 Q90 78 82 70 Q74 78 66 70 Q58 76 50 70 Z"
            fill={frosting.color}
            stroke={frosting.shade}
            strokeWidth="1.5"
          />
        ) : (
          <path
            d="M34 98 Q34 84 50 84 L130 84 Q146 84 146 98 L146 108 Q138 116 130 108 Q122 120 112 108 Q102 118 90 108 Q78 120 68 108 Q58 116 50 108 Q42 116 34 108 Z"
            fill={frosting.color}
            stroke={frosting.shade}
            strokeWidth="1.5"
          />
        )
      )}

      {/* Trang trí viền / trái cây */}
      {topping && (
        <g fontSize="17" textAnchor="middle">
          <text x={hasTier2 ? '66' : '56'} y={hasTier2 ? '56' : '90'}>{topping.icon}</text>
          <text x="90" y={hasTier2 ? '54' : '88'}>{topping.icon}</text>
          <text x={hasTier2 ? '114' : '124'} y={hasTier2 ? '56' : '90'}>{topping.icon}</text>
        </g>
      )}

      {/* Phụ kiện đỉnh */}
      {topper && (
        <text x="90" y={hasTier2 ? '36' : '64'} fontSize="26" textAnchor="middle">
          {topper.icon}
        </text>
      )}
    </svg>
  )
}

export default function CakeStudio({ player }) {
  const [started, setStarted] = useState(false)
  const [mode, setMode] = useState('shift')
  const [state, setState] = useState(() => createState('shift'))
  const [best, setBest] = useState(0)
  const [gallery, setGallery] = useState([])
  const [savedNotice, setSavedNotice] = useState('')
  const previewSvgRef = useRef(null)
  const sound = useSounds('cakestudio')
  const soundRef = useRef(sound)
  soundRef.current = sound

  useEffect(() => {
    setBest(Number(read(bestKey(player, mode), 0)) || 0)
  }, [player, mode])

  function startRun(nextMode = mode) {
    setState(createState(nextMode))
    setStarted(true)
  }

  useEffect(() => {
    if (!started || state.over) return
    const timer = setInterval(() => {
      setState(prev => {
        const next = tickGame(prev, 0.1)
        if (next.lastEvent) soundRef.current.play(next.lastEvent)
        return next
      })
    }, 100)
    return () => clearInterval(timer)
  }, [started, state.over])

  useEffect(() => {
    if (!started || !state.over) return
    const key = bestKey(player, state.mode)
    const prevBest = Number(read(key, 0)) || 0
    if (state.score > prevBest) {
      save(key, state.score)
      setBest(state.score)
    }
  }, [started, state.over, state.score, state.mode, player])

  async function handleChangeMode() {
    if (!state.over && (state.served > 0 || state.draft.base || state.draft.frosting)) {
      const ok = await askUser('Bỏ ca làm bánh hiện tại để đổi chế độ?')
      if (!ok) return
    }
    setStarted(false)
  }

  function pickLayer(part, value) {
    setState(prev => {
      const next = setLayer(prev, part, value)
      if (next.lastEvent) sound.play(next.lastEvent)
      return next
    })
  }

  function handleServe() {
    setState(prev => {
      const next = serveCake(prev)
      if (next.lastEvent) sound.play(next.lastEvent)
      return next
    })
  }

  function handleSaveCreation() {
    if (!state.draft.base && !state.draft.frosting && !state.draft.topping && !state.draft.topper) {
      setSavedNotice('Hãy chọn ít nhất 1 lớp bánh trước khi lưu!')
      return
    }
    setGallery(prev => [{ id: Date.now(), ...state.draft }, ...prev].slice(0, 6))
    sound.play('win')
    setSavedNotice('📸 Đã lưu tác phẩm vào bộ sưu tập!')
    if (previewSvgRef.current) {
      try {
        const xml = new XMLSerializer().serializeToString(previewSvgRef.current)
        const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `banh-kem-${Date.now()}.svg`
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 1000)
      } catch {}
    }
  }

  if (!started) {
    return (
      <StartScreen path="tiem-banh-kem" start={() => startRun(mode)}>
        <Choices title="Chế độ chơi" options={MODE_OPTIONS} value={mode} onChange={setMode} />
      </StartScreen>
    )
  }

  const isFree = state.mode === 'free'
  const showTier2 = isFree || Boolean(state.order?.vip)
  const patiencePct = !isFree && state.order
    ? Math.max(0, Math.min(100, (state.patience / state.order.patienceMax) * 100))
    : 100
  const patienceColor = patiencePct > 50 ? '#22c55e' : patiencePct > 25 ? '#f59e0b' : '#ef4444'

  return (
    <main className="cs-page">
      <ModeButton onClick={handleChangeMode}>⚙ Đổi chế độ · {MODES[mode].name}</ModeButton>

      <div className="cs-hud">
        <div className="cs-stats">
          {isFree ? (
            <div className="cs-stat">
              <span>Chế độ</span>
              <strong>🎨 Tự do sáng tạo</strong>
            </div>
          ) : (
            <>
              <div className="cs-stat">
                <span>Điểm</span>
                <strong>{state.score}</strong>
              </div>
              <div className="cs-stat">
                <span>Kỷ lục</span>
                <strong>{Math.max(best, state.score)}</strong>
              </div>
              <div className="cs-stat">
                <span>Đã giao</span>
                <strong>{state.served} 🎂</strong>
              </div>
              {state.mode === 'shift' ? (
                <div className="cs-stat">
                  <span>Thời gian</span>
                  <strong>{Math.ceil(state.timeLeft)}s</strong>
                </div>
              ) : (
                <div className="cs-stat">
                  <span>Tim</span>
                  <strong aria-label={`Còn ${state.lives} tim`}>
                    {'❤️'.repeat(state.lives)}{'🤍'.repeat(Math.max(0, 3 - state.lives))}
                  </strong>
                </div>
              )}
            </>
          )}
        </div>
        <SoundButton sound={sound} />
      </div>

      {state.over ? (
        <section className="cs-over">
          <h2>{state.mode === 'shift' ? 'Hết ca làm việc!' : 'Tiệm tạm nghỉ rồi!'}</h2>
          <p>
            Bạn đã giao <strong>{state.served}</strong> chiếc bánh kem và đạt <strong>{state.score}</strong> điểm.
          </p>
          <button type="button" className="primary" onClick={() => startRun(mode)}>
            Chơi lại
          </button>
        </section>
      ) : (
        <div className="cs-workspace">
          {/* Cột trái: Mẫu khách đặt hoặc Bộ sưu tập Tự do */}
          {isFree ? (
            <section className="cs-panel">
              <div className="cs-panel-head">
                <h2>Tác phẩm của bạn</h2>
                <span>{gallery.length} đã lưu</span>
              </div>
              <div className="cs-cake-box">
                <CakePreview cake={state.draft} svgRef={previewSvgRef} />
              </div>
              {savedNotice && <div className="cs-feedback ok">{savedNotice}</div>}
              {gallery.length > 0 && (
                <div className="cs-gallery">
                  {gallery.map(item => (
                    <div key={item.id} className="cs-gallery-item">
                      <CakePreview cake={item} />
                    </div>
                  ))}
                </div>
              )}
            </section>
          ) : (
            <section className={`cs-panel ${state.order.vip ? 'cs-vip-panel' : ''}`}>
              <div className="cs-panel-head">
                <h2>{state.order.vip ? '👑 Đơn VIP 2 tầng (×3)' : 'Mẫu khách đặt'}</h2>
                <span>Chuỗi x{state.streak}</span>
              </div>
              <div className="cs-patience" aria-label="Độ kiên nhẫn của khách">
                <div className="cs-patience-fill" style={{ width: `${patiencePct}%`, background: patienceColor }} />
              </div>
              <div className="cs-cake-box">
                <CakePreview cake={state.order} />
              </div>
              <div className="cs-recipe-tags">
                <span className="cs-tag">Cốt: {byId(BASES, state.order.base)?.name}</span>
                {state.order.vip && (
                  <span className="cs-tag cs-tag-vip">Tầng 2: {byId(BASES, state.order.tier2)?.name}</span>
                )}
                <span className="cs-tag">Kem: {byId(FROSTINGS, state.order.frosting)?.name}</span>
                <span className="cs-tag">Viền: {byId(TOPPINGS, state.order.topping)?.name}</span>
                <span className="cs-tag">Đỉnh: {byId(TOPPERS, state.order.topper)?.name}</span>
              </div>
              {state.feedback && (
                <div className={`cs-feedback ${state.feedback.ok ? 'ok' : 'bad'}`}>
                  {state.feedback.text}
                </div>
              )}
            </section>
          )}

          {/* Cột phải: Bàn trang trí bánh */}
          <section className="cs-panel">
            <div className="cs-panel-head">
              <h2>{isFree ? 'Chọn nguyên liệu' : 'Bánh của bạn'}</h2>
            </div>
            {!isFree && (
              <div className="cs-cake-box">
                <CakePreview cake={state.draft} />
              </div>
            )}

            <div className="cs-group">
              <span className="cs-group-label">1. Cốt bánh (Tầng 1)</span>
              <div className="cs-options">
                {BASES.map(item => (
                  <button
                    key={item.id}
                    type="button"
                    className="cs-opt"
                    aria-pressed={state.draft.base === item.id}
                    onClick={() => pickLayer('base', item.id)}
                  >
                    <span className="cs-swatch" style={{ background: item.color }} />
                    {item.name}
                  </button>
                ))}
              </div>
            </div>

            {showTier2 && (
              <div className="cs-group">
                <span className="cs-group-label">👑 Tầng 2 {isFree ? '(tùy chọn)' : '(Đơn VIP)'}</span>
                <div className="cs-options">
                  {BASES.map(item => (
                    <button
                      key={item.id}
                      type="button"
                      className="cs-opt"
                      aria-pressed={state.draft.tier2 === item.id}
                      onClick={() => pickLayer('tier2', state.draft.tier2 === item.id && isFree ? null : item.id)}
                    >
                      <span className="cs-swatch" style={{ background: item.color }} />
                      {item.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="cs-group">
              <span className="cs-group-label">2. Lớp kem phủ</span>
              <div className="cs-options">
                {FROSTINGS.map(item => (
                  <button
                    key={item.id}
                    type="button"
                    className="cs-opt"
                    aria-pressed={state.draft.frosting === item.id}
                    onClick={() => pickLayer('frosting', item.id)}
                  >
                    <span className="cs-swatch" style={{ background: item.color }} />
                    {item.name.replace('Kem ', '')}
                  </button>
                ))}
              </div>
            </div>

            <div className="cs-group">
              <span className="cs-group-label">3. Trang trí viền</span>
              <div className="cs-options">
                {TOPPINGS.map(item => (
                  <button
                    key={item.id}
                    type="button"
                    className="cs-opt"
                    aria-pressed={state.draft.topping === item.id}
                    onClick={() => pickLayer('topping', item.id)}
                  >
                    <span>{item.icon}</span>
                    {item.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="cs-group">
              <span className="cs-group-label">4. Phụ kiện đỉnh</span>
              <div className="cs-options">
                {TOPPERS.map(item => (
                  <button
                    key={item.id}
                    type="button"
                    className="cs-opt"
                    aria-pressed={state.draft.topper === item.id}
                    onClick={() => pickLayer('topper', item.id)}
                  >
                    <span>{item.icon}</span>
                    {item.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="cs-btn-row">
              <button type="button" onClick={() => { setState(prev => clearDraft(prev)); setSavedNotice('') }}>
                Làm lại
              </button>
              {isFree ? (
                <button type="button" className="primary" onClick={handleSaveCreation}>
                  📸 Lưu &amp; Chụp bánh
                </button>
              ) : (
                <button type="button" className="primary" onClick={handleServe}>
                  🎂 Giao bánh
                </button>
              )}
            </div>
          </section>
        </div>
      )}
    </main>
  )
}
