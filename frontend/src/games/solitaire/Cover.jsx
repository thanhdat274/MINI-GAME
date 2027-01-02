import React from 'react'

export default function Cover() {
  return (
    <svg viewBox="0 0 260 156" width="260" height="156" aria-hidden="true">
      <defs>
        <linearGradient id="sol-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#14532d" />
          <stop offset="100%" stopColor="#166534" />
        </linearGradient>
      </defs>
      <rect width="260" height="156" rx="14" fill="url(#sol-bg)" />
      {/* 4 ô foundation */}
      {[18, 58, 98, 138].map((x, i) => (
        <g key={i} transform={`translate(${x}, 14)`}>
          <rect width="32" height="44" rx="5" fill="#0f3d21" stroke="#4ade80" strokeOpacity="0.45" strokeWidth="1.5" />
          <text x="16" y="28" textAnchor="middle" fontSize="16" fill={i % 2 ? '#f87171' : '#e2e8f0'} opacity="0.7">
            {['♠', '♥', '♣', '♦'][i]}
          </text>
        </g>
      ))}
      {/* Chồng bài rút */}
      <g transform="translate(202, 14)">
        <rect width="36" height="48" rx="6" fill="#312e81" stroke="#e0e7ff" strokeWidth="2" />
        <rect x="4" y="4" width="28" height="40" rx="3" fill="none" stroke="#818cf8" strokeWidth="1.5" strokeDasharray="3 2" />
      </g>
      {/* Các lá bài xếp tầng */}
      <g transform="translate(26, 72)">
        <rect width="42" height="58" rx="6" fill="#ffffff" stroke="#1e293b" strokeWidth="1.5" />
        <text x="8" y="16" fontSize="12" fontWeight="700" fill="#1e293b">K♠</text>
      </g>
      <g transform="translate(76, 66)">
        <rect width="42" height="58" rx="6" fill="#ffffff" stroke="#1e293b" strokeWidth="1.5" />
        <text x="8" y="16" fontSize="12" fontWeight="700" fill="#dc2626">Q♥</text>
        <g transform="translate(0, 18)">
          <rect width="42" height="58" rx="6" fill="#ffffff" stroke="#1e293b" strokeWidth="1.5" />
          <text x="8" y="16" fontSize="12" fontWeight="700" fill="#1e293b">J♣</text>
          <text x="21" y="42" textAnchor="middle" fontSize="22" fill="#1e293b">♣</text>
        </g>
      </g>
      <g transform="translate(132, 72)">
        <rect width="42" height="58" rx="6" fill="#ffffff" stroke="#1e293b" strokeWidth="1.5" />
        <text x="8" y="16" fontSize="12" fontWeight="700" fill="#dc2626">A♦</text>
        <text x="21" y="42" textAnchor="middle" fontSize="22" fill="#dc2626">♦</text>
      </g>
      <g transform="translate(188, 76)">
        <rect width="42" height="58" rx="6" fill="#ffffff" stroke="#1e293b" strokeWidth="1.5" />
        <text x="8" y="16" fontSize="12" fontWeight="700" fill="#1e293b">10♠</text>
        <text x="21" y="42" textAnchor="middle" fontSize="20" fill="#1e293b">♠</text>
      </g>
    </svg>
  )
}
