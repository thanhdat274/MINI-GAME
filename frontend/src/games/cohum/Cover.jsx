import React from 'react'

export default function Cover() {
  return (
    <svg viewBox="0 0 260 156" width="260" height="156" role="img" aria-label="Cờ hùm">
      <rect width="260" height="156" fill="#fef3c7" />
      {/* Bàn cờ 5x5 có đường chéo */}
      <g transform="translate(64,14)" stroke="#78350f" strokeWidth="2.2">
        <rect x="0" y="0" width="132" height="128" fill="#fde68a" rx="6" />
        {[0, 1, 2, 3, 4].map(i => (
          <React.Fragment key={i}>
            <line x1={i * 33} y1="0" x2={i * 33} y2="128" />
            <line x1="0" y1={i * 32} x2="132" y2={i * 32} />
          </React.Fragment>
        ))}
        <line x1="0" y1="0" x2="132" y2="128" />
        <line x1="132" y1="0" x2="0" y2="128" />
        <line x1="66" y1="0" x2="132" y2="64" />
        <line x1="132" y1="64" x2="66" y2="128" />
        <line x1="66" y1="128" x2="0" y2="64" />
        <line x1="0" y1="64" x2="66" y2="0" />
        {/* Quân Hổ (cam đậm) */}
        {[
          [0, 0],
          [132, 0],
          [66, 64],
          [132, 128],
        ].map(([x, y], idx) => (
          <g key={`t-${idx}`} transform={`translate(${x},${y})`}>
            <circle r="11" fill="#ea580c" stroke="#431407" strokeWidth="2" />
            <text y="4" textAnchor="middle" fontSize="11" fontWeight="800" fill="#fff">
              H
            </text>
          </g>
        ))}
        {/* Quân Dê (trắng ngà) */}
        {[
          [33, 64],
          [66, 32],
          [99, 64],
          [66, 96],
          [33, 96],
        ].map(([x, y], idx) => (
          <g key={`g-${idx}`} transform={`translate(${x},${y})`}>
            <circle r="9.5" fill="#ffffff" stroke="#1e293b" strokeWidth="2" />
            <text y="3.5" textAnchor="middle" fontSize="10" fontWeight="800" fill="#1e293b">
              D
            </text>
          </g>
        ))}
      </g>
    </svg>
  )
}
