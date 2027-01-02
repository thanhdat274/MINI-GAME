import React, { useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import { Frame, useBest, useFrame, useKeys, useSounds } from '../kit/kit'
import { GOAL, LEVELS, ZONE, createRace, tick, hop, needle, aiTarget } from './rules.mjs'

const MODES = [['ai', 'Đua với máy'], ['two', '2 người', 'Chung máy']]
const HARD = [['easy', 'Dễ', 'Kim chậm'], ['hard', 'Khó', 'Kim nhanh']]
const COLORS = ['#e11d48', '#2563eb']

export default function SaccoRace({ player }) {
  const [started, setStarted] = useState(false)
  const [mode, setMode] = useState('ai')
  const [level, setLevel] = useState('easy')
  const [race, setRace] = useState(createRace)
  const [said, setSaid] = useState(['', ''])
  const live = useRef(race)
  const target = useRef(0.5)
  const sound = useSounds('saccorace')
  const [best, record] = useBest('saccorace', player, level, (a, b) => a < b)
  const two = mode === 'two'
  const put = next => { live.current = next; setRace(next) }

  function jump(who) {
    const { race: next, result } = hop(live.current, who, needle(live.current.time, LEVELS[level].swing))
    if (!result) return
    put(next)
    setSaid(old => old.map((s, i) => i === who ? { great: 'Tuyệt!', good: 'Được!', fall: 'Ngã!' }[result] : s))
    if (next.winner !== null) {
      sound.play(two || next.winner === 0 ? 'win' : 'miss')
      if (!two && next.winner === 0) record(Math.round(next.time * 10) / 10)
    } else sound.play(result === 'fall' ? 'miss' : 'flip')
  }
  useFrame(started && race.winner === null, dt => {
    const before = needle(live.current.time, LEVELS[level].swing)
    put(tick(live.current, dt))
    if (two) return
    const after = needle(live.current.time, LEVELS[level].swing)
    // Máy nhảy khi kim đi qua điểm đã nhắm.
    if (live.current.runners[1].wait === 0 && (before - target.current) * (after - target.current) <= 0) {
      jump(1)
      target.current = aiTarget(level)
    }
  })
  useKeys(started, { Space: () => jump(0), Enter: () => two && jump(1) })
  const begin = () => { put(createRace()); setSaid(['', '']); target.current = aiTarget(level); setStarted(true) }

  if (!started) return <StartScreen path="nhay-bao-bo" start={begin}>
    <Choices title="Chế độ" options={MODES} value={mode} onChange={setMode} />
    <Choices title="Độ khó" options={HARD} value={level} onChange={setLevel} />
  </StartScreen>

  const names = two ? ['Người 1', 'Người 2'] : ['Bạn', 'Máy']
  const at = needle(race.time, LEVELS[level].swing)
  return <Frame label={(two ? '2 người' : 'Đua với máy') + (level === 'hard' ? ' · Khó' : ' · Dễ')} sound={sound}
    busy={race.winner === null && race.time > 1} leave={() => setStarted(false)}
    stats={[['Thời gian', race.time.toFixed(1) + 's'], ['Kỷ lục', best ? best + 's' : '—']]}>
    <svg className="kit-stage" viewBox="0 0 320 190" role="img" aria-label={names.map((n, i) => n + ' ' + Math.floor(race.runners[i].pos) + ' mét').join(', ')}>
      <rect width="320" height="190" fill="#8fd17f" />
      <rect x="292" width="6" height="190" fill="#fff" />
      <line x1="0" y1="95" x2="320" y2="95" stroke="#fff" strokeWidth="2" strokeDasharray="8 8" />
      {race.runners.map((r, i) => {
        const x = 16 + r.pos / GOAL * 262, up = r.wait > 0 && said[i] !== 'Ngã!' ? Math.sin(Math.min(1, r.wait / 0.45) * Math.PI) * 18 : 0
        return <g key={i} transform={`translate(${x} ${(i ? 150 : 62) - up}) rotate(${r.wait > 0 && said[i] === 'Ngã!' ? 75 : 0})`}>
          <path d="M-13 -8 H13 L16 22 Q0 28 -16 22 Z" fill="#c9a26b" stroke="#7c5a2e" strokeWidth="2" />
          <circle cy="-18" r="10" fill="#f8d2a8" /><path d="M-11 -20 Q0 -36 11 -20 Z" fill={COLORS[i]} />
          <text y="-36" textAnchor="middle" fontSize="12" fontWeight="700" fill="#14321f">{names[i]} {said[i]}</text>
        </g>
      })}
    </svg>
    <svg className="kit-stage" viewBox="0 0 100 10" preserveAspectRatio="none" style={{ height: 30 }} aria-hidden="true">
      <rect x={ZONE[0] * 100} width={(ZONE[1] - ZONE[0]) * 100} height="10" fill="#22c55e" />
      <rect x={at * 98} width="2" height="10" fill="var(--ink)" />
    </svg>
    {race.winner !== null ? <div className="kit-result" role="status">
      {two ? names[race.winner] + ' về đích trước!' : race.winner === 0 ? '🎉 Bạn thắng sau ' + race.time.toFixed(1) + ' giây!' : 'Máy về đích trước.'}
      <button type="button" className="kit-btn primary" onClick={begin}>▶ Chơi lại</button>
    </div> : <div className="kit-row">
      {(two ? [0, 1] : [0]).map(i => <button key={i} type="button" className="kit-btn wide" onPointerDown={() => jump(i)}>{two ? 'Nhảy · ' + names[i] : 'Nhảy! (Space)'}</button>)}
    </div>}
    <p className="kit-hint">Bấm khi vạch đen nằm trong vùng xanh. Đúng giữa thì nhảy xa nhất.</p>
  </Frame>
}
