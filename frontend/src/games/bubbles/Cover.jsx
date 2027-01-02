import React from 'react'

const TOP_BUBBLES = [
  // Row 0
  [26, 22, '#ff4b6e'], [56, 22, '#ff4b6e'], [86, 22, '#3b82f6'], [116, 22, '#facc15'],
  [146, 22, '#22c55e'], [176, 22, '#22c55e'], [206, 22, '#a855f7'], [236, 22, '#f97316'],
  // Row 1
  [41, 48, '#ff4b6e'], [71, 48, '#3b82f6'], [101, 48, '#3b82f6'], [131, 48, '#facc15'],
  [161, 48, '#22c55e'], [191, 48, '#a855f7'], [221, 48, '#f97316'],
  // Row 2
  [56, 74, '#facc15'], [86, 74, '#3b82f6'], [116, 74, '#a855f7'], [146, 74, '#ff4b6e'],
  [176, 74, '#f97316'], [206, 74, '#a855f7']
]

export default function BubblesCover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      <defs>
        <linearGradient id="bb-cov-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1b1838" />
          <stop offset="100%" stopColor="#35256b" />
        </linearGradient>
        <radialGradient id="bb-cov-shine" cx="32%" cy="28%" r="65%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="32%" stopColor="#ffffff" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.28" />
        </radialGradient>
        <linearGradient id="bb-cov-rainbow" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ff4b6e" />
          <stop offset="25%" stopColor="#facc15" />
          <stop offset="50%" stopColor="#22c55e" />
          <stop offset="75%" stopColor="#3b82f6" />
          <stop offset="100%" stopColor="#a855f7" />
        </linearGradient>
      </defs>

      <rect width="260" height="156" fill="url(#bb-cov-bg)" />

      {/* Subtle danger line */}
      <line x1="12" y1="112" x2="248" y2="112" stroke="#ffffff" strokeOpacity="0.18" strokeWidth="1.5" strokeDasharray="5 5" />

      {/* Dotted bank-shot aim trajectory */}
      <polyline
        points="130,138 228,95 162,74"
        fill="none"
        stroke="#ffda50"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="1 9"
        opacity="0.92"
      />
      <circle cx="162" cy="74" r="5" fill="#ffda50" opacity="0.9" />

      {/* Clustered glossy bubbles */}
      {TOP_BUBBLES.map(([cx, cy, color], i) => (
        <g key={i}>
          <circle cx={cx} cy={cy} r="14" fill={color} stroke="#19132e" strokeWidth="1.8" />
          <circle cx={cx} cy={cy} r="14" fill="url(#bb-cov-shine)" />
          <ellipse cx={cx - 4.5} cy={cy - 5} rx="4" ry="2.4" fill="#fff" opacity="0.72" transform={`rotate(-28 ${cx - 4.5} ${cy - 5})`} />
        </g>
      ))}

      {/* Launcher base & cannon */}
      <g transform="translate(130 142)">
        <g transform="rotate(64)">
          <rect x="-8" y="-32" width="16" height="28" rx="6" fill="#e2dafc" stroke="#1b1838" strokeWidth="2.5" />
          <rect x="-5" y="-28" width="10" height="7" rx="2" fill="#7444eb" />
        </g>
        <path d="M-28 14 A28 28 0 0 1 28 14 Z" fill="#7444eb" stroke="#1b1838" strokeWidth="2.5" />
        {/* Loaded rainbow bubble */}
        <circle cx="0" cy="-2" r="13" fill="url(#bb-cov-rainbow)" stroke="#1b1838" strokeWidth="2" />
        <circle cx="0" cy="-2" r="13" fill="url(#bb-cov-shine)" />
        <ellipse cx="-4" cy="-6.5" rx="3.8" ry="2.2" fill="#fff" opacity="0.82" transform="rotate(-28 -4 -6.5)" />
      </g>

      {/* Next bubble preview badge */}
      <g transform="translate(178 138)">
        <circle cx="0" cy="0" r="11" fill="#3b82f6" stroke="#1b1838" strokeWidth="2" />
        <circle cx="0" cy="0" r="11" fill="url(#bb-cov-shine)" />
        <ellipse cx="-3.5" cy="-4" rx="3" ry="1.8" fill="#fff" opacity="0.75" transform="rotate(-28 -3.5 -4)" />
      </g>
    </svg>
  )
}
