import React from 'react'

const BRICK_ROWS = [
  { y: 16, color: '#ff3b6b', glow: '#ff85a3', cols: [1, 1, 1, 1, 1, 1, 1, 1] },
  { y: 31, color: '#ff8a1f', glow: '#ffc078', cols: [1, 1, 1, 1, 1, 0, 1, 1] },
  { y: 46, color: '#ffd426', glow: '#ffef99', cols: [1, 1, 0, 1, 1, 0, 1, 1] },
  { y: 61, color: '#22e584', glow: '#86f7be', cols: [0, 1, 1, 1, 0, 1, 1, 0] },
  { y: 76, color: '#19d3ff', glow: '#8cecff', cols: [0, 0, 1, 1, 1, 1, 0, 0] }
]

export default function BreakoutCover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      <defs>
        <linearGradient id="br-cov-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0f1029" />
          <stop offset="65%" stopColor="#1b1844" />
          <stop offset="100%" stopColor="#281d59" />
        </linearGradient>
        <linearGradient id="br-cov-paddle" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="48%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
        <linearGradient id="br-cov-fire" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#ff3b6b" stopOpacity="0" />
          <stop offset="50%" stopColor="#ff8a1f" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#fef08a" stopOpacity="0.95" />
        </linearGradient>
        <radialGradient id="br-cov-ball" cx="35%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="45%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#f97316" />
        </radialGradient>
        <linearGradient id="br-cov-cap" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#c084fc" />
          <stop offset="100%" stopColor="#7444eb" />
        </linearGradient>
      </defs>

      <rect width="260" height="156" fill="url(#br-cov-bg)" />

      {/* Subtle neon grid lines */}
      <g stroke="#ffffff" strokeOpacity="0.06" strokeWidth="1">
        <line x1="0" y1="106" x2="260" y2="106" />
        <line x1="0" y1="130" x2="260" y2="130" />
        <line x1="65" y1="0" x2="65" y2="156" />
        <line x1="130" y1="0" x2="130" y2="156" />
        <line x1="195" y1="0" x2="195" y2="156" />
      </g>

      {/* Neon brick rows */}
      {BRICK_ROWS.map((row, rIdx) =>
        row.cols.map((on, cIdx) => {
          if (!on) return null
          const x = 14 + cIdx * 29.5
          return (
            <g key={`${rIdx}-${cIdx}`}>
              <rect
                x={x}
                y={row.y}
                width="26"
                height="11"
                rx="3"
                fill={row.color}
                stroke="#120e29"
                strokeWidth="1.4"
              />
              <rect
                x={x + 2}
                y={row.y + 1.6}
                width="22"
                height="3"
                rx="1.5"
                fill={row.glow}
                opacity="0.72"
              />
            </g>
          )
        })
      )}

      {/* Shatter sparks near broken gap */}
      <g fill="#ffea75">
        <rect x="163" y="42" width="4.5" height="4.5" rx="1" transform="rotate(20 165 44)" opacity="0.9" />
        <rect x="176" y="34" width="3.5" height="3.5" rx="1" transform="rotate(-18 178 36)" fill="#ff8a1f" opacity="0.85" />
        <rect x="155" y="55" width="4" height="4" rx="1" transform="rotate(35 157 57)" fill="#22e584" opacity="0.8" />
        <circle cx="182" cy="52" r="2.2" fill="#ffffff" opacity="0.85" />
      </g>

      {/* Falling power-up capsule */}
      <g transform="translate(68 96)">
        <rect x="-15" y="-7" width="30" height="14" rx="7" fill="url(#br-cov-cap)" stroke="#ffffff" strokeWidth="1.5" />
        <text
          x="0"
          y="3.5"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="9"
          fontWeight="800"
          fontFamily="system-ui, sans-serif"
        >
          ×3
        </text>
      </g>

      {/* Fiery ball motion trail */}
      <path
        d="M126 130 Q146 96 168 62"
        fill="none"
        stroke="url(#br-cov-fire)"
        strokeWidth="10"
        strokeLinecap="round"
      />
      <circle cx="152" cy="86" r="5" fill="#fb923c" opacity="0.45" />
      <circle cx="161" cy="73" r="6" fill="#fde047" opacity="0.7" />
      <circle cx="169" cy="60" r="7.5" fill="url(#br-cov-ball)" stroke="#fff7ed" strokeWidth="1.4" />

      {/* Metallic arcade paddle with glowing side caps */}
      <g transform="translate(128 136)">
        <rect x="-38" y="-6" width="76" height="12" rx="6" fill="url(#br-cov-paddle)" stroke="#0f172a" strokeWidth="2" />
        <rect x="-38" y="-6" width="12" height="12" rx="5" fill="#38bdf8" stroke="#0f172a" strokeWidth="1.6" />
        <rect x="26" y="-6" width="12" height="12" rx="5" fill="#38bdf8" stroke="#0f172a" strokeWidth="1.6" />
        <rect x="-22" y="-3.5" width="44" height="3" rx="1.5" fill="#ffffff" opacity="0.7" />
      </g>
    </svg>
  )
}
