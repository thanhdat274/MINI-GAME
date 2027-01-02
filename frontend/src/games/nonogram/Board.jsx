import React, { useEffect, useRef, useState } from 'react'
import { getCol, isLineSatisfied } from './rules.mjs'

// Bảng số dùng chung cho tranh thường và tranh mỗi ngày. `move` nhận ô, công cụ, giá trị và trả về ván mới.
export default function Board({ game, tool, move }) {
  const [hoverCell, setHoverCell] = useState(null)
  const dragRef = useRef({ active: false, tool: 'fill', value: null, lastKey: null })
  const latest = useRef(game)
  latest.current = game

  // Kết thúc kéo khi nhả chuột/ngón tay ở bất kỳ đâu
  useEffect(() => {
    const endDrag = () => {
      dragRef.current.active = false
      dragRef.current.lastKey = null
    }
    window.addEventListener('pointerup', endDrag)
    window.addEventListener('pointercancel', endDrag)
    return () => {
      window.removeEventListener('pointerup', endDrag)
      window.removeEventListener('pointercancel', endDrag)
    }
  }, [])

  // Ngừng kéo ngay khi tô nhầm để tránh mất thêm tim ngoài ý muốn.
  function push(r, c, activeTool, value) {
    const next = move(r, c, activeTool, value)
    if (next?.lastMistake) dragRef.current.active = false
  }

  function handleCellPointerDown(e, r, c) {
    if (latest.current.status !== 'playing') return
    if (e.button === 1) return
    e.preventDefault()

    const isRightClick = e.button === 2
    const activeTool = isRightClick ? 'cross' : tool
    // Cả lần kéo cùng tô hoặc cùng xóa như ô đầu tiên.
    const mark = activeTool === 'cross' ? 2 : 1
    const value = latest.current.board[r][c] === mark ? 0 : mark

    dragRef.current = {
      active: true,
      tool: activeTool,
      value,
      lastKey: `${r},${c}`,
    }
    setHoverCell({ r, c })
    push(r, c, activeTool, value)
  }

  function handleBoardPointerMove(e) {
    if (!dragRef.current.active || latest.current.status !== 'playing') return
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-ng-cell]')
    if (!el) return
    const r = Number(el.dataset.r)
    const c = Number(el.dataset.c)
    const key = `${r},${c}`
    if (key === dragRef.current.lastKey) return
    dragRef.current.lastKey = key
    setHoverCell({ r, c })
    push(r, c, dragRef.current.tool, dragRef.current.value)
  }

  const rowSatisfied = game.clues.rows.map((clue, r) => isLineSatisfied(game.board[r], clue))
  const colSatisfied = game.clues.cols.map((clue, c) => isLineSatisfied(getCol(game.board, c), clue))

  return (
    <div className="ng-board-wrap">
      <div
        className="ng-board"
        data-size={game.size}
        data-won={game.status === 'won' ? 'true' : undefined}
        style={{
          '--ng-size': game.size,
          '--ng-win-color': game.puzzle.color || 'var(--brand)',
        }}
        role="grid"
        aria-label={`Bảng Giải tranh số ${game.size}×${game.size}`}
        onPointerMove={handleBoardPointerMove}
        onPointerLeave={() => setHoverCell(null)}
        onContextMenu={e => e.preventDefault()}
      >
        {/* Ô góc trên trái */}
        <div className="ng-corner" aria-hidden="true">
          {game.status === 'won' ? game.puzzle.emoji : tool === 'fill' ? '■' : '✕'}
        </div>

        {/* Gợi ý cột */}
        {game.clues.cols.map((clue, c) => {
          const active = hoverCell?.c === c && game.status === 'playing'
          const subRight = game.size >= 10 && c === 4
          const lastCol = c === game.size - 1
          return (
            <div
              key={`col-${c}`}
              className={[
                'ng-col-clue',
                active && 'ng-clue-active',
                colSatisfied[c] && 'ng-clue-done',
                subRight && 'ng-sub-right',
                lastCol && 'ng-last-col',
              ].filter(Boolean).join(' ')}
              aria-label={`Cột ${c + 1}: ${clue.join(', ')}`}
            >
              {clue.map((n, i) => (
                <span key={i}>{n}</span>
              ))}
            </div>
          )
        })}

        {/* Các hàng: gợi ý hàng + các ô */}
        {game.board.map((row, r) => {
          const activeRow = hoverCell?.r === r && game.status === 'playing'
          const subBottom = game.size >= 10 && r === 4
          const lastRow = r === game.size - 1
          return (
            <React.Fragment key={`row-${r}`}>
              <div
                className={[
                  'ng-row-clue',
                  activeRow && 'ng-clue-active',
                  rowSatisfied[r] && 'ng-clue-done',
                  subBottom && 'ng-sub-bottom',
                  lastRow && 'ng-last-row',
                ].filter(Boolean).join(' ')}
                aria-label={`Hàng ${r + 1}: ${game.clues.rows[r].join(', ')}`}
              >
                {game.clues.rows[r].map((n, i) => (
                  <span key={i}>{n}</span>
                ))}
              </div>

              {row.map((val, c) => {
                const isMistake = game.lastMistake?.r === r && game.lastMistake?.c === c
                const isHint = game.lastHint?.r === r && game.lastHint?.c === c
                const subRight = game.size >= 10 && c === 4
                const lastCol = c === game.size - 1
                const stateLabel = val === 1 ? 'đã tô' : val === 2 ? 'đánh dấu X' : 'trống'

                return (
                  <button
                    key={`cell-${r}-${c}`}
                    type="button"
                    data-ng-cell=""
                    data-r={r}
                    data-c={c}
                    className={[
                      'ng-cell',
                      val === 1 && 'ng-cell-filled',
                      val === 2 && 'ng-cell-cross',
                      isMistake && 'ng-cell-mistake',
                      isHint && 'ng-cell-hint',
                      subRight && 'ng-sub-right',
                      subBottom && 'ng-sub-bottom',
                      lastCol && 'ng-last-col',
                      lastRow && 'ng-last-row',
                    ].filter(Boolean).join(' ')}
                    aria-label={`Hàng ${r + 1}, cột ${c + 1}, ${stateLabel}`}
                    onPointerDown={e => handleCellPointerDown(e, r, c)}
                    onPointerEnter={() => setHoverCell({ r, c })}
                  />
                )
              })}
            </React.Fragment>
          )
        })}
      </div>
    </div>
  )
}
