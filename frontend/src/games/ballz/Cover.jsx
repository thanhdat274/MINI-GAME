import React from 'react'

export default function BallzCover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      <defs>
        <linearGradient id="bzBg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0f172a" />
          <stop offset="100%" stopColor="#1e293b" />
        </linearGradient>
      </defs>
      <rect width="260" height="156" fill="url(#bzBg)" />
      {/* Bricks */}
      <g fontFamily="system-ui, sans-serif" fontWeight="800" fontSize="14" textAnchor="middle" fill="#ffffff">
        <rect x="22" y="18" width="38" height="24" rx="5" fill="#ef4444" />
        <text x="41" y="35">12</text>
        <rect x="66" y="18" width="38" height="24" rx="5" fill="#f97316" />
        <text x="85" y="35">8</text>
        <rect x="154" y="18" width="38" height="24" rx="5" fill="#ec4899" />
        <text x="173" y="35">15</text>
        <rect x="198" y="18" width="38" height="24" rx="5" fill="#8b5cf6" />
        <text x="217" y="35">9</text>

        <rect x="66" y="48" width="38" height="24" rx="5" fill="#eab308" />
        <text x="85" y="65">5</text>
        <rect x="110" y="48" width="38" height="24" rx="5" fill="#22c55e" />
        <text x="129" y="65">3</text>
        <rect x="198" y="48" width="38" height="24" rx="5" fill="#f97316" />
        <text x="217" y="65">7</text>
      </g>
      {/* +1 pickup */}
      <circle cx="129" cy="30" r="9" fill="none" stroke="#38bdf8" strokeWidth="2.5" />
      <text x="129" y="34" textAnchor="middle" fill="#38bdf8" fontFamily="system-ui, sans-serif" fontWeight="800" fontSize="11">+1</text>
      {/* Dashed aim line */}
      <line x1="128" y1="138" x2="86" y2="74" stroke="#94a3b8" strokeWidth="2.5" strokeDasharray="5 5" strokeLinecap="round" />
      {/* Flying balls */}
      <circle cx="128" cy="138" r="6" fill="#ffffff" />
      <circle cx="115" cy="118" r="5.5" fill="#e2e8f0" />
      <circle cx="102" cy="98" r="5.5" fill="#e2e8f0" />
      <circle cx="90" cy="80" r="5.5" fill="#38bdf8" />
    </svg>
  )
}
