import React from 'react'

export default function Cover() {
  const ox = 72
  const oy = 24
  const step = 28
  const dots = []
  for (let r = 0; r <= 4; r++) {
    for (let c = 0; c <= 4; c++) {
      dots.push({ x: ox + c * step, y: oy + r * step })
    }
  }
  return (
    <svg viewBox="0 0 260 156" width="260" height="156" aria-hidden="true">
      <defs>
        <linearGradient id="slk-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e1b4b" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
      </defs>
      <rect width="260" height="156" rx="14" fill="url(#slk-bg)" />
      {/* Vòng khép kín mẫu */}
      <path
        d={`M${ox},${oy} H${ox + 2 * step} V${oy + step} H${ox + 3 * step} V${oy + 2 * step} H${ox + 4 * step} V${oy + 4 * step} H${ox + 2 * step} V${oy + 3 * step} H${ox + step} V${oy + 2 * step} H${ox} Z`}
        fill="#38bdf8"
        fillOpacity="0.14"
        stroke="#38bdf8"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {/* Số gợi ý */}
      <g fill="#e2e8f0" fontSize="14" fontWeight="700" textAnchor="middle" dominantBaseline="central">
        <text x={ox + 0.5 * step} y={oy + 0.5 * step}>2</text>
        <text x={ox + 2.5 * step} y={oy + 0.5 * step}>2</text>
        <text x={ox + 1.5 * step} y={oy + 1.5 * step}>0</text>
        <text x={ox + 3.5 * step} y={oy + 2.5 * step}>2</text>
        <text x={ox + 0.5 * step} y={oy + 3.5 * step}>0</text>
        <text x={ox + 3.5 * step} y={oy + 3.5 * step}>2</text>
      </g>
      {/* Chấm */}
      {dots.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r="3.2" fill="#f8fafc" />
      ))}
    </svg>
  )
}
