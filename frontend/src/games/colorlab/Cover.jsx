import React from 'react'

export default function ColorLabCover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      <rect width="260" height="156" fill="#eef4ff" />
      {/* Mặt bàn thí nghiệm */}
      <rect y="118" width="260" height="38" fill="#d4dff5" />
      <line x1="0" y1="118" x2="260" y2="118" stroke="#9ab0db" strokeWidth="3" />
      {/* Cốc mẫu (trái) */}
      <g transform="translate(76 118)">
        <path d="M-28 -68 L-24 0 Q0 8 24 0 L28 -68 Z" fill="#ffffff" stroke="#334155" strokeWidth="3" />
        <path d="M-24 -42 L-22 -2 Q0 5 22 -2 L24 -42 Z" fill="#22ae58" />
        <ellipse cx="0" cy="-42" rx="24" ry="5" fill="#4ade80" />
        <ellipse cx="0" cy="-68" rx="28" ry="6" fill="none" stroke="#334155" strokeWidth="3" />
      </g>
      {/* Cốc pha chế (phải) */}
      <g transform="translate(184 118)">
        <path d="M-28 -68 L-24 0 Q0 8 24 0 L28 -68 Z" fill="#ffffff" stroke="#334155" strokeWidth="3" />
        <path d="M-24 -36 L-22 -2 Q0 5 22 -2 L24 -36 Z" fill="#f87e20" />
        <ellipse cx="0" cy="-36" rx="24" ry="5" fill="#fb923c" />
        <ellipse cx="0" cy="-68" rx="28" ry="6" fill="none" stroke="#334155" strokeWidth="3" />
      </g>
      {/* Ống nhỏ giọt + giọt màu */}
      <g transform="translate(184 26)">
        <rect x="-6" y="-16" width="12" height="22" rx="5" fill="#e63946" stroke="#334155" strokeWidth="2" />
        <path d="M-4 6 L4 6 L2 22 L-2 22 Z" fill="#ffffff" stroke="#334155" strokeWidth="2" />
        <path d="M0 28 Q6 36 0 42 Q-6 36 0 28 Z" fill="#facc15" stroke="#a16207" strokeWidth="1.5" />
      </g>
      {/* 3 chấm màu cơ bản trang trí */}
      <circle cx="130" cy="34" r="9" fill="#e63946" />
      <circle cx="116" cy="52" r="9" fill="#facc15" />
      <circle cx="144" cy="52" r="9" fill="#2563eb" />
    </svg>
  )
}
