import React, { useEffect, useMemo, useState } from 'react'
import { read, save } from '../../storage'
import { getPlayer } from '../../site'
import { backspaceCell, freshGame, getActiveEntry, setCell, stepClue } from './rules.mjs'
import { Answers, ClueBar, ClueList, Grid, Keys, useTyping } from './Board'
import './crossword.css'

// Bảng chung mỗi ngày. Máy chủ giữ đáp án nên ở đây mỗi từ chỉ có độ dài.
export default function DailyCrossword({ run, act, busy }) {
  const player = getPlayer(), { size } = run
  const key = JSON.stringify(['crossword-daily', player.type, player.name, run.day])
  const puzzle = useMemo(() => ({ size, entries: run.entries.map(e => ({ ...e, answer: 'A'.repeat(e.length) })) }), [run.day])
  const write = (state, letters) => ({ ...state, board: state.board.map((row, r) => row.map((v, c) => v === null ? null : (letters[r * size + c] || '').trim())) })
  const [raw, setRaw] = useState(() => {
    const kept = read(key) || ''
    return kept.length === size * size ? write(freshGame(puzzle), kept) : freshGame(puzzle)
  })
  const [showClues, setShowClues] = useState(false)
  // Chữ gợi ý do máy chủ mở, khóa lại không cho sửa.
  const withHints = state => {
    const board = state.board.map(row => [...row]), revealed = state.revealed.map(row => [...row])
    for (const [i, letter] of run.hints) { board[Math.floor(i / size)][i % size] = letter; revealed[Math.floor(i / size)][i % size] = true }
    return { ...state, board, revealed, status: 'playing' }
  }
  const game = run.over ? { ...write(raw, run.answer), revealed: withHints(raw).revealed, status: 'won' } : withHints(raw)
  const setGame = change => setRaw(cur => change(withHints(cur)))
  const letters = game.board.flat().map(v => v === null ? '.' : v || ' ').join(''), full = !letters.includes(' ')
  useEffect(() => {
    if (run.over) return
    save(key, letters)
    if (full) act({ letters })
  }, [letters])
  const put = letter => { if (!busy) setGame(cur => cur.active ? setCell(cur, cur.active.r, cur.active.c, letter) : cur) }
  const back = () => { if (!busy) setGame(backspaceCell) }
  useTyping(!run.over, setGame, put, back)
  const entry = getActiveEntry(game), at = game.active, left = 9 - run.hints.length
  if (run.over) return <div className="cw-daily">
    <Grid game={game} setGame={setGame}/>
    <Answers entries={run.entries.map(e => ({ ...e, answer: e.length + ' chữ' }))}/>
  </div>
  return <div className="cw-daily">
    <ClueBar entry={entry} step={delta => setGame(cur => stepClue(cur, delta))}/>
    <Grid game={game} setGame={setGame}/>
    <div className="cw-actions">
      <button type="button" className="cw-action-btn" disabled={busy || !left || game.revealed[at.r][at.c]} onClick={() => act({ hint: at.r * size + at.c })}>💡 Mở ô này (−1 điểm)</button>
      <button type="button" className="cw-action-btn" aria-pressed={showClues} onClick={() => setShowClues(v => !v)}>{showClues ? '⌨ Bàn phím' : '📋 Câu hỏi'}</button>
      {full && <button type="button" className="cw-action-btn" disabled={busy} onClick={() => act({ letters })}>Nộp bài</button>}
    </div>
    {showClues ? <ClueList game={game} active={entry} pick={next => { setGame(next); setShowClues(false) }}/> : <Keys letter={put} back={back}/>}
  </div>
}
