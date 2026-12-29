import {calmMode} from '../../feedback.mjs'
import React, { useEffect, useState } from 'react'

// Pip positions on a 3x3 grid, indexed by face value
export const PIPS = [
  [],
  [[1, 1]],
  [[0, 0], [2, 2]],
  [[0, 0], [1, 1], [2, 2]],
  [[0, 0], [2, 0], [0, 2], [2, 2]],
  [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
  [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]]
]

export default function Dice({ value, rolling }) {
  const [face, setFace] = useState(value)

  useEffect(() => {
    if (!rolling || calmMode()) return
    const timer = setInterval(() => setFace(f => (f % 6) + 1), 70)
    return () => clearInterval(timer)
  }, [rolling])

  const shown = rolling ? face : value
  return (
    <svg
      className={`ludo-dice-face ${rolling ? 'shaking' : ''}`}
      viewBox="0 0 100 100"
      role="img"
      aria-label={rolling ? 'Đang tung xúc xắc' : `Xúc xắc ${value}`}
    >
      <rect x="5" y="9" width="90" height="88" rx="22" fill="#201d35" />
      <rect x="5" y="4" width="90" height="86" rx="22" fill="#fff" stroke="#201d35" strokeWidth="4" />
      {PIPS[shown].map(([x, y]) => (
        <circle
          key={`${x}${y}`}
          cx={26 + x * 24}
          cy={23 + y * 24}
          r={shown === 1 ? 13 : 9}
          fill={shown === 1 ? '#e63e64' : '#201d35'}
        />
      ))}
    </svg>
  )
}
