import React from 'react'

const ink = '#201d35'

export default function QuoridorCover() {
  const xs = [68, 96, 124, 152, 180]
  const ys = [26, 52, 78, 104, 130]
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      <rect width="260" height="156" fill="#ffd9a8" />
      <path d="M0 116 68 156H0zM192 0h68v52z" fill="#f5be7c" />

      {/* Khung bàn gỗ Quoridor */}
      <rect x="48" y="13" width="164" height="134" rx="15" fill={ink} />
      <rect x="48" y="9" width="164" height="134" rx="15" fill="#7c4e2a" stroke={ink} strokeWidth="3" />

      {/* Ô vuông */}
      {ys.slice(0, 4).map((y, r) =>
        xs.slice(0, 4).map((x, c) => (
          <rect
            key={`${r}-${c}`}
            x={x - 10}
            y={y - 6}
            width="22"
            height="20"
            rx="4"
            fill="#f2d6b3"
            stroke="#5c371a"
            strokeWidth="1.5"
          />
        ))
      )}

      {/* Thanh tường gỗ */}
      <rect x="85" y="66" width="52" height="7" rx="3.5" fill="#f59e0b" stroke={ink} strokeWidth="1.8" />
      <rect x="137" y="42" width="7" height="48" rx="3.5" fill="#f59e0b" stroke={ink} strokeWidth="1.8" />

      {/* Quân Xanh & Đỏ */}
      <circle cx="125" cy="30" r="9.5" fill="#2f7df6" stroke={ink} strokeWidth="2" />
      <circle cx="125" cy="108" r="9.5" fill="#e5484d" stroke={ink} strokeWidth="2" />
    </svg>
  )
}
