import React from 'react'

function hexPts(cx, cy, r) {
  const pts = []
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 180) * (60 * i - 30)
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`)
  }
  return pts.join(' ')
}

export default function Cover() {
  const cells = []
  const size = 14
  const filled = {
    '0,0': '#f59e0b',
    '1,0': '#f59e0b',
    '-1,0': '#f59e0b',
    '0,-1': '#3b82f6',
    '1,-1': '#3b82f6',
    '0,1': '#10b981',
    '-1,1': '#10b981',
    '-1,2': '#10b981',
    '2,-1': '#ef4444',
    '2,0': '#ef4444',
  }
  for (let r = -2; r <= 2; r++) {
    const q1 = Math.max(-2, -r - 2)
    const q2 = Math.min(2, -r + 2)
    for (let q = q1; q <= q2; q++) {
      const x = 130 + size * Math.sqrt(3) * (q + r / 2)
      const y = 78 + size * 1.5 * r
      cells.push({ key: `${q},${r}`, x, y, fill: filled[`${q},${r}`] || '#1e293b' })
    }
  }
  return (
    <svg viewBox="0 0 260 156" width="260" height="156" aria-hidden="true">
      <defs>
        <linearGradient id="hp-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0f172a" />
          <stop offset="100%" stopColor="#1e1b4b" />
        </linearGradient>
      </defs>
      <rect width="260" height="156" rx="14" fill="url(#hp-bg)" />
      {cells.map(c => (
        <polygon
          key={c.key}
          points={hexPts(c.x, c.y, size - 1.5)}
          fill={c.fill}
          stroke="#334155"
          strokeWidth="1.2"
        />
      ))}
    </svg>
  )
}
