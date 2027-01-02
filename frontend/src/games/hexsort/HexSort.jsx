import React, { useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import { Frame, useBest, useSounds } from '../kit/kit'
import { CELLS, LEVELS, createGame, place } from './rules.mjs'

const HARD = [['easy', 'Dễ', '4 màu'], ['hard', 'Khó', '6 màu']]
const COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#14b8a6']
const hex = (x, y, r) => Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 180 * (60 * i - 30); return (x + r * Math.cos(a)).toFixed(1) + ',' + (y + r * Math.sin(a)).toFixed(1) }).join(' ')
// Vẽ chồng: mỗi miếng lệch lên một chút, số là tổng số miếng.
const Stack = ({ x, y, stack }) => <g>{stack.slice(-10).map((c, i) => <polygon key={i} points={hex(x, y - i * 2.2, 22)} fill={COLORS[c]} stroke="#0f172a" strokeWidth="0.8" />)}
  <text x={x} y={y - (Math.min(10, stack.length) - 1) * 2.2} textAnchor="middle" dominantBaseline="central" fontSize="13" fontWeight="700" fill="#fff">{stack.length}</text></g>

export default function HexSort({ player }) {
  const [started, setStarted] = useState(false)
  const [level, setLevel] = useState('easy')
  const [game, setGame] = useState(() => createGame('easy'))
  const [slot, setSlot] = useState(0)
  const sound = useSounds('hexsort')
  const [best, record] = useBest('hexsort', player, level)
  const active = game.offer[slot] ? slot : game.offer.findIndex(Boolean)

  function put(cell) {
    const next = place(game, active, cell)
    if (next === game) return
    sound.play(next.status === 'won' ? 'win' : next.status === 'lost' ? 'miss' : next.score > game.score ? 'match' : 'flip')
    if (next.score > game.score) record(next.score)
    setGame(next)
  }
  const begin = () => { setGame(createGame(level)); setSlot(0); setStarted(true) }

  if (!started) return <StartScreen path="xep-mau-luc-giac" start={begin}>
    <Choices title="Độ khó" options={HARD} value={level} onChange={setLevel} />
  </StartScreen>

  return <Frame label={level === 'hard' ? 'Khó' : 'Dễ'} sound={sound} busy={game.status === 'playing' && game.board.some(s => s.length)} leave={() => setStarted(false)}
    stats={[['Điểm', game.score + '/' + LEVELS[level].goal], ['Kỷ lục', best || '—']]}>
    <svg className="kit-stage" viewBox="-130 -124 260 244" style={{ maxHeight: '46vh' }} role="grid" aria-label="Bàn lục giác">
      {CELLS.map(([q, r], i) => {
        const x = 46 * (q + r / 2), y = 40 * r, stack = game.board[i]
        return <g key={i} role="gridcell" tabIndex={0} aria-label={`Ô ${i + 1}: ${stack.length ? stack.length + ' miếng' : 'trống'}`} onClick={() => put(i)} onKeyDown={e => { if (e.key === 'Enter') put(i) }}>
          <polygon points={hex(x, y, 25)} fill="var(--surface)" stroke="var(--border)" strokeWidth="1.5" />
          {stack.length > 0 && <Stack x={x} y={y} stack={stack} />}
        </g>
      })}
    </svg>
    {game.status !== 'playing' ? <div className="kit-result" role="status">
      {game.status === 'won' ? '🎉 Đủ điểm, bạn thắng!' : 'Bàn đầy rồi. Được ' + game.score + ' điểm.'}
      <button type="button" className="kit-btn primary" onClick={begin}>▶ Chơi lại</button>
    </div> : <div className="kit-row" role="group" aria-label="Chồng đang có">
      {game.offer.map((stack, i) => <button key={i} type="button" className="kit-btn" style={{ width: 88, height: 70, padding: 2 }} aria-pressed={i === active} aria-label={`Chồng ${i + 1}`} disabled={!stack} onClick={() => setSlot(i)}>
        <svg viewBox="-26 -46 52 72" height="62" aria-hidden="true">{stack && <Stack x={0} y={0} stack={stack} />}</svg>
      </button>)}
    </div>}
    <p className="kit-hint">Chọn một chồng rồi chạm ô trống. Lớp trên cùng cùng màu sẽ dồn lại, đủ 10 miếng thì nổ.</p>
  </Frame>
}
