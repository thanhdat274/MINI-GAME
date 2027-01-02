import React from 'react'

// Ảnh bìa "Nối dòng màu": lưới tối với các đường ống neon đỏ, xanh dương, vàng, xanh lá nối các chấm tròn.
export default function FlowFreeCover() {
  const cell = 24
  const gx = 70
  const gy = 18
  const cx = c => gx + c * cell + cell / 2
  const cy = r => gy + r * cell + cell / 2
  const pathOf = pts =>
    pts.map(([r, c], i) => `${i === 0 ? 'M' : 'L'}${cx(c)} ${cy(r)}`).join(' ')

  const pipes = [
    {
      id: 'red',
      hex: '#ff3b5c',
      light: '#ff9eb0',
      pts: [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3]],
    },
    {
      id: 'blue',
      hex: '#3b82f6',
      light: '#93c5fd',
      pts: [[0, 4], [1, 4], [2, 4], [3, 4], [4, 4], [4, 3], [3, 3], [2, 3]],
    },
    {
      id: 'yellow',
      hex: '#facc15',
      light: '#fef08a',
      pts: [[1, 1], [1, 2], [2, 2], [3, 2], [4, 2], [4, 1]],
    },
    {
      id: 'green',
      hex: '#22c55e',
      light: '#86efac',
      pts: [[1, 0], [2, 0], [2, 1], [3, 1], [3, 0], [4, 0]],
    },
  ]

  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      <defs>
        <linearGradient id="ff-bg-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#121428" />
          <stop offset="100%" stopColor="#1c1f3d" />
        </linearGradient>
        <filter id="ff-neon-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.6" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Nền tối vũ trụ + ánh sáng neon dịu hai bên */}
      <rect width="260" height="156" fill="url(#ff-bg-grad)" />
      <circle cx="30" cy="34" r="34" fill="#ff3b5c" opacity="0.14" />
      <circle cx="234" cy="126" r="38" fill="#3b82f6" opacity="0.16" />
      <circle cx="228" cy="28" r="20" fill="#22c55e" opacity="0.13" />
      <circle cx="34" cy="128" r="22" fill="#facc15" opacity="0.12" />

      {/* Khung bảng lưới 5×5 tối */}
      <rect
        x={gx - 6}
        y={gy - 6}
        width={cell * 5 + 12}
        height={cell * 5 + 12}
        rx="14"
        fill="#0d0f1f"
        stroke="#363b66"
        strokeWidth="2.4"
      />

      {/* Ô lưới và đường kẻ */}
      {Array.from({ length: 5 }, (_, r) =>
        Array.from({ length: 5 }, (_, c) => (
          <rect
            key={`${r}-${c}`}
            x={gx + c * cell + 1}
            y={gy + r * cell + 1}
            width={cell - 2}
            height={cell - 2}
            rx="3.5"
            fill="#151830"
            stroke="#262b4d"
            strokeWidth="1"
          />
        ))
      )}

      {/* Các đường ống neon phát sáng */}
      <g filter="url(#ff-neon-glow)">
        {pipes.map(p => (
          <g key={p.id}>
            <path
              d={pathOf(p.pts)}
              fill="none"
              stroke={p.hex}
              strokeWidth="9.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={pathOf(p.pts)}
              fill="none"
              stroke={p.light}
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.72"
            />
          </g>
        ))}

        {/* Chấm tròn đầu mút */}
        {pipes.map(p => {
          const ends = [p.pts[0], p.pts[p.pts.length - 1]]
          return ends.map(([r, c], idx) => (
            <g key={`${p.id}-dot-${idx}`}>
              <circle
                cx={cx(c)}
                cy={cy(r)}
                r="7.4"
                fill={p.hex}
                stroke="#0d0f1f"
                strokeWidth="1.5"
              />
              <circle
                cx={cx(c) - 2}
                cy={cy(r) - 2}
                r="2.2"
                fill="#ffffff"
                opacity="0.78"
              />
            </g>
          ))
        })}
      </g>
    </svg>
  )
}
