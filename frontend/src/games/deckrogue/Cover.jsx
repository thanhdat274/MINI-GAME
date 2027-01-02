import React from 'react'

export default function DeckRogueCover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      <defs>
        <linearGradient id="dr-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1b1438" />
          <stop offset="55%" stopColor="#2e194c" />
          <stop offset="100%" stopColor="#4c1d3d" />
        </linearGradient>
        <radialGradient id="dr-fire" cx="76%" cy="46%" r="44%">
          <stop offset="0%" stopColor="#fb923c" stopOpacity="0.65" />
          <stop offset="55%" stopColor="#ef4444" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="dr-card-glow" cx="35%" cy="62%" r="42%">
          <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#a78bfa" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="dr-flame" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="60%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#fde047" />
        </linearGradient>
      </defs>

      {/* Nền hang rồng huyền bí */}
      <rect width="260" height="156" fill="url(#dr-bg)" />
      <rect width="260" height="156" fill="url(#dr-fire)" />
      <rect width="260" height="156" fill="url(#dr-card-glow)" />

      {/* Đỉnh núi & cột đá mờ phía sau */}
      <path d="M0 156 L0 116 L36 96 L72 118 L112 88 L156 120 L204 82 L260 110 L260 156 Z" fill="#140e29" opacity="0.7" />

      {/* Bóng Rồng Hỏa Long cách điệu bên phải */}
      <g transform="translate(186 78)">
        {/* Cánh rồng lớn */}
        <path
          d="M-6,-14 C14,-52 46,-58 64,-44 C50,-32 48,-20 56,-8 C40,-14 28,-8 22,6 C10,-6 2,-6 -6,-14 Z"
          fill="#1f1135"
          stroke="#fb7185"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M-12,-20 C-2,-48 -24,-62 -44,-50 C-30,-40 -26,-28 -30,-16 C-20,-20 -14,-16 -12,-20 Z"
          fill="#170c29"
          stroke="#f43f5e"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Thân & cổ rồng */}
        <path
          d="M-24,54 C-22,26 -14,8 -22,-10 C-30,-24 -22,-38 -6,-36 C8,-34 14,-22 8,-10 C22,6 30,28 24,54 Z"
          fill="#1b0f30"
          stroke="#fb923c"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {/* Sừng & mõm rồng quay sang trái */}
        <path
          d="M-14,-34 L-24,-46 L-8,-38 M-4,-35 L6,-48 L4,-32"
          fill="#fbbf24"
          stroke="#7c2d12"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M-24,-22 L-46,-14 L-38,-6 L-20,-10 Z"
          fill="#271342"
          stroke="#fb923c"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Mắt rồng phát sáng */}
        <ellipse cx="-20" cy="-22" rx="4.2" ry="2.6" fill="#fde047" />
        <circle cx="-21" cy="-22" r="1.4" fill="#dc2626" />
        {/* Tia lửa phun ra từ miệng rồng */}
        <path
          d="M-46,-12 Q-66,-18 -76,-6 Q-62,-4 -54,2 Q-64,6 -52,10 Q-42,2 -40,-6 Z"
          fill="url(#dr-flame)"
          opacity="0.92"
        />
      </g>

      {/* 3 lá bài chiến đấu phát sáng xếp quạt bên trái */}
      {/* Lá 1: Khiên (Xanh dương) */}
      <g transform="translate(50 92) rotate(-18)">
        <rect x="-24" y="-34" width="48" height="68" rx="8" fill="#1e3a8a" stroke="#93c5fd" strokeWidth="2.6" />
        <rect x="-19" y="-29" width="38" height="58" rx="5" fill="#172554" opacity="0.65" />
        <circle cx="-17" cy="-27" r="7" fill="#38bdf8" stroke="#0f172a" strokeWidth="2" />
        <text x="-17" y="-23.5" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#0f172a">1</text>
        {/* Biểu tượng khiên */}
        <path d="M0,-14 L13,-8 L11,8 L0,17 L-11,8 L-13,-8 Z" fill="#60a5fa" stroke="#e0f2fe" strokeWidth="2" strokeLinejoin="round" />
        <path d="M0,-10 L0,13" stroke="#1e3a8a" strokeWidth="2" />
      </g>

      {/* Lá 2: Kiếm (Đỏ cam - ở giữa nổi bật) */}
      <g transform="translate(84 84) rotate(-2)">
        <rect x="-25" y="-36" width="50" height="72" rx="8" fill="#7f1d1d" stroke="#fde047" strokeWidth="2.8" />
        <rect x="-20" y="-31" width="40" height="62" rx="5" fill="#450a0a" opacity="0.7" />
        <circle cx="-18" cy="-29" r="7.5" fill="#fbbf24" stroke="#1b1438" strokeWidth="2" />
        <text x="-18" y="-25.5" textAnchor="middle" fontSize="10" fontWeight="900" fill="#1b1438">2</text>
        {/* Biểu tượng kiếm phát sáng */}
        <g transform="rotate(32)">
          <path d="M0,-20 L5,-12 L3,8 L-3,8 L-5,-12 Z" fill="#f8fafc" stroke="#fbbf24" strokeWidth="1.6" />
          <rect x="-10" y="7" width="20" height="4.5" rx="2" fill="#f59e0b" />
          <rect x="-2.5" y="11" width="5" height="9" rx="1.5" fill="#b45309" />
        </g>
      </g>

      {/* Lá 3: Cầu Lửa (Tím lửa) */}
      <g transform="translate(118 95) rotate(14)">
        <rect x="-24" y="-34" width="48" height="68" rx="8" fill="#581c87" stroke="#f0abfc" strokeWidth="2.6" />
        <rect x="-19" y="-29" width="38" height="58" rx="5" fill="#3b0764" opacity="0.7" />
        <circle cx="-17" cy="-27" r="7" fill="#c084fc" stroke="#1b1438" strokeWidth="2" />
        <text x="-17" y="-23.5" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#1b1438">1</text>
        {/* Biểu tượng ngọn lửa */}
        <path
          d="M0,-16 C8,-7 12,1 9,10 C6,17 -6,17 -9,10 C-12,2 -5,-4 -2,-8 C-2,-3 2,-4 0,-16 Z"
          fill="url(#dr-flame)"
          stroke="#fef08a"
          strokeWidth="1.6"
        />
        <path d="M0,-2 C4,3 4,9 0,12 C-4,9 -4,4 0,-2 Z" fill="#fef08a" />
      </g>

      {/* Các đốm tàn lửa bay lơ lửng */}
      <g fill="#fde047" opacity="0.9">
        <circle cx="148" cy="36" r="2.2" />
        <circle cx="132" cy="54" r="1.8" />
        <circle cx="28" cy="34" r="2" />
        <circle cx="236" cy="126" r="2.2" />
        <circle cx="164" cy="134" r="1.6" />
      </g>
    </svg>
  )
}
