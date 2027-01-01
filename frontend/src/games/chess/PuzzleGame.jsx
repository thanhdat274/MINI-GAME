import React, { useEffect, useRef, useState } from 'react'
import { read, save } from '../../storage'
import { Choices } from '../../StartScreen'
import { BLACK, WHITE, current, legalMoves, play, result } from './rules.mjs'
import { createPuzzle, defend, refute, sameMove, solutions } from './puzzle.mjs'
import { PUZZLES } from './puzzles.mjs'
import Table, { REASONS, sideName } from './Table'

export const LENGTHS = [2, 3]
const listOf = length => PUZZLES.filter(p => p.moves === length)

// Thế đã giải lưu theo bàn cờ: 2 là tự giải ngay lần đầu, 1 là có đi sai hoặc xem gợi ý.
const doneKey = player => JSON.stringify(['chess-puzzles', player.type, player.name])
function readDone(player) {
  try { return JSON.parse(read(doneKey(player))) || {} } catch { return {} }
}
export function nextPuzzle(player, length, after = -1) {
  const list = listOf(length), done = readDone(player)
  const order = list.map((_, i) => (after + 1 + i) % list.length)
  return order.find(i => !done[list[i].fen]) ?? (after + 1) % list.length
}

export function PuzzleChoices({ player, length, index, onLength, onIndex }) {
  const done = readDone(player)
  return <>
    <Choices title="Chiếu hết trong" value={length} onChange={onLength}
      options={LENGTHS.map(n => [n, n + ' nước', `Đã giải ${listOf(n).filter(p => done[p.fen]).length}/${listOf(n).length}`])}/>
    <Choices title="Chọn thế" columns={6} value={index} onChange={onIndex}
      options={listOf(length).map((p, i) => [i, i + 1, done[p.fen] === 2 ? '★' : done[p.fen] ? '✓' : '·'])}/>
    <p><a href="/thu-thach/mate">📅 Giải thế hôm nay</a> để lấy sao và so hạng với mọi người.</p>
  </>
}

const sanOf = (game, move) => play(game, move).moves.at(-1)?.san

export default function Puzzle({ length, index, player, sound, look, view, setView, next, leave }) {
  const puzzle = listOf(length)[index]
  const [game, setGame] = useState(() => createPuzzle(puzzle))
  const [note, setNote] = useState('')
  const [hint, setHint] = useState(null)
  const [helped, setHelped] = useState(false) // Đã đi sai hoặc xem gợi ý.
  const [flipped, setFlipped] = useState(() => current(game).turn === BLACK)
  const timer = useRef(0)
  const side = game.positions[0].turn, pos = current(game), over = result(game)
  const left = length - Math.floor(game.moves.length / 2), myTurn = !over && pos.turn === side

  useEffect(() => {
    if (over || pos.turn === side) return
    timer.current = setTimeout(() => {
      const ready = game.moves.length === 1 && puzzle.reply && { from: puzzle.reply[0], to: puzzle.reply[1], promo: puzzle.reply[2] }
      sound.play('move')
      // Nước đầu khác lời giải mà vẫn đúng thì nước đỡ tính sẵn có thể không đi được.
      setGame(play(game, ready && legalMoves(pos).some(m => sameMove(m, ready)) ? ready : defend(pos, left)))
    }, 550)
    return () => clearTimeout(timer.current)
  }, [game])

  function go(move) {
    setHint(null)
    const out = refute(pos, move, left)
    if (out) {
      const after = play(game, move), mine = after.moves.at(-1).san
      setNote(out.from < 0 ? `${mine} làm đối thủ hết nước đi nên thành hòa. Thử nước khác.`
        : left === 1 ? `${mine} chưa chiếu hết, đối thủ còn đi được ${sanOf(after, out)}. Thử nước khác.`
        : `${mine} chưa đủ, đối thủ đỡ bằng ${sanOf(after, out)}. Thử nước khác.`)
      setHelped(true)
      sound.play('loss')
      return
    }
    setNote('')
    const after = play(game, move)
    sound.play('move')
    setGame(after)
    if (!result(after)) return
    sound.play('win', 0.15)
    const done = readDone(player)
    save(doneKey(player), JSON.stringify({ ...done, [puzzle.fen]: Math.max(done[puzzle.fen] || 0, helped ? 1 : 2) }))
  }
  function askHint() {
    const move = game.moves.length ? solutions(pos, left)[0] : { from: puzzle.key[0], to: puzzle.key[1], promo: 0 }
    setHelped(true)
    // Lần đầu chỉ tô quân cần đi, lần sau chỉ cả nước.
    const full = hint && hint.from === move.from
    setHint({ from: move.from, to: full ? move.to : move.from })
    setNote(full ? `Nước cần đi là ${sanOf(game, move)}.` : 'Quân cần đi được tô vàng trên bàn cờ.')
  }
  function again() {
    setGame(createPuzzle(puzzle))
    setNote('')
    setHint(null)
  }

  return <Table game={game} over={over} look={look} view={view} setView={setView} flipped={flipped} active={myTurn} hint={hint}
    nameOf={who => who === side ? `${player.nick} (${sideName(side)})` : 'Bên ' + sideName(who)}
    status={over ? 'Giải được rồi!' : myTurn ? `Chiếu hết trong ${left} nước` : 'Đối thủ đang chống đỡ…'}
    detail={over ? `${REASONS[over.reason]}. ${helped ? 'Lần sau thử tự giải ngay từ nước đầu nhé.' : '★ Tự giải đúng ngay lần đầu.'}`
      : note || (!game.moves.length && `Thế ${index + 1} · Bạn cầm ${side === WHITE ? 'Trắng' : 'Đen'}, đi trước.`)}
    onMove={go}
    lead={over && <button type="button" className="chess-start" onClick={next}>Thế tiếp theo ▶</button>}>
    <button type="button" disabled={!myTurn} onClick={askHint}>Gợi ý</button>
    <button type="button" disabled={!game.moves.length} onClick={again}>Làm lại</button>
    <button type="button" onClick={() => setFlipped(!flipped)}>Xoay bàn</button>
    {!over && <button type="button" onClick={next}>Bỏ qua ▶</button>}
    {leave(game.moves.length > 0 && !over)}
  </Table>
}
