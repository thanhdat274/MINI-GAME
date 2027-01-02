import React, { useEffect, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import { Frame, useFrame, useSounds } from '../kit/kit'
import { W, H, createDuel, fire, trace, aim } from './rules.mjs'

const MODES = [['ai', 'Đấu máy'], ['two', '2 người', 'Chung máy']]
const HARD = [['easy', 'Dễ'], ['hard', 'Khó']]
const COLORS = ['#dc2626', '#2563eb']

export default function TankDuel() {
  const [started, setStarted] = useState(false)
  const [mode, setMode] = useState('ai')
  const [level, setLevel] = useState('easy')
  const [duel, setDuel] = useState(createDuel)
  const [aims, setAims] = useState([[45, 60], [45, 60]])
  const [shot, setShot] = useState(null)
  const sound = useSounds('tankduel')
  const ai = mode === 'ai'
  const mine = !shot && duel.winner === null && !(ai && duel.turn === 1)
  const [angle, power] = aims[duel.turn]
  const shoot = (a, p) => { sound.play('flip'); setShot({ a, p, path: trace(duel, a, p).path, at: 0 }) }

  useFrame(started && !!shot, dt => setShot(s => s && { ...s, at: s.at + dt * 90 }))
  useEffect(() => {
    if (!shot || shot.at < shot.path.length - 1) return
    const next = fire(duel, shot.a, shot.p)
    const damaged = next.tanks.some((t, i) => t.hp < duel.tanks[i].hp)
    sound.play(next.winner !== null ? (ai && next.winner === 1 ? 'miss' : 'win') : damaged ? 'match' : 'miss')
    setDuel(next)
    setShot(null)
  }, [shot, duel, ai, sound])
  useEffect(() => {
    if (!started || !ai || duel.turn !== 1 || duel.winner !== null || shot) return
    const timer = setTimeout(() => { const s = aim(duel, level); shoot(s.angle, s.power) }, 900)
    return () => clearTimeout(timer)
  }, [started, ai, duel, shot, level])
  const begin = () => { setDuel(createDuel()); setShot(null); setAims([[45, 60], [45, 60]]); setStarted(true) }

  if (!started) return <StartScreen path="dau-xe-tang" start={begin}>
    <Choices title="Chế độ" options={MODES} value={mode} onChange={setMode} />
    {ai && <Choices title="Độ khó" options={HARD} value={level} onChange={setLevel} />}
  </StartScreen>

  const names = ai ? ['Bạn', 'Máy'] : ['Người 1', 'Người 2']
  const set = (i, value) => setAims(old => old.map((v, who) => who === duel.turn ? v.map((x, j) => j === i ? value : x) : v))
  const ball = shot?.path[Math.min(shot.path.length - 1, Math.floor(shot.at))]
  return <Frame label={ai ? 'Đấu máy · ' + (level === 'hard' ? 'Khó' : 'Dễ') : '2 người'} sound={sound}
    busy={duel.winner === null && duel.tanks.some(t => t.hp < 100)} leave={() => setStarted(false)}
    stats={[[names[0], duel.tanks[0].hp + ' máu'], ['Gió', (duel.wind < 0 ? '← ' : '→ ') + Math.abs(duel.wind)], [names[1], duel.tanks[1].hp + ' máu']]}>
    <svg className="kit-stage" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Chiến trường">
      <rect width={W} height={H} fill="#bfe3ff" />
      <polygon points={`0,${H} ` + duel.ground.map((y, x) => x + ',' + y).join(' ') + ` ${W},${H}`} fill="#8a6b3f" stroke="#3f7d3a" strokeWidth="4" />
      {duel.tanks.map((t, i) => {
        const y = duel.ground[t.x], rad = aims[i][0] * Math.PI / 180
        return <g key={i}><line x1={t.x} y1={y - 12} x2={t.x + Math.cos(rad) * 18 * (i ? -1 : 1)} y2={y - 12 - Math.sin(rad) * 18} stroke="#1f2937" strokeWidth="4" />
          <rect x={t.x - 13} y={y - 12} width="26" height="11" rx="5" fill={COLORS[i]} /><circle cx={t.x} cy={y - 12} r="6" fill={COLORS[i]} />
          {duel.turn === i && duel.winner === null && <text x={t.x} y={y - 38} textAnchor="middle" fontSize="16">▼</text>}</g>
      })}
      {ball && <circle cx={ball[0]} cy={ball[1]} r="4" fill="#111827" />}
    </svg>
    {duel.winner !== null ? <div className="kit-result" role="status">
      {duel.winner < 0 ? 'Cả hai cùng nổ, hòa!' : (ai && duel.winner === 0 ? '🎉 Bạn thắng!' : names[duel.winner] + ' thắng!')}
      <button type="button" className="kit-btn primary" onClick={begin}>▶ Chơi lại</button>
    </div> : <>
      <label className="kit-row">Góc {angle}°<input type="range" min="10" max="85" value={angle} disabled={!mine} onChange={e => set(0, +e.target.value)} /></label>
      <label className="kit-row">Lực {power}<input type="range" min="20" max="100" value={power} disabled={!mine} onChange={e => set(1, +e.target.value)} /></label>
      <div className="kit-row"><button type="button" className="kit-btn primary wide" disabled={!mine} onClick={() => shoot(angle, power)}>💥 Bắn · {names[duel.turn]}</button></div>
    </>}
  </Frame>
}
