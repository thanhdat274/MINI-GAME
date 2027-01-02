import React from 'react'

export default function Cover() {
  return (
    <svg viewBox="0 0 260 156" width="260" height="156" aria-hidden="true">
      <defs>
        <linearGradient id="bxBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e293b"/>
          <stop offset="100%" stopColor="#0f172a"/>
        </linearGradient>
        <linearGradient id="bxWood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#d97706"/>
          <stop offset="100%" stopColor="#92400e"/>
        </linearGradient>
      </defs>
      <rect width="260" height="156" rx="14" fill="url(#bxBg)"/>
      {/* Sàn gạch */}
      {[0, 1, 2, 3, 4].map(c =>
        [0, 1, 2].map(r => {
          const x = 44 + c * 36
          const y = 52 + r * 28
          const isGoal = c === 4 && r === 1
          const isOrange = c === 2 && r === 1
          return (
            <rect
              key={`${r}-${c}`}
              x={x}
              y={y}
              width="32"
              height="24"
              rx="4"
              fill={isGoal ? '#020617' : isOrange ? '#f97316' : '#cbd5e1'}
              stroke={isGoal ? '#38bdf8' : '#475569'}
              strokeWidth={isGoal ? '2' : '1.2'}
            />
          )
        })
      )}
      {/* Khối gỗ đứng */}
      <g transform="translate(80, 18)">
        <rect x="0" y="0" width="32" height="58" rx="5" fill="url(#bxWood)" stroke="#fef3c7" strokeWidth="1.5"/>
        <rect x="4" y="4" width="24" height="14" rx="3" fill="#f59e0b" opacity="0.55"/>
        <line x1="0" y1="29" x2="32" y2="29" stroke="#78350f" strokeWidth="1.5" opacity="0.6"/>
      </g>
    </svg>
  )
}
