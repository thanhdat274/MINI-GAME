import React, { useEffect, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import { Frame, useSounds } from '../kit/kit'
import { N, ATT, DEF, KING, createGame, move, targets, choose, sideOf, special } from './rules.mjs'

const MODES = [['ai', 'Đấu máy'], ['two', '2 người', 'Cùng máy']]
const SIDES = [[DEF, 'Hộ vệ', 'Đưa vua ra góc'], [ATT, 'Phe vây', 'Bắt vua, đi trước']]
const HARD = [['easy', 'Dễ'], ['hard', 'Khó']]

export default function Viking() {
  const [started, setStarted] = useState(false)
  const [mode, setMode] = useState('ai')
  const [level, setLevel] = useState('easy')
  const [side, setSide] = useState(DEF)
  const [game, setGame] = useState(createGame)
  const [from, setFrom] = useState(null)
  const sound = useSounds('viking')
  const ai = mode === 'ai'
  const mine = !game.winner && (!ai || game.turn === side)
  const open = from === null ? [] : targets(game.board, from)

  function go(a, b) {
    const next = move(game, a, b)
    if (next === game) return
    const took = next.board.filter(Boolean).length < game.board.filter(Boolean).length
    sound.play(next.winner ? (ai && next.winner !== side ? 'miss' : 'win') : took ? 'match' : 'flip')
    setGame(next)
    setFrom(null)
  }
  useEffect(() => {
    if (!started || !ai || game.winner || game.turn === side) return
    const timer = setTimeout(() => { const m = choose(game, level); if (m) go(...m) }, 550)
    return () => clearTimeout(timer)
  }, [started, ai, game, side, level])
  const begin = () => { setGame(createGame()); setFrom(null); setStarted(true) }

  if (!started) return <StartScreen path="co-vay-vua" start={begin}>
    <Choices title="Chế độ" options={MODES} value={mode} onChange={setMode} />
    {ai && <Choices title="Bạn cầm" options={SIDES} value={side} onChange={setSide} />}
    {ai && <Choices title="Độ khó" options={HARD} value={level} onChange={setLevel} />}
  </StartScreen>

  const name = s => s === ATT ? 'Phe vây' : 'Hộ vệ'
  return <Frame label={ai ? 'Đấu máy · ' + (level === 'hard' ? 'Khó' : 'Dễ') : '2 người'} sound={sound}
    busy={!game.winner && game.count > 1} leave={() => setStarted(false)}
    stats={[['Lượt', game.winner ? 'Hết ván' : name(game.turn)], ['Quân vây', game.board.filter(p => p === ATT).length], ['Hộ vệ', game.board.filter(p => p === DEF).length]]}>
    <svg className="kit-stage" viewBox="0 0 9 9" style={{ aspectRatio: 1, maxWidth: 'min(100%,52vh)' }} role="grid" aria-label="Bàn cờ 9 nhân 9">
      {game.board.map((p, i) => {
        const x = i % N, y = Math.floor(i / N)
        return <g key={i} role="gridcell" tabIndex={0} aria-label={`Hàng ${y + 1} cột ${x + 1}${p === ATT ? ', quân vây' : p === DEF ? ', hộ vệ' : p === KING ? ', vua' : ''}`}
          onClick={() => { if (!mine) return; if (open.includes(i)) go(from, i); else setFrom(sideOf(p) === game.turn ? i : null) }}
          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.dispatchEvent(new MouseEvent('click', { bubbles: true })) } }}>
          <rect x={x} y={y} width="1" height="1" fill={game.last.includes(i) ? '#fde68a' : special(i) ? '#b08150' : '#e7c99a'} stroke="#7c5a2e" strokeWidth="0.03" />
          {open.includes(i) && <circle cx={x + 0.5} cy={y + 0.5} r="0.16" fill="#15803d" />}
          {p && <circle cx={x + 0.5} cy={y + 0.5} r="0.38" fill={p === ATT ? '#1f2937' : '#fff'} stroke={from === i ? '#dc2626' : '#64748b'} strokeWidth={from === i ? 0.1 : 0.05} />}
          {p === KING && <text x={x + 0.5} y={y + 0.54} textAnchor="middle" dominantBaseline="central" fontSize="0.5">👑</text>}
        </g>
      })}
    </svg>
    {game.winner ? <div className="kit-result" role="status">
      {game.winner === 'draw' ? 'Hòa sau 200 nước.' : ai && game.winner === side ? '🎉 Bạn thắng!' : name(game.winner) + ' thắng!'}
      <button type="button" className="kit-btn primary" onClick={begin}>▶ Chơi lại</button>
    </div> : <p className="kit-hint">Quân đi thẳng như xe. Kẹp quân địch ở hai bên để ăn; vua phải bị vây cả bốn phía.</p>}
  </Frame>
}
