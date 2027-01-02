import React from 'react'

export default function Cover() {
  return (
    <svg viewBox="0 0 260 156" width="260" height="156" aria-hidden="true">
      <defs>
        <linearGradient id="ps-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#78350f" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
      </defs>
      <rect width="260" height="156" rx="14" fill="url(#ps-bg)" />

      {/* Hơi nóng bốc lên */}
      <path d="M98 46 Q92 34 100 24" fill="none" stroke="#fef3c7" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
      <path d="M126 42 Q120 28 128 18" fill="none" stroke="#fef3c7" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
      <path d="M154 46 Q148 34 156 24" fill="none" stroke="#fef3c7" strokeWidth="3" strokeLinecap="round" opacity="0.7" />

      {/* Bát phở */}
      <ellipse cx="126" cy="126" rx="54" ry="10" fill="#451a03" opacity="0.45" />
      <path d="M56 76 C56 124 88 134 126 134 C164 134 196 124 196 76 Z" fill="#f8fafc" stroke="#1d4ed8" strokeWidth="3" />
      <path d="M68 96 Q126 112 184 96" fill="none" stroke="#2563eb" strokeWidth="2.5" strokeDasharray="6 4" />

      {/* Nước dùng & bánh phở */}
      <ellipse cx="126" cy="76" rx="68" ry="22" fill="#f59e0b" stroke="#e2e8f0" strokeWidth="4" />
      <ellipse cx="126" cy="76" rx="60" ry="17" fill="#fef3c7" opacity="0.45" />

      {/* Sợi phở */}
      <path d="M84 74 Q106 86 128 74 T168 78" fill="none" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M90 82 Q114 72 140 84 T164 72" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />

      {/* Lát thịt bò */}
      <ellipse cx="102" cy="72" rx="14" ry="8" fill="#dc2626" transform="rotate(-12 102 72)" />
      <ellipse cx="144" cy="74" rx="15" ry="8" fill="#92400e" transform="rotate(10 144 74)" />

      {/* Hành lá xanh */}
      <circle cx="118" cy="68" r="3" fill="#16a34a" />
      <circle cx="128" cy="78" r="3.2" fill="#15803d" />
      <circle cx="136" cy="68" r="2.8" fill="#22c55e" />
      <circle cx="110" cy="81" r="2.6" fill="#22c55e" />

      {/* Đôi đũa */}
      <line x1="158" y1="66" x2="236" y2="34" stroke="#fef08a" strokeWidth="4" strokeLinecap="round" />
      <line x1="162" y1="74" x2="240" y2="46" stroke="#fde047" strokeWidth="4" strokeLinecap="round" />

      {/* Quẩy giòn bên trái */}
      <rect x="22" y="106" width="38" height="10" rx="5" fill="#f59e0b" stroke="#92400e" strokeWidth="1.5" transform="rotate(-24 41 111)" />
      <rect x="26" y="116" width="38" height="10" rx="5" fill="#fbbf24" stroke="#92400e" strokeWidth="1.5" transform="rotate(-18 45 121)" />
    </svg>
  )
}
