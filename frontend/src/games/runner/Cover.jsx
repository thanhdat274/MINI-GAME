import React from 'react'

export default function Cover() {
  return (
    <svg viewBox="0 0 260 156" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="rn-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#312e81" />
          <stop offset="65%" stopColor="#7c3aed" />
          <stop offset="100%" stopColor="#fb923c" />
        </linearGradient>
      </defs>
      <rect width="260" height="156" fill="url(#rn-sky)" />
      {/* Mặt trời / trăng */}
      <circle cx="208" cy="38" r="18" fill="#fde047" />
      {/* Đồi xa */}
      <path d="M0 124 Q60 88 120 116 T260 110 L260 156 L0 156 Z" fill="#1e1b4b" fillOpacity=".55" />
      {/* Mặt đất */}
      <rect x="0" y="122" width="260" height="34" fill="#1e293b" />
      <rect x="0" y="122" width="260" height="4" fill="#38bdf8" />

      {/* Nhân vật đang nhảy */}
      <g transform="translate(72 68)">
        <circle cx="12" cy="8" r="8" fill="#f8fafc" />
        <rect x="4" y="18" width="16" height="20" rx="5" fill="#38bdf8" />
        <path d="M6 38 l-6 10 M18 38 l8 6" stroke="#f8fafc" strokeWidth="4" strokeLinecap="round" />
      </g>

      {/* Chướng ngại vật */}
      <rect x="132" y="96" width="20" height="26" rx="4" fill="#ef4444" />
      {/* Xu vàng */}
      <circle cx="168" cy="70" r="8" fill="#facc15" stroke="#ca8a04" strokeWidth="2" />
      <circle cx="192" cy="70" r="8" fill="#facc15" stroke="#ca8a04" strokeWidth="2" />
    </svg>
  )
}
