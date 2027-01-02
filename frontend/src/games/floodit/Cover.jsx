import React from 'react'

export default function Cover() {
  const palette = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#a855f7']
  const cells = [
    4, 4, 4, 4, 1, 2,
    4, 4, 4, 3, 1, 5,
    4, 4, 0, 3, 2, 5,
    4, 0, 0, 2, 2, 1,
    3, 0, 5, 5, 1, 0,
    3, 3, 5, 2, 0, 0,
  ]
  return (
    <svg viewBox="0 0 260 156" width="260" height="156" aria-hidden="true">
      <defs>
        <linearGradient id="fiBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0f172a"/>
          <stop offset="100%" stopColor="#1e293b"/>
        </linearGradient>
      </defs>
      <rect width="260" height="156" rx="14" fill="url(#fiBg)"/>
      <g transform="translate(70, 18)">
        <rect x="-4" y="-4" width="128" height="128" rx="10" fill="#020617" fillOpacity="0.6" stroke="#ffffff" strokeOpacity="0.16"/>
        {cells.map((c, i) => {
          const r = Math.floor(i / 6)
          const col = i % 6
          return (
            <rect
              key={i}
              x={col * 20}
              y={r * 20}
              width="20"
              height="20"
              fill={palette[c]}
            />
          )
        })}
      </g>
    </svg>
  )
}
