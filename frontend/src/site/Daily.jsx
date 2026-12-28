import React, { Suspense, useEffect, useRef, useState } from 'react'
import { DAILY, WORD_SECONDS, scoreText } from '../progress.mjs'
import { createGame, current, legalMoves, play, inCheck, P, Q, WHITE } from '../games/chess/rules.mjs'
import Board2D from '../games/chess/Board2D'
import '../games/chess/chess.css'
import useGameSounds from '../useGameSounds'
import SoundButton from '../SoundButton'
import X from '../games/caro/audio/cross.mp3'
import victory from '../games/caro/audio/victory.mp3'
import loss from '../games/caro/audio/loss.mp3'
import { errorText, getPlayer, post } from '../site'
import { dateText, sharePoster } from './poster'

// Bộ hình khá nặng nên chỉ tải khi mở thử thách này.
const Rebus = React.lazy(() => import('../games/rebus/DailyRebus'))
const files = { move: X, match: X, victory, loss }
const pictures = [...'🐶🐱🐭🐰🦊🐻🐼🐨🐯🦁🐮🐷🐸🐵🐥🐧🦉🐝🦋🐢🐳🐙🐬🦀']

export default function Daily({ page }) {
  return Object.hasOwn(DAILY, page || '') ? <Play key={page} kind={page}/> : <Overview/>
}

function Overview() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const load = () => { setError(''); post('daily/list').then(setData, err => setError(errorText(err))) }
  useEffect(load, [])
  const share = async () => {
    setError('')
    try {
      const { profile } = await post('hub/home')
      await sharePoster({ ...data, name: getPlayer().name, streak: profile.streak })
    } catch { setError('Không tạo được ảnh. Hãy thử lại.') }
  }
  return <main className="site">
    <h1>Thử thách mỗi ngày</h1>
    <p>{data && dateText(data.day) + '. '}Mọi người cùng một đề, mỗi người một lượt. Đề mới lúc 0 giờ.</p>
    {error && <p role="alert">{error} {!data && <button onClick={load}>Thử lại</button>}</p>}
    {!data && !error && <p role="status">Đang tải…</p>}
    {data && <>
      <div className="site-grid">{data.items.map(item => <section key={item.kind} className="site-card">
        <h2><i aria-hidden="true">{DAILY[item.kind].icon}</i>{DAILY[item.kind].name}</h2>
        <p>{DAILY[item.kind].about}</p>
        {item.over ? <p className="site-score">{scoreText(item.kind, item)}</p>
          : <a className="site-button" href={'#/thu-thach/' + item.kind}>{item.started ? 'Làm tiếp' : 'Bắt đầu'}</a>}
        {item.over && <a href={'#/thu-thach/' + item.kind}>Xem lại bài làm</a>}
        <Ranking kind={item.kind} rows={item.ranking}/>
      </section>)}
        <section className="site-card"><h2><i aria-hidden="true">🔤</i>Đoán từ hôm nay</h2>
          <p>Bốn cấp từ lớp 1 đến người lớn, mỗi cấp một từ chung.</p>
          <a className="site-button" href="#/doan-tu?hom-nay">Vào đoán từ</a></section></div>
      {data.items.some(i => i.over) && <button className="site-main" onClick={share}>Tạo ảnh khoe kết quả</button>}
    </>}
  </main>
}

function Ranking({ kind, rows }) {
  if (!rows.length) return <p>Hôm nay chưa ai làm. Bạn mở màn nhé!</p>
  return <ol className="site-rows">{rows.map((row, i) => <li key={i} className={row.mine ? 'mine' : ''}>
    <strong>{row.position}</strong><b>{row.name}</b><data>{scoreText(kind, row)}</data></li>)}</ol>
}

function Play({ kind }) {
  const [run, setRun] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const sound = useGameSounds('daily:sound', files)
  const receive = data => setRun({ ...data, began: performance.now() - data.elapsed })
  const start = () => { setError(''); post('daily/start', { kind }).then(receive, err => setError(errorText(err))) }
  useEffect(start, [])
  async function act(move) {
    if (busy) return null
    setBusy(true)
    setError('')
    try {
      const next = await post('daily/act', { kind, day: run.day, ...move })
      if (next.notice) setError(next.notice)
      if (next.over && !run.over) sound.play(['mate', 'rebus'].includes(kind) && !next.score ? 'loss' : 'victory', 0.2)
      else if (!next.notice) sound.play('move')
      receive(next)
      return next
    } catch (err) { setError(errorText(err)); return null }
    finally { setBusy(false) }
  }
  const View = { mate: Mate, memory: Pairs, words: Words, rebus: Rebus }[kind]
  return <main className="site site-play" onClickCapture={sound.enabled ? sound.prepare : undefined}>
    <div className="site-bar"><a className="library-link" href="#/thu-thach">← Thử thách</a><SoundButton sound={sound}/></div>
    <h1>{DAILY[kind].name}</h1>
    {!run && !error && <p role="status">Đang tải…</p>}
    {run && <>
      {run.over && <p className="site-score" role="status">{scoreText(kind, run)}</p>}
      <Suspense fallback={<p role="status">Đang tải…</p>}><View run={run} act={act} busy={busy}/></Suspense>
      {run.over && <a className="site-button" href="#/thu-thach">Xem xếp hạng hôm nay</a>}
    </>}
    {error && <p role="alert">{error} {!run && <button onClick={start}>Thử lại</button>}</p>}
  </main>
}

function Mate({ run, act, busy }) {
  const [selected, setSelected] = useState(-1)
  const [early, setEarly] = useState(null)
  let game = run.moves.reduce((g, [from, to, promo]) => play(g, { from, to, promo }), createGame(run.fen))
  const side = current(createGame(run.fen)).turn
  if (early) game = play(game, early)
  const pos = current(game), checked = inCheck(pos), king = pos.kings[pos.turn === WHITE ? 0 : 1]
  const active = !run.over && !busy && pos.turn === side
  const moves = active ? legalMoves(pos) : []
  const canMove = sq => active && pos.board[sq] * side > 0
  async function attempt(from, to) {
    const found = moves.filter(m => m.from === from && m.to === to)
    if (!found.length) return false
    const move = found.find(m => m.promo === Q) || found[0]
    setSelected(-1)
    setEarly(move)
    await act({ from: move.from, to: move.to, promo: move.promo || 0 })
    setEarly(null)
    return true
  }
  const tap = sq => {
    if (selected >= 0 && moves.some(m => m.from === selected && m.to === sq)) return attempt(selected, sq)
    setSelected(sq !== selected && canMove(sq) ? sq : -1)
  }
  const solved = run.over && run.score > 0
  const answer = run.over && !solved && run.answer
  return <>
    <p role="status">{run.over ? solved ? 'Chiếu hết, quá đẹp!' : 'Chưa đúng. Nước đầu cần tìm đang được tô vàng.'
      : `Bạn cầm quân ${side === WHITE ? 'Trắng' : 'Đen'}. ${run.moves.length ? 'Đúng rồi! Giờ hãy chiếu hết.' : 'Tìm nước đầu tiên, chỉ có một nước đúng.'}`}</p>
    <div className="site-board"><Board2D pos={answer ? current(createGame(run.fen)) : pos} flipped={side !== WHITE} selected={selected} canMove={canMove}
      targets={[...new Set(moves.filter(m => m.from === selected).map(m => m.to))]} check={!answer && checked ? king : -1} mated={solved ? king : -1}
      last={answer ? { from: answer[0], to: answer[1] } : game.moves.at(-1)} onSquare={tap}
      onDrop={(from, to) => { setSelected(from); if (from !== to) attempt(from, to) }}/></div>
  </>
}

function Pairs({ run, act, busy }) {
  // Hai lá không khớp được để ngửa một lúc cho kịp nhìn.
  const [peek, setPeek] = useState({})
  useEffect(() => {
    if (!Object.keys(peek).length) return
    const timer = setTimeout(() => setPeek({}), 1000)
    return () => clearTimeout(timer)
  }, [peek])
  const shown = { ...run.shown, ...peek }
  async function flip(index) {
    const before = run.open, next = await act({ index })
    if (!next?.flipped || before < 0 || next.found.includes(index)) return
    setPeek({ [before]: run.shown[before], [index]: next.flipped.picture })
  }
  const waiting = busy || Object.keys(peek).length > 0
  return <>
    <p role="status">Đã lật {run.turns} lượt · {run.found.length / 2}/{run.size / 2} cặp</p>
    <div className="site-pairs">{Array.from({ length: run.size }, (_, i) => <button key={i} disabled={run.over || i in shown}
      aria-label={'Lá ' + (i + 1) + (i in shown ? ' ' + pictures[shown[i]] : '')} className={run.found.includes(i) ? 'found' : i in shown ? 'open' : ''}
      onClick={() => { if (!waiting) flip(i) }}>{i in shown ? pictures[shown[i]] : '?'}</button>)}</div>
  </>
}

function Words({ run, act, busy }) {
  const [word, setWord] = useState('')
  const [left, setLeft] = useState(WORD_SECONDS)
  const field = useRef(null), sent = useRef(false)
  useEffect(() => {
    if (run.over) return
    const tick = () => {
      const seconds = Math.max(0, Math.ceil(WORD_SECONDS - (performance.now() - run.began) / 1000))
      setLeft(seconds)
      if (!seconds && !sent.current) { sent.current = true; setTimeout(() => act({ word: '' }), 400) }
    }
    tick()
    const timer = setInterval(tick, 250)
    return () => clearInterval(timer)
  }, [run])
  useEffect(() => { if (!run.over && !busy) field.current?.focus() }, [run, busy])
  const need = run.chain.at(-1).split(' ').at(-1)
  return <>
    {!run.over && <p className="site-clock" role="timer">{left} giây · {Math.floor(run.chain.length / 2)} từ</p>}
    <ol className="site-chain">{run.chain.map((text, i) => <li key={i} className={i % 2 ? 'mine' : ''}>{text}</li>)}</ol>
    {!run.over && <form onSubmit={async e => { e.preventDefault(); const next = await act({ word }); if (next && !next.notice) setWord('') }}>
      <label>Từ hai tiếng bắt đầu bằng “{need}”
        <input ref={field} value={word} maxLength={40} autoComplete="off" autoCapitalize="off" spellCheck={false} onChange={e => setWord(e.target.value)}/></label>
      <button className="site-main" disabled={busy || !word.trim()}>Gửi</button>
    </form>}
  </>
}
