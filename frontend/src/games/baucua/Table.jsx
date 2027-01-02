import React from 'react'
import { MASCOT_MAP, PICKS } from './rules.mjs'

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

// Một ô linh vật. others: [{ id, name, color, count }] là lượt đoán của người khác.
export function Tile({ mascot, mine, hits, others, disabled, onClick }) {
  return (
    <button
      type="button"
      className={`bc-tile${mine > 0 ? ' bc-tile-active' : ''}${hits > 0 ? ' bc-tile-win' : ''}`}
      disabled={disabled}
      onClick={onClick}
      aria-label={`${mascot.name}${mine > 0 ? `, đã đoán ${mine} lượt` : ''}`}
    >
      {hits > 0 && <span className="bc-tile-mult">×{hits}</span>}
      <span className="bc-tile-emoji" aria-hidden="true">{mascot.emoji}</span>
      <span className="bc-tile-name">{mascot.name}</span>
      {mine > 0 && <span className="bc-tile-pick">✓ {mine}</span>}
      <div className="bc-tile-bots" aria-hidden="true">
        {others.map(o => (
          <span key={o.id} className="bc-bot-mark" style={{ backgroundColor: o.color }} title={`${o.name}: ${o.count} lượt`}>
            {o.count}
          </span>
        ))}
      </div>
    </button>
  )
}

export function PickBar({ left, children }) {
  return (
    <div className="bc-picks-bar">
      <span className="bc-picks-left">Còn {left}/{PICKS} lượt đoán</span>
      <div className="bc-pick-tools">{children}</div>
    </div>
  )
}
