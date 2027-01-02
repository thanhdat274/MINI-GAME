import React from 'react'

export default function Cover() {
  return (
    <svg viewBox="0 0 260 156" width="260" height="156" aria-hidden="true">
      <defs>
        <linearGradient id="th-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7f1d1d" />
          <stop offset="100%" stopColor="#b91c1c" />
        </linearGradient>
        <radialGradient id="th-face" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#fef3c7" />
          <stop offset="100%" stopColor="#eab308" />
        </radialGradient>
      </defs>
      <rect width="260" height="156" rx="14" fill="url(#th-bg)" />
      {/* Cờ hội tam giác */}
      <path d="M0 16 Q65 34 130 16 T260 16" fill="none" stroke="#fde047" strokeWidth="2" />
      <polygon points="24,22 36,42 46,24" fill="#facc15" />
      <polygon points="68,26 78,46 90,26" fill="#38bdf8" />
      <polygon points="170,24 182,44 192,24" fill="#4ade80" />
      <polygon points="214,22 224,42 236,20" fill="#facc15" />

      {/* 3 làn nốt nhịp chạy vào trống */}
      <line x1="120" y1="62" x2="250" y2="62" stroke="#ffffff33" strokeWidth="3" />
      <line x1="120" y1="84" x2="250" y2="84" stroke="#ffffff33" strokeWidth="3" />
      <line x1="120" y1="106" x2="250" y2="106" stroke="#ffffff33" strokeWidth="3" />

      <circle cx="164" cy="62" r="9" fill="#ef4444" stroke="#fff" strokeWidth="2" />
      <circle cx="212" cy="62" r="9" fill="#ef4444" stroke="#fff" strokeWidth="2" />
      <circle cx="188" cy="84" r="9" fill="#3b82f6" stroke="#fff" strokeWidth="2" />
      <circle cx="234" cy="84" r="9" fill="#3b82f6" stroke="#fff" strokeWidth="2" />
      <circle cx="152" cy="106" r="10" fill="#f59e0b" stroke="#fff" strokeWidth="2.5" />

      {/* Trống hội lớn bên trái */}
      <g transform="translate(72, 86)">
        <ellipse cx="0" cy="40" rx="34" ry="8" fill="#450a0a" opacity="0.5" />
        <rect x="-26" y="18" width="8" height="24" rx="3" fill="#78350f" transform="rotate(14 -22 30)" />
        <rect x="18" y="18" width="8" height="24" rx="3" fill="#78350f" transform="rotate(-14 22 30)" />
        <circle cx="0" cy="0" r="36" fill="#991b1b" stroke="#f59e0b" strokeWidth="4" />
        <circle cx="0" cy="0" r="28" fill="url(#th-face)" stroke="#92400e" strokeWidth="2" />
        {/* Họa tiết tâm trống */}
        <circle cx="0" cy="0" r="10" fill="none" stroke="#b91c1c" strokeWidth="2" strokeDasharray="4 3" />
        <circle cx="0" cy="0" r="4" fill="#b91c1c" />
        {/* Đôi dùi trống */}
        <line x1="-22" y1="-34" x2="-4" y2="-8" stroke="#fef08a" strokeWidth="4.5" strokeLinecap="round" />
        <circle cx="-4" cy="-8" r="4.5" fill="#dc2626" />
        <line x1="22" y1="-34" x2="6" y2="-6" stroke="#fef08a" strokeWidth="4.5" strokeLinecap="round" />
        <circle cx="6" cy="-6" r="4.5" fill="#2563eb" />
      </g>
    </svg>
  )
}
