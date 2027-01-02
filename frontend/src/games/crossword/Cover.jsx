import React from 'react'

const INK = '#201d35'

// 6×5 lưới minh họa ô chữ tiếng Việt với các từ VIET, NAM, PHO
const TILES = [
  // Hàng 0: V I E T . .
  { r: 0, c: 0, ch: 'V', num: 1, highlight: true },
  { r: 0, c: 1, ch: 'I', highlight: true },
  { r: 0, c: 2, ch: 'E', highlight: true },
  { r: 0, c: 3, ch: 'T', highlight: true },
  { r: 0, c: 4, block: true },
  { r: 0, c: 5, block: true },

  // Hàng 1: . . . . N .
  { r: 1, c: 0, block: true },
  { r: 1, c: 1, block: true },
  { r: 1, c: 2, block: true },
  { r: 1, c: 3, block: true },
  { r: 1, c: 4, ch: 'N', num: 2 },
  { r: 1, c: 5, block: true },

  // Hàng 2: . P H O A . (PHO ngang + A của NAM dọc)
  { r: 2, c: 0, block: true },
  { r: 2, c: 1, ch: 'P', num: 3, active: true },
  { r: 2, c: 2, ch: 'H' },
  { r: 2, c: 3, ch: 'O' },
  { r: 2, c: 4, ch: 'A' },
  { r: 2, c: 5, block: true },

  // Hàng 3: . . . . M .
  { r: 3, c: 0, block: true },
  { r: 3, c: 1, block: true },
  { r: 3, c: 2, block: true },
  { r: 3, c: 3, block: true },
  { r: 3, c: 4, ch: 'M' },
  { r: 3, c: 5, block: true },
]

export default function CrosswordCover() {
  const cell = 24
  const gx = 42
  const gy = 30

  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      {/* Nền kem dịu với hình tròn trang trí */}
      <rect width="260" height="156" fill="#f4eeff" />
      <circle cx="24" cy="26" r="22" fill="#ffda50" opacity="0.55" />
      <circle cx="238" cy="134" r="28" fill="#c9baff" opacity="0.6" />
      <circle cx="228" cy="24" r="11" fill="#8ee3c8" opacity="0.7" />

      {/* Tờ giấy ô chữ */}
      <rect
        x="30"
        y="16"
        width="168"
        height="124"
        rx="14"
        fill="#ffffff"
        stroke={INK}
        strokeWidth="2.5"
      />
      <rect x="35" y="140" width="158" height="4" rx="2" fill={INK} opacity="0.16" />

      {/* Các ô lưới */}
      {TILES.map((t, i) => {
        const x = gx + t.c * cell
        const y = gy + t.r * cell
        if (t.block) {
          return (
            <rect
              key={i}
              x={x}
              y={y}
              width={cell}
              height={cell}
              fill="#2c2647"
              stroke={INK}
              strokeWidth="1.2"
            />
          )
        }
        const fill = t.active
          ? '#ffda50'
          : t.highlight
            ? '#ebe2ff'
            : '#fffcf5'

        return (
          <g key={i}>
            <rect
              x={x}
              y={y}
              width={cell}
              height={cell}
              fill={fill}
              stroke={INK}
              strokeWidth="1.4"
            />
            {t.num != null && (
              <text
                x={x + 2.5}
                y={y + 7.5}
                fontSize="6.5"
                fontWeight="800"
                fontFamily="system-ui, sans-serif"
                fill="#6636cd"
              >
                {t.num}
              </text>
            )}
            <text
              x={x + cell / 2}
              y={y + cell / 2 + 5}
              textAnchor="middle"
              fontSize="13.5"
              fontWeight="900"
              fontFamily="system-ui, sans-serif"
              fill={INK}
            >
              {t.ch}
            </text>
          </g>
        )
      })}

      {/* Viền ngoài lưới */}
      <rect
        x={gx}
        y={gy}
        width={cell * 6}
        height={cell * 4}
        rx="2"
        fill="none"
        stroke={INK}
        strokeWidth="2.2"
      />

      {/* Bút chì nghiêng bên phải */}
      <g transform="translate(214 82) rotate(28)">
        {/* Thân bút */}
        <rect
          x="-8"
          y="-36"
          width="16"
          height="52"
          rx="2.5"
          fill="#ffda50"
          stroke={INK}
          strokeWidth="2"
        />
        {/* Sọc giữa thân bút */}
        <line x1="-2.5" y1="-35" x2="-2.5" y2="15" stroke="#e2a814" strokeWidth="1.6" />
        <line x1="2.5" y1="-35" x2="2.5" y2="15" stroke="#e2a814" strokeWidth="1.6" />
        {/* Vòng kim loại */}
        <rect x="-8" y="-44" width="16" height="8" fill="#d9d4e8" stroke={INK} strokeWidth="2" />
        {/* Cục tẩy hồng */}
        <rect x="-8" y="-53" width="16" height="10" rx="3.5" fill="#ff9ac4" stroke={INK} strokeWidth="2" />
        {/* Đầu gỗ nhọn */}
        <polygon points="-8,16 8,16 0,32" fill="#f7d5a8" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        {/* Ngòi chì */}
        <polygon points="-3.2,26 3.2,26 0,32" fill={INK} />
      </g>

      {/* Ngôi sao nhỏ trang trí */}
      <path
        d="M18 118l2.5 5.5 6 .8-4.4 4.2 1 6-5.1-2.8-5.1 2.8 1-6-4.4-4.2 6-.8z"
        fill="#ffda50"
        stroke={INK}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  )
}
