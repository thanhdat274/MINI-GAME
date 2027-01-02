import React, { useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import { Frame, useBest, useFrame, useKeys, useSounds } from '../kit/kit'
import { HEIGHT, GREASE, LEVELS, createClimb, step } from './rules.mjs'

const HARD = [['easy', 'Dễ', '60 giây'], ['hard', 'Khó', '50 giây, trơn hơn']]

export default function GreasePole({ player }) {
  const [started, setStarted] = useState(false)
  const [level, setLevel] = useState('easy')
  const [state, setState] = useState(createClimb)
  const live = useRef(state)
  const holding = useRef(false)
  const sound = useSounds('greasepole')
  const [best, record] = useBest('greasepole', player, level, (a, b) => a < b)
  const put = next => { live.current = next; setState(next) }
  const grip = on => { holding.current = on }

  useFrame(started && state.status === 'playing', dt => {
    const next = step(live.current, holding.current, dt, level)
    put(next)
    if (next.status === 'won') { sound.play('win'); record(Math.round(next.time * 10) / 10) }
    if (next.status === 'lost') sound.play('miss')
  })
  useKeys(started, { Space: () => grip(true), 'up:Space': () => grip(false), ArrowUp: () => grip(true), 'up:ArrowUp': () => grip(false) })
  const begin = () => { grip(false); put(createClimb()); setStarted(true) }

  if (!started) return <StartScreen path="leo-cot-mo" start={begin}>
    <Choices title="Độ khó" options={HARD} value={level} onChange={setLevel} />
  </StartScreen>

  const y = h => 270 - h / HEIGHT * 240
  return <Frame label={level === 'hard' ? 'Khó' : 'Dễ'} sound={sound} busy={state.status === 'playing' && state.time > 2} leave={() => setStarted(false)}
    stats={[['Độ cao', state.height.toFixed(1) + '/' + HEIGHT + 'm'], ['Còn', Math.max(0, Math.ceil(LEVELS[level].time - state.time)) + 's'], ['Kỷ lục', best ? best + 's' : '—']]}>
    <svg className="kit-stage" viewBox="0 0 200 290" role="img" aria-label={'Đang ở độ cao ' + state.height.toFixed(1) + ' mét'}>
      <rect width="200" height="290" fill="#bfe3ff" /><rect y="280" width="200" height="10" fill="#7a5a34" />
      <rect x="92" y="24" width="16" height="256" fill="#b98a4e" />
      {GREASE.map(([a, b]) => <rect key={a} x="92" y={y(b)} width="16" height={y(a) - y(b)} fill="#f4e27a" />)}
      <circle cx="100" cy="18" r="12" fill="#e11d48" /><text x="118" y="23" fontSize="16">🎁</text>
      <g transform={`translate(100 ${y(state.height)})`} opacity={state.tired ? 0.6 : 1}>
        <circle cy="-22" r="10" fill="#f8d2a8" /><rect x="-10" y="-13" width="20" height="22" rx="7" fill="#2563eb" />
        <path d="M-9 -8 L8 -14 M-9 6 L9 12" stroke="#f8d2a8" strokeWidth="5" strokeLinecap="round" />
      </g>
      <rect x="10" y="20" width="12" height="250" rx="6" fill="#fff" />
      <rect x="10" y={270 - state.stamina * 2.5} width="12" height={state.stamina * 2.5} rx="6" fill={state.tired ? '#ef4444' : '#22c55e'} />
    </svg>
    {state.status !== 'playing' ? <div className="kit-result" role="status">
      {state.status === 'won' ? '🎉 Giật được giải sau ' + state.time.toFixed(1) + ' giây!' : 'Hết giờ, chưa tới đỉnh.'}
      <button type="button" className="kit-btn primary" onClick={begin}>▶ Chơi lại</button>
    </div> : <div className="kit-row">
      <button type="button" className="kit-btn wide" onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); grip(true) }}
        onPointerUp={() => grip(false)} onPointerCancel={() => grip(false)} onContextMenu={e => e.preventDefault()}>Giữ để leo (Space)</button>
    </div>}
    <p className="kit-hint">{state.tired ? 'Kiệt sức! Nghỉ cho thanh sức xanh lại.' : 'Đoạn vàng rất trơn: đủ sức rồi hãy leo qua.'}</p>
  </Frame>
}
