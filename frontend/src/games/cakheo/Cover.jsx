import React from 'react'

export default function CaKheoCover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      <defs>
        <linearGradient id="ckhSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#60a5fa" />
          <stop offset="100%" stopColor="#fef3c7" />
        </linearGradient>
      </defs>
      <rect width="260" height="156" fill="url(#ckhSky)" />
      {/* Festival flags */}
      <path d="M0 18 Q130 34 260 18" fill="none" stroke="#78350f" strokeWidth="2" />
      <polygon points="30,22 46,24 38,38" fill="#ef4444" />
      <polygon points="78,26 94,27 86,42" fill="#facc15" />
      <polygon points="126,27 142,27 134,42" fill="#22c55e" />
      <polygon points="174,26 190,25 182,40" fill="#ef4444" />
      <polygon points="218,22 234,20 226,35" fill="#facc15" />
      {/* Village hills */}
      <path d="M0 108 Q65 82 130 104 T260 98 L260 156 L0 156 Z" fill="#65a30d" />
      {/* Dirt track */}
      <rect x="0" y="114" width="260" height="42" fill="#d97706" />
      <line x1="0" y1="135" x2="260" y2="135" stroke="#fef3c7" strokeWidth="2" strokeDasharray="10 8" />
      {/* Runner on bamboo stilts */}
      <g transform="translate(115 80)">
        {/* Stilts */}
        <line x1="-8" y1="-8" x2="-16" y2="54" stroke="#92400e" strokeWidth="4.5" strokeLinecap="round" />
        <line x1="8" y1="-8" x2="18" y2="54" stroke="#92400e" strokeWidth="4.5" strokeLinecap="round" />
        {/* Body */}
        <rect x="-8" y="-22" width="16" height="22" rx="5" fill="#dc2626" />
        {/* Head */}
        <circle cx="0" cy="-32" r="9" fill="#fed7aa" stroke="#9a3412" strokeWidth="1.8" />
        {/* Conical hat */}
        <polygon points="-14,-37 14,-37 0,-49" fill="#fde047" stroke="#a16207" strokeWidth="1.8" />
      </g>
      {/* Finish flag */}
      <line x1="226" y1="74" x2="226" y2="120" stroke="#78350f" strokeWidth="3" />
      <rect x="226" y="74" width="24" height="16" fill="#ef4444" />
    </svg>
  )
}
