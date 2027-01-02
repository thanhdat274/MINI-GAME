import React from 'react'

const ink = '#201d35'

export default function JungleChessCover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      <rect width="260" height="156" fill="#9ae0a4" />
      <path d="M0 118 70 156H0zM196 0h64v54z" fill="#78c985" />

      {/* Khung bàn Cờ Thú */}
      <rect x="44" y="13" width="172" height="134" rx="15" fill={ink} />
      <rect x="44" y="9" width="172" height="134" rx="15" fill="#d99a4e" stroke={ink} strokeWidth="3" />
      <rect x="53" y="17" width="154" height="118" rx="9" fill="#e9f5c8" stroke="#6c451d" strokeWidth="2.2" />

      {/* Hai hồ sông */}
      <rect x="74" y="54" width="44" height="44" rx="6" fill="#5db7f7" stroke="#2673b0" strokeWidth="2" />
      <rect x="142" y="54" width="44" height="44" rx="6" fill="#5db7f7" stroke="#2673b0" strokeWidth="2" />
      <path d="M82 70q8-5 16 0t14 0M150 82q8-5 16 0t14 0" fill="none" stroke="#c7ecff" strokeWidth="2.2" strokeLinecap="round" />

      {/* Hai hang */}
      <rect x="118" y="19" width="24" height="18" rx="5" fill="#ffd970" stroke="#9e6415" strokeWidth="1.8" />
      <rect x="118" y="115" width="24" height="18" rx="5" fill="#ffd970" stroke="#9e6415" strokeWidth="1.8" />

      {/* Quân Xanh (Voi) */}
      <g>
        <circle cx="84" cy="36" r="14" fill="#1b4ea8" stroke={ink} strokeWidth="2" />
        <circle cx="84" cy="33.5" r="14" fill="#2f7df6" stroke={ink} strokeWidth="2" />
        <text x="84" y="38.5" textAnchor="middle" fontSize="14">🐘</text>
      </g>

      {/* Quân Đỏ (Sư tử & Chuột) */}
      <g>
        <circle cx="176" cy="116" r="14" fill="#a62328" stroke={ink} strokeWidth="2" />
        <circle cx="176" cy="113.5" r="14" fill="#e5484d" stroke={ink} strokeWidth="2" />
        <text x="176" y="118.5" textAnchor="middle" fontSize="14">🦁</text>
      </g>
      <g>
        <circle cx="96" cy="78" r="12" fill="#a62328" stroke={ink} strokeWidth="2" />
        <circle cx="96" cy="76" r="12" fill="#e5484d" stroke={ink} strokeWidth="2" />
        <text x="96" y="80.5" textAnchor="middle" fontSize="12">🐭</text>
      </g>
    </svg>
  )
}
