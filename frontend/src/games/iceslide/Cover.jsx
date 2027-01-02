import React from 'react'

export default function Cover() {
  return (
    <svg viewBox="0 0 260 156" width="260" height="156" aria-hidden="true">
      <defs>
        <linearGradient id="is-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0c4a6e" />
          <stop offset="100%" stopColor="#1e3a8a" />
        </linearGradient>
      </defs>
      <rect width="260" height="156" rx="14" fill="url(#is-bg)" />
      {/* Lưới băng */}
      <g fill="#bae6fd" fillOpacity="0.18" stroke="#7dd3fc" strokeOpacity="0.35" strokeWidth="1">
        {Array.from({ length: 5 }, (_, r) =>
          Array.from({ length: 7 }, (_, c) => (
            <rect key={`${r}-${c}`} x={28 + c * 29} y={14 + r * 26} width="26" height="23" rx="4" />
          ))
        )}
      </g>
      {/* Tảng đá */}
      <rect x="144" y="14" width="26" height="23" rx="5" fill="#475569" stroke="#94a3b8" strokeWidth="1.5" />
      <rect x="86" y="66" width="26" height="23" rx="5" fill="#475569" stroke="#94a3b8" strokeWidth="1.5" />
      <rect x="173" y="92" width="26" height="23" rx="5" fill="#475569" stroke="#94a3b8" strokeWidth="1.5" />
      {/* Đường trượt */}
      <path d="M41 51 L157 51 L157 103" fill="none" stroke="#38bdf8" strokeWidth="4" strokeDasharray="6 4" strokeLinecap="round" />
      {/* Nhân vật */}
      <circle cx="41" cy="51" r="9" fill="#f59e0b" stroke="#fef3c7" strokeWidth="2" />
      {/* Cửa thoát */}
      <rect x="146" y="94" width="22" height="19" rx="5" fill="#10b981" stroke="#a7f3d0" strokeWidth="2" />
    </svg>
  )
}
