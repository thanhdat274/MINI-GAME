import React from 'react'

function hexPoints(cx, cy, r) {
  const pts = []
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 180) * (60 * i - 30)
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`)
  }
  return pts.join(' ')
}

function Die({ x, y, size = 14, pips = 5 }) {
  const r = size / 2
  const d = size * 0.25
  const dotMap = {
    1: [[0, 0]],
    2: [[-d, -d], [d, d]],
    3: [[-d, -d], [0, 0], [d, d]],
    4: [[-d, -d], [d, -d], [-d, d], [d, d]],
    5: [[-d, -d], [d, -d], [0, 0], [-d, d], [d, d]],
    6: [[-d, -d], [d, -d], [-d, 0], [d, 0], [-d, d], [d, d]],
  }
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect
        x={-r}
        y={-r}
        width={size}
        height={size}
        rx={3}
        fill="#fffdf7"
        stroke="#1e1b38"
        strokeWidth="1.8"
      />
      {(dotMap[pips] || dotMap[5]).map(([px, py], i) => (
        <circle key={i} cx={px} cy={py} r={1.35} fill="#1e1b38" />
      ))}
    </g>
  )
}

export default function DiceWarsCover() {
  const R = 25
  const dx = Math.sqrt(3) * R
  const dy = 1.5 * R
  const ox = 56
  const oy = 44

  const hexes = [
    { c: 0, r: 0, fill: '#ef4444', dark: '#b91c1c' },
    { c: 1, r: 0, fill: '#ef4444', dark: '#b91c1c' },
    { c: 2, r: 0, fill: '#3b82f6', dark: '#1d4ed8' },
    { c: 3, r: 0, fill: '#a855f7', dark: '#7e22ce' },
    { c: 0, r: 1, fill: '#22c55e', dark: '#15803d' },
    { c: 1, r: 1, fill: '#ef4444', dark: '#b91c1c' },
    { c: 2, r: 1, fill: '#3b82f6', dark: '#1d4ed8' },
    { c: 3, r: 1, fill: '#eab308', dark: '#a16207' },
    { c: 1, r: 2, fill: '#22c55e', dark: '#15803d' },
    { c: 2, r: 2, fill: '#eab308', dark: '#a16207' },
    { c: 3, r: 2, fill: '#a855f7', dark: '#7e22ce' },
  ]

  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      <defs>
        <linearGradient id="dw-sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0f294a" />
          <stop offset="100%" stopColor="#1e4976" />
        </linearGradient>
        <radialGradient id="dw-clash" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fde047" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#fde047" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Nền biển */}
      <rect width="260" height="156" fill="url(#dw-sea)" />
      <g stroke="#38bdf8" strokeWidth="1.5" opacity="0.22" fill="none" strokeLinecap="round">
        <path d="M14 28 q10 -6 20 0 t20 0" />
        <path d="M198 134 q10 -6 20 0 t20 0" />
        <path d="M18 128 q10 -6 20 0 t20 0" />
      </g>

      {/* Bản đồ lục giác */}
      <g>
        {hexes.map((h, i) => {
          const cx = ox + h.c * dx + (h.r % 2 === 1 ? dx / 2 : 0)
          const cy = oy + h.r * dy
          return (
            <g key={i}>
              <polygon points={hexPoints(cx, cy + 4, R)} fill={h.dark} stroke="#16142a" strokeWidth="2.2" />
              <polygon points={hexPoints(cx, cy, R)} fill={h.fill} stroke="#16142a" strokeWidth="2.2" />
            </g>
          )
        })}
      </g>

      {/* Chồng xúc xắc trên lãnh thổ Đỏ & Xanh dương */}
      <g>
        <Die x={99} y={48} size={15} pips={4} />
        <Die x={99} y={37} size={15} pips={6} />
        <Die x={121} y={84} size={15} pips={5} />
        <Die x={121} y={73} size={15} pips={3} />

        <Die x={164} y={84} size={15} pips={2} />
        <Die x={164} y={73} size={15} pips={6} />
        <Die x={186} y={45} size={14} pips={3} />
        <Die x={78} y={82} size={14} pips={4} />
      </g>

      {/* Hào quang & cặp kiếm giao tranh ở trung tâm */}
      <circle cx="142" cy="64" r="30" fill="url(#dw-clash)" />
      <g transform="translate(142 64)" stroke="#1b1738" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round">
        {/* Kiếm 1 */}
        <g transform="rotate(-40)">
          <path d="M-3,-24 L0,-31 L3,-24 L3,12 L-3,12 Z" fill="#f8fafc" />
          <rect x="-8" y="10" width="16" height="4.5" rx="2" fill="#fbbf24" />
          <rect x="-2.4" y="14.5" width="4.8" height="9" rx="1.5" fill="#92400e" />
        </g>
        {/* Kiếm 2 */}
        <g transform="rotate(40)">
          <path d="M-3,-24 L0,-31 L3,-24 L3,12 L-3,12 Z" fill="#e2e8f0" />
          <rect x="-8" y="10" width="16" height="4.5" rx="2" fill="#fbbf24" />
          <rect x="-2.4" y="14.5" width="4.8" height="9" rx="1.5" fill="#92400e" />
        </g>
      </g>
    </svg>
  )
}
