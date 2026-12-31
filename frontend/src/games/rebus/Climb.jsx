import { finishGame } from '../../results'
import { askUser } from '../../ask'
import React, { useMemo, useState } from 'react'
import { read, save } from '../../storage'
import { Answer, Board, Confetti, Picture, Stars, useStage } from './Play'
import { byId, board as makeBoard, cleanProgress, extraTiles, isRight, levels, openIds, openOrder, packOf, starsFor, totalStars, unitAt } from './rules.mjs'

const PAGE = 20
const NONE = { clue: false, trim: false, open: 0 }
const spent = help => Number(help.clue) + Number(help.trim) + help.open
const load = key => { try { return JSON.parse(read(key)) || {} } catch { return {} } }

export const doneKeyOf = player => JSON.stringify(['rebus-v1', player.type, player.name])

// Vượt ải: mỗi câu tối đa 3 sao, mỗi gợi ý mất 1 sao nhưng giải được thì luôn còn ít nhất 1 sao.
export default function Climb({ player, sound, level }) {
  const doneKey = doneKeyOf(player), helpKey = JSON.stringify(['rebus-help', player.type, player.name])
  const [done, setDone] = useState(() => cleanProgress(read(doneKey)))
  // Gợi ý đã dùng được lưu lại, tải lại trang không lấy lại được sao.
  const [helps, setHelps] = useState(() => load(helpKey))
  const nextIn = (level, from = done) => packOf(level).find(p => !(p.id in from))?.id || packOf(level)[0].id
  const [id, setId] = useState(() => nextIn(level))
  const [misses, setMisses] = useState(0)
  const [fresh, setFresh] = useState('') // Câu vừa giải xong, để chỉ ăn mừng một lần.
  const stage = useStage(id)
  const puzzle = byId.get(id), pack = packOf(puzzle.level), opened = openIds(puzzle.level, done)
  const board = useMemo(() => makeBoard(puzzle), [id])
  const help = { ...NONE, ...helps[id] }, solved = id in done
  const cells = board.sizes.reduce((a, b) => a + b, 0)

  // Bản đồ câu chia trang 20 câu để không phải cuộn.
  const at = Math.floor(pack.findIndex(p => p.id === id) / PAGE), [turn, setTurn] = useState(null)
  const page = turn ?? at, pages = Math.ceil(pack.length / PAGE)
  function go(next) { setTurn(null); setId(next); setMisses(0); setFresh('') }
  function finish(stars) {
    finishGame('rebus', stars ? 1 : -1)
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
  async function giveUp() {
    if (await askUser('Xem đáp án thì câu này được 0 sao. Bạn chắc chứ?')) { finish(0); sound.play('miss') }
  }
  async function reset() {
    if (!await askUser(`Xóa toàn bộ sao bậc ${levels.find(l => l.id === puzzle.level).name} để chơi lại từ đầu?`)) return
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
          : <p><b>Bạn đã đi hết bậc này. Bấm Đổi chế độ để chọn bậc khác hoặc thử Tính giờ!</b></p>}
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
      <p><b>{pack.length - left}/{pack.length}</b> câu · <b>★ {totalStars(done, puzzle.level)}/{pack.length * 3}</b></p>
      <ol>{pack.map((p, i) => [p, i]).slice(page * PAGE, page * PAGE + PAGE).map(([p, i]) => <li key={p.id}><button disabled={!opened.has(p.id)} aria-current={p.id === id ? 'step' : undefined} className={p.id in done ? 'done' : ''}
        aria-label={`Câu ${i + 1}${p.id in done ? ', ' + done[p.id] + ' sao' : opened.has(p.id) ? '' : ', chưa mở'}`} onClick={() => go(p.id)}>
        {opened.has(p.id) ? i + 1 : '🔒'}{p.id in done && <small>{'★'.repeat(done[p.id]) || '–'}</small>}</button></li>)}</ol>
      {pages > 1 && <div className="rebus-pages"><button aria-label="Trang trước" disabled={!page} onClick={() => setTurn(page - 1)}>◀</button><b>{page * PAGE + 1}–{Math.min(pack.length, page * PAGE + PAGE)}</b><button aria-label="Trang sau" disabled={page >= pages - 1} onClick={() => setTurn(page + 1)}>▶</button></div>}
      <button className="rebus-reset" disabled={left === pack.length} onClick={reset}>Chơi lại bậc này</button>
    </aside>
  </div>
}
