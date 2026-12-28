import React, { useRef, useState, useEffect } from 'react'
import { squareName } from './rules.mjs'
import Piece, { pieceName } from './pieces'

export default function Board2D({ pos, flipped, selected, targets, last, check, strike, mated, canMove, onSquare, onDrop }) {
  const grid = useRef(null)
  const cleanup = useRef(null)
  const dragged = useRef(false)
  const [drag, setDrag] = useState(null)
  useEffect(() => () => cleanup.current?.(), [])

  const place = sq => {
    const view = flipped ? 63 - sq : sq
    return { x: view & 7, y: view >> 3 }
  }

  function startDrag(event, sq) {
    dragged.current = false
    if (event.button || !canMove(sq)) return
    cleanup.current?.()
    const { clientX: startX, clientY: startY, pointerId } = event
    const move = e => {
      if (e.pointerId !== pointerId) return
      const x = e.clientX - startX, y = e.clientY - startY
      if (!dragged.current && Math.hypot(x, y) < 6) return
      if (!dragged.current) onDrop(sq, sq) // Chỉ chọn quân để hiện các ô đi được.
      dragged.current = true
      setDrag({ sq, x, y })
    }
    const end = e => {
      if (e.pointerId !== pointerId) return
      cleanup.current()
      if (!dragged.current) return
      setTimeout(() => { dragged.current = false })
      if (e.type === 'pointercancel') return
      const box = grid.current.getBoundingClientRect()
      const col = Math.floor((e.clientX - box.left) / box.width * 8)
      const row = Math.floor((e.clientY - box.top) / box.height * 8)
      if (col < 0 || col > 7 || row < 0 || row > 7) return
      const view = row * 8 + col
      onDrop(sq, flipped ? 63 - view : view)
    }
    cleanup.current = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      cleanup.current = null
      setDrag(null)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
  }

  const pieces = [...pos.board].map((piece, sq) => ({ piece, sq, id: pos.ids[sq] }))
    .filter(p => p.piece).sort((a, b) => a.id - b.id)

  return <div className="chess-board" ref={grid} role="group" aria-label="Bàn cờ vua 2D">
    {Array.from({ length: 64 }, (_, view) => {
      const sq = flipped ? 63 - view : view
      const piece = pos.board[sq], target = targets.includes(sq)
      const classes = ['chess-square', ((sq >> 3) + sq) & 1 ? 'dark' : 'light',
        last && (sq === last.from || sq === last.to) && 'last',
        sq === selected && 'selected', sq === check && 'check',
        target && (piece ? 'take' : 'target'), canMove(sq) && 'mine']
      return <button key={view} type="button" className={classes.filter(Boolean).join(' ')}
        aria-pressed={sq === selected}
        aria-label={squareName(sq) + (piece ? ', ' + pieceName(piece) : '') + (target ? ', đi được' : '')}
        onPointerDown={e => startDrag(e, sq)}
        onClick={() => { if (!dragged.current) onSquare(sq) }}>
        {(view & 7) === 0 && <i className="rank">{squareName(sq)[1]}</i>}
        {view >= 56 && <i className="file">{squareName(sq)[0]}</i>}
      </button>
    })}
    {pieces.map(({ piece, sq, id }) => {
      const { x, y } = place(sq), held = drag?.sq === sq
      return <div key={id} className={'chess-holder' + (held ? ' held' : '') + (sq === mated ? ' fallen' : '')} style={{
        transform: held
          ? `translate(calc(${x * 100}% + ${drag.x}px), calc(${y * 100}% + ${drag.y}px)) scale(1.12)`
          : `translate(${x * 100}%, ${y * 100}%)`
      }}><Piece piece={piece}/></div>
    })}
    {strike && <div key={strike.id} className="chess-burst" aria-hidden="true" style={{
      transform: `translate(${place(strike.sq).x * 100}%, ${place(strike.sq).y * 100}%)`, '--spark': strike.side > 0 ? 'var(--white)' : 'var(--black)'
    }}>{Array.from({ length: 10 }, (_, i) => <i key={i} style={{ '--turn': i * 36 + 'deg' }}/>)}</div>}
  </div>
}
