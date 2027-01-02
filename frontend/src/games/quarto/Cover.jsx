import React from 'react'

const ink = '#201d35'

export default function QuartoCover() {
  return (
    <svg viewBox="0 0 260 156" role="img" aria-label="Bàn cờ Quarto 4x4 với các quân cao thấp, sáng tối, vuông tròn">
      <rect width="260" height="156" fill="#fef3dc" />
      <path d="M0 112 72 156H0zM192 0h68v56z" fill="#fde2b0" />
      <g transform="translate(64 12)">
        <rect y="5" width="132" height="132" rx="16" fill={ink} />
        <rect width="132" height="132" rx="16" fill="#4a3728" stroke={ink} strokeWidth="3" />
        <g transform="translate(10 10)">
          {[0, 1, 2, 3].map(r =>
            [0, 1, 2, 3].map(c => (
              <circle
                key={`${r}-${c}`}
                cx={c * 28 + 14}
                cy={r * 28 + 14}
                r="11"
                fill="#6b4f3a"
                stroke="#2e2117"
                strokeWidth="1.5"
              />
            ))
          )}
          {/* Highlight winning diagonal */}
          <line x1="14" y1="14" x2="98" y2="98" stroke="#facc15" strokeWidth="3" strokeDasharray="4 4" opacity="0.85" />

          {/* Sample pieces */}
          {/* Tall Light Round Hollow */}
          <circle cx="14" cy="14" r="9.5" fill="#f7d794" stroke={ink} strokeWidth="2" />
          <circle cx="14" cy="14" r="3.5" fill="#4a3728" />

          {/* Tall Dark Square Hollow */}
          <rect x="33" y="33" width="18" height="18" rx="3" fill="#2d3436" stroke={ink} strokeWidth="2" />
          <circle cx="42" cy="42" r="3.5" fill="#f7d794" />

          {/* Short Light Round Hollow */}
          <circle cx="70" cy="70" r="7.5" fill="#f7d794" stroke={ink} strokeWidth="2" />
          <circle cx="70" cy="70" r="2.8" fill="#4a3728" />

          {/* Tall Light Square Hollow */}
          <rect x="89" y="89" width="18" height="18" rx="3" fill="#f7d794" stroke={ink} strokeWidth="2" />
          <circle cx="98" cy="98" r="3.5" fill="#4a3728" />

          {/* Extra pieces */}
          <rect x="63" y="7" width="14" height="14" rx="2" fill="#2d3436" stroke={ink} strokeWidth="2" />
          <circle cx="14" cy="70" r="7.5" fill="#2d3436" stroke={ink} strokeWidth="2" />
        </g>
      </g>
    </svg>
  )
}
