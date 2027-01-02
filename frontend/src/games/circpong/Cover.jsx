import React from 'react'

export default function CircPongCover() {
  return (
    <svg viewBox="0 0 260 156" role="img" aria-label="Đỡ Bóng Vòng Tròn với thanh đỡ cong, bóng phát sáng và sao thưởng">
      <defs>
        <radialGradient id="cp-bg" cx="50%" cy="50%" r="65%">
          <stop offset="0%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#0f172a" />
        </radialGradient>
      </defs>
      <rect width="260" height="156" fill="url(#cp-bg)" />

      {/* Vòng tròn đấu trường */}
      <circle cx="130" cy="78" r="60" fill="#172554" stroke="#38bdf8" strokeWidth="2.5" strokeDasharray="5 5" opacity="0.85" />
      <circle cx="130" cy="78" r="24" fill="none" stroke="#38bdf8" strokeWidth="1.5" opacity="0.25" />

      {/* Thanh đỡ cong ở phía dưới phải */}
      <path
        d="M 168 124 A 60 60 0 0 1 98 128"
        fill="none"
        stroke="#22d3ee"
        strokeWidth="10"
        strokeLinecap="round"
      />

      {/* Sao thưởng ở giữa */}
      <polygon
        points="116,58 119,66 128,66 121,71 124,79 116,74 108,79 111,71 104,66 113,66"
        fill="#facc15"
        stroke="#fef08a"
        strokeWidth="1.2"
      />

      {/* Vệt bóng và quả bóng */}
      <line x1="112" y1="68" x2="152" y2="96" stroke="#fb7185" strokeWidth="4" strokeLinecap="round" opacity="0.45" />
      <circle cx="154" cy="98" r="8" fill="#fb7185" stroke="#fff1f2" strokeWidth="2" />
    </svg>
  )
}
