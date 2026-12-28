import React from 'react'
import { COLORS } from './board.mjs'
import { standings } from './rules.mjs'

const MEDALS = ['🥇', '🥈', '🥉', '4']

export default function Result({ state, children }) {
  return (
    <div className="ludo-win-box" role="status">
      <div className="ludo-confetti" aria-hidden="true">
        {Array.from({ length: 36 }, (_, i) => (
          <i
            key={i}
            style={{
              left: `${(i * 37) % 100}%`,
              background: COLORS[i % 4].hex,
              animationDelay: `${(i % 9) * 0.13}s`,
              animationDuration: `${2 + (i % 5) * 0.35}s`
            }}
          />
        ))}
      </div>
      <h2>🎉 {state.players[state.winner].name} chiến thắng!</h2>
      <table>
        <thead>
          <tr><th>Hạng</th><th>Người chơi</th><th>Đá</th><th>Bị đá</th><th>Mặt 6</th></tr>
        </thead>
        <tbody>
          {standings(state).map((idx, place) => {
            const { name, color, stats } = state.players[idx]
            return (
              <tr key={idx}>
                <td>{MEDALS[place]}</td>
                <td><span className="ludo-dot" style={{ background: color.hex }} /> {name}</td>
                <td>{stats.kicks}</td>
                <td>{stats.kicked}</td>
                <td>{stats.sixes}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <div className="ludo-win-actions">{children}</div>
    </div>
  )
}
