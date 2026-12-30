import React from 'react'

export default function GolfCover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true" style={{ backgroundColor: '#58b368' }}>
      {/* Outer wooden rail */}
      <rect x="10" y="10" width="240" height="136" rx="18" fill="#8b5a2b" stroke="#201d35" strokeWidth="4" />
      {/* Fairway stripes */}
      <clipPath id="golf-fairway-clip">
        <rect x="20" y="20" width="220" height="116" rx="10" />
      </clipPath>
      <g clipPath="url(#golf-fairway-clip)">
        <rect x="20" y="20" width="220" height="116" fill="#46a758" />
        <rect x="20" y="20" width="38" height="116" fill="#52b865" />
        <rect x="96" y="20" width="38" height="116" fill="#52b865" />
        <rect x="172" y="20" width="38" height="116" fill="#52b865" />
      </g>
      <rect x="20" y="20" width="220" height="116" rx="10" fill="none" stroke="#2f7d3d" strokeWidth="3" />
      {/* Sand bunker */}
      <ellipse cx="132" cy="108" rx="34" ry="18" fill="#f2d28b" stroke="#d4aa57" strokeWidth="3" />
      {/* Hole cup */}
      <circle cx="192" cy="64" r="14" fill="#1b2a1e" stroke="#201d35" strokeWidth="2.5" />
      {/* Flag */}
      <line x1="192" y1="64" x2="192" y2="18" stroke="#fffdf6" strokeWidth="3.5" strokeLinecap="round" />
      <polygon points="193,18 228,30 193,42" fill="#e63e64" stroke="#201d35" strokeWidth="2.5" strokeLinejoin="round" />
      {/* Dotted aim line */}
      <path d="M 74 88 Q 130 56 178 64" fill="none" stroke="#fffdf6" strokeWidth="3" strokeDasharray="6 6" strokeLinecap="round" opacity="0.85" />
      {/* Golf ball */}
      <circle cx="70" cy="90" r="13" fill="#fffdf6" stroke="#201d35" strokeWidth="3" />
      <circle cx="65" cy="85" r="2" fill="#cfd8dc" />
      <circle cx="72" cy="84" r="1.5" fill="#cfd8dc" />
      <circle cx="68" cy="92" r="1.5" fill="#cfd8dc" />
    </svg>
  )
}
