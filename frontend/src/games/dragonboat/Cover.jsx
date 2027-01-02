import React from 'react'

export default function Cover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      <defs>
        <linearGradient id="db-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffcf5c" />
          <stop offset="55%" stopColor="#ff9b54" />
          <stop offset="100%" stopColor="#f26a4f" />
        </linearGradient>
        <linearGradient id="db-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0f8fb8" />
          <stop offset="100%" stopColor="#0b4f7d" />
        </linearGradient>
      </defs>

      {/* Bầu trời lễ hội & mặt trời */}
      <rect width="260" height="82" fill="url(#db-sky)" />
      <circle cx="194" cy="48" r="24" fill="#fff3b0" opacity="0.92" />

      {/* Dây cờ lễ hội */}
      <path d="M0 14 Q65 34 130 16 T260 14" fill="none" stroke="#5c2018" strokeWidth="2" />
      {[18, 44, 70, 96, 122, 148, 174, 200, 226, 246].map((x, i) => (
        <polygon
          key={x}
          points={`${x - 6},${16 + (i % 2 ? 6 : 2)} ${x + 6},${16 + (i % 2 ? 5 : 2)} ${x},${30 + (i % 2 ? 5 : 2)}`}
          fill={['#e63946', '#ffda50', '#2ec4b6', '#8338ec'][i % 4]}
          stroke="#201d35"
          strokeWidth="1.5"
        />
      ))}

      {/* Dòng sông xanh */}
      <rect y="76" width="260" height="80" fill="url(#db-water)" />
      <path
        d="M0 88 Q20 82 40 88 T80 88 T120 88 T160 88 T200 88 T240 88 T280 88"
        fill="none"
        stroke="#62d8f0"
        strokeWidth="3"
        opacity="0.7"
      />
      <path
        d="M-10 134 Q15 126 40 134 T90 134 T140 134 T190 134 T240 134 T290 134"
        fill="none"
        stroke="#8be9fd"
        strokeWidth="4"
        opacity="0.65"
      />

      {/* Hoa sen trôi trên sông */}
      <g transform="translate(220 124)">
        <ellipse rx="14" ry="5" fill="#1b9e6e" stroke="#134e4a" strokeWidth="1.5" />
        <path d="M-7 0 Q0 -11 7 0 Z" fill="#ff7aa2" stroke="#201d35" strokeWidth="1.5" />
        <path d="M-3 0 Q0 -14 3 0 Z" fill="#ffb3c6" />
      </g>

      {/* Thuyền rồng Việt Nam */}
      <g stroke="#201d35" strokeWidth="2.5" strokeLinejoin="round">
        {/* Đuôi rồng */}
        <path d="M40 94 Q20 76 14 58 Q28 66 44 82 Z" fill="#d92638" />
        <path d="M20 62 Q10 56 16 48 Q26 52 24 62" fill="#ffd447" />

        {/* Cờ đuôi */}
        <line x1="50" y1="88" x2="46" y2="54" stroke="#ffd447" strokeWidth="3" />
        <path d="M46 54 L26 60 L47 68 Z" fill="#ff3b5c" />

        {/* Tay chèo */}
        {[72, 96, 120, 144].map((x, i) => (
          <g key={x}>
            <circle cx={x} cy="80" r="5.5" fill="#ffe0bd" />
            <path d={`M${x - 6} 76 Q${x} 69 ${x + 6} 76 Z`} fill="#ffd447" />
            <rect x={x - 5} y="85" width="10" height="12" rx="3" fill={i % 2 ? '#e63946' : '#ff9f1c'} />
            <line x1={x} y1="90" x2={x - 10} y2="120" stroke="#ffd447" strokeWidth="3.5" strokeLinecap="round" />
            <ellipse cx={x - 12} cy="122" rx="5" ry="2.5" transform={`rotate(-25 ${x - 12} 122)`} fill="#ff6b35" />
          </g>
        ))}

        {/* Thân thuyền rồng */}
        <path d="M38 92 L182 92 Q194 92 198 106 Q178 114 114 114 Q56 114 38 102 Z" fill="#d92638" />
        <path d="M44 98 L184 98" stroke="#ffd447" strokeWidth="3.5" strokeLinecap="round" />
        {/* Vảy rồng */}
        {[66, 86, 106, 126, 146, 166].map(x => (
          <path key={x} d={`M${x} 102 Q${x + 6} 109 ${x + 12} 102`} fill="none" stroke="#ffd447" strokeWidth="2" />
        ))}

        {/* Đầu rồng */}
        <path
          d="M174 96 Q182 70 202 68 Q218 68 224 80 Q212 84 208 88 L222 92 Q212 104 192 104 Z"
          fill="#e63946"
        />
        <path d="M190 70 Q186 54 198 52 Q195 62 198 68" fill="#ffd447" />
        <path d="M198 68 Q202 52 212 56 Q206 64 206 70" fill="#ffd447" />
        <circle cx="204" cy="77" r="4" fill="#fff" />
        <circle cx="205.5" cy="77" r="2" fill="#201d35" />
        <path d="M214 84 Q226 84 232 76" fill="none" stroke="#ffd447" strokeWidth="2.2" strokeLinecap="round" />
      </g>

      {/* Bọt sóng dưới mái chèo */}
      <path d="M44 116 Q118 124 202 114" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.85" />

      {/* Trống hội ở góc dưới trái */}
      <g transform="translate(36 128)">
        <circle r="24" fill="none" stroke="#ffda50" strokeWidth="2" strokeDasharray="5 4" opacity="0.85" />
        <circle r="18" fill="#c92536" stroke="#201d35" strokeWidth="2.5" />
        <circle r="13" fill="#ffebc2" stroke="#201d35" strokeWidth="2" />
        <circle r="4" fill="#d92638" />
        <line x1="-14" y1="-16" x2="2" y2="-2" stroke="#5c2018" strokeWidth="3" strokeLinecap="round" />
        <circle cx="3" cy="-1" r="2.8" fill="#ffd447" stroke="#201d35" strokeWidth="1.2" />
      </g>
    </svg>
  )
}
