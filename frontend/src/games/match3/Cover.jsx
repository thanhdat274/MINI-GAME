import React from 'react'

export default function Cover() {
  const gems = [
    { x: 52, y: 26, c: '#ef4444', s: 'diamond' },
    { x: 94, y: 26, c: '#3b82f6', s: 'hex' },
    { x: 136, y: 26, c: '#10b981', s: 'diamond' },
    { x: 178, y: 26, c: '#f59e0b', s: 'circle' },
    { x: 52, y: 66, c: '#a855f7', s: 'hex' },
    { x: 94, y: 66, c: '#ef4444', s: 'diamond', glow: true },
    { x: 136, y: 66, c: '#ef4444', s: 'diamond', glow: true },
    { x: 178, y: 66, c: '#ef4444', s: 'diamond', glow: true },
    { x: 52, y: 106, c: '#06b6d4', s: 'circle' },
    { x: 94, y: 106, c: '#10b981', s: 'diamond' },
    { x: 136, y: 106, c: '#f59e0b', s: 'hex' },
    { x: 178, y: 106, c: '#3b82f6', s: 'circle' },
  ]
  return (
    <svg viewBox="0 0 260 156" width="100%" height="100%" aria-hidden="true">
      <defs>
        <linearGradient id="m3-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e1b4b" />
          <stop offset="100%" stopColor="#4c1d95" />
        </linearGradient>
      </defs>
      <rect width="260" height="156" rx="14" fill="url(#m3-bg)" />
      <rect x="42" y="16" width="176" height="124" rx="12" fill="#ffffff12" stroke="#ffffff28" strokeWidth="1.5" />
      <rect x="86" y="58" width="124" height="36" rx="10" fill="#fde04730" stroke="#fde047" strokeWidth="2" strokeDasharray="4 3" />
      {gems.map((g, i) => (
        <g key={i} transform={`translate(${g.x + 15}, ${g.y + 10})`}>
          {g.s === 'diamond' && (
            <polygon points="0,-13 13,0 0,13 -13,0" fill={g.c} stroke="#fff" strokeWidth={g.glow ? 2 : 1.2} />
          )}
          {g.s === 'hex' && (
            <polygon points="0,-13 11,-6 11,6 0,13 -11,6 -11,-6" fill={g.c} stroke="#fff" strokeWidth="1.2" />
          )}
          {g.s === 'circle' && (
            <circle r="12" fill={g.c} stroke="#fff" strokeWidth="1.2" />
          )}
          <polygon points="-4,-5 2,-8 4,-2 -2,1" fill="#ffffff66" />
        </g>
      ))}
    </svg>
  )
}
