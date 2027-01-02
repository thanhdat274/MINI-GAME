import React from 'react'

export default function QuizCover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      <defs>
        <linearGradient id="qz-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e1745" />
          <stop offset="100%" stopColor="#35256b" />
        </linearGradient>
        <linearGradient id="qz-beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffe56e" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#ffe56e" stopOpacity="0.02" />
        </linearGradient>
        <linearGradient id="qz-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff29a" />
          <stop offset="48%" stopColor="#ffcf40" />
          <stop offset="100%" stopColor="#e59a12" />
        </linearGradient>
      </defs>

      {/* Nền sân khấu */}
      <rect width="260" height="156" fill="url(#qz-bg)" />

      {/* Tia đèn sân khấu */}
      <polygon points="32,0 82,0 162,156 96,156" fill="url(#qz-beam)" />
      <polygon points="178,0 228,0 164,156 98,156" fill="url(#qz-beam)" />

      {/* Sàn đấu bán nguyệt */}
      <ellipse cx="130" cy="146" rx="112" ry="26" fill="#4f369e" stroke="#201d35" strokeWidth="4" />
      <ellipse cx="130" cy="144" rx="74" ry="15" fill="#7444eb" stroke="#201d35" strokeWidth="3" />

      {/* Chấm thí sinh trên sàn */}
      <g fill="#ffda50" stroke="#201d35" strokeWidth="2">
        <circle cx="52" cy="138" r="5" />
        <circle cx="72" cy="145" r="5" />
        <circle cx="188" cy="145" r="5" />
        <circle cx="208" cy="138" r="5" />
      </g>

      {/* Khung treo chuông */}
      <path d="M98 16 H162" stroke="#ffda50" strokeWidth="5" strokeLinecap="round" />
      <path d="M130 16 V30" stroke="#ffda50" strokeWidth="5" strokeLinecap="round" />

      {/* Chuông vàng trung tâm */}
      <g transform="rotate(-7 130 34)">
        {/* Sóng âm */}
        <path d="M84 68 Q74 78 82 92" fill="none" stroke="#ffe56e" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M176 68 Q186 78 178 92" fill="none" stroke="#ffe56e" strokeWidth="3.5" strokeLinecap="round" />

        {/* Quả lắc */}
        <circle cx="130" cy="112" r="10" fill="#e59a12" stroke="#201d35" strokeWidth="4" />

        {/* Thân chuông */}
        <path
          d="M130 30 C106 30 96 49 94 74 L84 100 C82 105 86 110 92 110 H168 C174 110 178 105 176 100 L166 74 C164 49 154 30 130 30 Z"
          fill="url(#qz-gold)"
          stroke="#201d35"
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
        {/* Ánh sáng trên thân chuông */}
        <path d="M113 48 Q106 66 103 86" fill="none" stroke="#fffbe0" strokeWidth="5" strokeLinecap="round" />
        <circle cx="130" cy="27" r="7" fill="#ffda50" stroke="#201d35" strokeWidth="4" />
      </g>

      {/* Huy hiệu đáp án A B C D */}
      <g stroke="#201d35" strokeWidth="3.5" fontFamily="system-ui, sans-serif" fontWeight="900" fontSize="15" textAnchor="middle">
        <rect x="16" y="34" width="34" height="30" rx="9" fill="#ffffff" />
        <text x="33" y="55" fill="#201d35" stroke="none">A</text>

        <rect x="24" y="76" width="34" height="30" rx="9" fill="#d8f7ea" />
        <text x="41" y="97" fill="#15803d" stroke="none">B</text>

        <rect x="210" y="34" width="34" height="30" rx="9" fill="#ffda50" />
        <text x="227" y="55" fill="#201d35" stroke="none">C</text>

        <rect x="202" y="76" width="34" height="30" rx="9" fill="#c9baff" />
        <text x="219" y="97" fill="#201d35" stroke="none">D</text>
      </g>

      {/* Sao lấp lánh */}
      <g fill="#fff497">
        <path d="M74 28 l3 7 7 3 -7 3 -3 7 -3-7 -7-3 7-3z" />
        <path d="M188 22 l2.5 5.5 5.5 2.5 -5.5 2.5 -2.5 5.5 -2.5-5.5 -5.5-2.5 5.5-2.5z" />
        <circle cx="195" cy="116" r="3" />
        <circle cx="65" cy="116" r="3" />
      </g>
    </svg>
  )
}
