import React, { useMemo, useRef, useState } from 'react'
import { K, A, E, R, C, N, P, DARK, NAMES } from './rules.mjs'

const HAN = { [K]: '帥', [A]: '仕', [E]: '相', [R]: '俥', [C]: '炮', [N]: '傌', [P]: '兵', [-K]: '將', [-A]: '士', [-E]: '象', [-R]: '車', [-C]: '砲', [-N]: '馬', [-P]: '卒' }
export const pieceName = piece => (Math.abs(piece) === DARK ? 'Quân úp' : NAMES[Math.abs(piece)]) + (piece > 0 ? ' đỏ' : ' đen')

// Mặt quân vẽ quanh gốc tọa độ, bán kính 44.
function Face({ piece, face }) {
  if (Math.abs(piece) === DARK) return <g className={'xq-piece dark ' + (piece > 0 ? 'red' : 'black')}>
    <circle className="xq-edge" cy="4" r="44"/>
    <circle className="xq-top" r="43"/>
    <circle className="xq-ring" r="33"/>
    <path className="xq-back" d="M0 -24L7 -7L24 0L7 7L0 24L-7 7L-24 0L-7 -7Z"/>
  </g>
  const type = Math.abs(piece), word = type === K ? 'Tg' : NAMES[type]
  return <g className={'xq-piece ' + (piece > 0 ? 'red' : 'black')}>
    <circle className="xq-edge" cy="4" r="44"/>
    <circle className="xq-top" r="43"/>
    {face !== 'viet' && <circle className="xq-ring" r="35.500"/>}
    {/* Tướng ghi Tg kèm vương miện để không lẫn với Tượng. Chữ Tượng dài nên ép ngang cho cao. */}
    {face === 'viet' ? <>
      {type === K && <path className="xq-crown" d="M-17 -13L-21 -31L-10 -23L0 -36L10 -23L21 -31L17 -13Z"/>}
      <text className="xq-word" y={type === K ? 25 : type === E ? 13 : 12} fontSize={type === K ? 42 : type === E ? 36 : word.length > 3 ? 33 : 40}
        {...(type === E && { textLength: 78, lengthAdjust: 'spacingAndGlyphs' })}>{word}</text></>
      : <text className="xq-han" y="18" fontSize="50">{HAN[piece]}</text>}
  </g>
}
export const Piece = ({ piece, face }) => <svg className="xq-mini" viewBox="-46 -46 92 96" aria-hidden="true"><Face piece={piece} face={face}/></svg>

const LINES = [
  ...Array.from({ length: 10 }, (_, r) => `M50 ${50 + r * 100}H850`),
  ...Array.from({ length: 9 }, (_, c) => c % 8 ? `M${50 + c * 100} 50V450M${50 + c * 100} 550V950` : `M${50 + c * 100} 50V950`),
  'M350 50L550 250M550 50L350 250M350 750L550 950M550 750L350 950'
].join('')
// Dấu góc ở chỗ đứng ban đầu của pháo và tốt.
const MARKS = [[2, 1], [2, 7], [7, 1], [7, 7], ...[3, 6].flatMap(r => [0, 2, 4, 6, 8].map(c => [r, c]))].flatMap(([r, c]) =>
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].filter(([x]) => c + x >= 0 && c + x <= 8).map(([x, y]) =>
    `M${50 + c * 100 + x * 9} ${50 + r * 100 + y * 26}v${-y * 17}h${x * 17}`)).join('')

// Mỗi quân giữ một mã riêng suốt ván để trượt từ chỗ cũ sang chỗ mới.
function track(game, count) {
  const ids = game.positions[0].board.map((piece, sq) => piece ? sq : -1)
  for (const { from, to } of game.moves.slice(0, count)) { ids[to] = ids[from]; ids[from] = -1 }
  return ids
}

export default function Board({ game, at, flipped, face, targets, selected, canMove, last, check, onSquare, onDrop }) {
  const { board: real, dark } = game.positions[at]
  const board = useMemo(() => dark ? real.map((piece, sq) => dark[sq] ? Math.sign(piece) * DARK : piece) : real, [real, dark])
  const ids = useMemo(() => track(game, at), [game, at])
  const [focus, setFocus] = useState(85)
  const [held, setHeld] = useState(null)
  const grid = useRef(null)
  const dragged = useRef(false)
  const spot = sq => flipped ? 89 - sq : sq // Đổi giữa ô trên bàn và chỗ hiện trên màn hình.
  const xy = sq => [50 + spot(sq) % 9 * 100, 50 + Math.floor(spot(sq) / 9) * 100]
  const pieces = ids.map((id, sq) => ({ id, sq })).filter(({ id }) => id >= 0).sort((a, b) => a.id - b.id)
  const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9]

  function squareAt({ clientX, clientY }) {
    const box = grid.current.getBoundingClientRect()
    const c = Math.floor((clientX - box.left) / box.width * 9), r = Math.floor((clientY - box.top) / box.height * 10)
    return c >= 0 && c < 9 && r >= 0 && r < 10 ? spot(r * 9 + c) : -1
  }
  function press(e, sq) {
    dragged.current = false
    if (e.button || !canMove(sq)) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setHeld({ sq, x: e.clientX, y: e.clientY, dx: 0, dy: 0, id: e.pointerId })
  }
  function drag(e) {
    if (!held || held.id !== e.pointerId) return
    const scale = 900 / grid.current.getBoundingClientRect().width
    const dx = (e.clientX - held.x) * scale, dy = (e.clientY - held.y) * scale
    if (Math.hypot(dx, dy) > 22) dragged.current = true
    setHeld({ ...held, dx, dy })
  }
  function release(e) {
    if (!held || held.id !== e.pointerId) return
    setHeld(null)
    if (dragged.current) onDrop(held.sq, squareAt(e))
  }
  function steer(e) {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -9, ArrowDown: 9 }[e.key]
    if (!step) return
    e.preventDefault()
    const now = spot(focus), next = now + step
    if (next < 0 || next > 89 || Math.abs(step) === 1 && Math.floor(next / 9) !== Math.floor(now / 9)) return
    setFocus(spot(next))
    grid.current.children[next].focus()
  }
  const ring = (sq, name, r = 47) => sq >= 0 && <circle key={name + sq} className={name} cx={xy(sq)[0]} cy={xy(sq)[1]} r={r}/>

  return <div className="xq-board">
    <svg viewBox="0 -32 900 1064" aria-hidden="true">
      <rect className="xq-wood" y="-32" width="900" height="1064"/>
      <path className="xq-lines" d={LINES + MARKS}/>
      <rect className="xq-border" x="40" y="40" width="820" height="920"/>
      <g className={'xq-river' + (face === 'viet' ? '' : ' han')}>
        <text x="250" y="518">{face === 'viet' ? 'Sở hà' : '楚 河'}</text><text x="650" y="518">{face === 'viet' ? 'Hán giới' : '漢 界'}</text>
      </g>
      <g className="xq-files">{digits.map(n => <React.Fragment key={n}>
        <text x={n * 100 - 50} y="-8">{n}</text><text x={n * 100 - 50} y="1022">{10 - n}</text></React.Fragment>)}</g>
      {last && <>{ring(last.from, 'xq-from', board[last.from] ? 47 : 20)}{ring(last.to, 'xq-to')}</>}
      {pieces.map(({ id, sq }) => {
        const [x, y] = xy(sq), up = held?.sq === sq && dragged.current
        return <g key={id} className={'xq-holder' + (up ? ' held' : '')} style={{ transform: `translate(${x + (up ? held.dx : 0)}px,${y + (up ? held.dy : 0)}px)` }}>
          <Face piece={board[sq]} face={face}/></g>
      })}
      {ring(check, 'xq-check')}
      {ring(selected, 'xq-selected')}
      {targets.map(sq => ring(sq, board[sq] ? 'xq-take' : 'xq-dot', board[sq] ? 47 : 14))}
    </svg>
    <div className="xq-grid" ref={grid} role="group" aria-label="Bàn cờ tướng, dùng phím mũi tên để di chuyển" onKeyDown={steer}>
      {Array.from({ length: 90 }, (_, n) => {
        const sq = spot(n), mine = canMove(sq), open = targets.includes(sq)
        return <button type="button" key={n} tabIndex={sq === focus ? 0 : -1} className={mine ? 'mine' : open ? 'open' : ''} aria-pressed={sq === selected}
          aria-label={`Hàng ${Math.floor(n / 9) + 1} cột ${n % 9 + 1}, ${board[sq] ? pieceName(board[sq]) : 'trống'}${open ? ', đi được' : ''}`}
          onFocus={() => setFocus(sq)} onPointerDown={e => press(e, sq)} onPointerMove={drag} onPointerUp={release} onPointerCancel={() => setHeld(null)}
          onClick={() => { if (dragged.current) dragged.current = false; else onSquare(sq) }}/>
      })}
    </div>
  </div>
}
