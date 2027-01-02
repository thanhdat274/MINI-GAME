import React, { useEffect, useRef, useState } from 'react'
import SoundButton from '../../SoundButton'
import Card from './Card'
import { nameOf } from './rules.mjs'
import { arrange, botDrop, botTake, canDrop, canEat, lastTurn, sortPhom, sumOf, viewOf } from './phom.mjs'
import { signed } from './Table'

// Bàn Phỏm. Người xem luôn là ghế 0. act('eat'), act('draw') hoặc act(lá) để đánh.
const places = ['Nhất', 'Nhì', 'Ba', 'Bét']
export default function PhomTable({ game, people, title, round, sound, act, exit, busy, clock, alert, children }) {
  const [picked, setPicked] = useState(null), [tip, setTip] = useState('')
  const { turn, move, phase, stage, pile, last, laid } = game, over = phase === 'over'
  const hand = game.hands[0], mine = !over && turn === 0 && !busy, take = mine && stage === 'take', throwing = mine && stage === 'drop'
  const eatable = take && canEat(game, 0), final = throwing && lastTurn(game, 0)
  const name = seat => seat === 0 ? 'Bạn' : people[seat].name

  useEffect(() => {
    setTip('')
    setPicked(null)
    if (over) sound.play(game.result.winner === 0 ? 'win' : 'miss')
    else if (last) sound.play(last.type === 'eat' ? 'match' : 'flip')
  }, [phase, move, game.round])

  const plan = arrange(hand, game.eaten[0]) || { melds: [], rest: sortPhom(hand) }
  const allowed = card => throwing && canDrop(game, card, 0)
  function pick(card) {
    if (throwing && !allowed(card)) { setTip('Lá này phải giữ lại cho phỏm đã ăn.'); sound.play('miss'); return }
    setTip('')
    setPicked(picked === card ? null : card)
  }
  function hint() {
    const view = viewOf(game, 0)
    if (take) return setTip(botTake(view, 2) === 'eat' ? 'Nên ăn ' + nameOf(pile) + ' để có phỏm.' : 'Không ăn được, hãy bốc bài.')
    const card = botDrop(view, 2)
    setPicked(card)
    setTip('Nên đánh ' + nameOf(card) + '.')
  }
  const keys = useRef()
  keys.current = { take, eatable, throwing, picked, hint }
  useEffect(() => {
    const press = e => {
      const k = keys.current
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || e.target.closest('input,select,textarea')) return
      if (e.key === 'Enter' && k.throwing && k.picked !== null && !e.target.closest('button:not(.tl-pick)')) { e.preventDefault(); act(k.picked) }
      else if (e.code === 'KeyB' && k.take) act('draw')
      else if (e.code === 'KeyA' && k.eatable) act('eat')
      else if (e.code === 'KeyH' && (k.take || k.throwing)) k.hint()
    }
    window.addEventListener('keydown', press)
    return () => window.removeEventListener('keydown', press)
  }, [])

  const news = !last ? name(game.first) + ' đánh trước.' : last.type === 'eat' ? name(last.seat) + (last.chot ? ' ăn chốt ' : ' ăn ') + nameOf(last.card) + ' của ' + (last.from ? name(last.from) : 'bạn') + '.'
    : last.type === 'draw' ? name(last.seat) + ' bốc bài.' : name(last.seat) + ' đánh ' + nameOf(last.card) + (last.type === 'lay' ? (laid[last.seat].melds.length ? ' rồi hạ bài.' : ' và bị móm.') : '.')
  const say = alert || tip || (take ? (eatable ? 'Ăn được ' + nameOf(pile) + '. Ăn hoặc bốc bài.' : 'Lượt bạn. Hãy bốc một lá.') : final ? 'Lượt cuối: chọn lá để đánh, phỏm sẽ tự hạ.' : throwing ? 'Chọn một lá để đánh.' : laid[0] && !over ? 'Bạn đã hạ bài, chờ các bạn khác.' : news)
  const status = seat => over ? '' : laid[seat] ? (laid[seat].melds.length ? laid[seat].points + ' điểm' : 'Móm') : turn === seat ? (seat ? 'Đang nghĩ…' : 'Lượt bạn') : ''
  // Thanh giờ của lượt, chỉ có ở phòng online.
  const timer = seat => clock && !over && turn === seat && <span className="tl-time" aria-hidden="true"><i key={game.round + ':' + move}
    ref={el => { if (el && !el.style.animationDuration) { el.style.animationDuration = clock.limit + 'ms'; el.style.animationDelay = Math.min(0, clock.left - clock.limit) + 'ms' } }}/></span>
  const cardButton = card => <button key={card} className="tl-pick" aria-pressed={picked === card} data-eaten={game.eaten[0].includes(card) || undefined} data-held={(throwing && !allowed(card)) || undefined} onClick={() => pick(card)}><Card card={card}/></button>

  return <main className={'tl ph tl-n' + game.count}>
    <div className="tl-bar">{exit}<span>{title}</span><b>{round}</b><SoundButton sound={sound}/></div>
    <section className="tl-mat ph-mat" aria-label="Bàn chơi">
      <div className="ph-deck">
        <div className="ph-stock" aria-label={'Nọc còn ' + game.stock.length + ' lá'}><b>{game.stock.length}</b><small>Nọc</small></div>
        {pile !== null ? <div className="ph-pile" key={move} data-eat={eatable || undefined}><Card card={pile}/></div> : <div className="ph-pile ph-none"/>}
        <p>{news}</p>
      </div>
      <div className="ph-board">{people.map((_, i) => (i + 1) % game.count).map(seat => <div key={seat} className="ph-seat" data-turn={(!over && turn === seat) || undefined} data-me={seat === 0 || undefined}>
        {timer(seat)}<div className="ph-name"><span aria-hidden="true">{seat ? people[seat].icon || '👤' : '🙂'}</span><b title={name(seat)}>{name(seat)}</b><small>{signed(game.scores[seat] + (over ? 0 : game.gain[seat]))}</small><i>{status(seat) || (over ? '' : game.hands[seat].length + ' lá')}</i></div>
        <div className="ph-line" aria-label={'Bài đã đánh của ' + name(seat)}>{game.thrown[seat].map(card => <Card key={card} card={card} small/>)}</div>
        <div className="ph-line">{laid[seat] ? laid[seat].melds.map(m => <span key={m[0]} className="ph-meld">{m.map(card => <Card key={card} card={card} small/>)}</span>)
          : game.eaten[seat].length > 0 && <span className="ph-meld" aria-label="Lá đã ăn">{game.eaten[seat].map(card => <Card key={card} card={card} small/>)}</span>}</div>
      </div>)}</div>
    </section>
    <section className="tl-mine" data-turn={mine || undefined} aria-label="Bài của bạn">
      <div className="tl-tip"><p role="status" data-error={alert ? '' : undefined}>{say}</p><span>{laid[0] ? '' : 'Rác ' + sumOf(plan.rest) + ' điểm'}</span></div>
      <div className="tl-hand ph-hand" style={{ '--n': hand.length }}>
        {plan.melds.map(m => <span key={m[0]} className="ph-set" style={{ '--k': m.length }}>{m.map(cardButton)}</span>)}
        {plan.rest.length > 0 && <span className="ph-rest" style={{ '--k': plan.rest.length }}>{plan.rest.map(cardButton)}</span>}
      </div>
      <div className="tl-actions">
        <button disabled={!mine} onClick={hint} title="Gợi ý (H)">💡 Gợi ý</button>
        {throwing || !mine ? <button className="primary" disabled={!throwing || picked === null} onClick={() => act(picked)} title="Đánh (Enter)">{final ? 'Đánh và hạ bài' : 'Đánh'}</button> : <>
          {eatable && <button className="primary" onClick={() => act('eat')} title="Ăn (A)">Ăn {nameOf(pile)}</button>}
          <button className={eatable ? '' : 'primary'} onClick={() => act('draw')} title="Bốc bài (B)">Bốc bài</button>
        </>}
      </div>
    </section>
    {over && children}
  </main>
}

export function PhomResult({ game, people, title, total, children }) {
  const { order, winner, gain, knock, feeder, mom = [] } = game.result, box = useRef(), name = seat => seat === 0 ? 'Bạn' : people[seat].name
  useEffect(() => { box.current.querySelector('.primary')?.focus({ preventScroll: true }) }, [])
  const list = total ? [...order].sort((a, b) => game.scores[b] - game.scores[a]) : order
  return <div className="tl-over"><section ref={box} aria-label="Kết quả ván">
    <h2>{title || (knock ? name(winner) + ' ù!' : name(winner) + ' về nhất' + (winner ? '' : '!'))}</h2>
    {knock && <p>{feeder === null ? 'Mỗi người còn lại bị trừ 5 điểm.' : name(feeder) + ' cho ăn ba lá nên bị trừ điểm thay cả bàn.'}</p>}
    <ol>{list.map(seat => {
      const own = game.laid[seat], rest = own ? own.rest : game.hands[seat]
      return <li key={seat} data-me={seat === 0 || undefined}>
        <b title={name(seat)}>{name(seat)}<small> · {knock ? (seat === winner ? 'ù' : 'thua') : mom.includes(seat) ? 'móm' : places[order.indexOf(seat)] + ', ' + own.points + ' điểm'}</small></b>
        <span className="tl-rest">{own?.melds.map(m => <span key={m[0]} className="ph-meld">{m.map(card => <Card key={card} card={card} small/>)}</span>)}{sortPhom(rest).map(card => <Card key={card} card={card} small/>)}</span>
        <em data-up={gain[seat] > 0 || undefined}>{signed(gain[seat])}</em><strong>{signed(game.scores[seat])}</strong>
      </li>
    })}</ol>
    {children}
  </section></div>
}
