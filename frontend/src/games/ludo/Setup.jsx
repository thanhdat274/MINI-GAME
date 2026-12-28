import React from 'react'
import { COLORS } from './board.mjs'

export function Choice({ label, value, options, disabled, onChange }) {
  return (
    <div className="ludo-choice" role="group" aria-label={label}>
      <strong>{label}</strong>
      <div>
        {options.map(([id, text]) => (
          <button
            key={String(id)}
            type="button"
            className={id === value ? 'active' : ''}
            aria-pressed={id === value}
            disabled={disabled}
            onClick={() => onChange(id)}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  )
}

export function Rules({ options, setOptions, bots, disabled }) {
  const field = (label, key, choices) => (
    <Choice label={label} value={options[key]} options={choices} disabled={disabled}
      onChange={value => setOptions({ ...options, [key]: value })} />
  )
  return (
    <>
      {bots && field('Độ khó của máy', 'botLevel', [['easy', 'Dễ'], ['medium', 'Vừa'], ['hard', 'Khó']])}
      {field('Số ngựa', 'pawns', [[2, '2 (ván nhanh)'], [4, '4']])}
      {field('Về đích', 'strictHome', [[false, 'Vào chuồng là được'], [true, 'Xếp từ bậc 6 xuống']])}
      {field('Kết thúc', 'fullRank', [[false, 'Có người thắng'], [true, 'Đủ thứ hạng']])}
      {field('Ô đặc biệt', 'special', [[false, 'Tắt'], [true, 'Bật']])}
      {options.special && (
        <p className="ludo-note">⚡ Dừng ở ô tia chớp được tung thêm. 🛡️ Ngựa đứng ở ô khiên không bị đá.</p>
      )}
    </>
  )
}

export default function Setup({ viewMode, setViewMode, slots, setSlots, options, setOptions, record, saved, onResume, onStart, onOnline }) {
  const update = (idx, change) => setSlots(slots.map((s, i) => (i === idx ? { ...s, ...change } : s)))
  const active = slots.filter(s => s.active)

  return (
    <main className="ludo-page">
      <div className="ludo-setup-card">
        <h1>🐎 Cờ cá ngựa</h1>
        {record.played > 0 && (
          <p className="ludo-sub">
            Đã thắng {record.won}/{record.played} ván{record.streak > 1 && ` · 🔥 Chuỗi thắng ${record.streak}`}
          </p>
        )}

        <button type="button" className="ludo-start-btn online" onClick={onOnline}>🌐 Chơi online với bạn bè</button>
        {saved && (
          <button type="button" className="ludo-start-btn resume" onClick={onResume}>▶ Chơi tiếp ván đang dở</button>
        )}

        <div className="ludo-mode-switch" role="group" aria-label="Chọn bản 2D hoặc 3D">
          {[['2d', '🗺️ Bàn cờ 2D'], ['3d', '🧊 Bàn cờ 3D']].map(([id, text]) => (
            <button
              key={id}
              type="button"
              className={viewMode === id ? 'active' : ''}
              aria-pressed={viewMode === id}
              onClick={() => setViewMode(id)}
            >
              {text}
            </button>
          ))}
        </div>

        <div className="ludo-players-setup">
          {slots.map((slot, idx) => {
            const color = COLORS[slot.colorIdx]
            return (
              <div key={color.id} className={`ludo-slot ${slot.active ? '' : 'off'}`}>
                <span className="ludo-dot" style={{ background: color.hex }} />
                <input
                  type="text"
                  value={slot.name}
                  aria-label={`Tên người chơi ${color.name}`}
                  disabled={!slot.active}
                  maxLength={18}
                  onChange={e => update(idx, { name: e.target.value })}
                />
                <button type="button" className="ludo-chip" disabled={!slot.active} onClick={() => update(idx, { isBot: !slot.isBot })}>
                  {slot.isBot ? '🤖 Máy' : '👤 Người'}
                </button>
                <button type="button" className="ludo-chip" aria-pressed={slot.active} onClick={() => update(idx, { active: !slot.active })}>
                  {slot.active ? 'Bật' : 'Tắt'}
                </button>
              </div>
            )
          })}
        </div>

        <Rules options={options} setOptions={setOptions} bots={active.some(s => s.isBot)} />

        <button type="button" className="ludo-start-btn" disabled={active.length < 2} onClick={onStart}>
          Bắt đầu ván mới ({active.length} người)
        </button>
        {active.length < 2 && <p className="ludo-warn">Cần ít nhất 2 người chơi để bắt đầu.</p>}
      </div>
    </main>
  )
}
