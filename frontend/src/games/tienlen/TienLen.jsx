import React, { useEffect, useRef, useState } from 'react'
import { read, save } from '../../storage'
import { launch } from '../../returnPlay'
import { askUser } from '../../ask'
import { CAST, line } from '../../bots.mjs'
import SoundButton from '../../SoundButton'
import StartScreen, { Choices } from '../../StartScreen'
import useSounds from '../memory/useSounds'
import Card from './Card'
import { INSTANT, MODES, comboName, deal, legalMoves, nextRound, pass, play, viewOf, whyNot } from './rules.mjs'
import { botMove } from './bot.mjs'
import './tienlen.css'

const levels = ['Dễ', 'Vừa', 'Khó']
const casts = [['tho', 'vit', 'nai'], ['meo', 'gau', 'cao'], ['cu', 'cao', 'rong']]
// Lượt đi ngược chiều kim đồng hồ như ngoài đời: người kế ngồi bên phải.
const places = { 2: ['me', 'top'], 3: ['me', 'right', 'left'], 4: ['me', 'right', 'top', 'left'] }
// Viết thường chữ đầu, trừ tên lá như 'A bích'.
const lower = name => name[1] === ' ' ? name : name[0].toLowerCase() + name.slice(1)
const signed = n => (n > 0 ? '+' : '') + n
const parse = text => { try { return JSON.parse(text) } catch { return null } }
const defaults = { count: 4, level: 1, mode: 'rank', length: 5, stack: true, instant: true }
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

export default function TienLen({ player }) {
  const keyOf = tag => JSON.stringify([tag, player.type, player.name])
  const [saved, setSaved] = useState(() => {
    const old = parse(read(keyOf('tienlen-state')))
    return old?.game?.v === 1 && Array.isArray(old.seen) && casts[old.setup?.level] ? old : null
  })
  const [setup, setSetup] = useState(() => ({ ...defaults, ...parse(read(keyOf('tienlen-setup'))) }))
  const [match, setMatch] = useState(() => launch('tiep') ? saved : null)
  const [resume, setResume] = useState(Boolean(saved))
  const [picked, setPicked] = useState([])
  const [error, setError] = useState('')
  const hintAt = useRef(0)
  const sound = useSounds('tienlen')
  const twoRows = useNarrow()
  const game = match?.game, level = match?.setup.level ?? setup.level
  const statKey = s => JSON.stringify(['tienlen-stats', player.type, player.name, s.mode, s.level])
  const stats = parse(read(statKey(setup))) || { games: 0, wins: 0 }

  // Lưu sau mỗi nước để tải lại trang vẫn chơi tiếp được.
  useEffect(() => {
    if (match) save(keyOf('tienlen-state'), done(match) ? '' : JSON.stringify(match))
  }, [match])

  function step(cards) {
    setMatch(old => {
      const next = cards ? play(old.game, cards) : pass(old.game)
      return next === old.game ? old : { ...old, game: next, seen: cards ? [...old.seen, ...cards] : old.seen }
    })
  }

  // Lượt của máy. Đang mở hộp thoại hoặc ẩn trang thì chờ.
  const turn = game?.turn, move = game?.move, round = game?.round, phase = game?.phase
  useEffect(() => {
    if (phase !== 'play' || turn === 0) return
    let timer
    const go = () => {
      if (document.hidden || document.querySelector('dialog[open]')) { timer = setTimeout(go, 300); return }
      step(botMove(viewOf(game, turn, match.seen), level))
    }
    timer = setTimeout(go, game.out.includes(0) ? 450 : 850 + Math.random() * 450)
    return () => clearTimeout(timer)
  }, [phase, turn, move, round])

  useEffect(() => {
    setError('')
    hintAt.current = 0
    if (!game) return
    setPicked(old => old.filter(card => game.hands[0].includes(card)))
    if (phase === 'over') sound.play(game.result.winner === 0 ? 'win' : 'miss')
    else if (game.last) sound.play(game.last.type === 'chop' ? 'match' : 'flip')
  }, [phase, move, round])

  // Mỗi ván ghi thống kê đúng một lần.
  const counted = useRef('')
  useEffect(() => {
    if (phase !== 'over' || match.counted === round || counted.current === match.id + ':' + round) return
    counted.current = match.id + ':' + round
    const old = parse(read(statKey(match.setup))) || { games: 0, wins: 0 }
    save(statKey(match.setup), JSON.stringify({ games: old.games + 1, wins: old.wins + (game.result.winner === 0 ? 1 : 0) }))
    setMatch(m => ({ ...m, counted: round }))
  }, [phase, round])

  function fresh(s) {
    setPicked([])
    setMatch({ id: Date.now(), setup: s, seen: [], game: deal(s.count, { mode: s.mode, stack: s.stack, instant: s.instant }) })
  }
  function begin() {
    if (saved && resume) return setMatch(saved)
    save(keyOf('tienlen-setup'), JSON.stringify(setup))
    fresh(setup)
  }
  function again() {
    setPicked([])
    setMatch(old => ({ ...old, seen: [], game: nextRound(old.game) }))
  }
  async function leave() {
    if (!done(match) && !await askUser('Dừng trận? Bạn có thể chơi tiếp sau.')) return
    setSaved(done(match) ? null : match)
    setResume(!done(match))
    setMatch(null)
    window.scrollTo(0, 0)
  }

  const mine = phase === 'play' && turn === 0
  function throwCards() {
    const reason = whyNot(game, picked, 0)
    if (reason) { setError(reason); sound.play('miss'); return }
    step(picked)
    setPicked([])
  }
  function skip() { setPicked([]); step(null) }
  function hint() {
    const best = botMove(viewOf(game, 0, match.seen), 2), same = (a, b) => a.join() === b.join()
    const list = legalMoves(game).map(m => m.cards).sort((a, b) => b.length - a.length || a.at(-1) - b.at(-1))
    const order = best ? [best, ...list.filter(cards => !same(cards, best))] : list
    if (!order.length) { setError('Không có bài chặn được, hãy bỏ lượt.'); return }
    setError(best || !game.top ? '' : 'Nên bỏ lượt để giữ bài đẹp. Bấm Đánh nếu vẫn muốn chặn.')
    setPicked(order[hintAt.current++ % order.length])
  }
  const toggle = card => { setError(''); setPicked(old => old.includes(card) ? old.filter(c => c !== card) : [...old, card]) }

  const keys = useRef()
  keys.current = { mine, throwCards, skip, hint, canPass: Boolean(game?.top) }
  useEffect(() => {
    if (!match) return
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
  }, [Boolean(match)])

  if (!match) {
    const set = (key, value) => setSetup({ ...setup, [key]: value })
    const old = saved && resume
    return <StartScreen path="tien-len" start={begin} label={old ? '▶ Chơi tiếp' : undefined}>
      {saved && <Choices title="Trận đang dở" value={resume} onChange={setResume}
        options={[[true, 'Chơi tiếp', 'Ván ' + saved.game.round + ' · ' + signed(saved.game.scores[0]) + ' điểm'], [false, 'Trận mới', 'Bỏ trận cũ']]}/>}
      {!old && <>
        <Choices title="Số người" value={setup.count} onChange={v => set('count', v)} options={[2, 3, 4].map(n => [n, n + ' người', 'Bạn và ' + (n - 1) + ' máy'])}/>
        <Choices title="Độ khó" value={setup.level} onChange={v => set('level', v)} options={levels.map((name, i) => [i, name, ['Hay xé bài', 'Biết giữ bài', 'Nhớ lá đã ra'][i]])}/>
        <Choices title="Cách tính điểm" value={setup.mode} onChange={v => set('mode', v)} options={[['rank', MODES.rank, 'Đánh tới khi còn một người'], ['count', MODES.count, 'Có người hết bài là dừng']]}/>
        <Choices title="Số ván" value={setup.length} onChange={v => set('length', v)} options={[[1, '1 ván'], [5, '5 ván'], [10, '10 ván'], [0, 'Tự do']]}/>
        <Choices title="Chặt chồng" value={setup.stack} onChange={v => set('stack', v)} options={[[true, 'Có', 'Người bị chặt cuối trả hết'], [false, 'Không', 'Ai bị chặt nấy trả']]}/>
        <Choices title="Tới trắng" value={setup.instant} onChange={v => set('instant', v)} options={[[true, 'Có', 'Bài đặc biệt thắng ngay'], [false, 'Không', 'Luôn đánh hết ván']]}/>
        <p className="entry-note">🏆 {MODES[setup.mode]} · {levels[setup.level]}: {stats.games ? 'về nhất ' + stats.wins + '/' + stats.games + ' ván' : 'chưa chơi ván nào'}</p>
      </>}
    </StartScreen>
  }

  const cast = casts[level], seatName = seat => seat === 0 ? 'Bạn' : CAST[cast[seat - 1]].name
  const spots = places[game.count], { last, top } = game, over = phase === 'over'
  const hand = game.hands[0], rows = twoRows && hand.length > 7 ? [hand.slice(0, Math.ceil(hand.length / 2)), hand.slice(Math.ceil(hand.length / 2))] : [hand]
  const blocked = mine && !legalMoves(game).length
  const talk = seat => last?.type === 'chop' && !over && (seat === last.seat || seat === last.victim) ? line(cast[seat - 1], seat === last.seat ? 'good' : 'bad', move) : null
  const status = seat => over ? '' : game.out.includes(seat) ? ['Về nhất', 'Về nhì', 'Về ba'][game.out.indexOf(seat)] : turn === seat ? 'Đang nghĩ…' : game.passed[seat] ? 'Bỏ lượt' : ''
  const news = !last ? (game.need !== null && turn === 0 ? 'Bạn giữ lá nhỏ nhất nên đánh trước.' : seatName(turn) + ' đánh trước.')
    : last.type === 'pass' ? seatName(last.seat) + ' bỏ lượt.'
    : seatName(last.seat) + (last.type === 'chop' ? ' chặt ' + (last.victim === 0 ? 'bạn' : seatName(last.victim)) + ' bằng ' : ' đánh ') + lower(comboName(last.combo)) + '.'
  const tip = error || (game.out.includes(0) ? 'Bạn đã hết bài, chờ các bạn khác đánh nốt.' : !mine ? news
    : blocked ? 'Không có bài chặn được.' : !top ? (last ? 'Bạn được ra bài mới.' : news) : 'Tới lượt bạn. Chặn ' + lower(comboName(top.combo)) + '.')

  return <main className={'tl tl-n' + game.count}>
    <div className="tl-bar">
      <button className="mode-switch" onClick={leave}>⚙ Đổi chế độ</button>
      <span>{MODES[game.rules.mode]} · {levels[level]}</span>
      <b>Ván {round}{match.setup.length ? '/' + match.setup.length : ''}</b>
      <SoundButton sound={sound}/>
    </div>
    <section className="tl-mat" aria-label="Bàn chơi">
      {spots.map((spot, seat) => seat > 0 && <div key={seat} className="tl-seat" data-spot={spot} data-turn={(!over && turn === seat) || undefined} data-off={(game.passed[seat] || game.out.includes(seat)) || undefined}>
        <span className="tl-face" aria-hidden="true">{CAST[cast[seat - 1]].icon}</span>
        <div className="tl-who"><b>{seatName(seat)}</b><small>{signed(game.scores[seat])} điểm</small></div>
        <span className="tl-left" aria-label={'Còn ' + game.hands[seat].length + ' lá'} data-low={game.hands[seat].length < 3 || undefined}>{game.hands[seat].length}</span>
        <i className="tl-status">{status(seat)}</i>
        {talk(seat) && <q key={move} className="tl-talk">{talk(seat)}</q>}
      </div>)}
      <div className="tl-pile">
        {game.pile.map((item, i) => <div key={round + ':' + item.cards.join()} className="tl-throw" data-from={spots[item.seat]} data-old={i < game.pile.length - 1 || undefined}
          style={{ '--n': item.cards.length, '--tilt': (item.cards[0] % 5 - 2) * 2 + 'deg' }}>{item.cards.map(card => <span key={card}><Card card={card}/></span>)}</div>)}
        {!game.pile.length && !over && <p>{mine ? 'Bạn ra bài' : 'Chờ ' + seatName(turn) + ' ra bài'}</p>}
        {last?.type === 'chop' && !over && <strong key={move} className="tl-chop" aria-hidden="true">CHẶT!</strong>}
      </div>
    </section>
    <section className="tl-mine" data-turn={mine || undefined} aria-label="Bài của bạn">
      <div className="tl-tip"><p role="status" data-error={error ? '' : undefined}>{tip}</p><span>{signed(game.scores[0])} điểm</span></div>
      {rows.map((row, i) => <div className="tl-hand" key={i} style={{ '--n': row.length }}>{row.map(card =>
        <button key={card} className="tl-pick" aria-pressed={picked.includes(card)} onClick={() => toggle(card)}><Card card={card}/></button>)}</div>)}
      <div className="tl-actions">
        <button disabled={!mine || !top} data-main={blocked || undefined} onClick={skip} title="Bỏ lượt (B)">Bỏ lượt</button>
        <button disabled={!mine || blocked} onClick={hint} title="Gợi ý (H)">💡 Gợi ý</button>
        <button className="primary" disabled={!mine || !picked.length} onClick={throwCards} title="Đánh (Enter)">Đánh{picked.length > 1 ? ' ' + picked.length + ' lá' : ''}</button>
      </div>
    </section>
    {over && <Result {...{ game, match, seatName, again, fresh, leave }}/>}
  </main>
}

const done = match => match.game.phase === 'over' && match.setup.length > 0 && match.game.round >= match.setup.length

function Result({ game, match, seatName, again, fresh, leave }) {
  const { order, gain, notes, instant, frozen = [], winner } = game.result, last = done(match)
  const button = useRef()
  useEffect(() => { button.current.focus({ preventScroll: true }) }, [])
  const best = Math.max(...game.scores), champions = game.scores.flatMap((n, i) => n === best ? [i] : [])
  const title = last && match.setup.length > 1 ? (champions.length > 1 ? 'Đồng hạng nhất trận' : champions[0] === 0 ? 'Bạn thắng cả trận!' : seatName(champions[0]) + ' thắng cả trận')
    : instant ? seatName(winner) + ' tới trắng!' : winner === 0 ? 'Bạn về nhất!' : seatName(winner) + ' về nhất'
  return <div className="tl-over"><section aria-label="Kết quả ván">
    <h2>{title}</h2>
    {instant && <p>{INSTANT[instant]}</p>}
    <ol>{(last && match.setup.length > 1 ? game.scores.map((_, i) => i).sort((a, b) => game.scores[b] - game.scores[a]) : instant ? game.hands.map((_, i) => i).sort((a, b) => gain[b] - gain[a]) : order).map(seat =>
      <li key={seat} data-me={seat === 0 || undefined}>
        <b>{seatName(seat)}{frozen.includes(seat) && <small> · cóng</small>}</b>
        <span className="tl-rest">{(instant && seat !== winner ? [] : game.hands[seat]).map(card => <Card key={card} card={card} small/>)}</span>
        <em data-up={gain[seat] > 0 || undefined}>{signed(gain[seat])}</em><strong>{signed(game.scores[seat])}</strong>
      </li>)}</ol>
    {notes.length > 0 && <p className="tl-notes">{notes.map((n, i) => <span key={i}>{n.why === 'chop' ? seatName(n.to) + ' chặt ' + seatName(n.from) : seatName(n.from) + ' thối bài, trả ' + seatName(n.to)}: {n.amount} điểm</span>)}</p>}
    <div className="tl-actions">
      <button onClick={leave}>⚙ Đổi chế độ</button>
      <button ref={button} className="primary" onClick={() => last ? fresh(match.setup) : again()}>{last ? 'Chơi lại' : 'Ván tiếp'}</button>
    </div>
  </section></div>
}
