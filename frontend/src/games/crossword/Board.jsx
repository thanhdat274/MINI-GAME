import React, { useEffect, useRef } from 'react'
import { entryCells, getActiveEntry, moveCursor, selectCell, stepClue } from './rules.mjs'

const KEY_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACK'],
]

function normalizeLetter(key) {
  if (!key || key.length !== 1) return null
  const base = key
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
  return /^[A-Z]$/.test(base) ? base : null
}

// Thanh câu hỏi của từ đang chọn.
export function ClueBar({ entry: activeEntry, step }) {
  return (
    <div className="cw-clue-bar" role="region" aria-label="Gợi ý từ đang chọn">
      <button
        type="button"
        className="cw-clue-nav"
        aria-label="Gợi ý trước"
        onClick={() => step(-1)}
      >
        ◀
      </button>
      <div className="cw-clue-body">
        <div className="cw-clue-head">
          <span className="cw-dir-tag">
            {activeEntry.num} {activeEntry.dir === 'across' ? 'Ngang' : 'Dọc'}
          </span>
          <span>{activeEntry.answer.length} chữ cái</span>
        </div>
        <p className="cw-clue-text">{activeEntry.clue}</p>
      </div>
      <button
        type="button"
        className="cw-clue-nav"
        aria-label="Gợi ý tiếp theo"
        onClick={() => step(1)}
      >
        ▶
      </button>
    </div>
  )
}

export function Grid({ game, setGame }) {
  const activeEntry = getActiveEntry(game)
  const activeWordKeys = new Set(
    activeEntry ? entryCells(activeEntry).map(pos => `${pos.r},${pos.c}`) : []
  )
  return (
    <div className="cw-board-wrap">
      <div
        className="cw-board"
        style={{ '--cw-size': game.grid.size }}
        role="grid"
        aria-label={`Bảng Giải ô chữ ${game.puzzle.title || 'mỗi ngày'}`}
      >
        {game.grid.cells.map((row, r) =>
          row.map((cell, c) => {
            if (!cell) {
              return <div key={`${r}-${c}`} className="cw-cell-block" aria-hidden="true" />
            }
            const isActive =
              game.status === 'playing' &&
              game.active?.r === r &&
              game.active?.c === c
            const inWord = game.status === 'playing' && activeWordKeys.has(`${r},${c}`)
            const isRevealed = game.revealed[r][c]
            const isWrong = game.wrong[r][c]
            const val = game.board[r][c]

            return (
              <button
                key={`${r}-${c}`}
                type="button"
                className={[
                  'cw-cell',
                  inWord && 'cw-cell-word',
                  isActive && 'cw-cell-active',
                  isRevealed && 'cw-cell-revealed',
                  isWrong && 'cw-cell-wrong',
                ]
                  .filter(Boolean)
                  .join(' ')}
                aria-label={`Hàng ${r + 1}, cột ${c + 1}${cell.num ? `, số ${cell.num}` : ''}${val ? `, chữ ${val}` : ', trống'}`}
                onClick={() => {
                  if (game.status !== 'playing') return
                  setGame(cur => selectCell(cur, r, c))
                }}
              >
                {cell.num != null && (
                  <span className="cw-num" aria-hidden="true">
                    {cell.num}
                  </span>
                )}
                <span className="cw-letter" aria-hidden="true">
                  {val}
                </span>
              </button>
            )
          })
        )}
      </div>
    </div>
  )
}

export function Keys({ letter, back }) {
  return (
    <div className="cw-keyboard" role="group" aria-label="Bàn phím chữ cái A đến Z">
      {KEY_ROWS.map((row, rowIdx) => (
        <div key={rowIdx} className="cw-kb-row">
          {row.map(key =>
            key === 'BACK' ? (
              <button
                key={key}
                type="button"
                className="cw-key cw-key-wide"
                aria-label="Xóa chữ"
                onClick={back}
              >
                ⌫
              </button>
            ) : (
              <button
                key={key}
                type="button"
                className="cw-key"
                onClick={() => letter(key)}
              >
                {key}
              </button>
            )
          )}
        </div>
      ))}
      </div>
  )
}

// Danh sách câu hỏi, chạm một câu để nhảy tới từ đó.
export function ClueList({ game, active, pick }) {
  return (
    <div className="cw-clues">
      {[['across', 'Hàng ngang'], ['down', 'Hàng dọc']].map(([dir, title]) => (
        <section key={dir}>
          <h3>{title}</h3>
          {game.puzzle.entries.filter(entry => entry.dir === dir).map(entry => {
            const cells = entryCells(entry)
            const full = cells.every(pos => game.board[pos.r][pos.c])
            return (
              <button
                type="button"
                key={entry.num}
                aria-current={active === entry || undefined}
                onClick={() => {
                  const spot = cells.find(pos => !game.board[pos.r][pos.c]) || cells[0]
                  pick(cur => ({ ...cur, active: { r: spot.r, c: spot.c }, dir }))
                }}
              >
                <b>{entry.num}</b> {entry.clue} <small>({entry.answer.length} chữ{full ? ', đã điền' : ''})</small>
              </button>
            )
          })}
        </section>
      ))}
    </div>
  )
}

export function Answers({ entries }) {
  return (
    <div className="cw-answers">
      <h3>Đáp án đầy đủ ({entries.length} từ)</h3>
      {entries.map(entry => (
        <div key={`${entry.num}-${entry.dir}`} className="cw-answer-item">
          <div className="cw-answer-head">
            <span className="cw-answer-word">
              {entry.num}. {entry.display}
            </span>
            <span className="cw-answer-dir">
              ({entry.dir === 'across' ? 'Ngang' : 'Dọc'} · {entry.answer})
            </span>
          </div>
          <div className="cw-answer-clue">{entry.clue}</div>
        </div>
      ))}
    </div>
  )
}

// Bàn phím máy tính: chữ cái, mũi tên, Tab sang câu khác, dấu cách đổi ngang dọc.
export function useTyping(on, setGame, letter, back) {
  const latest = useRef()
  latest.current = { letter, back }
  useEffect(() => {
    if (!on) return
    const steps = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] }
    function onKeyDown(e) {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return
      const ch = normalizeLetter(e.key)
      if (e.key === 'Backspace' || e.key === 'Delete') latest.current.back()
      else if (steps[e.key]) setGame(cur => moveCursor(cur, ...steps[e.key]))
      else if (e.key === 'Tab') setGame(cur => stepClue(cur, e.shiftKey ? -1 : 1))
      else if (e.key === ' ') setGame(cur => (cur.active ? selectCell(cur, cur.active.r, cur.active.c) : cur))
      else if (ch) latest.current.letter(ch)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [on])
}
