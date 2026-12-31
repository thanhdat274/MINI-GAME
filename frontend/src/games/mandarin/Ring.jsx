import React, { useRef } from 'react'
import { isQuan, points } from './rules.mjs'
import { SHOWN, spot } from './Board'

// Bàn 3 người là hình tam giác, 4 người là hình vuông. Tọa độ tính theo phần trăm bề ngang bàn.
const SPAN = { 3: 84, 4: 84.5 }, HIGH = { 3: 88.6, 4: 100 }, EDGE = { 3: 13.4, 4: 13.8 }, CORNER = 15.5
const corners = { 3: [[8, 80.6], [92, 80.6], [50, 7.9]], 4: [[7.75, 92.25], [92.25, 92.25], [92.25, 7.75], [7.75, 7.75]] }
// Thẻ điểm của từng người nằm trong lòng bàn, cạnh hàng của họ.
const cards = { 3: [[50, 63], [85, 18], [15, 18]], 4: [[50, 74], [67.5, 50], [50, 26], [32.5, 50]] }

export const heightOf = seats => HIGH[seats]
export function centerOf(at, seats) {
  const size = 6 * seats, i = (at + size) % size, side = Math.floor(i / 6), k = i % 6
  const [x, y] = corners[seats][side], [x2, y2] = corners[seats][(side + 1) % seats]
  const gap = EDGE[seats], t = k ? ((SPAN[seats] - gap * 4) / 2 + gap * (k - 1)) / SPAN[seats] : 0
  return [x + (x2 - x) * t, y + (y2 - y) * t]
}
// Hướng nhìn thấy trên màn hình → chiều đi quanh vòng, dùng cho vuốt và phím mũi tên.
function facing(at, seats, dx, dy) {
  const [x, y] = centerOf(at - 1, seats), [x2, y2] = centerOf(at + 1, seats), far = Math.hypot(x2 - x, y2 - y)
  const along = (dx * (x2 - x) + dy * (y2 - y)) / far
  return Math.abs(along) < Math.hypot(dx, dy) * .5 ? 0 : Math.sign(along)
}
const keys = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

export default function Ring({ view, seats, turn, over, names, icons = [], out = [], active, chosen, onChoose, onPlay }) {
  const start = useRef(null), swiped = useRef(false)
  const { dan, quan, hand, kind, at: now } = view, high = HIGH[seats]
  const place = (x, y) => ({ left: x + '%', top: y / high * 100 + '%' })
  const swipe = (at, e) => {
    const from = start.current
    start.current = null
    if (!from) return
    const dx = e.clientX - from[0], dy = e.clientY - from[1], dir = Math.hypot(dx, dy) < 22 ? 0 : facing(at, seats, dx, dy)
    if (!dir) return
    swiped.current = true
    onPlay(at, dir)
  }
  const [x, y] = centerOf(Math.max(now, 0), seats), [tx, ty] = cards[seats][turn]
  return <div className="oaq-frame oaq-ringed" data-seats={seats}>
    <div className="oaq-board oaq-ring" role="group" aria-label={'Bàn Ô ăn quan ' + seats + ' người'} style={{ aspectRatio: '100/' + high }}>
      {dan.map((_, at) => {
        const open = active.includes(at), big = isQuan(at), Tag = big ? 'div' : 'button', side = Math.floor(at / 6), wide = big ? CORNER : EDGE[seats]
        const what = [quan[at] && 'một quan', dan[at] + ' dân'].filter(Boolean).join(', ')
        const label = big ? `Ô quan ${side + 1}: ${what}` : `Ô ${at % 6} của ${names[side]}: ${what}`
        return <Tag key={at} style={{ ...place(...centerOf(at, seats)), width: wide + '%', height: wide / high * 100 + '%' }} data-side={side}
          className={'oaq-pit' + (big ? ' big' : '') + (open ? ' open' : '') + (chosen === at && !big ? ' chosen' : '') + (now === at ? ' ' + kind : '')}
          {...(big ? { role: 'img', 'aria-label': label } : {
            type: 'button', 'aria-label': label, 'aria-pressed': chosen === at, 'aria-disabled': !open,
            onPointerDown: e => { if (!e.isPrimary) return; swiped.current = false; start.current = open ? [e.clientX, e.clientY] : null; if (open) e.currentTarget.setPointerCapture(e.pointerId) },
            onPointerUp: e => { if (e.isPrimary) swipe(at, e) },
            onPointerCancel: e => { if (e.isPrimary) start.current = null },
            onClick: () => { if (open && !swiped.current) onChoose(at); swiped.current = false },
            onKeyDown: e => {
              const dir = keys[e.key] && open && !e.repeat ? facing(at, seats, ...keys[e.key]) : 0
              if (dir) { e.preventDefault(); onPlay(at, dir) }
            }
          })}>
          {quan[at] > 0 && <i className="oaq-quan" aria-hidden="true"/>}
          {Array.from({ length: Math.min(dan[at], SHOWN) }, (_, i) => <i key={i} className="oaq-dan" style={spot(at, i, quan[at])} aria-hidden="true"/>)}
          <b className="oaq-count" aria-hidden="true">{dan[at] + (quan[at] ? 10 : 0)}</b>
          {kind === 'capture' && now === at && <em className="oaq-gain" aria-hidden="true">+{view.gain}</em>}
        </Tag>
      })}
      {names.map((name, side) => {
        const total = points(view.taken[side]), { quan, dan } = view.taken[side]
        return <div key={side} data-side={side} className={'oaq-card' + (!over && turn === side ? ' current' : '')} style={place(...cards[seats][side])}
          title={`${quan} quan · ${dan < 0 ? `nợ ${-dan} dân` : dan + ' dân'}`}>
          <strong>{out.includes(side) ? '🤖 ' : icons[side] ? icons[side] + ' ' : ''}{name}</strong><b aria-label={total + ' điểm'}>{total}</b>
        </div>
      })}
      {chosen > 0 && [-1, 1].map(dir => {
        const path = Array.from({ length: Math.min(dan[chosen], dan.length - 1) + 1 }, (_, i) => centerOf(chosen + dir * i + dan.length, seats).join(','))
        const [cx, cy] = centerOf(chosen, seats), [nx, ny] = centerOf(chosen + dir, seats)
        return <React.Fragment key={dir}>
          <svg className="oaq-trail" viewBox={'0 0 100 ' + high} aria-hidden="true"><polyline points={path.join(' ')}/></svg>
          <button className="oaq-arrow" style={place(nx, ny)} aria-label={dir < 0 ? 'Đi xuôi chiều kim đồng hồ' : 'Đi ngược chiều kim đồng hồ'} onClick={() => onPlay(chosen, dir)}>
            <i style={{ rotate: Math.atan2(ny - cy, nx - cx) + 'rad' }}>→</i></button>
        </React.Fragment>
      })}
      {kind === 'capture' && [0, 1, 2].map(i => <i key={now + '-' + i} aria-hidden="true" className="oaq-fly"
        style={{ ...place(x, y), '--dx': tx - x + 'cqw', '--dy': ty - y + 'cqw', '--end': '0px', animationDelay: i * 35 + 'ms' }}/>)}
      <div className={'oaq-hand' + (hand ? ' full' : '')} style={{ '--x': x / 100, '--y': y / high }} aria-hidden="true"><span><i/><i/><i/><b>{hand || ''}</b></span></div>
    </div>
  </div>
}
