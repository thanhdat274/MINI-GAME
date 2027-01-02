import React, { useEffect, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import { Frame, useSounds } from '../kit/kit'
import { N, STARTS, PIECES, createGame, place, choose, score, legal, turn90, flip } from './rules.mjs'
import './corner.css'

const MODES = [['ai', 'Đấu máy'], ['two', '2 người', 'Cùng máy']]
const HARD = [['easy', 'Dễ'], ['hard', 'Khó']]
const COLORS = ['#f59e0b', '#7c3aed']

export default function Corner() {
  const [started, setStarted] = useState(false)
  const [mode, setMode] = useState('ai')
  const [level, setLevel] = useState('easy')
  const [game, setGame] = useState(createGame)
  const [piece, setPiece] = useState(null)
  const [form, setForm] = useState([])
  const [spot, setSpot] = useState(null)
  const sound = useSounds('corner')
  const ai = mode === 'ai'
  const mine = !game.over && !(ai && game.turn === 1)

  function put(p, cells) {
    const next = place(game, p, cells)
    if (next === game) return sound.play('miss')
    sound.play(next.over ? 'win' : 'flip')
    setGame(next)
    setPiece(null)
    setSpot(null)
  }
  useEffect(() => {
    if (!started || !ai || game.turn !== 1 || game.over) return
    const timer = setTimeout(() => { const m = choose(game, level); if (m) put(m.piece, m.cells) }, 500)
    return () => clearTimeout(timer)
  }, [started, ai, game, level])
  const begin = () => { setGame(createGame()); setPiece(null); setSpot(null); setStarted(true) }

  if (!started) return <StartScreen path="co-chiem-goc" start={begin}>
    <Choices title="Chế độ" options={MODES} value={mode} onChange={setMode} />
    {ai && <Choices title="Độ khó" options={HARD} value={level} onChange={setLevel} />}
  </StartScreen>

  // Ô đang chọn là ô đầu tiên của khối.
  const ghost = piece !== null && spot ? form.map(([x, y]) => [x - form[0][0] + spot[0], y - form[0][1] + spot[1]]) : []
  const ok = ghost.length > 0 && legal(game.board, game.turn, ghost, game.hands[game.turn].length === PIECES.length)
  const names = ai ? ['Bạn', 'Máy'] : ['Vàng', 'Tím']
  const pick = p => { setPiece(p); setForm(PIECES[p]) }
  return <Frame label={ai ? 'Đấu máy · ' + (level === 'hard' ? 'Khó' : 'Dễ') : '2 người'} sound={sound}
    busy={!game.over && score(game, 0) > 0} leave={() => setStarted(false)}
    stats={[[names[0] + ' (vàng)', score(game, 0) + ' ô'], ['Lượt', game.over ? 'Hết ván' : names[game.turn]], [names[1] + ' (tím)', score(game, 1) + ' ô']]}>
    <svg className="kit-stage cg-board" viewBox={`0 0 ${N} ${N}`} role="grid" aria-label="Bàn 14 nhân 14">
      {game.board.map((v, i) => {
        const x = i % N, y = Math.floor(i / N), shadow = ghost.some(([a, b]) => a === x && b === y)
        return <g key={i} role="gridcell" aria-label={`Hàng ${y + 1} cột ${x + 1}`} onClick={() => mine && piece !== null && setSpot([x, y])}>
          <rect x={x + 0.04} y={y + 0.04} width="0.92" height="0.92" rx="0.15" fill={v === null ? 'var(--surface)' : COLORS[v]} stroke={game.last.includes(i) ? 'var(--ink)' : 'var(--divider)'} strokeWidth="0.05" />
          {v === null && STARTS.some(([a, b]) => a === x && b === y) && <circle cx={x + 0.5} cy={y + 0.5} r="0.22" fill={COLORS[STARTS.findIndex(([a]) => a === x)]} />}
          {shadow && <rect x={x + 0.12} y={y + 0.12} width="0.76" height="0.76" rx="0.15" fill={ok ? COLORS[game.turn] : '#ef4444'} opacity="0.6" />}
        </g>
      })}
    </svg>
    {game.over ? <div className="kit-result" role="status">
      {score(game, 0) === score(game, 1) ? 'Hòa!' : ai && score(game, 0) > score(game, 1) ? '🎉 Bạn thắng!' : names[score(game, 0) > score(game, 1) ? 0 : 1] + ' thắng!'}
      <button type="button" className="kit-btn primary" onClick={begin}>▶ Chơi lại</button>
    </div> : <>
      <div className="cg-tray" data-scroll role="group" aria-label="Khối còn lại">
        {game.hands[ai ? 0 : game.turn].map(p => <button key={p} type="button" className="kit-btn cg-piece" aria-pressed={p === piece} aria-label={`Khối ${PIECES[p].length} ô số ${p + 1}`} disabled={!mine} onClick={() => pick(p)}>
          <svg viewBox="0 0 5 5" aria-hidden="true">{PIECES[p].map(([x, y]) => <rect key={x + ',' + y} x={x + 0.05} y={y + 0.05} width="0.9" height="0.9" fill="currentColor" />)}</svg>
        </button>)}
      </div>
      <div className="kit-row">
        <button type="button" className="kit-btn" disabled={piece === null} onClick={() => setForm(turn90(form))}>⟳ Xoay</button>
        <button type="button" className="kit-btn" disabled={piece === null} onClick={() => setForm(flip(form))}>⇋ Lật</button>
        <button type="button" className="kit-btn primary wide" disabled={!ok || !mine} onClick={() => put(piece, ghost)}>Đặt khối</button>
      </div>
      <p className="kit-hint">{piece === null ? 'Chọn một khối rồi chạm vào bàn.' : 'Chạm ô để thử chỗ đặt, đỏ là không được.'}</p>
    </>}
  </Frame>
}
