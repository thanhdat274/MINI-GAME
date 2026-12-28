import React, { useEffect, useMemo, useRef, useState } from 'react'
import { read, save } from '../../storage'
import { Board, Confetti, Icon, Picture, upper, useStage } from './Play'
import { isSign } from './puzzles.mjs'
import { BLITZ, blitzPoints, blitzQueue, board as makeBoard, isRight } from './rules.mjs'

const fresh = () => ({ queue: blitzQueue(), at: 0, left: BLITZ.seconds * 1000, score: 0, combo: 0, log: [], status: 'play' })

// Tính giờ: đúng được cộng giây, bỏ qua bị trừ giây. Hết giờ thì dừng.
export default function Blitz({ player, sound }) {
  const key = JSON.stringify(['rebus-blitz', player.type, player.name])
  const [run, setRun] = useState(null)
  const [misses, setMisses] = useState(0)
  const [best, setBest] = useState(() => Number(read(key)) || 0)
  const before = useRef(best)
  const status = run?.status, puzzle = run?.queue[run.at]
  const stage = useStage(status === 'play' ? puzzle.id : null)
  const board = useMemo(() => puzzle && makeBoard(puzzle), [puzzle])

  useEffect(() => {
    if (status !== 'play') return
    let last = performance.now()
    const timer = setInterval(() => {
      const now = performance.now(), passed = now - last
      last = now
      setRun(r => r.status !== 'play' ? r : { ...r, left: Math.max(0, r.left - passed), status: r.left > passed ? 'play' : 'over' })
    }, 200)
    const hide = () => { if (document.hidden) setRun(r => r.status === 'play' ? { ...r, status: 'pause' } : r) }
    document.addEventListener('visibilitychange', hide)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', hide) }
  }, [status])
  useEffect(() => {
    if (status !== 'over') return
    sound.play(run.score > before.current ? 'win' : 'miss')
    if (run.score > best) { setBest(run.score); save(key, String(run.score)) }
  }, [status])

  function start() {
    before.current = best
    setMisses(0)
    setRun(fresh())
    sound.play('flip')
  }
  function next(right) {
    const combo = right ? run.combo + 1 : 0
    const left = Math.max(0, run.left + (right ? BLITZ.right : -BLITZ.skip) * 1000), at = run.at + 1
    setMisses(0)
    setRun({ ...run, at, combo, left, score: run.score + (right ? blitzPoints(puzzle.level, run.combo) : 0), log: [...run.log, { puzzle, right, points: right ? blitzPoints(puzzle.level, run.combo) : 0 }],
      status: left && at < run.queue.length ? 'play' : 'over' })
  }
  function answer(text) {
    if (status !== 'play') return
    if (isRight(puzzle, text)) { sound.play('match'); next(true) }
    else { sound.play('miss'); setMisses(n => n + 1); setRun({ ...run, combo: 0 }) }
  }

  if (!run) return <section className="rebus-card">
    <h2>⏱️ {BLITZ.seconds} giây đuổi chữ</h2>
    <p>Giải càng nhiều hình càng tốt. Mỗi câu đúng cộng {BLITZ.right} giây, bỏ qua mất {BLITZ.skip} giây. Đúng liên tiếp được thêm điểm. Gợi ý nghĩa luôn hiện sẵn.</p>
    <p>Kỷ lục của bạn: <b>{best} điểm</b></p>
    <button className="primary" onClick={start}>▶ Bắt đầu</button>
  </section>
  if (status === 'over') {
    const right = run.log.filter(l => l.right).length
    return <section className="rebus-card">
      {run.score > before.current && <Confetti many/>}
      <h2>{run.score > before.current ? '★ Kỷ lục mới!' : 'Hết giờ!'}</h2>
      <p className="rebus-big">{run.score} điểm</p><p>Giải được {right} câu, bỏ qua {run.log.length - right} câu. Kỷ lục: {best} điểm.</p>
      <button className="primary" onClick={start}>Chơi lại</button>
      <ul className="rebus-log">{[...run.log, ...(run.at < run.queue.length ? [{ puzzle, right: false }] : [])].map(({ puzzle: p, right }) => <li key={p.id} className={right ? 'right' : ''}>
        <span aria-hidden="true">{p.parts.map((x, i) => isSign(x.icon) ? x.icon === '…' ? '?' : x.icon : <Icon key={i} icon={x.icon}/>)}</span><b>{right ? '✓' : '✗'} {upper(p.answer)}</b></li>)}</ul>
    </section>
  }
  const last = run.log.at(-1)
  return <section className="rebus-stage" ref={stage}>
    <div className="rebus-stats"><div className={run.left < 15000 ? 'low' : ''}>Thời gian<b>{Math.ceil(run.left / 1000)}</b></div><div>Điểm<b>{run.score}</b></div><div className={run.combo > 1 ? 'hot' : ''}>Liên tiếp<b key={run.combo}>{run.combo > 1 && '🔥'}×{run.combo}</b></div></div>
    {status === 'pause' ? <div className="rebus-card"><h2>Đang tạm dừng</h2><button className="primary" onClick={() => setRun({ ...run, status: 'play' })}>▶ Tiếp tục</button></div> : <>
      {last?.right && <p key={run.at} className="rebus-gain" aria-hidden="true">+{last.points}{run.combo > 1 && ` · 🔥 ×${run.combo}`}</p>}
      <Picture key={puzzle.id} scene={puzzle.scene} icons={puzzle.parts.map(p => p.icon)}/>
      <p className="rebus-clue">💡 {puzzle.hint}.</p>
      <Board id={puzzle.id} board={board} misses={misses} onAnswer={answer}/>
      <div className="rebus-helps"><button onClick={() => { sound.play('flip'); next(false) }}>⏭ Bỏ qua (−{BLITZ.skip} giây)</button><button onClick={() => setRun({ ...run, status: 'pause' })}>⏸ Tạm dừng</button></div>
      <p className="rebus-note" role="status">{last && (last.right ? '✓ ' : 'Câu vừa bỏ qua: ') + upper(last.puzzle.answer)}</p>
    </>}
  </section>
}
