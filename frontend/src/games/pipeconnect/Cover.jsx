import React from 'react'

export default function Cover() {
  return (
    <svg viewBox="0 0 260 156" width="260" height="156" aria-hidden="true">
      <defs>
        <linearGradient id="pcBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0f2942"/>
          <stop offset="100%" stopColor="#1b4965"/>
        </linearGradient>
        <linearGradient id="pcWater" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#38bdf8"/>
          <stop offset="100%" stopColor="#0ea5e9"/>
        </linearGradient>
      </defs>
      <rect width="260" height="156" rx="14" fill="url(#pcBg)"/>
      {/* Lưới mờ */}
      <g stroke="#ffffff" strokeOpacity="0.08" strokeWidth="1">
        <path d="M52 18v120M104 18v120M156 18v120M208 18v120"/>
        <path d="M26 48h208M26 78h208M26 108h208"/>
      </g>
      {/* Ống nền chưa nối */}
      <g fill="none" stroke="#475569" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round">
        <path d="M156 48h52v30"/>
        <path d="M52 108h52"/>
      </g>
      {/* Đường ống đã thông nước */}
      <g fill="none" stroke="#0c4a6e" strokeWidth="20" strokeLinecap="round" strokeLinejoin="round">
        <path d="M36 48h68v60h52V78h68"/>
      </g>
      <g fill="none" stroke="url(#pcWater)" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round">
        <path d="M36 48h68v60h52V78h68"/>
      </g>
      {/* Nguồn nước */}
      <circle cx="36" cy="48" r="14" fill="#0284c7" stroke="#bae6fd" strokeWidth="3"/>
      <path d="M36 40c4 5 6 8 6 10a6 6 0 1 1-12 0c0-2 2-5 6-10z" fill="#e0f2fe"/>
      {/* Đích nhận nước */}
      <circle cx="224" cy="78" r="14" fill="#10b981" stroke="#a7f3d0" strokeWidth="3"/>
      <path d="M218 78l4 4 8-8" fill="none" stroke="#ecfdf5" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
      {/* Khớp nối */}
      <circle cx="104" cy="48" r="5" fill="#7dd3fc"/>
      <circle cx="104" cy="108" r="5" fill="#7dd3fc"/>
      <circle cx="156" cy="108" r="5" fill="#7dd3fc"/>
      <circle cx="156" cy="78" r="5" fill="#7dd3fc"/>
    </svg>
  )
}
