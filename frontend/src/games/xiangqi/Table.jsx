import React, { useEffect, useMemo, useRef, useState } from 'react'
import moveSound from '../caro/audio/cross.mp3'
import takeSound from '../caro/audio/ring.mp3'
import winSound from '../caro/audio/victory.mp3'
import lossSound from '../caro/audio/loss.mp3'
import drawSound from '../caro/audio/draw.mp3'
import missSound from '../memory/audio/miss.mp3'
import checkSound from './check.wav'
import { K, DARK, RED, BLACK, checked as underCheck, current, legalMoves, repeatWarning } from './rules.mjs'
import Board, { Piece } from './Board'
import { MARKS } from './review.mjs'

export const sounds = { move: moveSound, take: takeSound, win: winSound, loss: lossSound, draw: drawSound, check: checkSound, miss: missSound }
// Tiếng của nước vừa đi, thêm tiếng chiếu tướng nếu ván chưa xong.
export function moveSounds(sound, game, over) {
  const pos = current(game)
  sound.play(game.moves.at(-1).captured ? 'take' : 'move')
  if (!over && underCheck(pos)) sound.play('check', 0.12)
}
export const sideName = side => side === RED ? 'Đỏ' : 'Đen'
export const FACES = [['han', 'Chữ Hán', '俥 傌 炮'], ['viet', 'Chữ Việt', 'Xe Mã Pháo']]
export const REASONS = {
  mate: 'Chiếu hết', stalemate: 'Hết nước đi là thua', resign: 'Đầu hàng', time: 'Hết giờ', left: 'Đối thủ rời phòng',
  checks: 'Chiếu mãi nên bị xử thua', chase: 'Đuổi mãi một quân nên bị xử thua', repeat: 'Thế cờ lặp lại ba lần', quiet: 'Mỗi bên đi 60 nước mà không ăn quân',
  material: 'Hai bên đều hết quân tấn công', agreed: 'Hai bên đồng ý hòa', cancel: 'Chưa đủ một nước mỗi bên'
}

// Bàn cờ, hai người chơi và bảng bên cạnh. `active`: người dùng máy này đang được đi.
// `me`: bên của người xem; cờ úp giấu mặt quân úp mà đối thủ vừa ăn.
export default function Table({ game, me, over, flipped, active, hint, face, nameOf, noteOf, clockOf, bubbleOf, status, detail, notice, lead, extra, review, onMove, children }) {
  const [selected, setSelected] = useState(-1)
  const [own, setOwn] = useState(null) // Nước đang xem lại sau khi tàn ván.
  const step = review ? review.at : own, setStep = review ? review.go : setOwn
  const list = useRef(null)
  const total = game.moves.length, at = over && step !== null ? Math.min(step, total) : total
  const now = current(game), shown = review ? review.shown : at, pos = game.positions[shown]
  const moves = useMemo(() => active ? legalMoves(now) : [], [now, active])
  const warning = useMemo(() => repeatWarning(game), [game])
  useEffect(() => { setSelected(-1); setOwn(null) }, [game, active])
  useEffect(() => {
    if (!over || !total) return
    const onKey = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target?.closest?.('input,textarea,select,dialog')) return
      if (e.key === 'ArrowLeft' && at > 0) { e.preventDefault(); setStep(at - 1) }
      else if (e.key === 'ArrowRight' && at < total) { e.preventDefault(); setStep(at + 1) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [over, total, at])
  useEffect(() => {
    const box = list.current, item = box?.querySelector('[aria-current]')
    if (item) box.scrollTop = item.offsetTop - box.clientHeight / 2
  }, [at, over])

  const canMove = sq => active && now.board[sq] * now.turn > 0
  function attempt(from, to) {
    const move = moves.find(m => m.from === from && m.to === to)
    if (move) onMove(move)
    return !!move
  }
  function tap(sq) {
    if (!active || selected >= 0 && attempt(selected, sq)) return
    setSelected(sq !== selected && canMove(sq) ? sq : -1)
  }
  function drop(from, to) {
    if (!attempt(from, to)) setSelected(from)
  }

  const targets = selected >= 0 ? moves.filter(m => m.from === selected).map(m => m.to) : []
  const checked = underCheck(pos)
  const seat = side => {
    const caught = game.moves.slice(0, shown).map(m => m.hidden && !over && side !== me ? Math.sign(m.captured) * DARK : m.captured).filter(piece => piece * side < 0).sort((a, b) => Math.abs(a) - Math.abs(b))
    return <div className={'xq-seat' + (!over && now.turn === side ? ' turn' : '')}>
      <Piece piece={side * K} face={face}/>
      <strong>{nameOf(side)}</strong>
      {noteOf?.(side)}
      <div className="xq-caught" role="img" aria-label={`Đã ăn ${caught.length} quân`}>{caught.map((piece, i) => <Piece key={i} piece={piece} face={face}/>)}</div>
      {clockOf?.(side)}
      {bubbleOf?.(side)}
    </div>
  }
  const top = flipped ? RED : BLACK
  const jump = (to, label, icon, off) => <button type="button" aria-label={label} title={label} disabled={off} onClick={() => setStep(to)}>{icon}</button>
  const cell = i => game.moves[i] && (over
    ? <button type="button" aria-current={at === i + 1 ? 'step' : undefined} onClick={() => setStep(i + 1)}>{game.moves[i].text}{review?.marks[i] && MARKS[review.marks[i]].icon &&
      <i className={'xq-mark ' + review.marks[i]} title={MARKS[review.marks[i]].name}>{MARKS[review.marks[i]].icon}</i>}</button>
    : <b aria-current={at === i + 1 ? 'step' : undefined}>{game.moves[i].text}</b>)

  return <div className="xq-layout">
    <div className="xq-notice">
      <div className={'xq-status' + (over ? ' over' : checked ? ' danger' : '')} role="status">
        <strong>{checked && !over && 'Chiếu tướng! '}{status}</strong>
        {active && selected>=0 && <small>{targets.length ? targets.length+' ô có thể đi · '+targets.filter(to=>pos.board[to]).length+' ô bắt quân' : 'Quân này chưa có nước hợp lệ'}</small>}
        {detail && <p>{detail}</p>}
        {warning && <p>Thế cờ đã lặp hai lần. Lặp thêm lần nữa thì {warning.winner ? `bên ${sideName(-warning.winner)} bị xử thua vì ${warning.reason === 'checks' ? 'chiếu mãi' : 'đuổi mãi'}` : 'hòa'}.</p>}
      </div>
      {notice}
    </div>
    <div className="xq-stage">
      {seat(top)}
      <div className="xq-frame">
        <Board game={game} at={shown} flipped={flipped} face={face} selected={selected} canMove={canMove}
          targets={targets}
          last={hint || game.moves[shown - 1]} check={checked ? pos.board.indexOf(pos.turn * K) : -1} onSquare={tap} onDrop={drop}/>
        {checked && !over && <span className="xq-shout" key={total} aria-hidden="true">Chiếu tướng!</span>}
      </div>
      {seat(-top)}
    </div>
    <aside className="xq-panel">
      {lead}
      {over && total > 0 && <div className="xq-steps" role="group" aria-label="Xem lại ván">
        {jump(0, 'Về đầu ván', '⏮', !at)}{jump(at - 1, 'Lùi một nước', '◀', !at)}{jump(at + 1, 'Tới một nước', '▶', at === total)}{jump(total, 'Tới cuối ván', '⏭', at === total)}
      </div>}
      <ol className="xq-moves" ref={list} aria-label="Các nước đã đi" tabIndex={0}>
        {!total && <li className="empty">Chưa có nước đi nào.</li>}
        {game.moves.map((_, i) => i % 2 ? null : <li key={i}><i>{i / 2 + 1}.</i>{cell(i)}{cell(i + 1)}</li>)}
      </ol>
      <div className="xq-actions">{children}</div>
      {extra}
    </aside>
  </div>
}
