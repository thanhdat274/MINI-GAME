import React from 'react'

export default function Cover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      <defs>
        <radialGradient id="xd-felt" cx="50%" cy="45%" r="65%">
          <stop offset="0%" stopColor="#228b4e" />
          <stop offset="70%" stopColor="#146336" />
          <stop offset="100%" stopColor="#0d4224" />
        </radialGradient>
        <linearGradient id="xd-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffe77a" />
          <stop offset="100%" stopColor="#e6a817" />
        </linearGradient>
      </defs>

      {/* Khung bàn nỉ xanh */}
      <rect width="260" height="156" fill="#0d4224" />
      <rect x="8" y="8" width="244" height="140" rx="16" fill="url(#xd-felt)" stroke="#ffda50" strokeWidth="3.5" />
      <rect
        x="15"
        y="15"
        width="230"
        height="126"
        rx="11"
        fill="none"
        stroke="#ffda50"
        strokeWidth="1.5"
        strokeDasharray="6 4"
        opacity="0.65"
      />

      {/* Đường vòng cung chia bài */}
      <path d="M 46 122 Q 130 92 214 122" fill="none" stroke="#ffda50" strokeWidth="1.5" opacity="0.35" />

      {/* Chip poker bên trái */}
      <g stroke="#201d35" strokeWidth="2.8">
        <ellipse cx="44" cy="122" rx="18" ry="8" fill="#c92a2a" />
        <ellipse cx="44" cy="116" rx="18" ry="8" fill="#e5484d" />
        <ellipse cx="44" cy="116" rx="11" ry="4.5" fill="#fffdf6" strokeWidth="1.8" />
        <ellipse cx="62" cy="128" rx="15" ry="6.5" fill="#1d4ed8" />
        <ellipse cx="62" cy="123" rx="15" ry="6.5" fill="#3b82f6" />
        <ellipse cx="62" cy="123" rx="9" ry="3.8" fill="#fffdf6" strokeWidth="1.6" />
      </g>

      {/* Chip vàng bên phải */}
      <g stroke="#201d35" strokeWidth="2.8">
        <ellipse cx="218" cy="122" rx="17" ry="7.5" fill="#c89d28" />
        <ellipse cx="218" cy="116" rx="17" ry="7.5" fill="#ffda50" />
        <ellipse cx="218" cy="116" rx="10" ry="4.2" fill="#fffdf6" strokeWidth="1.6" />
      </g>

      {/* Lá bài 1: K♦ (xòe phải) */}
      <g transform="translate(148 36) rotate(16)" stroke="#201d35" strokeWidth="3" strokeLinejoin="round">
        <rect x="0" y="0" width="54" height="78" rx="8" fill="#fffdf6" />
        <text x="8" y="19" fontSize="15" fontWeight="900" fill="#d92d20" stroke="none" fontFamily="sans-serif">
          K
        </text>
        <polygon points="27,28 38,41 27,54 16,41" fill="#d92d20" stroke="none" />
        <text x="36" y="71" fontSize="14" fontWeight="900" fill="#d92d20" stroke="none" fontFamily="sans-serif">
          K
        </text>
      </g>

      {/* Lá bài 2: A♥ (giữa) */}
      <g transform="translate(106 24) rotate(2)" stroke="#201d35" strokeWidth="3" strokeLinejoin="round">
        <rect x="0" y="0" width="56" height="82" rx="8" fill="#fffdf6" />
        <text x="8" y="20" fontSize="16" fontWeight="900" fill="#d92d20" stroke="none" fontFamily="sans-serif">
          A
        </text>
        <path
          d="M28 53 C28 53 16 44 16 36 C16 31 20 28 24 28 C26.5 28 28 30 28 30 C28 30 29.5 28 32 28 C36 28 40 31 40 36 C40 44 28 53 28 53 Z"
          fill="#d92d20"
          stroke="none"
        />
        <text x="38" y="74" fontSize="15" fontWeight="900" fill="#d92d20" stroke="none" fontFamily="sans-serif">
          A
        </text>
      </g>

      {/* Lá bài 3: A♠ (xòe trái, nổi bật nhất) */}
      <g transform="translate(62 34) rotate(-14)" stroke="#201d35" strokeWidth="3" strokeLinejoin="round">
        <rect x="0" y="0" width="56" height="82" rx="8" fill="#ffffff" />
        <text x="8" y="20" fontSize="16" fontWeight="900" fill="#1a1a2e" stroke="none" fontFamily="sans-serif">
          A
        </text>
        <path
          d="M28 27 C28 27 16 38 16 44 C16 48.5 19.5 51 23 51 C25.2 51 26.8 49.8 27.6 48.5 L25 56 L31 56 L28.4 48.5 C29.2 49.8 30.8 51 33 51 C36.5 51 40 48.5 40 44 C40 38 28 27 28 27 Z"
          fill="#1a1a2e"
          stroke="none"
        />
        <text x="38" y="74" fontSize="15" fontWeight="900" fill="#1a1a2e" stroke="none" fontFamily="sans-serif">
          A
        </text>
      </g>

      {/* Huy hiệu vàng "21" */}
      <g transform="translate(174 88)">
        <circle cx="24" cy="24" r="22" fill="url(#xd-gold)" stroke="#201d35" strokeWidth="3" />
        <circle cx="24" cy="24" r="17" fill="none" stroke="#9a6700" strokeWidth="1.5" strokeDasharray="3 2" />
        <text
          x="24"
          y="31"
          textAnchor="middle"
          fontSize="20"
          fontWeight="900"
          fill="#201d35"
          fontFamily="sans-serif"
        >
          21
        </text>
      </g>

      {/* Sao lấp lánh */}
      <g fill="#ffda50">
        <path d="M40 34 L42 39 L47 41 L42 43 L40 48 L38 43 L33 41 L38 39 Z" />
        <path d="M222 30 L223.5 34 L227.5 35.5 L223.5 37 L222 41 L220.5 37 L216.5 35.5 L220.5 34 Z" />
      </g>
    </svg>
  )
}
