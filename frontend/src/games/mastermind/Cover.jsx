import React from 'react'

export default function MastermindCover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      <rect width="260" height="156" fill="#2d2647" />
      <rect x="26" y="16" width="208" height="124" rx="14" fill="#3e3561" stroke="#1b162e" strokeWidth="2.5" />
      {/* Secret row */}
      <rect x="40" y="26" width="136" height="24" rx="8" fill="#231d3a" />
      {[58, 90, 122, 154].map(cx => (
        <g key={cx}>
          <circle cx={cx} cy="38" r="8" fill="#52477d" stroke="#1b162e" strokeWidth="1.5" />
          <text x={cx} y="42" textAnchor="middle" fontSize="11" fontWeight="700" fill="#ffda50">?</text>
        </g>
      ))}
      {/* Guess rows */}
      {[
        { y: 66, cols: ['#ef4444', '#3b82f6', '#22c55e', '#eab308'], pegs: ['#111', '#111', '#fff', null] },
        { y: 94, cols: ['#ef4444', '#a855f7', '#22c55e', '#f97316'], pegs: ['#111', '#111', '#111', null] },
        { y: 122, cols: ['#ef4444', '#eab308', '#22c55e', '#3b82f6'], pegs: ['#111', '#111', '#111', '#111'] },
      ].map((row, idx) => (
        <g key={idx}>
          <rect x="40" y={row.y - 12} width="136" height="24" rx="8" fill="#4b4173" />
          {row.cols.map((fill, i) => (
            <circle key={i} cx={58 + i * 32} cy={row.y} r="8.5" fill={fill} stroke="#1b162e" strokeWidth="1.6" />
          ))}
          <rect x="184" y={row.y - 12} width="36" height="24" rx="6" fill="#2a2344" />
          {row.pegs.map((p, i) => (
            <circle
              key={i}
              cx={195 + (i % 2) * 14}
              cy={row.y - 5 + Math.floor(i / 2) * 10}
              r="3.5"
              fill={p || '#443b66'}
              stroke="#1b162e"
              strokeWidth="1"
            />
          ))}
        </g>
      ))}
    </svg>
  )
}
