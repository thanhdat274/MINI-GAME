import React from 'react'

export default function Cover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      {/* Nền hồ sơ mật */}
      <rect width="260" height="156" fill="#182238" />
      <path d="M0 116 L260 36 L260 156 L0 156 Z" fill="#233152" />
      <g stroke="#ffffff" strokeOpacity="0.08" strokeWidth="1">
        <path d="M0 32h260M0 64h260M0 96h260M0 128h260" />
        <path d="M44 0v156M88 0v156M132 0v156M176 0v156M220 0v156" />
      </g>

      {/* Thẻ Dân thường (màu be) */}
      <g transform="translate(18 22) rotate(-8)">
        <rect width="74" height="48" rx="9" fill="#f3e5c8" stroke="#201d35" strokeWidth="3.5" />
        <rect x="8" y="8" width="58" height="10" rx="4" fill="#d9c49e" />
        <rect x="14" y="26" width="46" height="9" rx="4" fill="#6b5c43" />
      </g>

      {/* Thẻ Đội Xanh */}
      <g transform="translate(154 16) rotate(7)">
        <rect width="80" height="50" rx="9" fill="#2563eb" stroke="#201d35" strokeWidth="3.5" />
        <rect x="9" y="8" width="62" height="11" rx="4" fill="#60a5fa" />
        <rect x="16" y="28" width="48" height="10" rx="4" fill="#eff6ff" />
        <circle cx="67" cy="38" r="5" fill="#93c5fd" />
      </g>

      {/* Thẻ Đen (Sát thủ) */}
      <g transform="translate(150 86) rotate(-5)">
        <rect width="84" height="52" rx="9" fill="#1b1829" stroke="#ffda50" strokeWidth="3" />
        <circle cx="42" cy="21" r="10" fill="#f43f5e" />
        <path d="M37 18l10 6m0-6l-10 6" stroke="#1b1829" strokeWidth="2.5" strokeLinecap="round" />
        <rect x="16" y="36" width="52" height="7" rx="3.5" fill="#94a3b8" />
      </g>

      {/* Thẻ Đội Đỏ (nổi bật trung tâm trái) */}
      <g transform="translate(30 78) rotate(4)">
        <rect width="88" height="54" rx="10" fill="#e11d48" stroke="#201d35" strokeWidth="3.5" />
        <rect x="10" y="9" width="68" height="11" rx="4" fill="#fb7185" />
        <rect x="15" y="29" width="58" height="12" rx="4" fill="#fff1f2" />
        <circle cx="22" cy="14.5" r="3" fill="#fff1f2" />
      </g>

      {/* Con dấu MẬT */}
      <g transform="translate(94 26) rotate(-14)">
        <rect width="62" height="28" rx="6" fill="#ffda50" stroke="#201d35" strokeWidth="3" />
        <text
          x="31"
          y="20"
          textAnchor="middle"
          fill="#201d35"
          fontSize="15"
          fontWeight="900"
          fontFamily="system-ui, sans-serif"
          letterSpacing="1"
        >
          MẬT
        </text>
      </g>

      {/* Kính lúp điệp viên */}
      <g transform="translate(128 84)">
        <path
          d="M22 22 L44 44"
          stroke="#201d35"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M22 22 L44 44"
          stroke="#ffda50"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <circle cx="0" cy="0" r="26" fill="#e0f2fe" fillOpacity="0.28" stroke="#201d35" strokeWidth="6" />
        <circle cx="0" cy="0" r="23" fill="none" stroke="#ffda50" strokeWidth="3" />
        <path d="M-13 -10 A16 16 0 0 1 6 -15" fill="none" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />
      </g>
    </svg>
  )
}
