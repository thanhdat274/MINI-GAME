import React from 'react'

export default function AutoBattlerCover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      <defs>
        <linearGradient id="ab-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e1b4b" />
          <stop offset="100%" stopColor="#312e81" />
        </linearGradient>
        <radialGradient id="ab-glow-blue" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#60a5fa" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="ab-glow-purple" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#e879f9" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#e879f9" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Nền đấu trường */}
      <rect width="260" height="156" fill="url(#ab-bg)" />

      {/* Bàn cờ lục giác / lưới chiến thuật phối cảnh */}
      <g transform="translate(130 96)">
        <polygon points="-112,0 -74,-34 74,-34 112,0 74,42 -74,42" fill="#252259" stroke="#6366f1" strokeWidth="2.5" />
        {/* Hàng lưới địch (trên) */}
        <g fill="#432864" stroke="#818cf8" strokeWidth="1.4" opacity="0.9">
          <polygon points="-70,-26 -35,-26 -42,-4 -78,-4" />
          <polygon points="-32,-26 4,-26 -2,-4 -39,-4" />
          <polygon points="7,-26 43,-26 39,-4 2,-4" />
          <polygon points="46,-26 76,-26 82,-4 43,-4" />
        </g>
        {/* Hàng lưới người chơi (dưới) */}
        <g fill="#233876" stroke="#60a5fa" strokeWidth="1.4" opacity="0.95">
          <polygon points="-82,2 -43,2 -51,28 -93,28" />
          <polygon points="-40,2 -2,2 -6,28 -47,28" />
          <polygon points="2,2 40,2 47,28 6,28" />
          <polygon points="43,2 82,2 93,28 51,28" />
        </g>
      </g>

      {/* Vầng sáng 2 tướng 2 sao */}
      <circle cx="82" cy="76" r="38" fill="url(#ab-glow-blue)" />
      <circle cx="176" cy="72" r="38" fill="url(#ab-glow-purple)" />

      {/* Tướng Hiệp Sĩ 2 sao (trái) */}
      <g transform="translate(82 76)" stroke="#1b1738" strokeWidth="3.2" strokeLinejoin="round">
        {/* Đế hào quang */}
        <ellipse cx="0" cy="24" rx="22" ry="8" fill="#3b82f6" opacity="0.85" />
        {/* Khiên & thân giáp */}
        <path d="M-16,18 L-14,-8 L14,-8 L16,18 Z" fill="#60a5fa" />
        <path d="M-20,-2 L-6,-6 L-6,16 L-14,22 L-22,14 Z" fill="#fbbf24" />
        {/* Mũ giáp */}
        <circle cx="2" cy="-16" r="13" fill="#e2e8f0" />
        <path d="M-9,-18 L13,-18 L10,-10 L-6,-10 Z" fill="#1e293b" />
        {/* Kiếm */}
        <path d="M16,-24 L23,-24 L21,6 L18,6 Z" fill="#f8fafc" />
        <rect x="13" y="4" width="13" height="4" rx="1.5" fill="#f59e0b" />
        {/* 2 ngôi sao vàng */}
        <g fill="#fde047" stroke="#92400e" strokeWidth="1.4" transform="translate(0 -37)">
          <polygon points="-8,-6 -6,-1 -1,-1 -5,2 -3,7 -8,4 -13,7 -11,2 -15,-1 -10,-1" />
          <polygon points="8,-6 10,-1 15,-1 11,2 13,7 8,4 3,7 5,2 1,-1 6,-1" />
        </g>
      </g>

      {/* Tướng Pháp Sư 2 sao (phải) */}
      <g transform="translate(176 72)" stroke="#1b1738" strokeWidth="3.2" strokeLinejoin="round">
        <ellipse cx="0" cy="26" rx="22" ry="8" fill="#a855f7" opacity="0.85" />
        {/* Áo choàng */}
        <path d="M-16,20 L-10,-8 L10,-8 L16,20 Z" fill="#9333ea" />
        {/* Mũ pháp sư nhọn */}
        <circle cx="0" cy="-12" r="11" fill="#fde68a" />
        <path d="M-18,-16 L18,-16 L2,-34 Z" fill="#7c3aed" />
        {/* Trượng phép phát sáng */}
        <line x1="17" y1="-20" x2="21" y2="20" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" />
        <circle cx="17" cy="-22" r="6" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="2" />
        {/* 2 ngôi sao vàng */}
        <g fill="#fde047" stroke="#92400e" strokeWidth="1.4" transform="translate(0 -42)">
          <polygon points="-8,-6 -6,-1 -1,-1 -5,2 -3,7 -8,4 -13,7 -11,2 -15,-1 -10,-1" />
          <polygon points="8,-6 10,-1 15,-1 11,2 13,7 8,4 3,7 5,2 1,-1 6,-1" />
        </g>
      </g>

      {/* Tia phép va chạm ở giữa */}
      <path d="M112 72 L128 65 L124 75 L146 68 L131 82 L134 74 Z" fill="#fef08a" stroke="#f59e0b" strokeWidth="1.5" />

      {/* Chồng xu vàng góc phải dưới */}
      <g transform="translate(222 132)" stroke="#78350f" strokeWidth="2">
        <ellipse cx="0" cy="8" rx="14" ry="5.5" fill="#f59e0b" />
        <ellipse cx="0" cy="2" rx="14" ry="5.5" fill="#fbbf24" />
        <ellipse cx="0" cy="-4" rx="14" ry="5.5" fill="#fde047" />
        <ellipse cx="-20" cy="10" rx="12" ry="4.8" fill="#f59e0b" />
        <ellipse cx="-20" cy="5" rx="12" ry="4.8" fill="#fde047" />
      </g>

      {/* Biểu tượng huy hiệu tròn góc trái trên */}
      <g transform="translate(26 24)">
        <circle r="13" fill="#fbbf24" stroke="#1e1b4b" strokeWidth="3" />
        <text x="0" y="5" textAnchor="middle" fontSize="14" fontWeight="900" fill="#1e1b4b">★</text>
      </g>
    </svg>
  )
}
