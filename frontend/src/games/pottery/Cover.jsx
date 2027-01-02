import React from 'react'

export default function Cover() {
  return (
    <svg viewBox="0 0 260 156" width="260" height="156" aria-hidden="true">
      <defs>
        <linearGradient id="pt-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e3a8a" />
          <stop offset="100%" stopColor="#1d4ed8" />
        </linearGradient>
      </defs>
      <rect width="260" height="156" rx="14" fill="url(#pt-bg)" />

      {/* Bàn xoay gốm */}
      <ellipse cx="130" cy="130" rx="68" ry="12" fill="#92400e" stroke="#f59e0b" strokeWidth="2" />
      <ellipse cx="130" cy="126" rx="56" ry="8" fill="#b45309" />

      {/* Bình gốm men lam Bát Tràng */}
      <path
        d="M110 28 L150 28 C144 46 154 52 164 72 C172 90 162 110 150 124 L110 124 C98 110 88 90 96 72 C106 52 116 46 110 28 Z"
        fill="#eff6ff"
        stroke="#1e40af"
        strokeWidth="3"
      />
      {/* Miệng bình */}
      <ellipse cx="130" cy="28" rx="20" ry="5" fill="#dbeafe" stroke="#1e40af" strokeWidth="2.5" />

      {/* Hoa văn men lam (hoa sen & sóng nước) */}
      <path d="M102 68 Q130 78 158 68" fill="none" stroke="#1d4ed8" strokeWidth="2" />
      <path d="M100 106 Q115 100 130 106 T160 106" fill="none" stroke="#2563eb" strokeWidth="2" />
      <g transform="translate(130, 88)" fill="none" stroke="#1e40af" strokeWidth="2">
        <path d="M0 -12 C6 -4 6 4 0 10 C-6 4 -6 -4 0 -12 Z" fill="#93c5fd" />
        <path d="M-12 -2 C-4 -6 0 2 0 10 C-8 8 -14 4 -12 -2 Z" />
        <path d="M12 -2 C4 -6 0 2 0 10 C8 8 14 4 12 -2 Z" />
      </g>

      {/* Đường nét đứt dáng mẫu bên cạnh */}
      <path
        d="M46 44 L68 44 C64 56 72 64 76 80 C80 94 74 108 66 118 L48 118 C40 108 34 94 38 80 C42 64 50 56 46 44 Z"
        fill="none"
        stroke="#93c5fd"
        strokeWidth="2"
        strokeDasharray="4 3"
        opacity="0.7"
      />
    </svg>
  )
}
