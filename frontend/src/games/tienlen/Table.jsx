import React, { useEffect, useRef, useState } from 'react'
import SoundButton from '../../SoundButton'
import Card from './Card'
import { comboName, instantName, lawOf, legalMoves, viewOf, whyNot } from './rules.mjs'
import { botCall, botMove } from './bot.mjs'

// Bàn chơi dùng chung cho đấu máy và phòng online. Người xem luôn là ghế 0.
// Lượt đi ngược chiều kim đồng hồ như ngoài đời: người kế ngồi bên phải.
const places = { 2: ['me', 'top'], 3: ['me', 'right', 'left'], 4: ['me', 'right', 'top', 'left'] }
const ranks = ['Về nhất', 'Về nhì', 'Về ba']
// Viết thường chữ đầu, trừ tên lá như 'A bích'.
const lower = name => name[1] === ' ' ? name : name[0].toLowerCase() + name.slice(1)
export const signed = n => (n > 0 ? '+' : '') + n
const narrow = '(max-width:560px) and (orientation:portrait)'

function useNarrow() {
  const [on, setOn] = useState(() => matchMedia(narrow).matches)
  useEffect(() => {
    const list = matchMedia(narrow), change = () => setOn(list.matches)
    list.addEventListener('change', change)
    return () => list.removeEventListener('change', change)
  }, [])
  return on
}

// Lúc hỏi báo sâm: act('sam') để báo, act(null) để không báo.
// people: {name, icon} theo ghế, không có icon thì hiện chữ đầu của tên. act(cards) để đánh, act(null) để bỏ lượt.
// clock: {limit, left} tính bằng mili giây, chỉ có ở phòng online.
export default function Table({ game, seen, people, title, round, sound, act, exit, talk, busy, clock, alert, children }) {
  const [picked, setPicked] = useState([])
  const [error, setError] = useState('')
  const hintAt = useRef(0)
  const twoRows = useNarrow()
  const { turn, move, phase, last, top } = game, over = phase === 'over', caller = game.sam ?? null

  useEffect(() => {
    setError('')
    hintAt.current = 0
    setPicked(old => old.filter(card => game.hands[0].includes(card)))
    if (over) sound.play(game.result.winner === 0 ? 'win' : 'miss')
    else if (last) sound.play(last.type === 'chop' ? 'match' : 'flip')
  }, [phase, move, game.round])

  const seatName = seat => seat === 0 ? 'Bạn' : people[seat].name
  const myTurn = !over && turn === 0, mine = myTurn && !busy
  const asking = !over && (game.asking ?? null) !== null, askMe = asking && turn === 0
  const blocked = myTurn && !asking && !legalMoves(game).length
  function throwCards() {
    const reason = whyNot(game, picked, 0)
    if (reason) { setError(reason); sound.play('miss'); return }
    act(picked)
  }
  function skip() { setPicked([]); act(null) }
  function hint() {
    const best = botMove(viewOf(game, 0, seen), 2), same = (a, b) => a.join() === b.join()
    const list = legalMoves(game).map(m => m.cards).sort((a, b) => b.length - a.length || a.at(-1) - b.at(-1))
    const order = best ? [best, ...list.filter(cards => !same(cards, best))] : list
    if (!order.length) { setError('Không có bài chặn được, hãy bỏ lượt.'); return }
    setError(best || !top ? '' : 'Nên bỏ lượt để giữ bài đẹp. Bấm Đánh nếu vẫn muốn chặn.')
    setPicked(order[hintAt.current++ % order.length])
  }
  const toggle = card => { setError(''); setPicked(old => old.includes(card) ? old.filter(c => c !== card) : [...old, card]) }

  const keys = useRef()
  keys.current = { mine: mine && !asking, throwCards, skip, hint, canPass: Boolean(top) }
  useEffect(() => {
    const press = e => {
      const k = keys.current
      if (!k.mine || e.repeat || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || e.target.closest('input,select,textarea')) return
      if (e.key === 'Enter') { if (e.target.closest('button:not(.tl-pick)')) return; e.preventDefault(); k.throwCards() }
      else if (e.code === 'KeyB' && k.canPass) k.skip()
      else if (e.code === 'KeyH') k.hint()
      else if (e.key === 'Escape') setPicked([])
    }
    window.addEventListener('keydown', press)
    return () => window.removeEventListener('keydown', press)
  }, [])

  const spots = places[game.count], hand = game.hands[0], half = Math.ceil(hand.length / 2)
  const rows = twoRows && hand.length > 7 ? [hand.slice(0, half), hand.slice(half)] : [hand]
  const status = seat => over ? '' : seat === caller ? 'Báo sâm' : game.foul?.includes(seat) ? 'Về bằng heo' : game.out.includes(seat) ? ranks[game.out.filter(s => !game.foul?.includes(s)).indexOf(seat)] : turn === seat ? 'Đang nghĩ…' : game.passed[seat] ? 'Bỏ lượt' : ''
  const news = asking ? seatName(turn) + ' đang nghĩ có báo sâm không.' : last?.type === 'sam' ? seatName(last.seat) + ' báo sâm và đánh trước.' : !last ? (game.need !== null && turn === 0 ? 'Bạn giữ lá nhỏ nhất nên đánh trước.' : seatName(turn) + ' đánh trước.')
    : last.type === 'pass' ? seatName(last.seat) + ' bỏ lượt.'
    : seatName(last.seat) + (last.type === 'chop' ? ' chặt ' + (last.victim === 0 ? 'bạn' : seatName(last.victim)) + ' bằng ' : ' đánh ') + lower(comboName(last.combo)) + '.'
  const tip = error || alert || (askMe ? 'Báo sâm? Về mà không ai chặn được thì mỗi người còn lại bị trừ 20 điểm, bị chặn thì bạn bị trừ điểm thay cả bàn.' : myTurn && caller !== null && caller !== 0 && !blocked ? 'Phải chặn ' + seatName(caller) + ' ngay!' : game.out.includes(0) ? 'Bạn đã hết bài, chờ các bạn khác đánh nốt.' : !myTurn ? news
    : blocked ? 'Không có bài chặn được.' : !top ? (last ? 'Bạn được ra bài mới.' : news) : 'Tới lượt bạn. Chặn ' + lower(comboName(top.combo)) + '.')
  const timer = seat => clock && !over && turn === seat && <span className="tl-time" aria-hidden="true"><i key={game.round + ':' + move}
    ref={el => { if (el && !el.style.animationDuration) { el.style.animationDuration = clock.limit + 'ms'; el.style.animationDelay = Math.min(0, clock.left - clock.limit) + 'ms' } }}/></span>

  return <main className={'tl tl-n' + game.count}>
    <div className="tl-bar">
      {exit}
      <span>{title}</span>
      <b>{round}</b>
      <SoundButton sound={sound}/>
    </div>
    <section className="tl-mat" aria-label="Bàn chơi">
      {spots.map((spot, seat) => seat > 0 && <div key={seat} className="tl-seat" data-spot={spot} data-turn={(!over && turn === seat) || undefined} data-off={(game.passed[seat] || game.out.includes(seat)) || undefined}>
        <span className="tl-face" aria-hidden="true">{people[seat].icon || <i data-seat={seat}>{[...people[seat].name.replace(/^@/, '').trim()][0]?.toUpperCase()}</i>}</span>
        <div className="tl-who"><b title={people[seat].name}>{people[seat].name}</b><small>{signed(game.scores[seat])} điểm</small></div>
        <span className="tl-left" aria-label={'Còn ' + game.hands[seat].length + ' lá'} data-low={game.hands[seat].length < 3 || undefined}>{game.hands[seat].length}</span>
        <i className="tl-status">{status(seat)}</i>
        {talk?.(seat) && <q key={move} className="tl-talk">{talk(seat)}</q>}
        {timer(seat)}
      </div>)}
      <div className="tl-pile">
        {game.pile.map((item, i) => <div key={game.round + ':' + item.cards.join()} className="tl-throw" data-from={spots[item.seat]} data-old={i < game.pile.length - 1 || undefined}
          style={{ '--n': item.cards.length, '--tilt': (item.cards[0] % 5 - 2) * 2 + 'deg' }}>{item.cards.map(card => <span key={card}><Card card={card}/></span>)}</div>)}
        {!game.pile.length && !over && <p>{asking ? 'Ai báo sâm?' : myTurn ? 'Bạn ra bài' : 'Chờ ' + seatName(turn) + ' ra bài'}</p>}
        {last?.type === 'chop' && !over && <strong key={move} className="tl-chop" aria-hidden="true">CHẶT!</strong>}
        {last?.type === 'sam' && !over && <strong key={move} className="tl-chop" aria-hidden="true">BÁO SÂM!</strong>}
      </div>
    </section>
    <section className="tl-mine" data-turn={myTurn || undefined} aria-label="Bài của bạn">
      <div className="tl-tip"><p role="status" data-error={error || alert ? '' : undefined}>{tip}</p><span>{signed(game.scores[0])} điểm</span></div>
      {rows.map((row, i) => <div className="tl-hand" key={i} style={{ '--n': row.length }}>{row.map(card =>
        <button key={card} className="tl-pick" aria-pressed={picked.includes(card)} onClick={() => toggle(card)}><Card card={card}/></button>)}</div>)}
      {askMe ? <div className="tl-actions">
        <button disabled={busy} onClick={() => act(null)}>Không báo</button>
        <button disabled={busy} onClick={() => setError(botCall(viewOf(game, 0, seen), 2) ? 'Bài này đáng báo sâm.' : 'Bài này dễ bị chặn, không nên báo.')}>💡 Gợi ý</button>
        <button className="primary" disabled={busy} onClick={() => act('sam')}>Báo sâm</button>
      </div> : <div className="tl-actions">
        <button disabled={!mine || asking || !top} data-main={blocked || undefined} onClick={skip} title="Bỏ lượt (B)">Bỏ lượt</button>
        <button disabled={!mine || asking || blocked} onClick={hint} title="Gợi ý (H)">💡 Gợi ý</button>
        <button className="primary" disabled={!mine || asking || !picked.length} onClick={throwCards} title="Đánh (Enter)">Đánh{picked.length > 1 ? ' ' + picked.length + ' lá' : ''}</button>
      </div>}
      {timer(0)}
    </section>
    {over && children}
  </main>
}

// Kết quả ván. total: xếp theo tổng điểm cả trận thay vì thứ hạng ván này.
export function Result({ game, people, title, total, children }) {
  const { order, gain, notes, instant, frozen = [], foul = [], sam, winner } = game.result, white = lawOf(game) === 'sam' ? 'ăn trắng' : 'tới trắng'
  const box = useRef(), seatName = seat => seat === 0 ? 'Bạn' : people[seat].name
  useEffect(() => { box.current.querySelector('.primary')?.focus({ preventScroll: true }) }, [])
  const by = list => game.hands.map((_, i) => i).sort((a, b) => list[b] - list[a])
  return <div className="tl-over"><section ref={box} aria-label="Kết quả ván">
    <h2>{title || (instant ? seatName(winner) + ' ' + white + '!' : sam ? seatName(sam.seat) + (sam.win ? ' báo sâm thành công!' : ' báo sâm hụt, bị trừ điểm') : winner === 0 ? 'Bạn về nhất!' : seatName(winner) + ' về nhất')}</h2>
    {instant && <p>{instantName(instant)}</p>}
    <ol>{(total ? by(game.scores) : instant ? by(gain) : order).map(seat =>
      <li key={seat} data-me={seat === 0 || undefined}>
        <b title={seatName(seat)}>{seatName(seat)}{frozen.includes(seat) && <small> · cóng</small>}{foul.includes(seat) && <small> · về bằng heo</small>}</b>
        <span className="tl-rest">{(instant && seat !== winner ? [] : game.hands[seat]).map(card => <Card key={card} card={card} small/>)}</span>
        <em data-up={gain[seat] > 0 || undefined}>{signed(gain[seat])}</em><strong>{signed(game.scores[seat])}</strong>
      </li>)}</ol>
    {notes.length > 0 && <p className="tl-notes">{notes.map((n, i) => <span key={i}>{n.why === 'chop' ? seatName(n.to) + ' chặt ' + seatName(n.from) : seatName(n.from) + ' thối bài, bị trừ điểm cho ' + seatName(n.to)}: {n.amount} điểm</span>)}</p>}
    {children}
  </section></div>
}
