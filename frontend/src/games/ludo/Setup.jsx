import React, { useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import { COLORS } from './board.mjs'
import { QUICK_ROUNDS } from './rules.mjs'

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

const KINDS = [[true, '⚡ Ván nhanh'], [false, 'Đầy đủ']]
const quickText = `Mỗi người 2 ngựa, 1 con xuất phát sẵn. Ra quân bằng 1, 5, 6. Ngựa đầu tiên về chuồng là thắng, tối đa ${QUICK_ROUNDS} lượt mỗi người.`

export function Rules({ options, setOptions, bots, disabled }) {
  const field = (label, key, choices) => (
    <Choice label={label} value={options[key]} options={choices} disabled={disabled}
      onChange={value => setOptions({ ...options, [key]: value })} />
  )
  return (
    <>
      {field('Kiểu ván', 'quick', KINDS)}
      {options.quick && <p className="ludo-note">{quickText}</p>}
      <MoreRules {...{ options, field }} />
      {bots && field('Độ khó của máy', 'botLevel', LEVELS)}
    </>
  )
}

const LEVELS = [['easy', 'Dễ'], ['medium', 'Vừa'], ['hard', 'Khó']]

function MoreRules({ options, field }) {
  return (
    <>
      {!options.quick && <>
        {field('Số ngựa', 'pawns', [[2, '2'], [4, '4']])}
        {field('Về đích', 'strictHome', [[false, 'Vào chuồng là được'], [true, 'Xếp từ bậc 6 xuống']])}
        {field('Kết thúc', 'fullRank', [[false, 'Có người thắng'], [true, 'Đủ thứ hạng']])}
      </>}
      {field('Thưởng lượt', 'vnBonus', [[true, 'Cá ngựa VN (1 & 6)'], [false, 'Quốc tế (chỉ 6)']])}
      {field('Cản đường', 'allowJump', [[false, 'Chặn đường (VN)'], [true, 'Nhảy qua quân']])}
      {field('Ô đặc biệt', 'special', [[false, 'Tắt'], [true, 'Bật']])}
      {options.special && (
        <p className="ludo-note">⚡ Dừng ở ô tia chớp được tung thêm. 🛡️ Ngựa đứng ở ô khiên không bị đá.</p>
      )}
    </>
  )
}

export default function Setup({ viewMode, setViewMode, slots, setSlots, options, setOptions, record, saved, onResume, onStart, onOnline }) {
  const [mode, setMode] = useState(saved ? 'resume' : 'local')
  const update = (idx, change) => setSlots(slots.map((s, i) => (i === idx ? { ...s, ...change } : s)))
  const set = key => value => setOptions({ ...options, [key]: value })
  const active = slots.filter(s => s.active)
  const local = mode === 'local'
  const short = local && active.length < 2

  return (
    <StartScreen path="ca-ngua" disabled={short}
      start={{ resume: onResume, local: onStart, online: onOnline }[mode]}
      label={{ resume: '▶ Chơi tiếp', online: '🌐 Vào sảnh online' }[mode]}>
      {record.played > 0 && (
        <p className="ludo-sub">
          Đã thắng {record.won}/{record.played} ván{record.streak > 1 && ` · 🔥 Chuỗi thắng ${record.streak}`}
        </p>
      )}
      <Choices title="Chế độ chơi" value={mode} onChange={setMode} options={[
        ...(saved ? [['resume', 'Chơi tiếp', `Lượt ${saved.players[saved.turn].name}`]] : []),
        ['local', saved ? 'Ván mới' : 'Tại máy này', 'Với máy hoặc bạn bè'], ['online', 'Online', 'Tìm trận, mời bạn']
      ]} />
      <Choices title="Bàn cờ" value={viewMode} onChange={setViewMode} options={[['2d', '🗺️ Bàn 2D'], ['3d', '🧊 Bàn 3D']]} />
      {mode !== 'resume' && <>
        <Choices title={local ? 'Kiểu ván' : 'Kiểu ván khi bạn tạo phòng'} value={options.quick} onChange={set('quick')}
          options={[[true, '⚡ Ván nhanh', 'Khoảng 3–5 phút'], [false, 'Đầy đủ', 'Khoảng 30 phút']]} />
        {options.quick && <p className="ludo-note">{quickText}</p>}
      </>}
      {local && (
        <div className="ludo-start-block">
          <h2>Người chơi</h2>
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
          {short && <p className="ludo-warn" role="status">Cần ít nhất 2 người chơi để bắt đầu.</p>}
        </div>
      )}
      {local && active.some(s => s.isBot) && <Choices title="Độ khó của máy" value={options.botLevel} onChange={set('botLevel')} options={LEVELS} />}
      {mode !== 'resume' && (
        <details className="ludo-start-block ludo-more">
          <summary>Luật khác</summary>
          <MoreRules options={options} field={(label, key, choices) => (
            <Choice key={key} label={label} value={options[key]} options={choices} onChange={set(key)} />
          )} />
        </details>
      )}
    </StartScreen>
  )
}
