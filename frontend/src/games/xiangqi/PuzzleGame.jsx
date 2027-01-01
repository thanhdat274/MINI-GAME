import React, { useEffect, useRef, useState } from 'react'
import { read, save } from '../../storage'
import SoundButton from '../../SoundButton'
import { Choices } from '../../StartScreen'
import { RED, applyMove, current, notation, play, result } from './rules.mjs'
import { createPuzzle, defend, refute, samePlace, solutions } from './puzzle.mjs'
import { PUZZLES } from './puzzles.mjs'
import Table, { REASONS, moveSounds } from './Table'

export const LENGTHS = [2, 3]
const listOf = length => PUZZLES.filter(p => p.moves === length)

// Thế đã giải lưu theo bàn cờ: 2 là tự giải ngay lần đầu, 1 là có đi sai hoặc xem gợi ý.
const doneKey = player => JSON.stringify(['xiangqi-puzzles', player.type, player.name])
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
    <Choices title="Đỏ chiếu hết trong" value={length} onChange={onLength}
      options={LENGTHS.map(n => [n, n + ' nước', `Đã giải ${listOf(n).filter(p => done[p.fen]).length}/${listOf(n).length}`])}/>
    <Choices title="Chọn thế" columns={6} value={index} onChange={onIndex}
      options={listOf(length).map((p, i) => [i, i + 1, done[p.fen] === 2 ? '★' : done[p.fen] ? '✓' : '·'])}/>
    <p><a href="/thu-thach/xiangqi">📅 Giải thế hôm nay</a> để lấy sao và so hạng với mọi người.</p>
  </>
}

export default function Puzzle({ length, index, player, sound, face, faceButton, playing, next }) {
  const puzzle = listOf(length)[index]
  const [game, setGame] = useState(() => createPuzzle(puzzle))
  const [note, setNote] = useState('')
  const [hint, setHint] = useState(null)
  const [helped, setHelped] = useState(false) // Đã đi sai hoặc xem gợi ý.
  const timer = useRef(0)
  const pos = current(game), over = result(game), left = length - Math.floor(game.moves.length / 2)
  const myTurn = !over && pos.turn === RED
  playing.current = game.moves.length > 0 && !over

  useEffect(() => {
    if (over || pos.turn === RED) return
    // Nước đỡ đầu của thế 3 nước đã tính sẵn vì tìm lâu hơn.
    timer.current = setTimeout(() => {
      const after = play(game, game.moves.length === 1 && puzzle.reply ? { from: puzzle.reply[0], to: puzzle.reply[1] } : defend(pos, left))
      moveSounds(sound, after, result(after))
      setGame(after)
    }, 550)
    return () => clearTimeout(timer.current)
  }, [game])

  function go(move) {
    setHint(null)
    const out = refute(pos, move, left)
    if (out) {
      const text = notation(applyMove(pos, move), out)
      setNote(left === 1 ? `${notation(pos, move)} chưa chiếu hết, Đen còn đi được ${text}. Thử nước khác.` : `${notation(pos, move)} chưa đủ, Đen đỡ bằng ${text}. Thử nước khác.`)
      setHelped(true)
      sound.play('miss')
      return
    }
    setNote('')
    const after = play(game, move), end = result(after)
    moveSounds(sound, after, end)
    setGame(after)
    if (!end) return
    sound.play('win', 0.15)
    const done = readDone(player)
    save(doneKey(player), JSON.stringify({ ...done, [puzzle.fen]: Math.max(done[puzzle.fen] || 0, helped ? 1 : 2) }))
  }
  function askHint() {
    const [from, to] = game.moves.length ? Object.values(solutions(pos, left)[0]) : puzzle.key
    setHelped(true)
    // Lần đầu chỉ khoanh quân cần đi, lần sau chỉ cả nước.
    const full = hint && samePlace(hint, { from, to: -1 })
    setHint({ from, to: full ? to : -1 })
    setNote(full ? 'Nước cần đi là ' + notation(pos, { from, to }) + '.' : 'Quân cần đi được khoanh trên bàn cờ.')
  }
  function again() {
    setGame(createPuzzle(puzzle))
    setNote('')
    setHint(null)
  }

  return <Table game={game} over={over} face={face} flipped={false} active={myTurn} hint={hint}
    nameOf={side => side === RED ? player.nick + ' (Đỏ)' : 'Bên Đen'}
    status={over ? 'Giải được rồi!' : myTurn ? `Chiếu hết trong ${left} nước` : 'Đen đang chống đỡ…'}
    detail={over ? `${REASONS[over.reason]}. ${helped ? 'Lần sau thử tự giải ngay từ nước đầu nhé.' : '★ Tự giải đúng ngay lần đầu.'}`
      : note || (!game.moves.length && `Thế ${index + 1} · Bạn cầm Đỏ, đi trước.`)}
    onMove={go}
    lead={over && <button type="button" className="primary xq-wide" onClick={next}>Thế tiếp theo ▶</button>}>
    <button type="button" disabled={!myTurn} onClick={askHint}>💡 Gợi ý</button>
    <button type="button" disabled={!game.moves.length} onClick={again}>↻ Làm lại</button>
    {faceButton}
    <SoundButton sound={sound}/>
    {!over && <button type="button" onClick={next}>Bỏ qua ▶</button>}
  </Table>
}
