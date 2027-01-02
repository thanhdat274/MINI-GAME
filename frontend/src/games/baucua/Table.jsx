import React from 'react'
import { MASCOT_MAP } from './rules.mjs'

export const formatCoins = n => Number(n || 0).toLocaleString('vi-VN')
export const formatDelta = n => n > 0 ? `+${formatCoins(n)}` : n < 0 ? `-${formatCoins(Math.abs(n))}` : '0'

// Đĩa và bát úp. bowl: 'open' | 'shaking' | 'covered'. open: hàm mở bát, chỉ dùng khi bát đang úp.
export function Plate({ dice, bowl, settled, round, open }) {
  const ready = bowl === 'covered' && open
  return (
    <div
      className={`bc-stage${ready ? ' bc-stage-clickable' : ''}`}
      onClick={ready || undefined}
      role={ready ? 'button' : undefined}
      tabIndex={ready ? 0 : undefined}
      aria-label={ready ? 'Mở bát xem kết quả' : 'Đĩa xúc xắc bầu cua'}
      onKeyDown={e => {
        if (ready && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault()
          open()
        }
      }}
    >
      <div className="bc-plate">
        <div className="bc-dice-row" key={`${round}-${settled}`}>
          {dice.map((id, idx) => (
            <div
              key={`${id}-${idx}`}
              className={`bc-die${bowl === 'open' ? (settled ? ' bc-die-tumble' : '') : ' bc-die-hidden'}`}
            >
              <span className="bc-die-emoji" aria-hidden="true">{MASCOT_MAP[id].emoji}</span>
              <span className="bc-die-name">{MASCOT_MAP[id].name}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="bc-bowl" data-state={bowl} aria-hidden="true">
        {ready && <span className="bc-bowl-label">Mở bát!</span>}
      </div>
    </div>
  )
}

// Một ô linh vật. others: [{ id, name, color, amount }] là tiền đặt của người khác.
export function Tile({ mascot, bet, hits, others, disabled, onClick }) {
  return (
    <button
      type="button"
      className={`bc-tile${bet > 0 ? ' bc-tile-active' : ''}${hits > 0 ? ' bc-tile-win' : ''}`}
      disabled={disabled}
      onClick={onClick}
      aria-label={`${mascot.name}${bet > 0 ? `, đang đặt ${bet} xu` : ''}`}
    >
      {hits > 0 && <span className="bc-tile-mult">×{hits}</span>}
      <span className="bc-tile-emoji" aria-hidden="true">{mascot.emoji}</span>
      <span className="bc-tile-name">{mascot.name}</span>
      {bet > 0 && <span className="bc-tile-bet">🪙 {formatCoins(bet)}</span>}
      <div className="bc-tile-bots" aria-hidden="true">
        {others.map(o => (
          <span key={o.id} className="bc-bot-chip" style={{ backgroundColor: o.color }} title={`${o.name}: ${o.amount} xu`}>
            {o.amount}
          </span>
        ))}
      </div>
    </button>
  )
}

export function Chips({ chips, value, change, disabled, children }) {
  return (
    <div className="bc-chips-bar">
      <div className="bc-chips" role="group" aria-label="Chọn mức cược">
        {chips.map(chip => (
          <button key={chip} type="button" className="bc-chip" aria-pressed={value === chip} disabled={disabled(chip)} onClick={() => change(chip)}>
            {chip}
          </button>
        ))}
      </div>
      <div className="bc-bet-tools">{children}</div>
    </div>
  )
}
