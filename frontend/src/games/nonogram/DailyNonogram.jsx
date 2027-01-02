import React, { useRef, useState } from 'react'
import { read, save } from '../../storage'
import { getPlayer } from '../../site'
import { dailyState, fitsClues, markCell } from './rules.mjs'
import Board from './Board'
import './nonogram.css'

const flat = board => board.flat().join('')
const grid = (text, n) => Array.from({ length: n }, (_, r) => Array.from(text.slice(r * n, (r + 1) * n), Number))

// Tranh chung mỗi ngày: không tim, không gợi ý, không báo ô sai. Khớp hết số thì tự nộp.
export default function DailyNonogram({ run, act, busy }) {
  const player = getPlayer(), n = run.clues.rows.length
  const key = JSON.stringify(['nonogram-daily', player.type, player.name, run.day])
  const [game, setGame] = useState(() => {
    const kept = read(key) || ''
    return dailyState(run.clues, kept.length === n * n && /^[012]+$/.test(kept) ? grid(kept, n) : null)
  })
  const [tool, setTool] = useState('fill')
  const latest = useRef(game)
  const keep = next => { latest.current = next; setGame(next); save(key, flat(next.board)) }
  const send = board => act({ board: flat(board).replaceAll('2', '0') })
  function move(r, c, tool, value) {
    const cur = latest.current, other = tool === 'cross' ? 1 : 2
    // Kéo qua ô mang dấu loại kia thì giữ nguyên ô đó.
    if (run.over || busy || cur.board[r][c] === other) return cur
    const next = markCell(cur, r, c, value)
    if (next === cur) return cur
    keep(next)
    if (fitsClues(next.board, next.clues)) send(next.board)
    return next
  }
  const shown = run.over ? { ...dailyState(run.clues, grid(run.board, n)), status: 'won' } : game
  const filled = shown.board.flat().filter(v => v === 1).length, total = run.clues.rows.flat().reduce((a, b) => a + b, 0)
  return <div className="ng-daily">
    <p role="status">{run.over ? 'Bạn đã giải xong tranh hôm nay!' : `Đã tô ${filled}/${total} ô. Tô nhầm thì bấm lại để xóa.`}</p>
    <Board game={shown} tool={tool} move={move}/>
    {!run.over && <div className="ng-tools" role="group" aria-label="Công cụ tô ô">
      <button type="button" className="ng-tool-btn" aria-pressed={tool === 'fill'} onClick={() => setTool('fill')}><span aria-hidden="true">■</span> Tô ô</button>
      <button type="button" className="ng-tool-btn" aria-pressed={tool === 'cross'} onClick={() => setTool('cross')}><span aria-hidden="true">✕</span> Đánh dấu</button>
      {fitsClues(game.board, game.clues) && <button type="button" className="ng-hint-btn" disabled={busy} onClick={() => send(game.board)}>Nộp bài</button>}
    </div>}
  </div>
}
