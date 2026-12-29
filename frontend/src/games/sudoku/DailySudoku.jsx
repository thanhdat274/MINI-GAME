import React, { useEffect, useMemo, useState } from 'react'
import { read, save } from '../../storage'
import { getPlayer } from '../../site'
import { getConflicts, getRemainingCounts, isPeer } from './engine'
import './sudoku.css'

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9]

// Đề chung mỗi ngày: không gợi ý, không báo ô sai. Máy chủ chấm khi đã điền đủ.
export default function DailySudoku({ run, act, busy }) {
  const player = getPlayer()
  const key = JSON.stringify(['sudoku-daily', player.type, player.name, run.puzzle])
  const [board, setBoard] = useState(() => {
    const kept = read(key) || ''
    return Array.from(/^\d{81}$/.test(kept) ? kept : run.puzzle, Number)
  })
  const [selected, setSelected] = useState(() => run.puzzle.indexOf('0'))
  const shown = run.solution ? [...run.solution].map(Number) : board
  const conflicts = useMemo(() => getConflicts(shown), [shown])
  const left = getRemainingCounts(shown)
  const given = i => run.puzzle[i] !== '0'
  function put(digit) {
    if (run.over || busy || given(selected)) return
    const next = [...board]
    next[selected] = digit
    setBoard(next)
    save(key, next.join(''))
    if (next.every(Boolean)) act({ board: next.join('') })
  }
  useEffect(() => {
    function down(e) {
      if (e.ctrlKey || e.metaKey || e.altKey || run.over) return
      const step = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key]
      if (step) setSelected(i => (i + step + 81) % 81)
      else if (/^[1-9]$/.test(e.key)) put(Number(e.key))
      else if (['Backspace', 'Delete', '0'].includes(e.key)) put(0)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', down)
    return () => window.removeEventListener('keydown', down)
  })
  return <div className="sudoku-daily">
    <div className="sudoku-board-wrap"><div className="sudoku-grid" role="grid" aria-label="Lưới Sudoku 9×9">
      {shown.map((v, i) => {
        const r = Math.floor(i / 9), c = i % 9
        const marks = ['sudoku-cell', c % 3 === 2 && c < 8 && 'box-right', r % 3 === 2 && r < 8 && 'box-bottom', c === 8 && 'col-last', r === 8 && 'row-last',
          given(i) ? 'given' : v && 'entered', !run.over && isPeer(i, selected) && 'peer', v && v === shown[selected] && 'same-num',
          conflicts.has(i) && 'conflict', !run.over && i === selected && 'selected']
        return <button key={i} type="button" role="gridcell" className={marks.filter(Boolean).join(' ')} aria-selected={i === selected}
          aria-label={`Hàng ${r + 1} cột ${c + 1}${v ? ', số ' + v : ', trống'}`} onClick={() => setSelected(i)}>{v || ''}</button>
      })}
    </div></div>
    {!run.over && <>
      <div className="sudoku-numpad" role="group" aria-label="Bàn phím số">{DIGITS.map(d =>
        <button key={d} type="button" className={left[d] ? '' : 'done'} aria-label={`Số ${d}, còn ${left[d]} ô`} onClick={() => put(d)}>
          <span className="num-digit">{d}</span><span className="num-left">{left[d]}</span></button>)}</div>
      <div className="sudoku-daily-tools"><button type="button" onClick={() => put(0)}>⌫ Xóa ô</button>
        <button type="button" disabled={busy || !board.every(Boolean)} onClick={() => act({ board: board.join('') })}>Nộp bài</button></div>
    </>}
  </div>
}
