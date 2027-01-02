import React, { useCallback, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  LAYERS,
  MIN_WIDTH,
  MAX_WIDTH,
  DEFAULT_SHAPE,
  GLAZES,
  PATTERNS,
  MODES,
  clampWidth,
  calcShapeMatch,
  generatePotteryOrder,
  evaluatePottery,
  buildVasePath,
} from './rules.mjs'
import './pottery.css'

function VaseSvg({ shape, targetShape, glazeId, patternId }) {
  const glaze = GLAZES.find(g => g.id === glazeId) || GLAZES[0]
  const vasePath = buildVasePath(shape)
  const targetPath = targetShape ? buildVasePath(targetShape) : null

  return (
    <svg viewBox="0 0 200 205" className="pt-svg" aria-label="Bình gốm trên bàn xoay">
      <defs>
        <clipPath id="pt-vase-clip">
          <path d={vasePath} />
        </clipPath>
      </defs>

      {/* Bàn xoay */}
      <ellipse cx="100" cy="182" rx="72" ry="12" fill="#78350f" stroke="#d97706" strokeWidth="2" />
      <ellipse cx="100" cy="177" rx="58" ry="8" fill="#92400e" />

      {/* Thân bình */}
      <path d={vasePath} fill={glaze.fill} stroke={glaze.stroke} strokeWidth="3" />

      {/* Hoa văn cắt gọn bên trong thân bình */}
      <g clipPath="url(#pt-vase-clip)" stroke={glaze.pattern} fill="none" strokeWidth="2">
        {patternId === 'sen' && (
          <g transform="translate(100, 108)">
            <path d="M0 -18 C8 -6 8 6 0 14 C-8 6 -8 -6 0 -18 Z" fill={glaze.pattern} fillOpacity="0.22" />
            <path d="M-18 -2 C-6 -8 0 2 0 14 C-12 12 -20 6 -18 -2 Z" />
            <path d="M18 -2 C6 -8 0 2 0 14 C12 12 20 6 18 -2 Z" />
            <line x1="-60" y1="24" x2="60" y2="24" strokeDasharray="5 4" />
          </g>
        )}
        {patternId === 'rong' && (
          <g>
            <path d="M40 86 Q70 68 100 86 T160 86" strokeWidth="2.5" />
            <path d="M46 112 Q75 94 104 112 T156 112" strokeWidth="2.5" />
            <circle cx="80" cy="84" r="5" />
            <circle cx="122" cy="110" r="5" />
          </g>
        )}
        {patternId === 'song' && (
          <g>
            <path d="M30 78 Q55 66 80 78 T130 78 T175 78" />
            <path d="M30 104 Q55 92 80 104 T130 104 T175 104" />
            <path d="M30 130 Q55 118 80 130 T130 130 T175 130" />
          </g>
        )}
      </g>

      {/* Miệng bình */}
      <ellipse cx="100" cy="26" rx={shape[0]} ry="5.5" fill={glaze.fill} stroke={glaze.stroke} strokeWidth="2.5" />

      {/* Đường nét đứt dáng mẫu */}
      {targetPath && (
        <path
          d={targetPath}
          fill="none"
          stroke="#ef4444"
          strokeWidth="2.2"
          strokeDasharray="6 4"
          opacity="0.85"
        />
      )}
    </svg>
  )
}

export default function Pottery({ player }) {
  const [mode, setMode] = useState(MODES[0].id)
  const [phase, setPhase] = useState('start') // 'start' | 'playing' | 'done'
  const [orderIdx, setOrderIdx] = useState(0)
  const [order, setOrder] = useState(() => generatePotteryOrder(0))
  const [shape, setShape] = useState([...DEFAULT_SHAPE])
  const [glaze, setGlaze] = useState(GLAZES[0].id)
  const [pattern, setPattern] = useState(PATTERNS[0].id)
  const [score, setScore] = useState(0)
  const [feedback, setFeedback] = useState(null)

  const sound = useSounds('pottery')
  const bestKey = `pottery:best:${player.type}:${player.name}:orders`
  const bestScore = Number(read(bestKey) || 0)

  const startGame = useCallback(() => {
    setOrderIdx(0)
    setOrder(generatePotteryOrder(0))
    setShape([...DEFAULT_SHAPE])
    setGlaze(GLAZES[0].id)
    setPattern(PATTERNS[0].id)
    setScore(0)
    setFeedback(null)
    setPhase('playing')
  }, [])

  const updateLayer = (idx, value) => {
    setShape(prev => {
      const next = [...prev]
      next[idx] = clampWidth(value)
      return next
    })
  }

  const handleBakeAndDeliver = () => {
    if (mode === 'free') {
      sound.play('match')
      setFeedback({ ok: true, text: 'Đã nung xong tác phẩm gốm Bát Tràng tuyệt đẹp!' })
      return
    }

    const res = evaluatePottery(order, { shape, glaze, pattern })
    if (!res.passed) {
      sound.play('miss')
      const reasons = []
      if (res.match < 85) reasons.push(`dáng mới khớp ${res.match}% (cần ≥ 85%)`)
      if (!res.glazeOk) reasons.push('chưa đúng màu men')
      if (!res.patternOk) reasons.push('chưa đúng hoa văn')
      setFeedback({ ok: false, text: `Chưa đạt: ${reasons.join(', ')}.` })
      return
    }

    const nextScore = score + res.score
    setScore(nextScore)
    sound.play('match')

    if (orderIdx + 1 >= 5) {
      const prevBest = Number(read(bestKey) || 0)
      if (nextScore > prevBest) save(bestKey, String(nextScore))
      sound.play('win')
      setPhase('done')
      return
    }

    const nextIdx = orderIdx + 1
    setOrderIdx(nextIdx)
    setOrder(generatePotteryOrder(nextIdx))
    setShape([...DEFAULT_SHAPE])
    setFeedback({ ok: true, text: `Hoàn hảo (${res.match}%)! +${res.score} điểm. Mời làm bình tiếp theo!` })
  }

  const changeMode = async () => {
    if (phase === 'playing' && mode === 'orders') {
      const ok = await askUser('Đang làm dở đơn hàng gốm, quay ra đổi chế độ?')
      if (!ok) return
    }
    setPhase('start')
  }

  if (phase === 'start') {
    return (
      <StartScreen path="xuong-gom-bat-trang" start={startGame}>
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
  const match = mode === 'orders' ? calcShapeMatch(shape, order.shape) : null
  const glazeLabel = GLAZES.find(g => g.id === order.glaze)?.name
  const patternLabel = PATTERNS.find(p => p.id === order.pattern)?.name

  return (
    <div className="pt-wrap">
      <ModeButton onClick={changeMode}>
        ⚙ Đổi chế độ · {modeObj.name}
      </ModeButton>

      <div className="pt-bar">
        <div className="pt-stats">
          {mode === 'orders' ? (
            <>
              <div className="pt-stat">
                <small>Đơn hàng</small>
                <strong>{orderIdx + 1} / 5</strong>
              </div>
              <div className="pt-stat">
                <small>Điểm</small>
                <strong>{score}</strong>
              </div>
              <div className="pt-stat">
                <small>Kỷ lục</small>
                <strong>{Math.max(bestScore, score)}</strong>
              </div>
            </>
          ) : (
            <div className="pt-stat">
              <small>Chế độ</small>
              <strong>Tự do sáng tạo</strong>
            </div>
          )}
        </div>
        <SoundButton sound={sound} />
      </div>

      {phase === 'playing' ? (
        <>
          {mode === 'orders' && (
            <div className="pt-order-banner">
              <strong>🏺 Mẫu đặt: {order.title}</strong>
              <div className="pt-tags">
                <span className="pt-tag">Men: {glazeLabel}</span>
                <span className="pt-tag">Hoa văn: {patternLabel}</span>
                <span className="pt-tag">Đạt: ≥ 85% dáng</span>
              </div>
            </div>
          )}

          <div className="pt-studio">
            <div className="pt-wheel-card">
              <VaseSvg
                shape={shape}
                targetShape={mode === 'orders' ? order.shape : null}
                glazeId={glaze}
                patternId={pattern}
              />
              {mode === 'orders' && (
                <div className={`pt-match-pill${match >= 85 ? ' good' : ''}`}>
                  Khớp dáng mẫu: {match}%
                </div>
              )}
              <div className={`pt-feedback ${feedback ? (feedback.ok ? 'ok' : 'err') : ''}`}>
                {feedback ? feedback.text : 'Kéo thanh trượt hoặc bấm +/− để nặn từng tầng'}
              </div>
            </div>

            <div className="pt-controls">
              <div className="pt-panel">
                <div className="pt-panel-title">1. Nặn dáng bình (5 tầng)</div>
                {LAYERS.map((layer, idx) => (
                  <div key={layer.id} className="pt-layer-row">
                    <label htmlFor={`pt-l-${idx}`}>{layer.name}</label>
                    <button
                      type="button"
                      className="pt-step-btn"
                      aria-label={`Thu nhỏ ${layer.name}`}
                      onClick={() => updateLayer(idx, shape[idx] - 4)}
                    >
                      −
                    </button>
                    <input
                      id={`pt-l-${idx}`}
                      type="range"
                      className="pt-slider"
                      min={MIN_WIDTH}
                      max={MAX_WIDTH}
                      value={shape[idx]}
                      onChange={e => updateLayer(idx, Number(e.target.value))}
                    />
                    <button
                      type="button"
                      className="pt-step-btn"
                      aria-label={`Mở rộng ${layer.name}`}
                      onClick={() => updateLayer(idx, shape[idx] + 4)}
                    >
                      +
                    </button>
                  </div>
                ))}
              </div>

              <div className="pt-panel">
                <div className="pt-panel-title">2. Chọn màu men</div>
                <div className="pt-opts">
                  {GLAZES.map(g => (
                    <button
                      key={g.id}
                      type="button"
                      className="pt-opt"
                      aria-pressed={glaze === g.id}
                      onClick={() => {
                        sound.play('flip')
                        setGlaze(g.id)
                      }}
                    >
                      {g.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-panel">
                <div className="pt-panel-title">3. Vẽ hoa văn</div>
                <div className="pt-opts">
                  {PATTERNS.map(p => (
                    <button
                      key={p.id}
                      type="button"
                      className="pt-opt"
                      aria-pressed={pattern === p.id}
                      onClick={() => {
                        sound.play('flip')
                        setPattern(p.id)
                      }}
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-actions">
                <button
                  type="button"
                  className="pt-btn"
                  onClick={() => setShape([...DEFAULT_SHAPE])}
                >
                  Nặn lại
                </button>
                <button type="button" className="primary" onClick={handleBakeAndDeliver}>
                  {mode === 'orders' ? '🔥 Nung & Giao' : '🔥 Nung gốm'}
                </button>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="pt-done">
          <h2>Hoàn thành 5 đơn hàng gốm!</h2>
          <p>Nghệ nhân đạt tổng cộng <strong>{score}</strong> điểm.</p>
          <div className="pt-done-actions">
            <button type="button" className="primary" onClick={startGame}>
              Nhận lô đơn mới
            </button>
            <button type="button" className="pt-btn" onClick={() => setPhase('start')}>
              Đổi chế độ
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
