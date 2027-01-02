import React from 'react'

const ink = '#201d35'

function hexPoints(cx, cy, r) {
  const pts = []
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i - 30)
    pts.push(`${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`)
  }
  return pts.join(' ')
}

const SAMPLE = [
  [0, 1, 'R'],
  [1, 1, 'R'],
  [2, 1, 'R'],
  [3, 0, 'R'],
  [1, 0, 'B'],
  [1, 2, 'B'],
  [2, 2, 'B'],
  [2, 3, 'B'],
]

export default function HexCover() {
  const R = 14
  const dx = Math.sqrt(3) * R
  const dy = 1.5 * R
  const ox = 74
  const oy = 36
  const colorOf = new Map(SAMPLE.map(([r, c, v]) => [`${r}-${c}`, v]))

  return (
    <svg viewBox="0 0 260 156" role="img" aria-label="Bàn cờ lục giác với các ô nối đường màu đỏ và màu xanh">
      <rect width="260" height="156" fill="#d7ecff" />
      <path d="M0 118 64 156H0zM198 0h62v62z" fill="#b7dcff" />
      {/* Đường viền 4 cạnh màu Đỏ (trên/dưới) và Xanh (trái/phải) */}
      <line x1="60" y1="20" x2="162" y2="20" stroke="#e53935" strokeWidth="6" strokeLinecap="round" />
      <line x1="98" y1="136" x2="200" y2="136" stroke="#e53935" strokeWidth="6" strokeLinecap="round" />
      <line x1="56" y1="26" x2="92" y2="130" stroke="#1e88e5" strokeWidth="6" strokeLinecap="round" />
      <line x1="168" y1="26" x2="204" y2="130" stroke="#1e88e5" strokeWidth="6" strokeLinecap="round" />

      {[0, 1, 2, 3].map(r =>
        [0, 1, 2, 3].map(c => {
          const cx = ox + (c + r * 0.5) * dx
          const cy = oy + r * dy
          const v = colorOf.get(`${r}-${c}`)
          const fill = v === 'R' ? '#ef5350' : v === 'B' ? '#2196f3' : '#fffdf7'
          return (
            <polygon
              key={`${r}-${c}`}
              points={hexPoints(cx, cy, R - 1)}
              fill={fill}
              stroke={ink}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          )
        })
      )}
    </svg>
  )
}
