import React from 'react'

export default function GanhNuocCover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      <defs>
        <linearGradient id="gn-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#9be2ff" />
          <stop offset="100%" stopColor="#fff3c4" />
        </linearGradient>
        <linearGradient id="gn-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3aa6c9" />
          <stop offset="100%" stopColor="#1f6f8b" />
        </linearGradient>
      </defs>
      <rect width="260" height="156" fill="url(#gn-sky)" />
      {/* Mặt trời */}
      <circle cx="212" cy="34" r="18" fill="#ffd95a" />
      {/* Bụi dừa nước */}
      <path d="M-8 112 Q22 76 58 106 L58 124 L-8 124 Z" fill="#4f9d53" />
      <path d="M204 108 Q232 74 268 108 L268 126 L204 126 Z" fill="#4f9d53" />
      {/* Rạch nước */}
      <rect y="106" width="260" height="50" fill="url(#gn-water)" />
      <path d="M18 122 Q44 118 70 122 M122 134 Q154 130 186 134 M192 120 Q218 116 244 120" stroke="#a6ebff" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity="0.65" />
      {/* Trụ cầu khỉ */}
      <g stroke="#7c5329" strokeWidth="4.5" strokeLinecap="round">
        <line x1="58" y1="98" x2="48" y2="148" />
        <line x1="58" y1="98" x2="68" y2="148" />
        <line x1="202" y1="98" x2="192" y2="148" />
        <line x1="202" y1="98" x2="212" y2="148" />
      </g>
      {/* Thân cầu tre + tay vịn */}
      <path d="M10 108 Q130 88 250 108" stroke="#c78b3b" strokeWidth="8" strokeLinecap="round" fill="none" />
      <path d="M10 108 Q130 88 250 108" stroke="#e4b15e" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M28 84 Q130 66 232 84" stroke="#a86f2c" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.7" />
      {/* Nhân vật gánh nước */}
      <g transform="translate(130 92)">
        {/* Chân */}
        <path d="M-4 0 L-8 14 M4 0 L8 14" stroke="#2d2638" strokeWidth="3.5" strokeLinecap="round" />
        {/* Áo bà ba */}
        <path d="M-10 -24 Q0 -28 10 -24 L12 -2 Q0 2 -12 -2 Z" fill="#5e4b8b" />
        {/* Đầu + nón lá */}
        <circle cx="0" cy="-32" r="7.5" fill="#ffd4a3" />
        <path d="M-18 -34 L0 -48 L18 -34 Z" fill="#f2cf7e" stroke="#9e742b" strokeWidth="1.5" strokeLinejoin="round" />
        {/* Đòn gánh nghiêng nhẹ */}
        <g transform="rotate(-7 0 -22)">
          <line x1="-46" y1="-22" x2="46" y2="-22" stroke="#8b5a2b" strokeWidth="4" strokeLinecap="round" />
          {/* Dây treo + 2 thùng nước */}
          <line x1="-38" y1="-22" x2="-38" y2="-2" stroke="#5c4028" strokeWidth="1.6" />
          <line x1="38" y1="-22" x2="38" y2="-2" stroke="#5c4028" strokeWidth="1.6" />
          <g transform="translate(-38 -2)">
            <path d="M-10 0 L-8 17 L8 17 L10 0 Z" fill="#d97736" stroke="#7d3f18" strokeWidth="1.5" />
            <ellipse cx="0" cy="1" rx="9" ry="3" fill="#67d5f5" />
          </g>
          <g transform="translate(38 -2)">
            <path d="M-10 0 L-8 17 L8 17 L10 0 Z" fill="#d97736" stroke="#7d3f18" strokeWidth="1.5" />
            <ellipse cx="0" cy="1" rx="9" ry="3" fill="#67d5f5" />
          </g>
        </g>
      </g>
    </svg>
  )
}
