import React from 'react'

export default function Cover() {
  return (
    <svg viewBox="0 0 260 156" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect width="260" height="156" fill="#172554" />
      <g transform="translate(130 78)">
        {/* Viền bảng */}
        <circle r="64" fill="#0f172a" stroke="#e2e8f0" strokeWidth="2.5" />
        {/* Vòng Double */}
        <circle r="54" fill="#dc2626" />
        <circle r="48" fill="#fef3c7" />
        {/* Vòng Triple */}
        <circle r="33" fill="#16a34a" />
        <circle r="27" fill="#1e293b" />
        {/* Các nan chia múi */}
        {Array.from({ length: 10 }, (_, i) => (
          <line
            key={i}
            x1="0"
            y1="-54"
            x2="0"
            y2="54"
            stroke="#94a3b8"
            strokeWidth="1"
            transform={`rotate(${i * 18})`}
            opacity="0.7"
          />
        ))}
        {/* Bullseye */}
        <circle r="10" fill="#16a34a" stroke="#f8fafc" strokeWidth="1.2" />
        <circle r="4.5" fill="#dc2626" />
      </g>

      {/* Mũi phi tiêu cắm vào tâm */}
      <g transform="translate(132 76) rotate(-32)">
        <line x1="0" y1="0" x2="34" y2="0" stroke="#e2e8f0" strokeWidth="3" strokeLinecap="round" />
        <rect x="14" y="-3.5" width="12" height="7" rx="2" fill="#f59e0b" />
        <polygon points="34,0 50,-9 46,0 50,9" fill="#ef4444" />
      </g>
    </svg>
  )
}
