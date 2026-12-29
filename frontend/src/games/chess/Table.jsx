import React, { useState, useEffect, useMemo, useRef } from 'react'
import moveSound from '../caro/audio/cross.mp3'
import winSound from '../caro/audio/victory.mp3'
import lossSound from '../caro/audio/loss.mp3'
import drawSound from '../caro/audio/draw.mp3'
import { current, legalMoves, inCheck, WHITE, BLACK, P, N, B, R, Q } from './rules.mjs'
import Piece, { pieceName } from './pieces'
import Board2D from './Board2D'
import { lookStyle } from './looks.mjs'
import { MARKS } from './review.mjs'

const Board3D = React.lazy(() => import('./Board3D'))
export const sounds = { move: moveSound, win: winSound, loss: lossSound, draw: drawSound }
export const REASONS = {
  mate: 'Chiếu hết', resign: 'Đầu hàng', stalemate: 'Hết nước đi', material: 'Không đủ quân để chiếu hết',
  fifty: '50 nước không ăn quân hay đi tốt', repeat: 'Thế cờ lặp lại ba lần',
  time: 'Hết giờ', agreed: 'Hai bên đồng ý hòa', left: 'Đối thủ rời phòng', cancel: 'Chưa đủ một nước mỗi bên'
}
const WORTH = [0, 1, 3, 3, 5, 9, 0]
export const sideName = side => side === WHITE ? 'Trắng' : 'Đen'

export function ViewSwitch({ view, setView }) {
  return <div className="chess-options" role="group" aria-label="Kiểu bàn cờ">
    {['2d', '3d'].map(v => <button type="button" key={v} aria-pressed={view === v} onClick={() => setView(v)}>Bàn {v.toUpperCase()}</button>)}
  </div>
}

// Bàn cờ, hai người chơi và bảng bên cạnh. `active` cho biết người dùng máy này được đi hay không.
export default function Table({ game, over, view, setView, flipped, active, hint, nameOf, clockOf, status, detail, lead, onMove, look, list: replay, noteOf, bubbleOf, quiet, children }) {
  const [selected, setSelected] = useState(-1)
  const [promotion, setPromotion] = useState(null)
  const [strike, setStrike] = useState(null)
  const list = useRef(null)
  const count = useRef(game.moves.length)
  const pos = current(game)
  const moves = useMemo(() => active ? legalMoves(pos) : [], [pos, active])
  useEffect(() => { setSelected(-1); setPromotion(null) }, [game, active])
  useEffect(() => {
    if (!replay) { list.current?.scrollTo(0, list.current.scrollHeight); return }
    const box = list.current, item = box?.querySelector('[aria-current]')
    if (item) box.scrollTop = item.offsetTop - box.clientHeight / 2
  }, [game])
  useEffect(() => {
    // Chỉ nổ khi vừa đi thêm đúng một nước ăn quân, không nổ khi mở lại ván cũ.
    const move = game.moves.at(-1), ahead = game.moves.length - count.current
    count.current = game.moves.length
    if (ahead) setStrike(ahead === 1 && move.captured ? { id: game.moves.length, sq: move.to, side: Math.sign(move.captured) } : null)
  }, [game])

  const canMove = sq => active && pos.board[sq] * pos.turn > 0
  function attempt(from, to) {
    const options = moves.filter(m => m.from === from && m.to === to)
    if (!options.length) return false
    if (options[0].promo) setPromotion({ from, to })
    else onMove(options[0])
    return true
  }
  function tapSquare(sq) {
    if (!active || promotion) return
    if (selected >= 0 && attempt(selected, sq)) return
    setSelected(sq >= 0 && sq !== selected && canMove(sq) ? sq : -1)
  }
  function drop(from, to) {
    if (!active || promotion) return
    setSelected(from)
    if (from !== to) attempt(from, to)
  }

  const checked = inCheck(pos)
  const targets = selected >= 0 ? [...new Set(moves.filter(m => m.from === selected).map(m => m.to))] : []
  const board = {
    pos, flipped, targets, canMove, selected, strike, look,
    mated: over?.reason === 'mate' ? pos.kings[pos.turn === WHITE ? 0 : 1] : -1,
    last: hint || game.moves[game.moves.length - 1], check: checked ? pos.kings[pos.turn === WHITE ? 0 : 1] : -1, onSquare: tapSquare
  }
  const ahead = game.moves.reduce((sum, m, i) => sum - Math.sign(m.captured) * WORTH[Math.abs(m.captured)] +
    (m.promo ? (WORTH[m.promo] - 1) * (i % 2 ? -1 : 1) : 0), 0)
  const seat = side => {
    const caught = game.moves.map(m => m.captured).filter(piece => piece * side < 0).sort((a, b) => Math.abs(b) - Math.abs(a))
    return <div className={'chess-seat' + (!over && pos.turn === side ? ' turn' : '')}>
      <Piece piece={side * P}/>
      <strong>{nameOf(side)}</strong>
      {noteOf?.(side)}
      <div className="chess-caught" aria-label={`Đã ăn ${caught.length} quân`}>{caught.map((piece, i) => <Piece key={i} piece={piece}/>)}</div>
      {ahead * side > 0 && <b>+{ahead * side}</b>}
      {clockOf?.(side)}
      {bubbleOf?.(side)}
    </div>
  }
  const top = flipped ? WHITE : BLACK

  return <main className="chess-page" style={lookStyle(look || {})}>
    <div className="chess-layout">
      <div className="chess-stage">
        {seat(top)}
        <div className="chess-frame">
          {view === '2d' ? <Board2D {...board} onDrop={drop}/> :
            <React.Suspense fallback={<p className="chess-loading">Đang dựng bàn 3D…</p>}><Board3D {...board}/></React.Suspense>}
          {over?.reason === 'mate' && !quiet && <div className="chess-confetti" aria-hidden="true">{Array.from({ length: 28 }, (_, i) =>
            <i key={i} style={{ left: (i * 37) % 100 + '%', animationDelay: (i * 53) % 900 + 'ms', background: ['#ffda50', '#ff6484', '#57caff', '#7444eb', '#12b886'][i % 5] }}/>)}</div>}
          {promotion && active && <div className="chess-promotion" role="dialog" aria-label="Chọn quân phong cấp"
            onKeyDown={e => { if (e.key === 'Escape') setPromotion(null) }}>
            <div>
              <h2>Phong cấp thành</h2>
              <div>{[Q, R, B, N].map((promo, i) => <button type="button" key={promo} autoFocus={!i}
                aria-label={pieceName(promo * pos.turn)} onClick={() => onMove({ ...promotion, promo })}>
                <Piece piece={promo * pos.turn}/></button>)}</div>
              <button type="button" onClick={() => setPromotion(null)}>Hủy</button>
            </div>
          </div>}
        </div>
        {seat(-top)}
      </div>
      <aside className="chess-panel">
        <div className={'chess-status' + (over ? ' over' : checked ? ' danger' : '')} role="status">
          <strong>{checked && !over && 'Chiếu! '}{status}</strong>
          {active && selected>=0 && <small>{targets.length ? targets.length+' ô có thể đi · '+targets.filter(to=>pos.board[to] || (to===pos.ep && Math.abs(pos.board[selected])===P)).length+' ô bắt quân' : 'Quân này chưa có nước hợp lệ'}</small>}
          {detail && <p>{detail}</p>}
        </div>
        {lead}
        <ViewSwitch view={view} setView={setView}/>
        <ol className="chess-moves" ref={list} aria-label="Các nước đã đi" tabIndex={0}>
          {!replay && !game.moves.length && <li className="empty">Chưa có nước đi nào.</li>}
          {(replay?.moves || game.moves).map((m, i, all) => i % 2 ? null : <li key={i}>
            <i>{i / 2 + 1}.</i>{replay ? [i, i + 1].map(n => all[n] && <button type="button" key={n} aria-current={replay.at === n + 1 ? 'step' : undefined}
              onClick={() => replay.go(n + 1)}>{all[n].san}{replay.marks[n] && MARKS[replay.marks[n]].icon &&
                <i className={'chess-mark ' + replay.marks[n]} title={MARKS[replay.marks[n]].name}>{MARKS[replay.marks[n]].icon}</i>}</button>)
              : <><b>{m.san}</b><b>{all[i + 1]?.san}</b></>}
          </li>)}
        </ol>
        <div className="chess-actions">{children}</div>
      </aside>
    </div>
  </main>
}
