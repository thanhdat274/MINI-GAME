import React from 'react'

const ink = '#201d35'

export default function DotsBoxesCover() {
  const dots = [0, 1, 2, 3]
  const step = 30
  return (
    <svg viewBox="0 0 260 156" role="img" aria-label="Bàn chơi Nối điểm đóng ô với các ô vuông đỏ và xanh">
      <rect width="260" height="156" fill="#e6f0ff" />
      <path d="M0 110 74 156H0zM192 0h68v56z" fill="#c7ddff" />
      <g transform="translate(68 16)">
        <rect y="5" width="124" height="124" rx="16" fill={ink} />
        <rect width="124" height="124" rx="16" fill="#ffffff" stroke={ink} strokeWidth="3" />
        <g transform="translate(17 17)">
          {/* Claimed boxes */}
          <rect x="3" y="3" width="24" height="24" rx="5" fill="#ff6b6b" opacity="0.28" />
          <rect x="33" y="3" width="24" height="24" rx="5" fill="#3b82f6" opacity="0.28" />
          <rect x="33" y="33" width="24" height="24" rx="5" fill="#ff6b6b" opacity="0.28" />
          <rect x="63" y="63" width="24" height="24" rx="5" fill="#3b82f6" opacity="0.28" />

          {/* Edges */}
          <g strokeWidth="4.5" strokeLinecap="round">
            <line x1="0" y1="0" x2="30" y2="0" stroke="#ef4444" />
            <line x1="30" y1="0" x2="60" y2="0" stroke="#2563eb" />
            <line x1="0" y1="30" x2="30" y2="30" stroke="#ef4444" />
            <line x1="30" y1="30" x2="60" y2="30" stroke="#2563eb" />
            <line x1="30" y1="60" x2="60" y2="60" stroke="#ef4444" />
            <line x1="60" y1="60" x2="90" y2="60" stroke="#2563eb" />
            <line x1="60" y1="90" x2="90" y2="90" stroke="#2563eb" />

            <line x1="0" y1="0" x2="0" y2="30" stroke="#ef4444" />
            <line x1="30" y1="0" x2="30" y2="30" stroke="#ef4444" />
            <line x1="60" y1="0" x2="60" y2="30" stroke="#2563eb" />
            <line x1="30" y1="30" x2="30" y2="60" stroke="#ef4444" />
            <line x1="60" y1="30" x2="60" y2="60" stroke="#ef4444" />
            <line x1="60" y1="60" x2="60" y2="90" stroke="#2563eb" />
            <line x1="90" y1="60" x2="90" y2="90" stroke="#2563eb" />
          </g>

          {/* Dots */}
          {dots.map(r =>
            dots.map(c => (
              <circle
                key={`${r}-${c}`}
                cx={c * step}
                cy={r * step}
                r="4.5"
                fill={ink}
              />
            ))
          )}
        </g>
      </g>
    </svg>
  )
}
