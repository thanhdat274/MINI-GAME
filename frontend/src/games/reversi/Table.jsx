import React, { useEffect, useRef, useState } from 'react'
import { cellName, countOf, flipsOf, legal, sizeOf } from './rules.mjs'
import BackToLibrary from '../../BackToLibrary'
import SoundButton from '../../SoundButton'

export const PIECES = { B: 'Đen', W: 'Trắng' }
export const Disc = ({ piece }) => <i className={'rv-disc ' + piece} aria-hidden="true"><i/><i/></i>

// `names` theo thứ tự quân đen rồi quân trắng.
export function Players({ game, names, mark }) {
  const black = countOf(game, 'B'), white = countOf(game, 'W')
  return <>
    <div className="rv-players">{['B', 'W'].map((piece, i) =>
      <div key={piece} className={(!game.done && game.turn === piece ? 'current' : '') + (game.done && game.winner === piece ? ' won' : '')}>
        <Disc piece={piece}/>
        <p><strong>{names[i]}</strong><small>{PIECES[piece]}{mark === piece && ' · Bạn'}</small></p>
        <b aria-label={PIECES[piece] + ' có ' + (i ? white : black) + ' quân'}>{i ? white : black}</b>
      </div>)}</div>
    <div className="rv-share" aria-hidden="true"><i style={{ width: black / (black + white) * 100 + '%' }}/></div>
  </>
}

const far = (a, b, size) => Math.max(Math.abs(a % size - b % size), Math.abs(Math.floor(a / size) - Math.floor(b / size)))

export function Board({ game, onMove, disabled, sound, mark, marks = true, tip = -1 }) {
  const previous = useRef(game)
  const size = sizeOf(game.cells), lines = Array.from({ length: size }, (_, i) => i)
  const [hover, setHover] = useState(-1)
  const [wrong, setWrong] = useState('')
  const open = disabled ? [] : legal(game)
  const will = open.includes(hover) ? flipsOf(game.cells, hover, game.turn) : []
  useEffect(() => () => sound.stop(), [])
  useEffect(() => { setHover(-1); setWrong('') }, [game])
  useEffect(() => {
    const before = previous.current
    previous.current = game
    if (game.last < 0) {
      if (before.last >= 0) sound.stop()
      return
    }
    // Đi lại, xem lại hoặc nối lại phòng thì không kêu.
    if (before === game || before.cells.length !== game.cells.length || before.cells[game.last]) return
    const piece = game.cells[game.last]
    sound.play(piece)
    if (game.done) sound.play(!game.winner ? 'draw' : mark && mark !== game.winner ? 'loss' : 'victory', 0.8)
  }, [game, mark, sound])
  function choose(i) {
    if (open.includes(i)) return onMove(i)
    setWrong('Ô ' + cellName(i, size) + ' không kẹp được quân nào.')
  }
  return <div className="rv-frame" style={{ '--n': size }}>
    <div className="rv-letters" aria-hidden="true">{lines.map(n => <b key={n}>{'abcdefghij'[n]}</b>)}</div>
    <div className="rv-numbers" aria-hidden="true">{lines.map(n => <b key={n}>{n + 1}</b>)}</div>
    <div className="rv-board" role="group" aria-label={'Bàn cờ lật ' + size + ' × ' + size} onPointerLeave={() => setHover(-1)}>
      {game.cells.map((piece, i) => {
        const can = open.includes(i)
        return <button key={i} type="button" tabIndex={can ? 0 : -1}
          disabled={disabled || game.done || !!piece || (marks && !can)}
          aria-label={'Ô ' + cellName(i, size) + (piece ? ', quân ' + PIECES[piece].toLowerCase() : can && marks ? ', đi được, lật ' + flipsOf(game.cells, i, game.turn).length + ' quân' : ', trống')}
          className={(can && marks ? 'can ' + game.turn : '') + (game.last === i ? ' latest' : '') + (tip === i ? ' tip' : '') + (will.includes(i) ? ' will' : '')}
          onPointerEnter={e => { if (e.pointerType === 'mouse' && marks) setHover(i) }}
          onFocus={e => { if (marks && e.target.matches(':focus-visible')) setHover(i) }} onBlur={() => setHover(-1)}
          onClick={() => choose(i)}>
          {piece ? <span className="rv-piece" style={{ '--wait': game.last >= 0 && game.flips.includes(i) ? far(i, game.last, size) * 70 + 'ms' : '0ms' }}><Disc piece={piece}/></span> : null}
        </button>
      })}
      {[2, size - 2].flatMap(y => [2, size - 2].map(x => <i key={x + '-' + y} className="rv-star" style={{ left: x * 100 / size + '%', top: y * 100 / size + '%' }}/>))}
    </div>
    {game.passed && <p className="rv-toast" key={game.last} aria-hidden="true">{PIECES[game.passed]} hết nước đi, mất lượt!</p>}
    {wrong && <p className="rv-wrong" role="status">{wrong}</p>}
  </div>
}

export function Result({ game, names, title, mode, children, error, sound, winner = game.winner, bad }) {
  const dialog = useRef(null)
  useEffect(() => {
    const timer = setTimeout(() => dialog.current?.showModal(), 1300)
    return () => clearTimeout(timer)
  }, [])
  return <dialog className="rv-dialog rv-result" ref={dialog} aria-labelledby="rv-end">
    <SoundButton sound={sound}/>
    <button aria-label="Đóng kết quả" className="rv-close" onClick={() => dialog.current.close()}>×</button>
    <div className="rv-award" aria-hidden="true">{!winner ? '🤝' : bad ? '💪' : '🏆'}</div>
    <small>{mode}</small>
    <h2 id="rv-end">{title}</h2>
    <Players game={{ ...game, done: true, winner }} names={names}/>
    {error && <p role="alert">{error}</p>}
    {children}
    <BackToLibrary/>
  </dialog>
}
