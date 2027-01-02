import React from 'react'

export default function BanhMiShopCover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      <rect width="260" height="156" fill="#fff0cc" />
      {/* Mái hiên sọc đỏ trắng kiểu xe bánh mì Sài Gòn */}
      <g>
        {Array.from({ length: 10 }, (_, i) => (
          <path
            key={i}
            d={`M${i * 26} 0 H${(i + 1) * 26} V28 Q${i * 26 + 13} 38 ${i * 26} 28 Z`}
            fill={i % 2 === 0 ? '#e04f3e' : '#fff8e7'}
          />
        ))}
      </g>
      {/* Quầy gỗ */}
      <rect y="114" width="260" height="42" fill="#c97b3c" />
      <rect y="110" width="260" height="8" fill="#e59e5a" />
      {/* Ổ bánh mì lớn */}
      <g transform="translate(130 88)">
        <ellipse cx="0" cy="22" rx="78" ry="12" fill="#7a431d" opacity="0.22" />
        {/* Vỏ bánh dưới */}
        <path d="M-76 6 Q-72 28 0 28 Q72 28 76 6 Z" fill="#d98c36" stroke="#8a4d16" strokeWidth="2.5" />
        {/* Pate & bơ */}
        <path d="M-66 4 Q0 14 66 4 L60 -2 Q0 6 -60 -2 Z" fill="#9c5a44" />
        {/* Thịt nguội & chả lụa */}
        <ellipse cx="-30" cy="-2" rx="20" ry="8" fill="#ef8a7a" stroke="#a6483b" strokeWidth="1.6" />
        <ellipse cx="8" cy="-4" rx="22" ry="8" fill="#f5c6a5" stroke="#b57b56" strokeWidth="1.6" />
        <ellipse cx="40" cy="-1" rx="18" ry="7" fill="#ef8a7a" stroke="#a6483b" strokeWidth="1.6" />
        {/* Đồ chua + ngò rí */}
        <path d="M-54 -4 Q-40 -14 -26 -4 M-10 -6 Q4 -16 18 -6 M24 -4 Q38 -14 52 -4" stroke="#3aa854" strokeWidth="4" strokeLinecap="round" fill="none" />
        <path d="M-42 -5 L-28 -11 M-4 -7 L12 -12 M26 -5 L42 -10" stroke="#ff9233" strokeWidth="3" strokeLinecap="round" />
        {/* Lát ớt đỏ */}
        <circle cx="-18" cy="-10" r="4" fill="#e11d48" />
        <circle cx="20" cy="-10" r="4" fill="#e11d48" />
        {/* Vỏ bánh trên */}
        <path d="M-78 4 Q-74 -28 0 -28 Q74 -28 78 4 Q0 -6 -78 4 Z" fill="#f2b24c" stroke="#8a4d16" strokeWidth="2.5" />
        {/* Rạch bánh mì */}
        <path d="M-42 -18 Q-28 -10 -16 -18 M-8 -20 Q8 -12 22 -20 M30 -18 Q44 -10 54 -16" stroke="#c47824" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      </g>
    </svg>
  )
}
