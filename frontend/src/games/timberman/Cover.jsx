import React from 'react'

export default function TimbermanCover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      <defs>
        <linearGradient id="tmSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#bae6fd" />
        </linearGradient>
      </defs>
      <rect width="260" height="156" fill="url(#tmSky)" />
      {/* Background forest */}
      <path d="M0 132 L26 84 L52 132 Z" fill="#15803d" opacity="0.55" />
      <path d="M196 132 L226 78 L256 132 Z" fill="#15803d" opacity="0.55" />
      {/* Ground */}
      <rect x="0" y="130" width="260" height="26" fill="#22c55e" />
      {/* Tree trunk */}
      <rect x="110" y="0" width="40" height="134" fill="#92400e" stroke="#451a03" strokeWidth="2.5" />
      <line x1="122" y1="0" x2="122" y2="134" stroke="#78350f" strokeWidth="2" />
      <line x1="138" y1="0" x2="138" y2="134" stroke="#78350f" strokeWidth="2" />
      {/* Branches */}
      <g>
        <rect x="148" y="30" width="54" height="12" rx="6" fill="#78350f" stroke="#451a03" strokeWidth="2" />
        <circle cx="196" cy="28" r="14" fill="#16a34a" />
        <circle cx="178" cy="26" r="11" fill="#22c55e" />
      </g>
      <g>
        <rect x="58" y="72" width="54" height="12" rx="6" fill="#78350f" stroke="#451a03" strokeWidth="2" />
        <circle cx="64" cy="70" r="14" fill="#16a34a" />
        <circle cx="82" cy="68" r="11" fill="#22c55e" />
      </g>
      {/* Lumberjack on left */}
      <g transform="translate(76 106)">
        <rect x="-10" y="0" width="20" height="24" rx="5" fill="#ef4444" stroke="#7f1d1d" strokeWidth="2" />
        <circle cx="0" cy="-10" r="10" fill="#fed7aa" stroke="#7c2d12" strokeWidth="2" />
        <path d="M-10 -12 Q0 -24 10 -12 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2" />
        {/* Axe */}
        <line x1="8" y1="6" x2="28" y2="-4" stroke="#78350f" strokeWidth="3.5" strokeLinecap="round" />
        <polygon points="24,-10 34,-4 26,4" fill="#cbd5e1" stroke="#334155" strokeWidth="1.8" />
      </g>
    </svg>
  )
}
