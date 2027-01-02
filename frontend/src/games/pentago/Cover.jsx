import React from 'react'

export default function Cover() {
  return (
    <svg viewBox="0 0 260 156" width="260" height="156" aria-hidden="true">
      <defs>
        <linearGradient id="pg-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e1b4b" />
          <stop offset="100%" stopColor="#312e81" />
        </linearGradient>
        <radialGradient id="pg-w" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </radialGradient>
        <radialGradient id="pg-b" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="100%" stopColor="#0f172a" />
        </radialGradient>
      </defs>
      <rect width="260" height="156" rx="14" fill="url(#pg-bg)" />

      {/* 4 góc 3x3 */}
      {[
        [68, 16], [134, 16],
        [68, 82], [134, 82],
      ].map(([x, y], qi) => (
        <g key={qi} transform={`translate(${x},${y})`}>
          <rect width="58" height="58" rx="9" fill="#4338ca" stroke="#818cf8" strokeWidth="1.8" />
          {[0, 1, 2].map(r =>
            [0, 1, 2].map(c => (
              <circle
                key={`${r}-${c}`}
                cx={11 + c * 18}
                cy={11 + r * 18}
                r="6.2"
                fill="#1e1b4b"
                opacity="0.65"
              />
            ))
          )}
        </g>
      ))}

      {/* Viên bi trắng xếp hàng chéo thắng */}
      {[
        [79, 27], [97, 45], [115, 63], [145, 93], [163, 111],
      ].map(([cx, cy], i) => (
        <circle key={`w-${i}`} cx={cx} cy={cy} r="6.8" fill="url(#pg-w)" stroke="#fbbf24" strokeWidth="1.4" />
      ))}

      {/* Viên bi đen */}
      {[
        [145, 27], [181, 45], [163, 63], [79, 93], [97, 129],
      ].map(([cx, cy], i) => (
        <circle key={`b-${i}`} cx={cx} cy={cy} r="6.8" fill="url(#pg-b)" stroke="#94a3b8" strokeWidth="1" />
      ))}

      {/* Mũi tên xoay quanh góc trên-phải */}
      <path d="M204 28 A16 16 0 0 1 206 54" fill="none" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />
      <polygon points="206,58 200,49 211,50" fill="#fbbf24" />
      <path d="M56 128 A16 16 0 0 1 54 102" fill="none" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
      <polygon points="54,98 60,107 49,106" fill="#38bdf8" />
    </svg>
  )
}
