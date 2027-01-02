import React from 'react'

const COLORS = [
  '#e11d48', '#2563eb', '#eab308', '#16a34a',
  '#9333ea', '#0891b2', '#ea580c', '#db2777',
  '#059669', '#4f46e5', '#f59e0b', '#0284c7',
]

function wedgePath(cx, cy, r, i, total) {
  const step = (Math.PI * 2) / total
  const a0 = -Math.PI / 2 + i * step
  const a1 = a0 + step
  const x0 = cx + r * Math.cos(a0)
  const y0 = cy + r * Math.sin(a0)
  const x1 = cx + r * Math.cos(a1)
  const y1 = cy + r * Math.sin(a1)
  return `M${cx} ${cy}L${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}Z`
}

export default function WheelCover() {
  const cx = 86, cy = 84, r = 58
  return <svg viewBox="0 0 260 156" aria-hidden="true">
    <defs>
      <linearGradient id="wh-cov-bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#1e1545"/>
        <stop offset="100%" stopColor="#3b1d6e"/>
      </linearGradient>
    </defs>
    <rect width="260" height="156" fill="url(#wh-cov-bg)"/>
    <path d="M86 84 0 8V68ZM86 84 190 0H260L124 84ZM86 84 260 112V156H145Z" fill="#ffffff12"/>

    {/* Chiếc nón kỳ diệu */}
    <circle cx={cx} cy={cy} r={r + 7} fill="#facc15" stroke="#1b1636" strokeWidth="4"/>
    <g stroke="#1b1636" strokeWidth="2.2" strokeLinejoin="round">
      {COLORS.map((fill, i) => (
        <path key={i} d={wedgePath(cx, cy, r, i, COLORS.length)} fill={fill}/>
      ))}
    </g>
    <circle cx={cx} cy={cy} r={r} fill="none" stroke="#1b1636" strokeWidth="3.5"/>
    {Array.from({ length: 12 }, (_, i) => {
      const a = -Math.PI / 2 + i * (Math.PI * 2 / 12)
      return <circle key={i} cx={cx + (r + 3.5) * Math.cos(a)} cy={cy + (r + 3.5) * Math.sin(a)} r="2.2" fill="#fff7cc"/>
    })}
    <circle cx={cx} cy={cy} r="15" fill="#fffcf3" stroke="#1b1636" strokeWidth="3.5"/>
    <circle cx={cx} cy={cy} r="6.5" fill="#7444eb"/>

    {/* Kim chỉ đỉnh nón */}
    <path d="M76 12H96L86 33Z" fill="#ffda50" stroke="#1b1636" strokeWidth="3.5" strokeLinejoin="round"/>

    {/* Bảng ô chữ */}
    <g stroke="#1b1636" strokeWidth="3" strokeLinejoin="round">
      <rect x="158" y="28" width="26" height="32" rx="6" fill="#fffcf3"/>
      <rect x="188" y="28" width="26" height="32" rx="6" fill="#fffcf3"/>
      <rect x="218" y="28" width="26" height="32" rx="6" fill="#ffda50"/>
      <rect x="158" y="68" width="26" height="32" rx="6" fill="#fffcf3"/>
      <rect x="188" y="68" width="26" height="32" rx="6" fill="#312462"/>
      <rect x="218" y="68" width="26" height="32" rx="6" fill="#fffcf3"/>
      <rect x="166" y="110" width="70" height="22" rx="11" fill="#7444eb"/>
    </g>
    <g fill="#1b1636" fontFamily="system-ui,sans-serif" fontWeight="900" fontSize="18" textAnchor="middle">
      <text x="171" y="50">N</text>
      <text x="201" y="50">Ó</text>
      <text x="231" y="50">N</text>
      <text x="171" y="90">K</text>
      <text x="201" y="90" fill="#a78bfa">?</text>
      <text x="231" y="90">Ỳ</text>
    </g>
    <text x="201" y="125" fill="#fffcf3" fontFamily="system-ui,sans-serif" fontWeight="800" fontSize="11" textAnchor="middle">1000★</text>
  </svg>
}
