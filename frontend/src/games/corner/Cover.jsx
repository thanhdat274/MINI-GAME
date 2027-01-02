import React from 'react'

export default function Cover() {
  return <svg viewBox="0 0 260 156" width="260" height="156" aria-hidden="true">
    <rect width="260" height="156" rx="14" fill="#312e81" />
    {[["#f59e0b", [[0,3],[0,2],[1,2],[2,1],[3,1],[3,0]]], ["#a78bfa", [[4,1],[5,1],[5,2],[5,3],[4,4],[3,4]]]].map(([c, cells]) => cells.map(([x, y]) => <rect key={c + x + y} x={46 + x * 28} y={10 + y * 28} width="25" height="25" rx="5" fill={c} />))}
  </svg>
}
