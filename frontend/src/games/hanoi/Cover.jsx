import React from 'react'

export default function Cover() {
  const pegs = [60, 130, 200]
  return (
    <svg viewBox="0 0 260 156" width="260" height="156" aria-hidden="true">
      <defs>
        <linearGradient id="hnBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e1b4b"/>
          <stop offset="100%" stopColor="#3b0764"/>
        </linearGradient>
      </defs>
      <rect width="260" height="156" rx="14" fill="url(#hnBg)"/>
      {/* Đế gỗ */}
      <rect x="24" y="126" width="212" height="12" rx="6" fill="#d97706"/>
      {/* 3 cọc */}
      {pegs.map((x, i) => (
        <rect key={i} x={x - 4} y="42" width="8" height="84" rx="4" fill="#fbbf24" opacity="0.9"/>
      ))}
      {/* Đĩa cọc 1 */}
      <rect x="34" y="110" width="52" height="14" rx="7" fill="#ef4444"/>
      <rect x="40" y="94" width="40" height="14" rx="7" fill="#f97316"/>
      {/* Đĩa cọc 2 */}
      <rect x="114" y="110" width="32" height="14" rx="7" fill="#22c55e"/>
      {/* Đĩa cọc 3 (đang bay) */}
      <rect x="188" y="28" width="24" height="14" rx="7" fill="#38bdf8"/>
    </svg>
  )
}
