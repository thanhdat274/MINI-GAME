import React from 'react'

export default function Cover() {
  return (
    <svg viewBox="0 0 260 156" width="260" height="156" aria-hidden="true">
      <defs>
        <linearGradient id="pn-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0ea5e9" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
        <linearGradient id="pn-grass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#16a34a" />
          <stop offset="100%" stopColor="#15803d" />
        </linearGradient>
      </defs>
      <rect width="260" height="156" rx="14" fill="url(#pn-sky)" />
      <rect y="94" width="260" height="62" fill="url(#pn-grass)" />

      {/* Khung thành */}
      <rect x="44" y="28" width="172" height="72" fill="#ffffff" fillOpacity="0.14" stroke="#ffffff" strokeWidth="4" rx="2" />
      {[72, 100, 128, 156, 184].map(x => (
        <line key={x} x1={x} y1="28" x2={x} y2="100" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1" />
      ))}
      {[46, 64, 82].map(y => (
        <line key={y} x1="44" y1={y} x2="216" y2={y} stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1" />
      ))}

      {/* Thủ môn bay người */}
      <g transform="translate(154,68) rotate(-18)">
        <circle cx="0" cy="-12" r="7" fill="#fde047" />
        <rect x="-12" y="-4" width="24" height="16" rx="5" fill="#f97316" />
        <line x1="-12" y1="0" x2="-24" y2="-10" stroke="#f97316" strokeWidth="5" strokeLinecap="round" />
        <line x1="12" y1="0" x2="24" y2="-8" stroke="#f97316" strokeWidth="5" strokeLinecap="round" />
      </g>

      {/* Đường bóng bay vào góc cao trái */}
      <path d="M130 132 Q95 92 70 46" fill="none" stroke="#fef08a" strokeWidth="2.5" strokeDasharray="5 4" />
      <circle cx="70" cy="46" r="9" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
      <polygon points="70,40 74,44 72,50 68,50 66,44" fill="#0f172a" />

      {/* Chấm 11m */}
      <ellipse cx="130" cy="134" rx="7" ry="3" fill="#ffffff" />
    </svg>
  )
}
