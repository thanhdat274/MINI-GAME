import React, { useMemo, useState } from 'react'
import { read, save } from '../../storage'
import { Answer, Board, Confetti, Picture, Stars, useStage } from './Play'
import { byId, board as makeBoard, cleanProgress, extraTiles, isRight, levels, openIds, openOrder, packOf, starsFor, totalStars, unitAt } from './rules.mjs'

const NONE = { clue: false, trim: false, open: 0 }
const spent = help => Number(help.clue) + Number(help.trim) + help.open
const load = key => { try { return JSON.parse(read(key)) || {} } catch { return {} } }

// Vượt ải: mỗi câu tối đa 3 sao, mỗi gợi ý mất 1 sao nhưng giải được thì luôn còn ít nhất 1 sao.
export default function Climb({ player, sound }) {
  const doneKey = JSON.stringify(['rebus-v1', player.type, player.name]), helpKey = JSON.stringify(['rebus-help', player.type, player.name])
  const [done, setDone] = useState(() => cleanProgress(read(doneKey)))
  // Gợi ý đã dùng được lưu lại, tải lại trang không lấy lại được sao.
  const [helps, setHelps] = useState(() => load(helpKey))
  const nextIn = (level, from = done) => packOf(level).find(p => !(p.id in from))?.id || packOf(level)[0].id
  const [id, setId] = useState(() => nextIn((levels.find(l => packOf(l.id).some(p => !(p.id in done))) || levels[0]).id))
  const [misses, setMisses] = useState(0)
  const [fresh, setFresh] = useState('') // Câu vừa giải xong, để chỉ ăn mừng một lần.
  const stage = useStage(id)
  const puzzle = byId.get(id), pack = packOf(puzzle.level), opened = openIds(puzzle.level, done)
  const board = useMemo(() => makeBoard(puzzle), [id])
  const help = { ...NONE, ...helps[id] }, solved = id in done
  const cells = board.sizes.reduce((a, b) => a + b, 0)

  function go(next) { setId(next); setMisses(0); setFresh('') }
  function finish(stars) {
    const next = { ...done, [id]: stars }
    setDone(next)
    save(doneKey, JSON.stringify(next))
  }
  function ask(change) {
    const next = { ...helps, [id]: { ...help, ...change } }
    setHelps(next)
    save(helpKey, JSON.stringify(next))
    sound.play('flip')
  }
  function answer(text) {
    if (solved) return
    if (!isRight(puzzle, text)) { setMisses(n => n + 1); return sound.play('miss') }
    finish(starsFor(spent(help)))
    setFresh(id)
    sound.play(pack.every(p => p.id === id || p.id in done) ? 'win' : 'match')
  }
  function giveUp() {
    if (window.confirm('Xem đáp án thì câu này được 0 sao. Bạn chắc chứ?')) { finish(0); sound.play('miss') }
  }
  function reset() {
    if (!window.confirm(`Xóa toàn bộ sao bậc ${levels.find(l => l.id === puzzle.level).name} để chơi lại từ đầu?`)) return
    const without = all => Object.fromEntries(Object.entries(all).filter(([key]) => byId.get(key)?.level !== puzzle.level))
    const [d, h] = [without(done), without(helps)]
    setDone(d); setHelps(h)
    save(doneKey, JSON.stringify(d)); save(helpKey, JSON.stringify(h))
    go(pack[0].id)
  }
  const left = pack.filter(p => !(p.id in done)).length
  const stars = Math.max(1, starsFor(spent(help)))

  return <div className="rebus-climb">
    <section className="rebus-stage" ref={stage}>
      <div className="rebus-top"><b>Câu {pack.indexOf(puzzle) + 1}</b><Stars n={solved ? done[id] : stars}/></div>
      <Picture key={id} scene={puzzle.scene} icons={puzzle.parts.map(p => p.icon)} words={solved ? puzzle.parts.map(p => p.word) : null}/>
      {solved ? <div className="rebus-answer" role="status">
        {fresh === id && <Confetti many={!left}/>}
        <small>{done[id] ? 'Chính xác!' : 'Đáp án là'}</small><Answer text={puzzle.answer}/><p>{puzzle.hint}.</p>
        {left ? <button className="primary" onClick={() => go((pack.slice(pack.indexOf(puzzle)).find(p => !(p.id in done)) || byId.get(nextIn(puzzle.level))).id)}>Câu tiếp theo →</button>
          : <p><b>Bạn đã đi hết bậc này. Hãy chọn bậc khác hoặc thử chế độ Tính giờ!</b></p>}
      </div> : <>
        <p className="rebus-clue" role="status">{help.clue ? '💡 ' + puzzle.hint + '.' : `Nhìn hình, đoán ${puzzle.level === 'kho' ? 'thành ngữ, tục ngữ' : 'từ hoặc cụm từ'} gồm ${puzzle.answer.split(' ').length} tiếng.`}</p>
        <Board key={id} id={id} board={board} misses={misses} onAnswer={answer} gone={help.trim ? extraTiles(puzzle, board.tiles) : []}
          open={openOrder(puzzle).slice(0, help.open).map(i => [i, unitAt(puzzle, i)])}/>
        <div className="rebus-helps" role="group" aria-label="Gợi ý">
          <button disabled={help.clue} onClick={() => ask({ clue: true })}>💡 Nghĩa</button>
          <button disabled={help.open >= cells - 1} onClick={() => ask({ open: help.open + 1 })}>🔓 Mở ô</button>
          <button disabled={help.trim} onClick={() => ask({ trim: true })}>🧹 Bớt mảnh</button>
          <button onClick={giveUp}>🏳️ Đáp án</button>
        </div>
        <small className="rebus-note">Mỗi gợi ý mất 1 sao. Giải được thì luôn có ít nhất 1 sao.</small>
      </>}
    </section>
    <aside className="rebus-map">
      <div className="rebus-chips" role="group" aria-label="Bậc">{levels.map(l => <button key={l.id} aria-pressed={l.id === puzzle.level} onClick={() => l.id !== puzzle.level && go(nextIn(l.id))}>{l.name}</button>)}</div>
      <p><b>{pack.length - left}/{pack.length}</b> câu · <b>★ {totalStars(done, puzzle.level)}/{pack.length * 3}</b></p>
      <ol>{pack.map((p, i) => <li key={p.id}><button disabled={!opened.has(p.id)} aria-current={p.id === id ? 'step' : undefined} className={p.id in done ? 'done' : ''}
        aria-label={`Câu ${i + 1}${p.id in done ? ', ' + done[p.id] + ' sao' : opened.has(p.id) ? '' : ', chưa mở'}`} onClick={() => go(p.id)}>
        {opened.has(p.id) ? i + 1 : '🔒'}{p.id in done && <small>{'★'.repeat(done[p.id]) || '–'}</small>}</button></li>)}</ol>
      <button className="rebus-reset" disabled={left === pack.length} onClick={reset}>Chơi lại bậc này</button>
    </aside>
  </div>
}
