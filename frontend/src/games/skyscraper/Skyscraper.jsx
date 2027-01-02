import React, { useEffect, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import { Frame, useBest, useKeys, useSounds } from '../kit/kit'
import { generate, solved } from './rules.mjs'

const HARD = [['easy', 'Dễ', '4 tầng'], ['hard', 'Khó', '5 tầng']]

export default function Skyscraper({ player }) {
  const [started, setStarted] = useState(false)
  const [level, setLevel] = useState('easy')
  const [puzzle, setPuzzle] = useState(null)
  const [cells, setCells] = useState([])
  const [pick, setPick] = useState(null)
  const [seconds, setSeconds] = useState(0)
  const sound = useSounds('skyscraper')
  const [best, record] = useBest('skyscraper', player, level, (a, b) => a < b)
  const done = started && solved(puzzle, cells)

  useEffect(() => {
    if (!started || done) return
    const timer = setInterval(() => setSeconds(s => s + 1), 1000)
    return () => clearInterval(timer)
  }, [started, done])
  function write(v) {
    if (pick === null || done || puzzle.given[pick]) return
    const next = cells.map((old, i) => i === pick ? v : old)
    setCells(next)
    if (solved(puzzle, next)) { sound.play('win'); record(Math.max(1, seconds)) }
    else sound.play('flip')
  }
  useKeys(started, Object.fromEntries([...[1, 2, 3, 4, 5].filter(v => v <= (puzzle?.n || 0)).map(v => ['Digit' + v, () => write(v)]), ['Backspace', () => write(0)]]))
  const begin = () => { const p = generate(level); setPuzzle(p); setCells([...p.given]); setPick(null); setSeconds(0); setStarted(true) }

  if (!started) return <StartScreen path="toa-nha-choc-troi" start={begin}>
    <Choices title="Độ khó" options={HARD} value={level} onChange={setLevel} />
  </StartScreen>

  const { n, clues, given } = puzzle
  const label = (x, y, v) => v ? <text key={x + ':' + y} x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize="0.5" fontWeight="700" fill="var(--ink)">{v}</text> : null
  const clash = i => cells[i] && cells.some((v, j) => j !== i && v === cells[i] && (j % n === i % n || Math.floor(j / n) === Math.floor(i / n)))
  return <Frame label={level === 'hard' ? 'Khó' : 'Dễ'} sound={sound} busy={!done && cells.some((v, i) => v && !given[i])} leave={() => setStarted(false)}
    stats={[['Thời gian', seconds + 's'], ['Kỷ lục', best ? best + 's' : '—']]}>
    <svg className="kit-stage" viewBox={`-1 -1 ${n + 2} ${n + 2}`} style={{ aspectRatio: 1, maxWidth: 'min(100%,50vh)' }} role="grid" aria-label="Bàn tòa nhà">
      {cells.map((v, i) => {
        const x = i % n, y = Math.floor(i / n)
        return <g key={i} role="gridcell" tabIndex={0} aria-label={`Hàng ${y + 1} cột ${x + 1}: ${v || 'trống'}`} onClick={() => setPick(i)} onKeyDown={e => { if (e.key === 'Enter') setPick(i) }}>
          <rect x={x + 0.03} y={y + 0.03} width="0.94" height="0.94" rx="0.12" fill={i === pick ? '#fde68a' : given[i] ? '#cbd5e1' : '#f8fafc'} stroke="#64748b" strokeWidth="0.03" />
          {v > 0 && <rect x={x + 0.14} y={y + 0.92 - v * 0.15} width="0.2" height={v * 0.15} fill="#6366f1" />}
          {v > 0 && <text x={x + 0.6} y={y + 0.53} textAnchor="middle" dominantBaseline="central" fontSize="0.5" fontWeight="700" fill={clash(i) ? '#dc2626' : '#0f172a'}>{v}</text>}
        </g>
      })}
      {clues.top.map((v, x) => label(x + 0.5, -0.45, v))}{clues.bottom.map((v, x) => label(x + 0.5, n + 0.5, v))}
      {clues.left.map((v, y) => label(-0.45, y + 0.5, v))}{clues.right.map((v, y) => label(n + 0.45, y + 0.5, v))}
    </svg>
    {done ? <div className="kit-result" role="status">🎉 Giải xong sau {seconds} giây!
      <button type="button" className="kit-btn primary" onClick={begin}>▶ Ván mới</button>
    </div> : <div className="kit-row">
      {Array.from({ length: n }, (_, i) => <button key={i} type="button" className="kit-btn" disabled={pick === null || !!given[pick]} onClick={() => write(i + 1)}>{i + 1}</button>)}
      <button type="button" className="kit-btn" aria-label="Xóa ô" disabled={pick === null || !!given[pick]} onClick={() => write(0)}>⌫</button>
    </div>}
    <p className="kit-hint">Mỗi hàng, cột đủ 1–{n}. Số ngoài mép là số tòa nhìn thấy từ phía đó, tòa cao che tòa thấp.</p>
  </Frame>
}
