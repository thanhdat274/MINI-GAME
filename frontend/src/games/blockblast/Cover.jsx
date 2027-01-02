import React from 'react'

export default function Cover() {
  const blocks = [
    [0, 0, '#f59e0b'], [1, 0, '#f59e0b'], [2, 0, '#f59e0b'],
    [0, 1, '#f59e0b'], [2, 1, '#10b981'], [3, 1, '#10b981'],
    [1, 2, '#3b82f6'], [2, 2, '#10b981'], [3, 2, '#ef4444'],
    [0, 3, '#3b82f6'], [1, 3, '#3b82f6'], [2, 3, '#ef4444'], [3, 3, '#ef4444'],
  ]
  return (
    <svg viewBox="0 0 260 156" width="100%" height="100%" aria-hidden="true">
      <defs>
        <linearGradient id="bb-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#78350f" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
      </defs>
      <rect width="260" height="156" rx="14" fill="url(#bb-bg)" />
      <rect x="64" y="14" width="132" height="128" rx="12" fill="#451a03" stroke="#fde68a55" strokeWidth="2" />
      {Array.from({ length: 4 }, (_, r) =>
        Array.from({ length: 4 }, (_, c) => (
          <rect
            key={`${r}-${c}`}
            x={74 + c * 29}
            y={22 + r * 29}
            width="25"
            height="25"
            rx="5"
            fill="#ffffff12"
          />
        ))
      )}
      {blocks.map(([c, r, fill], i) => (
        <g key={i}>
          <rect
            x={74 + c * 29}
            y={22 + r * 29}
            width="25"
            height="25"
            rx="5"
            fill={fill}
            stroke="#fff"
            strokeWidth="1.4"
          />
          <rect x={78 + c * 29} y={25 + r * 29} width="10" height="4" rx="2" fill="#ffffff55" />
        </g>
      ))}
    </svg>
  )
}
