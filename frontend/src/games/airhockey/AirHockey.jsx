import React, { useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import { Frame, useFrame, useSounds } from '../kit/kit'
import { W, H, PUCK, MALLET, GOAL, createMatch, step, bot } from './rules.mjs'

const MODES = [['ai', 'Đấu máy'], ['two', '2 người', 'Mỗi người một đầu']]
const HARD = [['easy', 'Dễ'], ['hard', 'Khó']]

export default function AirHockey() {
  const [started, setStarted] = useState(false)
  const [mode, setMode] = useState('ai')
  const [level, setLevel] = useState('easy')
  const [match, setMatch] = useState(createMatch)
  const live = useRef(match), targets = useRef([null, null]), svg = useRef()
  const sound = useSounds('airhockey')
  const ai = mode === 'ai'
  const put = next => { live.current = next; setMatch(next) }

  useFrame(started && match.winner === null, dt => {
    const old = live.current
    const next = step(old, [targets.current[0], ai ? bot(old, level, dt) : targets.current[1]], dt)
    put(next)
    if (next.winner !== null) sound.play(ai && next.winner === 1 ? 'miss' : 'win')
    else if (next.score[0] + next.score[1] > old.score[0] + old.score[1]) sound.play(ai && next.score[1] > old.score[1] ? 'miss' : 'match')
  })
  // Mỗi ngón tay điều khiển tay cầm ở nửa sân nó chạm vào.
  const owners = useRef(new Map())
  function point(e, down) {
    const box = svg.current.getBoundingClientRect(), scale = Math.min(box.width / W, box.height / H)
    const x = (e.clientX - box.left - (box.width - W * scale) / 2) / scale, y = (e.clientY - box.top - (box.height - H * scale) / 2) / scale
    if (down) { owners.current.set(e.pointerId, !ai && y < H / 2 ? 1 : 0); svg.current.setPointerCapture(e.pointerId) }
    const who = owners.current.get(e.pointerId) ?? (e.pointerType === 'mouse' && ai ? 0 : undefined)
    if (who !== undefined) targets.current[who] = { x, y }
  }
  const lift = e => owners.current.delete(e.pointerId)
  const begin = () => { targets.current = [null, null]; owners.current.clear(); put(createMatch()); setStarted(true) }

  if (!started) return <StartScreen path="khuc-con-cau-ban" start={begin}>
    <Choices title="Chế độ" options={MODES} value={mode} onChange={setMode} />
    {ai && <Choices title="Độ khó" options={HARD} value={level} onChange={setLevel} />}
  </StartScreen>

  const names = ai ? ['Bạn', 'Máy'] : ['Dưới', 'Trên']
  return <Frame label={ai ? 'Đấu máy · ' + (level === 'hard' ? 'Khó' : 'Dễ') : '2 người'} sound={sound}
    busy={match.winner === null && match.score[0] + match.score[1] > 0} leave={() => setStarted(false)}
    stats={[[names[0], match.score[0]], [names[1], match.score[1]]]}>
    <svg ref={svg} className="kit-stage" viewBox={`0 0 ${W} ${H}`} style={{ height: '60vh', maxHeight: 520 }} role="img" aria-label={'Tỉ số ' + match.score.join(' - ')}
      onPointerDown={e => point(e, true)} onPointerMove={e => point(e)} onPointerUp={lift} onPointerCancel={lift}>
      <rect width={W} height={H} fill="#e0f2fe" stroke="#0369a1" strokeWidth="6" />
      <line x1="0" y1={H / 2} x2={W} y2={H / 2} stroke="#f43f5e" strokeWidth="3" /><circle cx={W / 2} cy={H / 2} r="45" fill="none" stroke="#f43f5e" strokeWidth="3" />
      {[0, H - 10].map(y => <rect key={y} x={(W - GOAL) / 2} y={y} width={GOAL} height="10" fill="#0f172a" />)}
      {match.mallets.map((m, i) => <g key={i}><circle cx={m.x} cy={m.y} r={MALLET} fill={i ? '#2563eb' : '#dc2626'} /><circle cx={m.x} cy={m.y} r="9" fill="#fff" opacity=".7" /></g>)}
      <circle cx={match.puck.x} cy={match.puck.y} r={PUCK} fill="#111827" />
    </svg>
    {match.winner !== null ? <div className="kit-result" role="status">
      {ai && match.winner === 0 ? '🎉 Bạn thắng!' : names[match.winner] + ' thắng!'}
      <button type="button" className="kit-btn primary" onClick={begin}>▶ Chơi lại</button>
    </div> : <p className="kit-hint">Kéo tay cầm trong nửa sân của mình. Tới 7 bàn là thắng.</p>}
  </Frame>
}
