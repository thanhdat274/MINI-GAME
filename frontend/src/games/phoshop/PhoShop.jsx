import React, { useCallback, useEffect, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  MEATS,
  BROTHS,
  HERBS,
  SIDES,
  MODES,
  createEmptyBowl,
  isBowlComplete,
  generateOrder,
  checkOrder,
  scoreServedBowl,
  isRushHour,
  patienceDecayRate,
  labelOf,
} from './rules.mjs'
import './phoshop.css'

function BowlSvg({ bowl }) {
  const brothObj = BROTHS.find(b => b.id === bowl.broth)
  const meatObj = MEATS.find(m => m.id === bowl.meat)

  return (
    <svg viewBox="0 0 220 150" className="ps-bowl-svg" aria-label="Tô phở đang làm">
      {/* Đĩa món kèm */}
      {bowl.side === 'quay' && (
        <g transform="translate(152, 92)">
          <ellipse cx="26" cy="30" rx="30" ry="12" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.5" />
          <rect x="4" y="18" width="42" height="9" rx="4.5" fill="#f59e0b" stroke="#92400e" strokeWidth="1.2" transform="rotate(-14 25 22)" />
          <rect x="8" y="25" width="42" height="9" rx="4.5" fill="#fbbf24" stroke="#92400e" strokeWidth="1.2" transform="rotate(-6 29 29)" />
        </g>
      )}
      {bowl.side === 'trung' && (
        <g transform="translate(156, 94)">
          <ellipse cx="24" cy="28" rx="22" ry="13" fill="#f8fafc" stroke="#94a3b8" strokeWidth="2" />
          <ellipse cx="24" cy="26" rx="16" ry="9" fill="#fef3c7" />
          <circle cx="24" cy="26" r="7" fill="#f59e0b" />
        </g>
      )}

      {/* Bát sứ */}
      <ellipse cx="96" cy="126" rx="52" ry="10" fill="rgba(0,0,0,0.18)" />
      <path d="M30 70 C30 120 58 130 96 130 C134 130 162 120 162 70 Z" fill="#f8fafc" stroke="#1d4ed8" strokeWidth="3" />
      <path d="M42 94 Q96 108 150 94" fill="none" stroke="#2563eb" strokeWidth="2" strokeDasharray="5 4" />
      <ellipse cx="96" cy="70" rx="64" ry="22" fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="3" />

      {/* Nước dùng */}
      {brothObj ? (
        <>
          <ellipse cx="96" cy="70" rx="58" ry="18" fill={brothObj.color} opacity="0.85" />
          <ellipse cx="96" cy="70" rx="50" ry="14" fill={brothObj.tint} opacity="0.45" />
        </>
      ) : (
        <ellipse cx="96" cy="70" rx="58" ry="18" fill="#f1f5f9" />
      )}

      {/* Bánh phở trắng luôn có sẵn trong tô */}
      <path d="M56 68 Q76 80 98 68 T136 72" fill="none" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M62 76 Q84 66 108 77 T132 66" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />

      {/* Thịt */}
      {meatObj && (
        <g>
          <ellipse cx="74" cy="66" rx="14" ry="7.5" fill={meatObj.color} stroke={meatObj.accent} strokeWidth="1.5" transform="rotate(-12 74 66)" />
          <ellipse cx="112" cy="72" rx="15" ry="7.5" fill={meatObj.color} stroke={meatObj.accent} strokeWidth="1.5" transform="rotate(10 112 72)" />
          <ellipse cx="94" cy="63" rx="12" ry="6.5" fill={meatObj.color} stroke={meatObj.accent} strokeWidth="1.2" />
        </g>
      )}

      {/* Hành ngò */}
      {bowl.herbs === 'du' && (
        <g>
          <circle cx="80" cy="74" r="3" fill="#16a34a" />
          <circle cx="96" cy="76" r="3.2" fill="#15803d" />
          <circle cx="106" cy="64" r="2.8" fill="#22c55e" />
          <circle cx="86" cy="62" r="2.5" fill="#22c55e" />
          <circle cx="122" cy="67" r="2.6" fill="#16a34a" />
        </g>
      )}
    </svg>
  )
}

export default function PhoShop({ player }) {
  const [mode, setMode] = useState(MODES[0].id)
  const [phase, setPhase] = useState('start') // 'start' | 'playing' | 'done'
  const [order, setOrder] = useState(() => generateOrder(0))
  const [bowl, setBowl] = useState(createEmptyBowl)
  const [score, setScore] = useState(0)
  const [served, setServed] = useState(0)
  const [combo, setCombo] = useState(0)
  const [lives, setLives] = useState(3)
  const [timeLeft, setTimeLeft] = useState(90)
  const [patience, setPatience] = useState(18)
  const [feedback, setFeedback] = useState(null) // { ok, text }

  const sound = useSounds('phoshop')
  const bestKey = `phoshop:best:${player.type}:${player.name}:${mode}`
  const bestScore = Number(read(bestKey) || 0)

  const finishGame = useCallback(finalScore => {
    setPhase('done')
    const prev = Number(read(bestKey) || 0)
    if (finalScore > prev) save(bestKey, String(finalScore))
    sound.play('win')
  }, [bestKey, sound])

  const nextCustomer = useCallback(nextServed => {
    const o = generateOrder(nextServed)
    setOrder(o)
    setPatience(o.patienceSec)
    setBowl(createEmptyBowl())
  }, [])

  const startGame = useCallback(() => {
    const first = generateOrder(0)
    setOrder(first)
    setPatience(first.patienceSec)
    setBowl(createEmptyBowl())
    setScore(0)
    setServed(0)
    setCombo(0)
    setLives(3)
    setTimeLeft(90)
    setFeedback(null)
    setPhase('playing')
  }, [])

  // Đồng hồ ca sáng & thanh kiên nhẫn khách
  useEffect(() => {
    if (phase !== 'playing') return
    const timer = setInterval(() => {
      if (mode === 'shift90') {
        setTimeLeft(prev => {
          const next = +(prev - 0.1).toFixed(1)
          if (next <= 0) {
            finishGame(score)
            return 0
          }
          return next
        })
      }

      const rushNow = isRushHour(mode, timeLeft, served)
      const decay = 0.1 * patienceDecayRate(rushNow)

      setPatience(prev => {
        const next = +(prev - decay).toFixed(2)
        if (next <= 0) {
          sound.play('miss')
          setCombo(0)
          setFeedback({ ok: false, text: `${order.customer} đợi lâu quá nên bỏ đi!` })
          if (mode === 'endless') {
            setLives(l => {
              const nl = l - 1
              if (nl <= 0) finishGame(score)
              return nl
            })
          }
          const nextOrd = generateOrder(served)
          setOrder(nextOrd)
          setBowl(createEmptyBowl())
          return nextOrd.patienceSec
        }
        return next
      })
    }, 100)
    return () => clearInterval(timer)
  }, [phase, mode, timeLeft, order.customer, score, served, finishGame, sound])

  const handleServe = () => {
    if (!isBowlComplete(bowl)) return
    const res = checkOrder(order, bowl)
    if (res.ok) {
      const rushNow = isRushHour(mode, timeLeft, served)
      const gained = scoreServedBowl(patience / order.patienceSec, combo, {
        vip: order.vip,
        rushHour: rushNow,
      })
      const nextScore = score + gained
      const nextServed = served + 1
      setScore(nextScore)
      setServed(nextServed)
      setCombo(c => c + 1)
      const extra = order.vip ? ' (👑 Tip ×3!)' : rushNow ? ' (🔥 ×1.5!)' : ''
      setFeedback({ ok: true, text: `Tuyệt ngon! +${gained} điểm${extra}` })
      sound.play('match')
      nextCustomer(nextServed)
    } else {
      sound.play('miss')
      setCombo(0)
      setFeedback({ ok: false, text: `Sai ${res.mismatches.join(', ')}!` })
      if (mode === 'endless') {
        const nl = lives - 1
        setLives(nl)
        if (nl <= 0) {
          finishGame(score)
          return
        }
      }
      setBowl(createEmptyBowl())
    }
  }

  const changeMode = async () => {
    if (phase === 'playing') {
      const ok = await askUser('Đang bán dở ca phở, quay ra đổi chế độ?')
      if (!ok) return
    }
    setPhase('start')
  }

  if (phase === 'start') {
    return (
      <StartScreen path="quan-pho-gia-truyen" start={startGame}>
        <Choices
          title="Chọn chế độ"
          options={MODES.map(m => [m.id, m.name, m.note])}
          value={mode}
          onChange={setMode}
          columns={2}
        />
      </StartScreen>
    )
  }

  const modeObj = MODES.find(m => m.id === mode) || MODES[0]
  const rushHour = isRushHour(mode, timeLeft, served)
  const patiencePct = Math.max(0, Math.min(100, (patience / order.patienceSec) * 100))
  const patienceColor = patiencePct > 50 ? '#16a34a' : patiencePct > 25 ? '#f59e0b' : '#dc2626'

  return (
    <div className="ps-wrap">
      <ModeButton onClick={changeMode}>
        ⚙ Đổi chế độ · {modeObj.name}
      </ModeButton>

      <div className="ps-bar">
        <div className="ps-stats">
          <div className="ps-stat">
            <small>Điểm</small>
            <strong>{score}</strong>
          </div>
          <div className="ps-stat">
            <small>Đã bán</small>
            <strong>{served} tô</strong>
          </div>
          {mode === 'shift90' ? (
            <div className="ps-stat">
              <small>Thời gian</small>
              <strong>{Math.ceil(timeLeft)}s</strong>
            </div>
          ) : (
            <div className="ps-stat">
              <small>Uy tín</small>
              <strong>{'❤️'.repeat(Math.max(0, lives))}{'🖤'.repeat(Math.max(0, 3 - lives))}</strong>
            </div>
          )}
          <div className="ps-stat">
            <small>Kỷ lục</small>
            <strong>{Math.max(bestScore, score)}</strong>
          </div>
          {rushHour && (
            <div className="ps-stat">
              <small>🔥 Cao điểm</small>
              <strong>×1.5</strong>
            </div>
          )}
        </div>
        <SoundButton sound={sound} />
      </div>

      {phase === 'playing' ? (
        <>
          <div className="ps-order">
            <div className="ps-order-head">
              <span>
                {order.vip ? `👑 Khách Đặc Biệt · ${order.customer} (Tip ×3)` : `🍜 Đơn của ${order.customer}`}
              </span>
              <span>{Math.ceil(patience)}s</span>
            </div>
            <div className="ps-order-tags">
              <span className="ps-tag">Thịt: {labelOf(MEATS, order.meat)}</span>
              <span className="ps-tag">Nước: {labelOf(BROTHS, order.broth)}</span>
              <span className="ps-tag">{labelOf(HERBS, order.herbs)}</span>
              <span className="ps-tag">Kèm: {labelOf(SIDES, order.side)}</span>
            </div>
            <div className="ps-patience">
              <div
                className="ps-patience-fill"
                style={{ width: `${patiencePct}%`, backgroundColor: patienceColor }}
              />
            </div>
          </div>

          <div className="ps-kitchen">
            <div className="ps-bowl-card">
              <BowlSvg bowl={bowl} />
              <div className={`ps-feedback ${feedback ? (feedback.ok ? 'ok' : 'err') : ''}`}>
                {feedback ? feedback.text : 'Chọn đủ 4 bước rồi bấm Giao phở'}
              </div>
            </div>

            <div className="ps-controls">
              <div className="ps-group">
                <div className="ps-group-title">1. Loại thịt</div>
                <div className="ps-opts">
                  {MEATS.map(m => (
                    <button
                      key={m.id}
                      type="button"
                      className="ps-opt"
                      aria-pressed={bowl.meat === m.id}
                      onClick={() => {
                        sound.play('flip')
                        setBowl(b => ({ ...b, meat: m.id }))
                      }}
                    >
                      {m.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="ps-group">
                <div className="ps-group-title">2. Nước dùng</div>
                <div className="ps-opts">
                  {BROTHS.map(br => (
                    <button
                      key={br.id}
                      type="button"
                      className="ps-opt"
                      aria-pressed={bowl.broth === br.id}
                      onClick={() => {
                        sound.play('flip')
                        setBowl(b => ({ ...b, broth: br.id }))
                      }}
                    >
                      {br.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="ps-group">
                <div className="ps-group-title">3. Hành ngò</div>
                <div className="ps-opts">
                  {HERBS.map(h => (
                    <button
                      key={h.id}
                      type="button"
                      className="ps-opt"
                      aria-pressed={bowl.herbs === h.id}
                      onClick={() => {
                        sound.play('flip')
                        setBowl(b => ({ ...b, herbs: h.id }))
                      }}
                    >
                      {h.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="ps-group">
                <div className="ps-group-title">4. Món kèm</div>
                <div className="ps-opts">
                  {SIDES.map(s => (
                    <button
                      key={s.id}
                      type="button"
                      className="ps-opt"
                      aria-pressed={bowl.side === s.id}
                      onClick={() => {
                        sound.play('flip')
                        setBowl(b => ({ ...b, side: s.id }))
                      }}
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="ps-submit-row">
                <button
                  type="button"
                  className="ps-btn-clear"
                  onClick={() => setBowl(createEmptyBowl())}
                >
                  Làm lại
                </button>
                <button
                  type="button"
                  className="primary"
                  disabled={!isBowlComplete(bowl)}
                  onClick={handleServe}
                >
                  Giao phở
                </button>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="ps-done">
          <h2>Hết ca bán hàng!</h2>
          <p>Bạn đã phục vụ <strong>{served}</strong> tô phở và đạt <strong>{score}</strong> điểm.</p>
          <div className="ps-done-actions">
            <button type="button" className="primary" onClick={startGame}>
              Mở ca mới
            </button>
            <button type="button" className="ps-btn-clear" onClick={() => setPhase('start')}>
              Đổi chế độ
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
