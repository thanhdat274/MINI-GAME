import React from 'react'

const ink = '#201d35'

const CELLS = [
  [0, 0, 'R'],
  [0, 1, 'R'],
  [1, 1, 'R'],
  [1, 2, 'R'],
  [2, 2, 'B'],
  [2, 3, 'B'],
  [3, 3, 'B'],
  [3, 2, 'B'],
  [1, 3, 'W'],
  [2, 0, 'W'],
]

export default function AtaxxCover() {
  const cellMap = new Map(CELLS.map(([r, c, v]) => [`${r}-${c}`, v]))
  return (
    <svg viewBox="0 0 260 156" role="img" aria-label="Bàn cờ lây nhiễm với các quân đỏ và xanh lan màu sang nhau">
      <rect width="260" height="156" fill="#d8f5e3" />
      <path d="M0 116 66 156H0zM194 0h66v60z" fill="#b4ecc9" />
      <g transform="translate(64 12)">
        <rect y="5" width="132" height="132" rx="16" fill={ink} />
        <rect width="132" height="132" rx="16" fill="#2d3250" stroke={ink} strokeWidth="3" />
        <g transform="translate(10 10)">
          {[0, 1, 2, 3].map(r =>
            [0, 1, 2, 3].map(c => {
              const x = c * 28
              const y = r * 28
              const v = cellMap.get(`${r}-${c}`)
              return (
                <g key={`${r}-${c}`}>
                  <rect
                    x={x + 1.5}
                    y={y + 1.5}
                    width="25"
                    height="25"
                    rx="6"
                    fill={v === 'W' ? '#5c638a' : '#f4f6ff'}
                    stroke={ink}
                    strokeWidth="2"
                  />
                  {v === 'R' && (
                    <circle cx={x + 14} cy={y + 14} r="8.5" fill="#ff5252" stroke={ink} strokeWidth="2" />
                  )}
                  {v === 'B' && (
                    <circle cx={x + 14} cy={y + 14} r="8.5" fill="#29b6f6" stroke={ink} strokeWidth="2" />
                  )}
                </g>
              )
            })
          )}
        </g>
      </g>
    </svg>
  )
}
