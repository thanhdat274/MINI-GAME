import React from 'react'

export default function Cover() {
  const discs = [
    [1, 5, '#ef4444'],
    [2, 5, '#facc15'],
    [3, 5, '#ef4444'],
    [4, 5, '#facc15'],
    [2, 4, '#ef4444'],
    [3, 4, '#facc15'],
    [4, 4, '#ef4444'],
    [3, 3, '#ef4444'],
    [4, 3, '#facc15'],
    [4, 2, '#ef4444'],
  ]
  const map = new Map(discs.map(([c, r, color]) => [`${c},${r}`, color]))
  return (
    <svg viewBox="0 0 260 156" width="260" height="156" aria-hidden="true">
      <rect width="260" height="156" rx="14" fill="#eff6ff" />
      <rect x="34" y="14" width="192" height="130" rx="12" fill="#1d4ed8" stroke="#1e3a8a" strokeWidth="3" />
      {Array.from({ length: 6 }, (_, r) =>
        Array.from({ length: 7 }, (_, c) => {
          const cx = 52 + c * 26
          const cy = 27 + r * 20
          const fill = map.get(`${c},${r}`) || '#dbeafe'
          return <circle key={`${c}-${r}`} cx={cx} cy={cy} r="8" fill={fill} stroke="#1e3a8a" strokeWidth="1.2" />
        })
      )}
      {/* Đường nối 4 xu thắng chéo */}
      <line x1="78" y1="107" x2="156" y2="47" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeDasharray="4 4" />
    </svg>
  )
}
