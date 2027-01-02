import React from 'react'

export default function SantoriniCover() {
  return (
    <svg viewBox="0 0 260 156" role="img" aria-label="Cờ Xây Tháp Santorini trên bàn 5x5 với tháp trắng và mái vòm xanh">
      <defs>
        <linearGradient id="sn-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#dbeafe" />
          <stop offset="100%" stopColor="#eff6ff" />
        </linearGradient>
      </defs>
      <rect width="260" height="156" fill="url(#sn-sky)" />
      {/* Biển Aegean */}
      <path d="M0 112 Q65 102 130 112 T260 112 V156 H0 Z" fill="#60a5fa" opacity="0.35" />

      {/* Bàn cờ 5x5 nghiêng nhẹ */}
      <g transform="translate(55 18)">
        <rect x="0" y="6" width="150" height="118" rx="16" fill="#1e3a5f" opacity="0.25" />
        <rect x="0" y="0" width="150" height="118" rx="16" fill="#86efac" stroke="#15803d" strokeWidth="3" />

        {/* Lưới ô */}
        {[0, 1, 2, 3, 4].map(r =>
          [0, 1, 2, 3, 4].map(c => (
            <rect
              key={`${r}-${c}`}
              x={10 + c * 26}
              y={9 + r * 20}
              width="24"
              height="18"
              rx="3"
              fill="#bbf7d0"
              stroke="#4ade80"
              strokeWidth="1"
            />
          ))
        )}

        {/* Tháp tầng 3 + mái vòm xanh */}
        <g transform="translate(62 22)">
          <rect x="0" y="20" width="24" height="14" rx="2" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.5" />
          <rect x="2" y="10" width="20" height="12" rx="2" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.5" />
          <rect x="4" y="2" width="16" height="10" rx="2" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="1.5" />
          <path d="M4 4 A8 8 0 0 1 20 4 Z" fill="#2563eb" stroke="#1d4ed8" strokeWidth="1.5" />
        </g>

        {/* Tháp tầng 2 có thợ xanh đứng trên */}
        <g transform="translate(36 44)">
          <rect x="0" y="14" width="24" height="12" rx="2" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.5" />
          <rect x="3" y="5" width="18" height="10" rx="2" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.5" />
          <circle cx="12" cy="1" r="6" fill="#2563eb" stroke="#ffffff" strokeWidth="2" />
        </g>

        {/* Tháp tầng 1 có thợ cam đứng trên */}
        <g transform="translate(88 52)">
          <rect x="0" y="10" width="24" height="12" rx="2" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.5" />
          <circle cx="12" cy="6" r="6" fill="#ea580c" stroke="#ffffff" strokeWidth="2" />
        </g>

        {/* Tháp tầng 3 sẵn sàng chiến thắng */}
        <g transform="translate(10 48)">
          <rect x="0" y="20" width="24" height="12" rx="2" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.5" />
          <rect x="2" y="11" width="20" height="10" rx="2" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.5" />
          <rect x="4" y="3" width="16" height="9" rx="2" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.5" />
        </g>
      </g>
    </svg>
  )
}
