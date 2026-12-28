import React, { useRef } from 'react'
import { isQuan } from './rules.mjs'

const SHOWN = 24 // Đông hơn nữa thì đọc số.
const spin = Math.PI * (3 - Math.sqrt(5))
// Mỗi viên có chỗ cố định theo thứ tự, nên thêm dân không làm xô các viên đã nằm.
const spot = (at, i, ring) => {
  const far = Math.sqrt((i % 12 + .6) / 12) * 30, turn = i * spin + at * 1.7 + (i >= 12 ? .8 : 0)
  // Ô còn quan thì dân nằm quanh quan.
  const [dx, dy] = ring ? [36 + i % 2 * 5, 27 + i % 2 * 4] : [far, far * .8]
  return { left: 50 + Math.cos(turn) * dx + '%', top: 44 + Math.sin(turn) * dy + '%', '--tone': (i * 5 + at * 3) % 4, '--lean': (i * 47 + at * 31) % 180 + 'deg' }
}
// Tâm ô, theo tỉ lệ bề ngang và bề cao bàn.
const center = at => isQuan(at) ? [at ? .9167 : .0833, .5] : at < 6 ? [(at + .75) / 7.5, .75] : [(12.75 - at) / 7.5, .25]

export default function Board({ view, names, active, chosen, onChoose, onPlay }) {
  const start = useRef(null), swiped = useRef(false)
  const { dan, quan, hand, kind, at: now } = view
  // Vuốt ngang trên ô để rải theo hướng đó. Hàng trên đi ngược chiều vòng.
  const swipe = (at, e) => {
    const from = start.current
    start.current = null
    if (!from) return
    const dx = e.clientX - from[0], dy = e.clientY - from[1]
    if (Math.abs(dx) < 22 || Math.abs(dx) < Math.abs(dy)) return
    swiped.current = true
    onPlay(at, dx > 0 ? 'right' : 'left')
  }
  const [x, y] = center(now >= 0 ? now : 3)
  return <div className="oaq-frame"><div className="oaq-board" role="group" aria-label="Bàn Ô ăn quan">
    {Array.from({ length: 12 }, (_, at) => {
      const open = active.includes(at), big = isQuan(at), Tag = big ? 'div' : 'button'
      const what = [quan[at] && 'một quan', dan[at] + ' dân'].filter(Boolean).join(', ')
      const label = big ? `Ô quan ${at ? 'phải' : 'trái'}: ${what}` : `Ô ${at < 6 ? at : 12 - at} của ${names[at < 6 ? 0 : 1]}: ${what}`
      return <Tag key={at} style={{ gridArea: big ? `1/${at ? 7 : 1}/3` : at < 6 ? `2/${at + 1}` : `1/${13 - at}` }}
        className={'oaq-pit' + (big ? ' big' + (at ? ' east' : ' west') : '') + (open ? ' open' : '') + (chosen === at && !big ? ' chosen' : '') + (now === at ? ' ' + kind : '')}
        {...(big ? { role: 'img', 'aria-label': label } : {
          type: 'button', 'aria-label': label, 'aria-pressed': chosen === at, 'aria-disabled': !open,
          onPointerDown: e => { swiped.current = false; start.current = open ? [e.clientX, e.clientY] : null; if (open) e.currentTarget.setPointerCapture(e.pointerId) },
          onPointerUp: e => swipe(at, e),
          onPointerCancel: () => { start.current = null },
          onClick: () => { if (open && !swiped.current) onChoose(at); swiped.current = false },
          onKeyDown: e => {
            const side = { ArrowLeft: 'left', ArrowRight: 'right' }[e.key]
            if (side && open && !e.repeat) { e.preventDefault(); onPlay(at, side) }
          }
        })}>
        {quan[at] > 0 && <i className="oaq-quan" aria-hidden="true"/>}
        {Array.from({ length: Math.min(dan[at], SHOWN) }, (_, i) => <i key={i} className="oaq-dan" style={spot(at, i, quan[at])} aria-hidden="true"/>)}
        <b className="oaq-count" aria-hidden="true">{dan[at] + (quan[at] ? 10 : 0)}</b>
        {kind === 'capture' && now === at && <em className="oaq-gain" aria-hidden="true">+{view.gain}</em>}
      </Tag>
    })}
    <div className={'oaq-hand' + (hand ? ' full' : '')} style={{ '--x': x, '--y': y }} aria-hidden="true"><span><i/><i/><i/><b>{hand || ''}</b></span></div>
  </div></div>
}
