import React from 'react'

export default function Cover() {
  const letters = [
    ['P', 'H', 'O', 'B', 'O', 'T'],
    ['C', 'A', 'M', 'E', 'O', 'R'],
    ['X', 'O', 'A', 'I', 'L', 'A'],
    ['S', 'E', 'N', 'H', 'O', 'A'],
  ]
  return (
    <svg viewBox="0 0 260 156" width="260" height="156" role="img" aria-label="Tìm từ ẩn">
      <rect width="260" height="156" fill="#eef2ff" />
      <rect x="24" y="14" width="212" height="128" rx="14" fill="#ffffff" stroke="#201d35" strokeWidth="2.5" />
      {/* Vệt khoanh từ PHOBO */}
      <rect x="34" y="21" width="164" height="24" rx="12" fill="#ffda50" opacity="0.85" />
      {/* Vệt khoanh chéo XOAI */}
      <rect x="34" y="81" width="130" height="24" rx="12" fill="#a7f3d0" opacity="0.9" />
      {/* Lưới chữ */}
      {letters.map((row, r) =>
        row.map((ch, c) => (
          <text
            key={`${r}-${c}`}
            x={48 + c * 32}
            y={38 + r * 30}
            textAnchor="middle"
            fontSize="16"
            fontWeight="800"
            fill="#201d35"
            fontFamily="system-ui, sans-serif"
          >
            {ch}
          </text>
        ))
      )}
      {/* Kính lúp nhỏ góc phải */}
      <circle cx="218" cy="116" r="14" fill="#c9baff" stroke="#201d35" strokeWidth="2.5" />
      <line x1="228" y1="126" x2="240" y2="138" stroke="#201d35" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}
