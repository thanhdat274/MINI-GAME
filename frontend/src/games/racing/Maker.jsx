import React from 'react'
import Board from '../../ui/Maker'
import { COLS, ROWS, closed, empty, mark, marks, problem, road } from './own.mjs'
import { tracks } from './rules.mjs'

const tools = [['road', '🛣️', 'Đường'], ...marks.map(([icon, name], i) => [i, icon, name])]
const center = cell => [cell % COLS + .5, Math.floor(cell / COLS) + .5]

export default function Maker({ draft, ...rest }) {
  const { path, theme } = draft, loop = closed(draft), line = path.map(c => center(c).join(',')).join(' ')
  const Line = loop ? 'polygon' : 'polyline', [x, y] = path.length ? center(path[0]) : [0, 0], [u, v] = path.length > 1 ? center(path[1]) : [x + 1, y]
  return <Board title="Tự vẽ đường đua" cols={COLS} rows={ROWS} draft={draft} tools={tools} themes={tracks.map(t => t[0])} empty={empty} wrong={problem(draft)}
    ready="Đường đã khép kín. Chạy thử tới đích để lấy link." paint={(d, cell, tool, { first, on }) => tool === 'road' ? road(d, cell, first) : mark(d, cell, tool, on)}
    has={(d, cell, tool) => d.marks[cell] === tool} {...rest}>
    <rect width={COLS} height={ROWS} fill={tracks[theme][3]}/>
    {Array.from({ length: COLS * ROWS }, (_, i) => <circle key={i} cx={center(i)[0]} cy={center(i)[1]} r=".06" fill="#fff" opacity=".55"/>)}
    {path.length > 0 && <>
      {[['#fff', .56], ['#3d3d52', .46]].map(([color, size]) => <Line key={color} points={path.length > 1 ? line : line + ' ' + line} fill="none" stroke={color} strokeWidth={size} strokeLinejoin="round" strokeLinecap="round"/>)}
      <Line points={line} fill="none" stroke="#ffd94a" strokeWidth=".05" strokeDasharray=".16 .16"/>
      <g transform={`translate(${(x + u) / 2} ${(y + v) / 2}) rotate(${Math.atan2(v - y, u - x) * 180 / Math.PI})`}><path d="M-.05-.23V.23" stroke="#fff" strokeWidth=".12" strokeDasharray=".08 .07"/><path d="M.08-.14L.3 0 .08.14Z" fill="#67f6a2"/></g>
      {!loop && <circle cx={center(path.at(-1))[0]} cy={center(path.at(-1))[1]} r=".17" fill="#67f6a2"/>}
    </>}
    {Object.entries(draft.marks).map(([cell, kind]) => <text key={cell} x={center(cell)[0]} y={center(cell)[1] + .14} fontSize=".38" textAnchor="middle">{marks[kind][0]}</text>)}
  </Board>
}
