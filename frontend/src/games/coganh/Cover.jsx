import React from 'react'

const ink = '#201d35'
const xs = [72, 101, 130, 159, 188]
const ys = [26, 52, 78, 104, 130]

const blueStones = [
  [0, 0], [0, 1], [0, 2], [0, 3], [0, 4],
  [1, 0], [1, 4],
  [2, 1],
]
const redStones = [
  [4, 0], [4, 1], [4, 2], [4, 3], [4, 4],
  [3, 0], [3, 4],
  [2, 2],
]

function Stone({ cx, cy, side, highlight }) {
  const fill = side === 'R' ? '#e5484d' : '#2f7df6'
  const shade = side === 'R' ? '#a62328' : '#1b4ea8'
  const shine = side === 'R' ? '#ff9ea1' : '#9ac4ff'
  return (
    <g>
      {highlight && <circle cx={cx} cy={cy} r="13.5" fill="none" stroke="#ffda50" strokeWidth="2.8" />}
      <circle cx={cx} cy={cy + 2.2} r="9.6" fill={shade} stroke={ink} strokeWidth="1.9" />
      <circle cx={cx} cy={cy} r="9.6" fill={fill} stroke={ink} strokeWidth="1.9" />
      <path
        d={`M${cx - 5.2} ${cy - 2.6}a6 6 0 0 1 5.4 -3.2`}
        fill="none"
        stroke={shine}
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </g>
  )
}

export default function CoGanhCover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      <rect width="260" height="156" fill="#ffd685" />
      <path d="M0 112 66 156H0zM194 0h66v58z" fill="#f7bc59" />
      <g fill="#fff4c3">
        <path d="M30 30l3 7.5 7.5 3-7.5 3-3 7.5-3-7.5-7.5-3 7.5-3z" />
        <path d="M230 112l2.5 6.5 6.5 2.5-6.5 2.5-2.5 6.5-2.5-6.5-6.5-2.5 6.5-2.5z" />
      </g>

      {/* Khung bàn gỗ Cờ gánh */}
      <rect x="50" y="13" width="160" height="136" rx="16" fill={ink} />
      <rect x="50" y="9" width="160" height="136" rx="16" fill="#d99a4e" stroke={ink} strokeWidth="3" />
      <rect x="60" y="17" width="140" height="120" rx="9" fill="#f3cfa0" stroke="#7c4a1d" strokeWidth="2.2" />

      {/* Lưới 5×5 + các đường chéo chuẩn Cờ gánh */}
      <g stroke="#6c3e16" strokeWidth="2" strokeLinecap="round">
        {ys.map((y, r) => (
          <line key={'h' + r} x1={xs[0]} y1={y} x2={xs[4]} y2={y} />
        ))}
        {xs.map((x, c) => (
          <line key={'v' + c} x1={x} y1={ys[0]} x2={x} y2={ys[4]} />
        ))}
        {/* Đường chéo lớn */}
        <line x1={xs[0]} y1={ys[0]} x2={xs[4]} y2={ys[4]} />
        <line x1={xs[4]} y1={ys[0]} x2={xs[0]} y2={ys[4]} />
        {/* Hình thoi nối trung điểm 4 cạnh */}
        <line x1={xs[2]} y1={ys[0]} x2={xs[0]} y2={ys[2]} />
        <line x1={xs[2]} y1={ys[0]} x2={xs[4]} y2={ys[2]} />
        <line x1={xs[0]} y1={ys[2]} x2={xs[2]} y2={ys[4]} />
        <line x1={xs[4]} y1={ys[2]} x2={xs[2]} y2={ys[4]} />
      </g>

      {/* Quân Xanh và Quân Đỏ */}
      {blueStones.map(([r, c]) => (
        <Stone key={`b-${r}-${c}`} cx={xs[c]} cy={ys[r]} side="B" />
      ))}
      {redStones.map(([r, c]) => (
        <Stone key={`r-${r}-${c}`} cx={xs[c]} cy={ys[r]} side="R" highlight={r === 2 && c === 2} />
      ))}
    </svg>
  )
}
