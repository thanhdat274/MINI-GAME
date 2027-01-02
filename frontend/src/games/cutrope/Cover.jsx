import React from 'react'

export default function Cover() {
  return (
    <svg viewBox="0 0 260 156" width="260" height="156" aria-hidden="true">
      <defs>
        <linearGradient id="crBg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fef3c7"/>
          <stop offset="100%" stopColor="#fde68a"/>
        </linearGradient>
      </defs>
      <rect width="260" height="156" rx="14" fill="url(#crBg)"/>
      {/* Dây treo */}
      <line x1="90" y1="12" x2="130" y2="62" stroke="#92400e" strokeWidth="3.5" strokeLinecap="round"/>
      <line x1="170" y1="12" x2="130" y2="62" stroke="#92400e" strokeWidth="3.5" strokeLinecap="round"/>
      <circle cx="90" cy="12" r="5" fill="#78350f"/>
      <circle cx="170" cy="12" r="5" fill="#78350f"/>
      {/* Nét cắt */}
      <line x1="138" y1="24" x2="180" y2="48" stroke="#ef4444" strokeWidth="2.5" strokeDasharray="5 4" strokeLinecap="round"/>
      {/* Viên kẹo sọc */}
      <circle cx="130" cy="64" r="16" fill="#ef4444" stroke="#b91c1c" strokeWidth="2"/>
      <path d="M118 54c8 6 16 14 24 20M116 68c8-4 18-10 26-14" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round"/>
      {/* 3 ngôi sao */}
      <g fill="#f59e0b" stroke="#b45309" strokeWidth="1.2">
        <polygon points="75,86 78,93 86,93 80,98 82,105 75,101 68,105 70,98 64,93 72,93"/>
        <polygon points="185,86 188,93 196,93 190,98 192,105 185,101 178,105 180,98 174,93 182,93"/>
        <polygon points="130,90 133,96 140,96 134,100 136,107 130,103 124,107 126,100 120,96 127,96"/>
      </g>
      {/* Chú ếch xanh */}
      <g transform="translate(130 132)">
        <ellipse cx="0" cy="4" rx="26" ry="18" fill="#22c55e" stroke="#15803d" strokeWidth="2.5"/>
        <circle cx="-11" cy="-10" r="8" fill="#22c55e" stroke="#15803d" strokeWidth="2"/>
        <circle cx="11" cy="-10" r="8" fill="#22c55e" stroke="#15803d" strokeWidth="2"/>
        <circle cx="-11" cy="-10" r="4.5" fill="#fff"/>
        <circle cx="11" cy="-10" r="4.5" fill="#fff"/>
        <circle cx="-10" cy="-11" r="2.2" fill="#0f172a"/>
        <circle cx="10" cy="-11" r="2.2" fill="#0f172a"/>
        <path d="M-12 4q12 10 24 0" fill="#991b1b" stroke="#14532d" strokeWidth="2"/>
      </g>
    </svg>
  )
}
