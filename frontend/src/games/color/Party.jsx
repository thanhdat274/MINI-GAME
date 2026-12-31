import React, { useEffect, useRef, useState } from 'react'
import { askUser } from '../../ask'
import Studio from './Studio'
import { TURN_CELLS, TURN_TIME, createParty, leader, painted, partyPaint, passTurn, seatColors } from './rules.mjs'

export function Scores({ names, scores, turn, winner }) {
  return <ul className="tm-scores">{names.map((name, i) => <li key={i} className={i === turn ? 'tm-turn' : ''} style={{ '--seat': seatColors[i] }}>
    <i/>{winner === i ? '🏆 ' : ''}{name}<b>{scores[i]}</b></li>)}</ul>
}

export default function Party({ pic, n, sound, exit, again, another }) {
  const [game, setGame] = useState(() => createParty(pic, n)), [waiting, wait] = useState(false), [left, setLeft] = useState(TURN_TIME), [why, say] = useState('')
  const latest = useRef(game), until = useRef(0), names = Array.from({ length: n }, (_, i) => 'Người ' + (i + 1))
  const put = next => { latest.current = next; setGame(next) }
  function pass(reason) {
    say(reason)
    put(passTurn(latest.current))
    wait(true)
  }
  useEffect(() => {
    if (waiting || game.end) return
    until.current = performance.now() + TURN_TIME
    setLeft(TURN_TIME)
    const timer = setInterval(() => {
      const rest = until.current - performance.now()
      setLeft(Math.max(0, rest))
      if (rest <= 0) { clearInterval(timer); pass('Hết giờ') }
    }, 100)
    return () => clearInterval(timer)
  }, [waiting, game.turn, game.end])
  useEffect(() => { if (game.end) { sound.play('win'); window.scrollTo(0, 0) } }, [game.end])
  function onPaint([i], color) {
    if (waiting) return 'stop'
    const before = latest.current, { status, game: next } = partyPaint(pic, before, i, color)
    if (status === 'miss') pass('Tô sai')
    if (status === 'ok') {
      put(next)
      if (!next.end && next.used >= TURN_CELLS) { sound.play('flip'); pass('Đủ ' + TURN_CELLS + ' ô'); return 'stop' }
    }
    return status
  }
  const winner = game.end ? leader(game.scores) : -1
  return <Studio {...{ pic, sound, onPaint }} board={game.board} owners locked={waiting}
    top={<><div className={left < 4000 && !waiting ? 'tm-hot' : ''}>Giờ<b>{Math.ceil(left / 1000)}</b></div><div>Lượt này<b>{game.used}/{TURN_CELLS}</b></div></>}
    note={<Scores names={names} scores={game.scores} turn={game.turn}/>}
    cover={waiting && <div><p>{why}</p><h2 style={{ color: seatColors[game.turn] }}>Đến lượt {names[game.turn]}</h2>
      <button className="primary" autoFocus onClick={() => wait(false)}>Tô thôi!</button></div>}
    exit={['⚙ Đổi chế độ · Cùng máy', async () => { if (game.end || !painted(game.board) || await askUser('Bỏ ván đang chơi?')) exit() }]}
    result={game.end && <><h2>{winner < 0 ? '🤝 Hòa nhau!' : '🏆 ' + names[winner] + ' thắng!'}</h2>
      <Scores names={names} scores={game.scores} winner={winner}/>
      <button className="primary" onClick={again}>Chơi lại</button><button onClick={another}>Tranh khác</button></>}/>
}
