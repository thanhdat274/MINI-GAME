import React from 'react'

export default function Cover() {
  const pattern = [
    0, 1, 0, 1,
    1, 1, 1, 0,
    0, 1, 0, 0,
    1, 0, 0, 1,
  ]
  return (
    <svg viewBox="0 0 260 156" width="260" height="156" aria-hidden="true">
      <defs>
        <linearGradient id="loBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0f172a"/>
          <stop offset="100%" stopColor="#1e293b"/>
        </linearGradient>
      </defs>
      <rect width="260" height="156" rx="14" fill="url(#loBg)"/>
      <rect x="66" y="14" width="128" height="128" rx="14" fill="#020617" fillOpacity="0.65" stroke="#ffffff" strokeOpacity="0.14"/>
      {pattern.map((lit, i) => {
        const r = Math.floor(i / 4)
        const c = i % 4
        const x = 74 + c * 29
        const y = 22 + r * 29
        return (
          <g key={i}>
            <rect
              x={x}
              y={y}
              width="24"
              height="24"
              rx="6"
              fill={lit ? '#facc15' : '#1e293b'}
              stroke={lit ? '#fef08a' : '#334155'}
              strokeWidth="1.5"
            />
            {lit === 1 && (
              <circle cx={x + 12} cy={y + 12} r="4.5" fill="#fffbeb" opacity="0.9"/>
            )}
          </g>
        )
      })}
    </svg>
  )
}
