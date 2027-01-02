import React from 'react'

export default function Cover() {
  return (
    <svg viewBox="0 0 260 156" width="260" height="156" role="img" aria-label="Phòng thủ gõ phím">
      <defs>
        <linearGradient id="tp-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e1b4b" />
          <stop offset="100%" stopColor="#312e81" />
        </linearGradient>
      </defs>
      <rect width="260" height="156" fill="url(#tp-sky)" />
      {/* Sao */}
      <circle cx="32" cy="24" r="1.5" fill="#fde047" />
      <circle cx="92" cy="18" r="1.2" fill="#ffffff" />
      <circle cx="216" cy="28" r="1.6" fill="#fde047" />
      <circle cx="238" cy="54" r="1.2" fill="#ffffff" />
      {/* Tia laser */}
      <line x1="130" y1="126" x2="96" y2="56" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" opacity="0.85" />
      <line x1="130" y1="126" x2="96" y2="56" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
      {/* Thiên thạch 1 */}
      <g transform="translate(96,52)">
        <circle r="15" fill="#f97316" stroke="#ffedd5" strokeWidth="2" />
        <rect x="-26" y="12" width="52" height="18" rx="6" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" />
        <text y="25" textAnchor="middle" fontSize="11" fontWeight="800" fill="#38bdf8" fontFamily="monospace">
          SAO
        </text>
      </g>
      {/* Thiên thạch 2 */}
      <g transform="translate(184,42)">
        <circle r="13" fill="#ef4444" stroke="#fecaca" strokeWidth="2" />
        <rect x="-28" y="10" width="56" height="18" rx="6" fill="#0f172a" stroke="#fbbf24" strokeWidth="1.5" />
        <text y="23" textAnchor="middle" fontSize="11" fontWeight="800" fill="#fef08a" fontFamily="monospace">
          TRANG
        </text>
      </g>
      {/* Thành phố & tháp pháo */}
      <rect x="0" y="128" width="260" height="28" fill="#0f172a" />
      <rect x="18" y="114" width="24" height="24" fill="#1e293b" />
      <rect x="50" y="120" width="18" height="18" fill="#1e293b" />
      <rect x="190" y="116" width="22" height="22" fill="#1e293b" />
      <rect x="220" y="110" width="26" height="28" fill="#1e293b" />
      <path d="M114 134 Q130 112 146 134 Z" fill="#7444eb" stroke="#c4b5fd" strokeWidth="2" />
    </svg>
  )
}
