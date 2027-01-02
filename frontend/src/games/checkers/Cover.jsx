import React from 'react'

const ink = '#201d35'

const Piece = ({ x, y, red, king }) => (
  <g stroke={ink} strokeWidth="2.2">
    <ellipse cx={x} cy={y + 4} rx="13" ry="11" fill={red ? '#b32828' : '#1f1e2e'} />
    <ellipse cx={x} cy={y} rx="13" ry="11" fill={red ? '#f04b4b' : '#3d3b54'} />
    <ellipse cx={x} cy={y} rx="8.5" ry="7" fill="none" stroke={red ? '#ff9f9f' : '#7b7899'} strokeWidth="1.6" />
    {king && (
      <path
        d={`M${x - 6} ${y + 3}l1.2-7 3.3 3 1.5-4.2 1.5 4.2 3.3-3 1.2 7z`}
        fill="#ffd54f"
        stroke={ink}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    )}
  </g>
)

export default function CheckersCover() {
  return (
    <svg viewBox="0 0 260 156" role="img" aria-label="Bàn cờ đam 8×8 với quân đỏ, quân đen và quân Vua có vương miện">
      <rect width="260" height="156" fill="#ffd9a0" />
      <path d="M0 112 68 156H0zM194 0h66v58z" fill="#ffc470" />
      <g transform="translate(56 11)">
        <rect y="5" width="148" height="134" rx="14" fill={ink} />
        <rect width="148" height="134" rx="14" fill="#8b5a3c" stroke={ink} strokeWidth="3" />
        <g transform="translate(10 10)">
          {[0, 1, 2, 3].map(r =>
            [0, 1, 2, 3].map(c => (
              <rect
                key={`${r}-${c}`}
                x={c * 32}
                y={r * 28.5}
                width="32"
                height="28.5"
                fill={(r + c) % 2 === 1 ? '#5c3a24' : '#f5e1c0'}
              />
            ))
          )}
          <rect width="128" height="114" fill="none" stroke={ink} strokeWidth="2.4" rx="4" />
          <Piece x={48} y={14} red={false} />
          <Piece x={112} y={14} red={false} />
          <Piece x={16} y={42} red={false} />
          <Piece x={80} y={42} red={true} king />
          <Piece x={48} y={71} red={true} />
          <Piece x={112} y={71} red={true} />
          <Piece x={16} y={99} red={true} />
          <Piece x={80} y={99} red={true} />
        </g>
      </g>
    </svg>
  )
}
