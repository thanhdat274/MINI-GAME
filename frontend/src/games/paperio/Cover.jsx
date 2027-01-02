import React from 'react'

export default function Cover() {
  return (
    <svg viewBox="0 0 260 156" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <pattern id="pio-grid" width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M16 0H0v16" fill="none" stroke="#94a3b8" strokeOpacity=".22" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="260" height="156" fill="#f8fafc" />
      <rect width="260" height="156" fill="url(#pio-grid)" />

      {/* Lãnh thổ đỏ */}
      <path d="M176 16h64v64h-48v-16h-16z" fill="#ef4444" fillOpacity=".88" />
      <rect x="196" y="42" width="18" height="18" rx="4" fill="#b91c1c" />

      {/* Lãnh thổ xanh lá */}
      <path d="M16 96h64v48H16z" fill="#10b981" fillOpacity=".88" />
      <rect x="34" y="110" width="18" height="18" rx="4" fill="#047857" />

      {/* Lãnh thổ người chơi (xanh dương) */}
      <path d="M48 24h80v48H80v16H48z" fill="#3b82f6" />
      {/* Đường đuôi đang vẽ */}
      <path d="M128 56h40v48h-56V88" fill="none" stroke="#93c5fd" strokeWidth="14" strokeLinejoin="round" />
      {/* Khối người chơi */}
      <rect x="103" y="79" width="20" height="20" rx="4" fill="#1d4ed8" stroke="#fff" strokeWidth="2.5" />
    </svg>
  )
}
