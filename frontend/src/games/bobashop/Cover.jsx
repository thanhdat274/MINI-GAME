import React from 'react'

export default function Cover() {
  return <svg viewBox="0 0 260 156" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Quán trà sữa pha chế">
    <rect width="260" height="156" fill="#fde8d7"/>
    {/* Quầy gỗ */}
    <rect y="114" width="260" height="42" fill="#d49b6a"/>
    <line x1="0" y1="114" x2="260" y2="114" stroke="#201d35" strokeWidth="2.5"/>
    {/* Ly trà sữa ở giữa */}
    <g transform="translate(96, 26)">
      {/* Ống hút */}
      <rect x="29" y="-12" width="10" height="36" rx="3" fill="#ef4444" stroke="#201d35" strokeWidth="2"/>
      {/* Thân ly */}
      <path d="M8 22 L60 22 L52 94 Q50 100 44 100 L24 100 Q18 100 16 94 Z" fill="#d99b66" stroke="#201d35" strokeWidth="2.5"/>
      {/* Lớp kem cheese */}
      <path d="M9 22 L59 22 L57 37 Q34 43 11 37 Z" fill="#fff8e7" stroke="#201d35" strokeWidth="1.5"/>
      {/* Nắp vòm */}
      <path d="M6 22 Q34 -2 62 22 Z" fill="#ffffffaa" stroke="#201d35" strokeWidth="2.5"/>
      {/* Trân châu đen */}
      <circle cx="24" cy="88" r="5" fill="#201d35"/>
      <circle cx="35" cy="90" r="5" fill="#201d35"/>
      <circle cx="45" cy="87" r="5" fill="#201d35"/>
      <circle cx="29" cy="79" r="4.5" fill="#201d35"/>
      <circle cx="40" cy="79" r="4.5" fill="#201d35"/>
    </g>
    {/* Ly matcha nhỏ bên trái */}
    <g transform="translate(36, 56) scale(0.65)">
      <path d="M8 22 L60 22 L52 94 L16 94 Z" fill="#4f9a5b" stroke="#201d35" strokeWidth="3"/>
      <circle cx="26" cy="84" r="5" fill="#201d35"/>
      <circle cx="38" cy="84" r="5" fill="#201d35"/>
    </g>
    {/* Ly khoai môn nhỏ bên phải */}
    <g transform="translate(178, 56) scale(0.65)">
      <path d="M8 22 L60 22 L52 94 L16 94 Z" fill="#a989d6" stroke="#201d35" strokeWidth="3"/>
      <rect x="20" y="76" width="10" height="10" rx="2" fill="#fff" stroke="#201d35" strokeWidth="2"/>
      <rect x="35" y="76" width="10" height="10" rx="2" fill="#fff" stroke="#201d35" strokeWidth="2"/>
    </g>
  </svg>
}
