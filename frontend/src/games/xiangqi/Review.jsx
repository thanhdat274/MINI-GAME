import React, { useEffect, useMemo, useState } from 'react'
import { analyse } from '../analyse.mjs'
import { RED, BLACK, current, notation, result } from './rules.mjs'
import { MARKS, chance, finalScore, inspect, judge, sideOf, verdict } from './review.mjs'
import Table, { REASONS, sideName } from './Table'

// Xem lại ván đã xong: biểu đồ thế trận, loại của từng nước và nước nên đi thay cho nước sai.
export default function Review({ game, over, me, nameOf, flipped, face, faceButton, onClose }) {
  const total = game.moves.length
  const [scores, setScores] = useState({})
  const [at, setAt] = useState(total)
  const [better, setBetter] = useState(false)
  const [turned, setTurned] = useState(false)

  useEffect(() => {
    setScores({})
    const clean = { ...game, resigned: 0, agreed: false }, end = result(clean)
    const jobs = game.positions.map((_, ply) => ({
      ply, played: game.moves[ply] && { from: game.moves[ply].from, to: game.moves[ply].to },
      game: { ...clean, positions: game.positions.slice(0, ply + 1), moves: game.moves.slice(0, ply) }
    }))
    if (end) {
      jobs.pop()
      setScores({ [total]: { score: finalScore(end, current(game).turn), move: null } })
    }
    return analyse(jobs, () => new Worker(new URL('./worker.mjs', import.meta.url), { type: 'module' }),
      job => inspect({ ...job, time: 60 }), data => setScores(all => ({ ...all, [data.ply]: data })))
  }, [game])

  const marks = useMemo(() => game.moves.map((move, i) =>
    scores[i] && scores[i + 1] ? judge(move, scores[i], scores[i + 1], game.moves[i - 1]) : null), [scores, game])
  const ready = Object.keys(scores).length, done = ready > total
  const go = ply => { setBetter(false); setAt(Math.max(0, Math.min(total, ply))) }
  const wrong = i => ['soft', 'wrong', 'blunder'].includes(marks[i])
  const mark = at ? marks[at - 1] : null, before = scores[at - 1], here = scores[at]
  const advice = at && before?.move && wrong(at - 1) ? notation(game.positions[at - 1], before.move) : null
  const errors = marks.map((_, i) => i + 1).filter(ply => wrong(ply - 1))
  const nextError = errors.find(ply => ply > at) ?? errors[0]
  // Bên Đỏ luôn đi trước, trừ khi ván có chấp quân cho bên khác đi trước.
  const first = game.positions[0].turn === RED ? 0 : 1
  const side = ply => sideOf(ply + first)
  const count = (who, key) => marks.filter((m, i) => m === key && side(i) === who).length
  const red = ply => chance(scores[ply].score * side(ply))
  const points = Array.from({ length: total + 1 }, (_, ply) => ply).filter(ply => scores[ply])
  const x = ply => ply / Math.max(1, total) * 300
  const atEnd = at === total

  return <Table game={game} me={me} over={over} face={face} flipped={flipped !== turned} active={false} nameOf={nameOf}
    review={{ at, go, marks, shown: better ? at - 1 : at }} hint={better ? before.move : null}
    status={!at ? 'Thế cờ ban đầu' : `${Math.ceil(at / 2)}${at % 2 ? '.' : '…'} ${game.moves[at - 1].text}${mark ? ' · ' + MARKS[mark].name : ''}`}
    detail={better ? `Nước nên đi là ${advice}, được khoanh trên bàn cờ.`
      : [mark && !(atEnd && over.reason === 'mate') && MARKS[mark].text, here && verdict(here.score, side(at)) + '.',
        atEnd && REASONS[over.reason] + '.'].filter(Boolean).join(' ')}
    lead={<div className="xq-review">
      {!done && <label>Đang chấm {ready}/{total + 1} thế cờ<progress max={total + 1} value={ready}/></label>}
      {advice && <button type="button" className="xq-better" aria-pressed={better} onClick={() => setBetter(!better)}>
        {better ? 'Trở lại nước đã đi' : `Nên đi ${advice}: xem trên bàn`}</button>}
      <svg viewBox="0 0 300 60" preserveAspectRatio="none" role="img" aria-label="Biểu đồ thế cờ, càng cao Đỏ càng hơn"
        onClick={e => { const box = e.currentTarget.getBoundingClientRect(); go(Math.round((e.clientX - box.left) / box.width * total)) }}>
        <rect width="300" height="60" fill="#3a3266"/>
        {points.length > 1 && <path fill="#ff8f8f" d={`M${x(points[0])} 60` + points.map(ply => `L${x(ply)} ${60 - red(ply) * 0.6}`).join('') + `L${x(points.at(-1))} 60z`}/>}
        <path stroke="#fffdf6" strokeDasharray="4 4" d="M0 30h300"/>
        <path stroke="#ffc93c" strokeWidth="2" d={`M${x(at)} 0v60`}/>
      </svg>
    </div>}
    extra={<table className="xq-score">
      <thead><tr><th>Kết quả chấm</th><th>{sideName(RED)}</th><th>{sideName(BLACK)}</th></tr></thead>
      <tbody>{Object.entries(MARKS).map(([key, { icon, name }]) => <tr key={key}>
        <td><i className={'xq-mark ' + key}>{icon}</i>{name}</td><td>{count(RED, key)}</td><td>{count(BLACK, key)}</td></tr>)}</tbody>
    </table>}>
    <button type="button" disabled={!errors.length} onClick={() => go(nextError)}>Nước sai kế tiếp</button>
    <button type="button" onClick={() => setTurned(!turned)}>Xoay bàn</button>
    {faceButton}
    <button type="button" onClick={onClose}>Đóng xem lại</button>
  </Table>
}
