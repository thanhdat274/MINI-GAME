import React from 'react'

const INK = '#201d35'
// 5×5 trái tim đang giải dở trên bảng Nonogram
const HEART = [
  [2, 1, 2, 1, 2],
  [1, 1, 1, 1, 1],
  [1, 1, 1, 1, 1],
  [2, 1, 1, 1, 0],
  [0, 0, 1, 0, 0],
]
const ROW_CLUES = ['1 1', '5', '5', '3', '1']
const COL_CLUES = [['2'], ['4'], ['4'], ['4'], ['2']]

export default function NonogramCover() {
  const cell = 18
  const gx = 92
  const gy = 46

  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      {/* Nền kem dịu với chấm trang trí */}
      <rect width="260" height="156" fill="#f3ecff" />
      <circle cx="28" cy="28" r="22" fill="#ffda50" opacity="0.55" />
      <circle cx="236" cy="134" r="26" fill="#c9baff" opacity="0.6" />
      <circle cx="230" cy="26" r="10" fill="#ff9ac4" opacity="0.65" />

      {/* Bảng giấy chính */}
      <rect
        x="48"
        y="12"
        width="164"
        height="132"
        rx="14"
        fill="#ffffff"
        stroke={INK}
        strokeWidth="2.5"
      />
      {/* Bóng khối nhẹ */}
      <rect x="52" y="144" width="156" height="4" rx="2" fill={INK} opacity="0.16" />

      {/* Ô góc trên trái (biểu tượng bút) */}
      <rect x="56" y="20" width="32" height="22" rx="5" fill="#eee6ff" />
      <path d="M67 34l8-8 3 3-8 8-4 1z" fill="#7444eb" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />

      {/* Số gợi ý cột */}
      {COL_CLUES.map((nums, c) => (
        <g key={`c${c}`}>
          <rect
            x={gx + c * cell + 1}
            y="20"
            width={cell - 2}
            height="22"
            rx="4"
            fill={c < 3 ? '#e8f7ee' : '#f5f0ff'}
          />
          <text
            x={gx + c * cell + cell / 2}
            y="35"
            textAnchor="middle"
            fontSize="11"
            fontWeight="800"
            fontFamily="system-ui, sans-serif"
            fill={c < 3 ? '#6c7a89' : INK}
          >
            {nums[0]}
          </text>
        </g>
      ))}

      {/* Số gợi ý hàng */}
      {ROW_CLUES.map((text, r) => (
        <g key={`r${r}`}>
          <rect
            x="56"
            y={gy + r * cell + 1}
            width="32"
            height={cell - 2}
            rx="4"
            fill={r < 3 ? '#e8f7ee' : '#f5f0ff'}
          />
          <text
            x="84"
            y={gy + r * cell + 13}
            textAnchor="end"
            fontSize="10"
            fontWeight="800"
            fontFamily="system-ui, sans-serif"
            fill={r < 3 ? '#6c7a89' : INK}
          >
            {text}
          </text>
        </g>
      ))}

      {/* Lưới 5×5 */}
      {HEART.map((row, r) =>
        row.map((val, c) => {
          const x = gx + c * cell
          const y = gy + r * cell
          return (
            <g key={`${r}-${c}`}>
              <rect
                x={x}
                y={y}
                width={cell}
                height={cell}
                fill={val === 1 ? '#e11d48' : '#fffcf5'}
                stroke="#cfc7e6"
                strokeWidth="1"
              />
              {val === 1 && (
                <rect
                  x={x + 2}
                  y={y + 2}
                  width={cell - 4}
                  height={cell - 4}
                  rx="2.5"
                  fill="#fb3b6a"
                />
              )}
              {val === 2 && (
                <path
                  d={`M${x + 5} ${y + 5}l8 8m0-8l-8 8`}
                  stroke="#9c94b8"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              )}
            </g>
          )
        })
      )}

      {/* Viền ngoài lưới sắc nét */}
      <rect
        x={gx}
        y={gy}
        width={cell * 5}
        height={cell * 5}
        rx="2"
        fill="none"
        stroke={INK}
        strokeWidth="2.2"
      />

      {/* Ngôi sao nhỏ trang trí góc phải */}
      <path
        d="M225 60l3 7 7 1-5 5 1 7-6-3.5L219 80l1-7-5-5 7-1z"
        fill="#ffda50"
        stroke={INK}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  )
}
