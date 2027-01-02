import React, { useEffect, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import { Frame, useBest, useSounds } from '../kit/kit'
import { generate, check } from './rules.mjs'

const HARD = [['easy', 'Dễ', 'Bàn 6×6'], ['hard', 'Khó', 'Bàn 8×8']]
const fresh = level => ({ ...generate(level), bulbs: new Set(), marks: new Set(), seconds: 0 })

export default function Akari({ player }) {
  const [started, setStarted] = useState(false)
  const [level, setLevel] = useState('easy')
  const [game, setGame] = useState(null)
  const sound = useSounds('akari')
  const [best, record] = useBest('akari', player, level, (a, b) => a < b)
  const result = game && check(game.n, game.clues, game.bulbs)

  useEffect(() => {
    if (!started || result?.solved) return
    const timer = setInterval(() => setGame(g => ({ ...g, seconds: g.seconds + 1 })), 1000)
    return () => clearInterval(timer)
  }, [started, result?.solved])
  // Chạm lần lượt: đèn → dấu × → trống.
  function tap(i) {
    if (result.solved || game.clues[i] !== null) return
    const bulbs = new Set(game.bulbs), marks = new Set(game.marks)
    if (bulbs.delete(i)) marks.add(i)
    else if (!marks.delete(i)) bulbs.add(i)
    setGame({ ...game, bulbs, marks })
    if (check(game.n, game.clues, bulbs).solved) { sound.play('win'); record(Math.max(1, game.seconds)) }
    else sound.play('flip')
  }
  const begin = () => { setGame(fresh(level)); setStarted(true) }

  if (!started) return <StartScreen path="thap-den" start={begin}>
    <Choices title="Độ khó" options={HARD} value={level} onChange={setLevel} />
  </StartScreen>

  const n = game.n
  return <Frame label={level === 'hard' ? 'Khó' : 'Dễ'} sound={sound} busy={!result.solved && game.bulbs.size > 0} leave={() => setStarted(false)}
    stats={[['Đèn', game.bulbs.size], ['Thời gian', game.seconds + 's'], ['Kỷ lục', best ? best + 's' : '—']]}>
    <svg className="kit-stage" viewBox={`0 0 ${n} ${n}`} style={{ aspectRatio: 1, maxWidth: 'min(100%,52vh)' }} role="grid" aria-label="Bàn thắp đèn">
      {game.clues.map((clue, i) => {
        const x = i % n, y = Math.floor(i / n), bulb = game.bulbs.has(i)
        return <g key={i} role="gridcell" tabIndex={0} onClick={() => tap(i)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(i) } }}
          aria-label={`Hàng ${y + 1} cột ${x + 1}: ${clue !== null ? 'tường ' + (clue < 0 ? '' : clue) : bulb ? 'đèn' : result.lit.has(i) ? 'sáng' : 'tối'}`}>
          <rect x={x} y={y} width="1" height="1" fill={clue !== null ? '#1f2937' : result.lit.has(i) ? '#fde68a' : '#f8fafc'} stroke="#94a3b8" strokeWidth="0.03" />
          {clue !== null && clue >= 0 && <text x={x + 0.5} y={y + 0.52} textAnchor="middle" dominantBaseline="central" fontSize="0.6" fontWeight="700" fill={result.wrong.has(i) ? '#fff' : '#4ade80'}>{clue}</text>}
          {bulb && <circle cx={x + 0.5} cy={y + 0.5} r="0.3" fill={result.clash.has(i) ? '#dc2626' : '#f59e0b'} stroke="#7c2d12" strokeWidth="0.06" />}
          {game.marks.has(i) && <text x={x + 0.5} y={y + 0.52} textAnchor="middle" dominantBaseline="central" fontSize="0.5" fill="#64748b">×</text>}
        </g>
      })}
    </svg>
    {result.solved ? <div className="kit-result" role="status">🎉 Sáng cả bàn sau {game.seconds} giây!
      <button type="button" className="kit-btn primary" onClick={begin}>▶ Ván mới</button>
    </div> : <>
      <div className="kit-row"><button type="button" className="kit-btn" onClick={() => setGame({ ...game, bulbs: new Set(), marks: new Set() })}>Xóa hết</button></div>
      <p className="kit-hint">Chạm ô để đặt đèn, chạm lần nữa đánh dấu ×. Ô số cho biết có mấy đèn nằm sát nó.</p>
    </>}
  </Frame>
}
