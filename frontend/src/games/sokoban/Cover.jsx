import React from 'react'
import { Box, Goal, Wall, Worker } from './art'

const rows = ['#######', '#     #', '# @$. #', '#######']
export default function SokobanCover() {
  return <svg viewBox="0 0 260 156" aria-hidden="true" style={{ backgroundColor: '#cbb8ff' }}>
    <rect x="25" y="18" width="210" height="120" fill="#f3e6cf"/>
    <g transform="translate(25 18) scale(30)">{rows.flatMap((row, y) => [...row].map((c, x) =>
      c === '#' && <g key={x + '-' + y} transform={`translate(${x} ${y})`}><Wall/></g>))}</g>
    <g transform="translate(140 42) scale(62)"><Goal/></g>
    <g transform="translate(98 42) scale(62)"><Box/></g>
    <g transform="translate(46 40) scale(66)"><Worker dir="r"/></g>
    <rect x="25" y="18" width="210" height="120" fill="none" stroke="#201d35" strokeWidth="4" rx="3"/>
  </svg>
}
