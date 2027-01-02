import React from 'react'

const ink = '#201d35'
const xs = [66, 87.3, 108.6, 130, 151.3, 172.6, 194]
const ys = [24, 42, 60, 78, 96, 114, 132]

const starCoords = [
  [1, 1],
  [1, 5],
  [3, 3],
  [5, 1],
  [5, 5],
]

const blackStones = [
  [1, 1],
  [1, 4],
  [2, 2],
  [2, 5],
  [3, 3],
  [4, 2],
  [4, 4],
  [5, 1],
]

const whiteStones = [
  [1, 2],
  [2, 1],
  [2, 3],
  [3, 4],
  [3, 5],
  [4, 3],
  [4, 5],
  [5, 4],
]

function Stone({ cx, cy, isBlack, latest }) {
  return (
    <g>
      <circle cx={cx + 0.8} cy={cy + 2} r="8.2" fill="rgba(32, 29, 53, 0.32)" />
      <circle
        cx={cx}
        cy={cy}
        r="8.2"
        fill={isBlack ? 'url(#gv-cov-b)' : 'url(#gv-cov-w)'}
        stroke={isBlack ? '#12131b' : '#4a455a'}
        strokeWidth="1.2"
      />
      <path
        d={`M${cx - 4.4} ${cy - 2.2}a5 5 0 0 1 4.8 -2.8`}
        fill="none"
        stroke={isBlack ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,255,0.92)'}
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      {latest && (
        <circle
          cx={cx}
          cy={cy}
          r="3.8"
          fill="none"
          stroke={isBlack ? '#ffda50' : '#d92e55'}
          strokeWidth="1.9"
        />
      )}
    </g>
  )
}

export default function CoVayCover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      <defs>
        <linearGradient id="gv-cov-wood" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f0ca83" />
          <stop offset="55%" stopColor="#e3b25f" />
          <stop offset="100%" stopColor="#cf9642" />
        </linearGradient>
        <radialGradient id="gv-cov-b" cx="32%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#5e6478" />
          <stop offset="45%" stopColor="#262835" />
          <stop offset="100%" stopColor="#0f1017" />
        </radialGradient>
        <radialGradient id="gv-cov-w" cx="32%" cy="26%" r="74%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="58%" stopColor="#f2eee6" />
          <stop offset="100%" stopColor="#c7c0b4" />
        </radialGradient>
      </defs>

      {/* Nền bìa ấm áp */}
      <rect width="260" height="156" fill="#f7d89c" />
      <path d="M0 108 70 156H0zM188 0h72v62z" fill="#ecbd6c" />
      <g fill="#fff5d6">
        <path d="M26 30l2.8 7 7 2.8-7 2.8-2.8 7-2.8-7-7-2.8 7-2.8z" />
        <path d="M234 114l2.4 6 6 2.4-6 2.4-2.4 6-2.4-6-6-2.4 6-2.4z" />
      </g>

      {/* Khung bàn gỗ cờ vây */}
      <rect x="48" y="13" width="164" height="136" rx="14" fill={ink} />
      <rect x="48" y="9" width="164" height="136" rx="14" fill="#bd8034" stroke={ink} strokeWidth="2.8" />
      <rect x="55" y="15" width="150" height="124" rx="8" fill="url(#gv-cov-wood)" stroke="#7a4c1b" strokeWidth="1.8" />

      {/* Lưới cờ vây & điểm sao (hoshi) */}
      <g stroke="#5b3915" strokeWidth="1.35" strokeLinecap="round">
        {ys.map((y, r) => (
          <line key={'h' + r} x1={xs[0]} y1={y} x2={xs[xs.length - 1]} y2={y} />
        ))}
        {xs.map((x, c) => (
          <line key={'v' + c} x1={x} y1={ys[0]} x2={x} y2={ys[ys.length - 1]} />
        ))}
      </g>

      <g fill="#42280d">
        {starCoords.map(([r, c]) => (
          <circle key={`s-${r}-${c}`} cx={xs[c]} cy={ys[r]} r="2.7" />
        ))}
      </g>

      {/* Quân Đen & Quân Trắng */}
      {blackStones.map(([r, c]) => (
        <Stone key={`b-${r}-${c}`} cx={xs[c]} cy={ys[r]} isBlack latest={r === 3 && c === 3} />
      ))}
      {whiteStones.map(([r, c]) => (
        <Stone key={`w-${r}-${c}`} cx={xs[c]} cy={ys[r]} isBlack={false} />
      ))}
    </svg>
  )
}
