import React from 'react'

export default function Cover() {
  return (
    <svg viewBox="0 0 260 156" width="260" height="156" aria-hidden="true">
      <defs>
        <linearGradient id="ab-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0f172a" />
          <stop offset="100%" stopColor="#1e293b" />
        </linearGradient>
        <radialGradient id="ab-w" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </radialGradient>
        <radialGradient id="ab-b" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#64748b" />
          <stop offset="100%" stopColor="#020617" />
        </radialGradient>
      </defs>
      <rect width="260" height="156" rx="14" fill="url(#ab-bg)" />

      {/* Bàn lục giác */}
      <polygon
        points="130,12 194,45 194,111 130,144 66,111 66,45"
        fill="#334155"
        stroke="#94a3b8"
        strokeWidth="2.5"
      />

      {/* Bi đen phía trên */}
      {[
        [106, 42], [122, 42], [138, 42], [154, 42],
        [114, 56], [130, 56], [146, 56],
      ].map(([cx, cy], i) => (
        <circle key={`b-${i}`} cx={cx} cy={cy} r="6.8" fill="url(#ab-b)" stroke="#94a3b8" strokeWidth="1" />
      ))}

      {/* Bi trắng phía dưới đẩy lên */}
      {[
        [114, 96], [130, 96], [146, 96],
        [106, 110], [122, 110], [138, 110], [154, 110],
      ].map(([cx, cy], i) => (
        <circle key={`w-${i}`} cx={cx} cy={cy} r="6.8" fill="url(#ab-w)" stroke="#38bdf8" strokeWidth="1.2" />
      ))}

      {/* Hàng đẩy ở giữa */}
      <circle cx="114" cy="76" r="7.2" fill="url(#ab-w)" stroke="#fbbf24" strokeWidth="1.8" />
      <circle cx="130" cy="76" r="7.2" fill="url(#ab-w)" stroke="#fbbf24" strokeWidth="1.8" />
      <circle cx="146" cy="76" r="7.2" fill="url(#ab-b)" stroke="#f87171" strokeWidth="1.8" />

      {/* Mũi tên đẩy */}
      <path d="M162 76 L184 76" stroke="#fbbf24" strokeWidth="3.5" strokeLinecap="round" />
      <polygon points="189,76 179,70 179,82" fill="#fbbf24" />
    </svg>
  )
}
