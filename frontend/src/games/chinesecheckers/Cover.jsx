import React from 'react'

export default function Cover() {
  const cx = 130
  const cy = 78
  const rOut = 64
  const rIn = 34
  const pts = []
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6 - Math.PI / 2
    const r = i % 2 === 0 ? rOut : rIn
    pts.push(`${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`)
  }
  const topMarbles = [
    [130, 26],
    [123, 36],
    [137, 36],
    [116, 46],
    [130, 46],
    [144, 46],
  ]
  const botMarbles = [
    [130, 130],
    [123, 120],
    [137, 120],
    [116, 110],
    [130, 110],
    [144, 110],
  ]
  return (
    <svg viewBox="0 0 260 156" width="260" height="156" aria-hidden="true">
      <rect width="260" height="156" rx="14" fill="#fef3c7" />
      <polygon points={pts.join(' ')} fill="#fffbeb" stroke="#92400e" strokeWidth="3" strokeLinejoin="round" />
      {topMarbles.map(([x, y], i) => (
        <circle key={`t-${i}`} cx={x} cy={y} r="5" fill="#2563eb" stroke="#1e3a8a" strokeWidth="1" />
      ))}
      {botMarbles.map(([x, y], i) => (
        <circle key={`b-${i}`} cx={x} cy={y} r="5" fill="#ef4444" stroke="#991b1b" strokeWidth="1" />
      ))}
      <circle cx="130" cy="78" r="5" fill="#10b981" stroke="#065f46" strokeWidth="1" />
      <path d="M130 104 Q146 91 130 84" fill="none" stroke="#ef4444" strokeWidth="2" strokeDasharray="3 2" />
    </svg>
  )
}
