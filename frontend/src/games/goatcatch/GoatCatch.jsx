import React, { useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import { Frame, useBest, useKeys, useSounds } from '../kit/kit'
import { LEVELS, createHunt, go, hearing, distance } from './rules.mjs'

const HARD = [['easy', 'Dễ', 'Sân 5×5'], ['hard', 'Khó', 'Sân 7×7, dê lanh']]
const PAD = [['left', '◀', 'Sang trái'], ['up', '▲', 'Đi lên'], ['down', '▼', 'Đi xuống'], ['right', '▶', 'Sang phải']]

export default function GoatCatch({ player }) {
  const [started, setStarted] = useState(false)
  const [level, setLevel] = useState('easy')
  const [state, setState] = useState(() => createHunt('easy'))
  const sound = useSounds('goatcatch')
  const [best, record] = useBest('goatcatch', player, level)

  function walk(dir) {
    const next = go(state, dir)
    if (next === state) return
    setState(next)
    if (next.status === 'won') { sound.play('win'); record(next.left + 1) }
    else sound.play(next.status === 'lost' ? 'miss' : distance(next.you, next.goat) <= 1 ? 'match' : 'flip')
  }
  useKeys(started, { ArrowUp: () => walk('up'), ArrowDown: () => walk('down'), ArrowLeft: () => walk('left'), ArrowRight: () => walk('right') })
  const begin = () => { setState(createHunt(level)); setStarted(true) }

  if (!started) return <StartScreen path="bit-mat-bat-de" start={begin}>
    <Choices title="Độ khó" options={HARD} value={level} onChange={setLevel} />
  </StartScreen>

  const over = state.status !== 'playing', cell = 280 / state.size
  const mid = v => 10 + v * cell + cell / 2
  return <Frame label={level === 'hard' ? 'Khó' : 'Dễ'} sound={sound} busy={!over && state.trail.length > 0} leave={() => setStarted(false)}
    stats={[['Bước còn', state.left + '/' + LEVELS[level].steps], ['Dư nhiều nhất', best ? best + ' bước' : '—']]}>
    <svg className="kit-stage" viewBox="0 0 300 300" role="img" aria-label={hearing(state)}>
      <rect width="300" height="300" fill="#1f2a44" />
      {Array.from({ length: state.size * state.size }, (_, i) => <rect key={i} x={10 + i % state.size * cell + 2} y={10 + Math.floor(i / state.size) * cell + 2} width={cell - 4} height={cell - 4} rx="6" fill="#33415f" />)}
      {state.trail.map((p, i) => <circle key={i} cx={mid(p.x)} cy={mid(p.y)} r="4" fill="#94a3b8" />)}
      <text x={mid(state.you.x)} y={mid(state.you.y)} textAnchor="middle" dominantBaseline="central" fontSize={cell * 0.6}>🙈</text>
      {over && <text x={mid(state.goat.x)} y={mid(state.goat.y)} textAnchor="middle" dominantBaseline="central" fontSize={cell * 0.6}>🐐</text>}
    </svg>
    {over ? <div className="kit-result" role="status">
      {state.status === 'won' ? '🎉 Bắt được dê, còn dư ' + state.left + ' bước!' : 'Hết bước, dê thoát mất rồi.'}
      <button type="button" className="kit-btn primary" onClick={begin}>▶ Chơi lại</button>
    </div> : <>
      <p className="kit-result" aria-live="polite">🔔 {hearing(state)}</p>
      <div className="kit-row">{PAD.map(([dir, icon, name]) => <button key={dir} type="button" className="kit-btn" aria-label={name} onClick={() => walk(dir)}>{icon}</button>)}</div>
    </>}
  </Frame>
}
