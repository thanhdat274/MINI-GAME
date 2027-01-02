import React from 'react'

export default function DanhKhangCover() {
  return <svg viewBox="0 0 260 156" aria-hidden="true">
    <defs>
      <linearGradient id="dk-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#74c0fc"/>
        <stop offset="70%" stopColor="#ffe8a3"/>
        <stop offset="100%" stopColor="#ffd180"/>
      </linearGradient>
    </defs>
    {/* Bầu trời làng quê */}
    <rect width="260" height="156" fill="url(#dk-sky)"/>
    <circle cx="215" cy="30" r="16" fill="#fff4b8"/>
    {/* Lũy tre xa */}
    <path d="M0 105 Q35 72 70 98 Q105 68 145 96 Q190 70 260 95 L260 120 L0 120 Z" fill="#63b365" opacity=".7"/>
    {/* Sân đất nện */}
    <rect y="118" width="260" height="38" fill="#d4a373"/>
    <line x1="0" y1="118" x2="260" y2="118" stroke="#201d35" strokeWidth="3"/>
    {/* Lỗ đất đánh khăng */}
    <ellipse cx="64" cy="128" rx="18" ry="5" fill="#7f5539" stroke="#201d35" strokeWidth="2.2"/>

    {/* Vùng vàng đánh khăng */}
    <circle cx="112" cy="70" r="24" fill="#ffda50" opacity=".32" stroke="#f59e0b" strokeWidth="2" strokeDasharray="4 4"/>

    {/* Gậy cái (thanh dài) đang vung */}
    <g transform="translate(80 96) rotate(-36)">
      <rect x="-46" y="-6" width="92" height="12" rx="6" fill="#c68b59" stroke="#201d35" strokeWidth="3"/>
      <line x1="-30" y1="-1" x2="26" y2="-1" stroke="#e6b88a" strokeWidth="2" strokeLinecap="round"/>
    </g>

    {/* Thanh khăng con đang bay vút đi */}
    <path d="M116 68 Q168 24 222 44" fill="none" stroke="#fffdf6" strokeWidth="3" strokeDasharray="6 6" strokeLinecap="round"/>
    <g transform="translate(182 40) rotate(18)">
      <rect x="-22" y="-5.5" width="44" height="11" rx="5.5" fill="#f59e0b" stroke="#201d35" strokeWidth="2.8"/>
      <line x1="-12" y1="-1" x2="12" y2="-1" stroke="#fde68a" strokeWidth="2" strokeLinecap="round"/>
    </g>

    {/* Tia va chạm */}
    <path d="M116 58l8-10m-2 16l11-3m-13-11l-3-10" stroke="#fff4b8" strokeWidth="3" strokeLinecap="round"/>
  </svg>
}
