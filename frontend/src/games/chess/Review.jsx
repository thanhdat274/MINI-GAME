import React, { useEffect, useMemo, useState } from 'react'
import { current, legalMoves, play, result, undo, WHITE, BLACK } from './rules.mjs'
import { MARKS, chance, finalScore, inspect, judge, verdict } from './review.mjs'
import Table, { REASONS, sideName } from './Table'

// Chấm song song nhiều thế cờ nhưng luôn chừa lại nhân cho trang.
function analyse(game, report) {
  const jobs = game.positions.map((pos, ply) => {
    const played = game.moves[ply]
    return { ply, pos, played: played ? { from: played.from, to: played.to, promo: played.promo } : null }
  }).filter(({ pos }) => legalMoves(pos).length)
  const workers = []
  let stopped = false
  const one = worker => {
    const job = jobs.shift()
    if (!job) return worker.terminate()
    worker.onmessage = ({ data }) => { if (!stopped) { report(data); one(worker) } }
    worker.onerror = () => {
      worker.terminate()
      if (!stopped) report({ ply: job.ply, ...inspect({ ...job, time: 60 }) })
      if (!stopped) setTimeout(() => { if (!stopped) one(new Fallback()) })
    }
    worker.postMessage(job)
  }
  // Trình duyệt chặn worker thì chấm nhanh ngay trên trang, từng thế một.
  class Fallback {
    terminate() {}
    postMessage(job) { setTimeout(() => this.onmessage({ data: { ply: job.ply, ...inspect({ ...job, time: 60 }) } })) }
  }
  const count = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1))
  for (let i = 0; i < count; i++) {
    const worker = new Worker(new URL('./worker.mjs', import.meta.url), { type: 'module' })
    workers.push(worker)
    one(worker)
  }
  return () => { stopped = true; workers.forEach(worker => worker.terminate()) }
}

export default function Review({ game, over, nameOf, flipped, view, setView, look, onClose }) {
  const total = game.moves.length
  const [scores, setScores] = useState({})
  const [at, setAt] = useState(total)
  const [better, setBetter] = useState(false)
  const [turned, setTurned] = useState(false)

  useEffect(() => {
    setScores({})
    const end = result({ ...game, resigned: 0 })
    if (end) setScores({ [total]: { score: finalScore(end), move: null } })
    return analyse(game, data => setScores(all => all[data.ply] && data.ply === total && end ? all : { ...all, [data.ply]: data }))
  }, [game])

  const marks = useMemo(() => game.moves.map((move, i) =>
    scores[i] && scores[i + 1] ? judge(move, scores[i], scores[i + 1], game.moves[i - 1]) : null), [scores, game])
  const ready = Object.keys(scores).length, done = ready > total
  const go = ply => { setBetter(false); setAt(Math.max(0, Math.min(total, ply))) }
  useEffect(() => {
    const press = e => {
      if (e.target.closest?.('input,dialog,.chess-board')) return
      if (e.key === 'ArrowLeft') go(at - 1)
      else if (e.key === 'ArrowRight') go(at + 1)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', press)
    return () => window.removeEventListener('keydown', press)
  }, [at])

  const shown = useMemo(() => {
    const ply = better ? at - 1 : at
    return ply === total ? game : undo({ ...game, resigned: 0 }, total - ply)
  }, [game, at, better])
  const mark = at ? marks[at - 1] : null, before = scores[at - 1]
  const wrong = i => ['soft', 'wrong', 'blunder'].includes(marks[i])
  const advice = useMemo(() => {
    if (!at || !before?.move || !wrong(at - 1)) return null
    return play(undo({ ...game, resigned: 0 }, total - at + 1), before.move).moves.at(-1).san
  }, [at, before, mark])
  const errors = marks.map((_, i) => i + 1).filter(ply => wrong(ply - 1))
  const nextError = errors.find(ply => ply > at) ?? errors[0]
  const here = scores[at]
  const count = (side, key) => marks.filter((m, i) => m === key && (i % 2 ? BLACK : WHITE) === side).length
  const white = ply => scores[ply] && chance(scores[ply].score * (ply % 2 ? -1 : 1))
  const points = Array.from({ length: total + 1 }, (_, ply) => ply).filter(ply => scores[ply])
  const x = ply => ply / Math.max(1, total) * 300

  const status = !at ? 'Thế cờ ban đầu' : `${Math.ceil(at / 2)}${at % 2 ? '.' : '…'} ${game.moves[at - 1].san}` +
    (mark ? ` · ${MARKS[mark].name}` : '')
  const shownMate = at === total && over?.reason === 'mate'
  const detail = better ? `Nước nên đi là ${advice}, được tô vàng trên bàn cờ.`
    : [mark && !shownMate && MARKS[mark].text, here && verdict(here.score, at % 2 ? BLACK : WHITE) + '.',
      at === total && over && !shownMate && REASONS[over.reason] + '.'].filter(Boolean).join(' ')

  return <Table game={shown} over={at === total && !better ? over : null} view={view} setView={setView} look={look}
    flipped={flipped !== turned} active={false} nameOf={nameOf} status={status} detail={detail} quiet
    hint={better ? before.move : null} list={{ moves: game.moves, marks, at, go }}
    lead={<div className="chess-review">
      {!done && <label>Đang chấm {ready}/{total + 1} thế cờ<progress max={total + 1} value={ready}/></label>}
      {advice && <button type="button" className="chess-better" aria-pressed={better} onClick={() => setBetter(!better)}>
        {better ? 'Trở lại nước đã đi' : `Nên đi ${advice}: xem trên bàn`}</button>}
      <svg viewBox="0 0 300 60" preserveAspectRatio="none" role="img" aria-label="Biểu đồ thế cờ, càng cao Trắng càng hơn"
        onClick={e => { const box = e.currentTarget.getBoundingClientRect(); go(Math.round((e.clientX - box.left) / box.width * total)) }}>
        <rect width="300" height="60" fill="#3a3266"/>
        {points.length > 1 && <path fill="#fffdf6" d={`M${x(points[0])} 60` + points.map(ply => `L${x(ply)} ${60 - white(ply) * 0.6}`).join('') + `L${x(points.at(-1))} 60z`}/>}
        <path stroke="#7444eb" strokeDasharray="4 4" d="M0 30h300"/>
        <path stroke="#e63e64" strokeWidth="2" d={`M${x(at)} 0v60`}/>
      </svg>
      <div className="chess-steps" role="group" aria-label="Tua ván">
        <button type="button" aria-label="Về đầu ván" disabled={!at} onClick={() => go(0)}>«</button>
        <button type="button" aria-label="Nước trước" disabled={!at} onClick={() => go(at - 1)}>‹</button>
        <button type="button" aria-label="Nước sau" disabled={at === total} onClick={() => go(at + 1)}>›</button>
        <button type="button" aria-label="Đến cuối ván" disabled={at === total} onClick={() => go(total)}>»</button>
      </div>
      <table>
        <thead><tr><th>Kết quả chấm</th><th>{sideName(WHITE)}</th><th>{sideName(BLACK)}</th></tr></thead>
        <tbody>{Object.entries(MARKS).map(([key, { icon, name }]) => <tr key={key}>
          <td><i className={'chess-mark ' + key}>{icon}</i>{name}</td><td>{count(WHITE, key)}</td><td>{count(BLACK, key)}</td></tr>)}</tbody>
      </table>
    </div>}>
    <button type="button" disabled={!errors.length} onClick={() => go(nextError)}>Nước sai kế tiếp</button>
    <button type="button" onClick={() => setTurned(!turned)}>Xoay bàn</button>
    <button type="button" onClick={onClose}>Đóng xem lại</button>
  </Table>
}
