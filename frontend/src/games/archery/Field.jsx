import {calmMode} from '../../feedback.mjs'
// Sân bắn: cảnh 3D, kéo cung, đồng hồ và chỉ số gió. Dùng chung cho chơi tại chỗ và phòng online.
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { DRAW, MIN_POWER, SECONDS, formOf, label, powerAt, rangeOf, shooterOf, startAim, swayAt, targetAt, windOf } from './rules.mjs'
import { createScene } from './scene.mjs'
import { lookOf } from './skins.mjs'

const TIP = 'Giữ và kéo để ngắm, thả ra để bắn'
const clamp = (v, m) => Math.max(-m, Math.min(m, v))
const round = v => Math.round(v * 10000) / 10000

// match: ván đang hiện. flight: { shot, hit, by, mine, landed } là cú bắn cần diễn. can: tới lượt người ở máy này.
// gears: mẫu cung tên của từng ghế.
export default function Field({ match, flight, can, paused = false, timed, gears = [], sound, onShot, onLanded, children }) {
  const box = useRef(null), world = useRef(null), meter = useRef(null), cancel = useRef(null)
  const live = useRef({})
  const hand = useRef(null)                     // Đang kéo cung: { held, x, y, clicked }
  const aim = useRef({ x: 0, y: 0 })
  const keys = useRef(new Set())
  const offset = useRef(0)                      // Lệch giờ của bia chạy.
  const [drawing, setDrawing] = useState(false)
  const [left, setLeft] = useState(SECONDS)
  const [tip, setTip] = useState(TIP)
  const [pop, setPop] = useState(null)
  const [broken, setBroken] = useState(false)
  const wind = windOf(match), range = rangeOf(match.range)
  // Mẫu của người đang cầm cung.
  const gear = gears[match.done ? 0 : shooterOf(match)], looks = useMemo(() => ({ bow: lookOf(gear, 'bow'), arrow: lookOf(gear, 'arrow') }), [gear?.bow, gear?.arrow])
  live.current = { match, can: can && !flight && !paused, sound, onShot, onLanded, wind, looks }
  const time = now => { const p = range.move?.period; return p ? (((now / 1000 + offset.current) % p) + p) % p : 0 }

  function press() {
    const { can, sound } = live.current
    if (!can || hand.current || document.querySelector('dialog[open]')) return
    sound.prepare()
    hand.current = { held: 0, clicked: false }
    setDrawing(true)
  }
  function drop(text) {
    if (!hand.current) return
    hand.current = null
    setDrawing(false)
    if (text) setTip(text)
  }
  function release() {
    if (!hand.current) return
    const { held } = hand.current, power = powerAt(held), { match, sound, onShot } = live.current
    if (power < MIN_POWER) return drop('Giữ lâu hơn để kéo hết cung rồi mới thả')
    const sway = swayAt(match.range, held, match.n * 0.37)
    drop(TIP)
    sound.play('loose')
    onShot({ x: round(aim.current.x + sway.x), y: round(aim.current.y + sway.y), power: round(power), t: round(time(performance.now())) })
  }
  const calls = useRef({})
  calls.current = { press, release, drop }

  useEffect(() => {
    let scene
    try { scene = createScene(box.current, match.range, { calm: calmMode() }) } catch { setBroken(true); return }
    world.current = scene
    scene.onFrame = (now, gap) => {
      const { match, can, sound, wind, looks } = live.current, h = hand.current, s = scene.state
      const step = gap * (h ? 0.5 : 1.4)
      if (can) {
        for (const [code, x, y] of [['ArrowLeft', -1, 0], ['ArrowRight', 1, 0], ['ArrowUp', 0, 1], ['ArrowDown', 0, -1]]) if (keys.current.has(code)) nudge(x * step, y * step)
      }
      let sway = { x: 0, y: 0 }
      if (h) {
        h.held += gap * 1000
        sway = swayAt(match.range, h.held, match.n * 0.37)
        if (!h.clicked && h.held >= DRAW) { h.clicked = true; sound.play('click') }
        if (meter.current) {
          meter.current.style.width = (powerAt(h.held) * 100) + '%'
          meter.current.dataset.full = h.held >= DRAW
        }
      }
      Object.assign(s, { x: aim.current.x + sway.x, y: aim.current.y + sway.y, draw: h ? Math.max(0.02, (powerAt(h.held) - 0.3) / 0.7) : 0,
        by: match.turn, armed: can, wind, looks, targetX: targetAt(match.range, time(now)) })
    }
    // Chỉ để kiểm tra độ nặng của cảnh.
    box.current.sceneInfo = scene.info
    return () => { world.current = null; scene.dispose() }
  }, [match.range])

  function nudge(x, y) { aim.current = { x: clamp(aim.current.x + x, 2.6), y: clamp(aim.current.y + y, 1.8) } }

  // Mũi mới: tầm ngắm lệch khỏi tâm, bia chỉ giữ tên của hiệp này.
  const end = match.ends.at(-1)
  useEffect(() => {
    if (flight) return
    drop()
    aim.current = startAim(match)
    setPop(null)
  }, [match.seed, match.n, match.range, Boolean(flight)])
  useEffect(() => {
    if (!flight) world.current?.arrows(end.hits.flatMap((hits, by) => hits.map((h, k) => ({ ...h, by, look: lookOf(gears[by + 2 * (k % match.size)], 'arrow') }))))
  }, [match.seed, match.n, match.range, Boolean(flight), JSON.stringify(gears)])
  useEffect(() => { if (!can) drop() }, [can])

  useEffect(() => {
    if (!flight) return
    const { shot, hit, by, mine } = flight
    const show = () => {
      setPop({ text: label(hit), good: hit.score >= 9, by })
      live.current.sound.play(!hit.score ? 'miss' : hit.score === 10 ? 'ten' : 'thud')
    }
    if (!shot || !world.current) { // Hết giờ, không có tên để bay.
      show()
      const timer = setTimeout(() => live.current.onLanded(), 1300)
      return () => clearTimeout(timer)
    }
    if (!mine) { offset.current = shot.t - performance.now() / 1000; live.current.sound.play('loose') }
    let current = true
    world.current.fly({ from: { x: shot.x, y: shot.y }, hit, by, look: live.current.looks.arrow, seconds: range.flight, landed: () => current && show(), done: () => current && live.current.onLanded() })
    return () => { current = false }
  }, [flight])

  const pausedRef = useRef(paused)
  pausedRef.current = paused
  // Đồng hồ chỉ chạy khi tới lượt mình và trang đang mở.
  useEffect(() => {
    setLeft(SECONDS)
    if (!can || !timed) return
    let used = 0, last = performance.now()
    const timer = setInterval(() => {
      const now = performance.now()
      if (!pausedRef.current && (timed === 'server' || (!document.hidden && !document.querySelector('dialog[open]')))) used += now - last
      last = now
      setLeft(Math.max(0, Math.ceil(SECONDS - used / 1000)))
      if (used >= SECONDS * 1000) { clearInterval(timer); calls.current.drop(); live.current.onShot(null) }
    }, 200)
    return () => clearInterval(timer)
  }, [can, timed, match.seed, match.n])

  useEffect(() => {
    const codes = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']
    function down(e) {
      if (!live.current.can || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || e.target.closest?.('button,input,select,a')) return
      if (codes.includes(e.code)) { e.preventDefault(); keys.current.add(e.code) }
      if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) calls.current.press() }
      if (e.code === 'Escape') calls.current.drop('Đã hạ cung')
    }
    function up(e) {
      keys.current.delete(e.code)
      if (e.code === 'Space' && hand.current) { e.preventDefault(); calls.current.release() }
    }
    const away = () => { point.current = null; keys.current.clear(); calls.current.drop() }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', away)
    document.addEventListener('visibilitychange', away)
    return () => { document.removeEventListener('visibilitychange', away); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', away) }
  }, [])

  const point = useRef(null)
  const over = e => { const b = cancel.current?.getBoundingClientRect(); return b && e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom }
  const pointer = {
    onPointerDown(e) {
      if (e.button || point.current || !live.current.can) return
      e.currentTarget.setPointerCapture(e.pointerId)
      point.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
      press()
    },
    onPointerMove(e) {
      const p = point.current
      if (!p || p.id !== e.pointerId || !hand.current || !world.current) return
      const k = world.current.scale() * 0.8
      nudge((e.clientX - p.x) * k, (p.y - e.clientY) * k)
      point.current = { id: p.id, x: e.clientX, y: e.clientY }
    },
    onPointerUp(e) {
      if (point.current?.id !== e.pointerId) return
      point.current = null
      over(e) ? drop('Đã hạ cung, ngắm lại nhé') : release()
    },
    onPointerCancel(e) { if (point.current?.id === e.pointerId) { point.current = null; drop() } },
    onLostPointerCapture(e) { if (point.current?.id === e.pointerId) { point.current = null; drop() } }
  }

  if (broken) return <p className="ac-note" role="alert">Máy này không bật được đồ họa 3D (WebGL). Hãy thử trình duyệt khác.</p>
  const ready = can && !flight
  return <div className="ac-field">
    <div className={'ac-view' + (ready ? ' ac-ready' : '')} ref={box} {...pointer} role="img"
      aria-label={`Sân bắn ${range.name}. ${wind ? `Gió ${Math.abs(wind)} mét trên giây sang ${wind < 0 ? 'trái' : 'phải'}` : 'Không có gió'}`}/>
    <div className="ac-hud">
      <div className="ac-wind"><small>Gió</small>
        {wind ? <><svg viewBox="0 0 40 20" width="40" height="20" aria-hidden="true" style={{ transform: wind < 0 ? 'scaleX(-1)' : undefined }}>
          <path d={`M${20 - 5 - Math.abs(wind) * 3} 10H${20 + 3 + Math.abs(wind) * 3}m-6-6l6 6-6 6`} fill="none" stroke="currentColor" strokeWidth="3.500" strokeLinecap="round" strokeLinejoin="round"/></svg>
        <b>{Math.abs(wind).toFixed(1)} m/s</b></> : <b>Lặng gió</b>}</div>
      {timed && ready && <div className={'ac-clock' + (left <= 5 ? ' ac-late' : '')} role="timer" aria-label={`Còn ${left} giây`}>{left}</div>}
    </div>
    {pop && <div className={'ac-pop' + (pop.good ? ' ac-good' : '')} role="status">{pop.text === 'M' ? 'Trượt!' : pop.text}</div>}
    {ready && <div className="ac-foot">
      {drawing ? <><div className="ac-power" aria-hidden="true"><i ref={meter}/></div><div className="ac-cancel" ref={cancel}>✕ Thả vào đây để hạ cung</div></>
        : <p>{tip}</p>}
    </div>}
    {children}
  </div>
}

// Bảng tỉ số và các mũi của hiệp đang bắn.
// members: tên từng người khi đấu đội, xếp theo ghế. shooter: ghế đang bắn.
export function Score({ match, names, turn, members, shooter }) {
  const solo = match.rule === 'solo', end = match.ends.at(-1), { arrows } = formOf(match.size)
  const show = match.ends.length > 1 && !end.hits.flat().length && !match.done ? match.ends.at(-2) : end
  return <div className={'ac-score' + (solo ? ' ac-solo' : '') + (members ? ' ac-team' : '')}>
    {names.map((name, seat) => <div key={seat} className={'ac-side' + seat + (turn === seat ? ' ac-turn' : '')}>
      <strong>{name}</strong>
      {members && <small className="ac-members">{[seat, seat + 2].map(i => <span key={i} className={shooter === i ? 'ac-now' : ''}>{members[i]}</span>)}</small>}
      <b className="ac-points">{match.points[seat]}</b>
      <span className="ac-chips">{Array.from({ length: show.off ? match.size : arrows }, (_, i) => <Chip key={i} hit={show.hits[seat][i]}/>)}</span>
    </div>)}
    <div className="ac-mid"><b>{end.off ? 'Phân định' : 'Hiệp ' + match.ends.length}</b><small>{range(match)}</small></div>
  </div>
}
const range = match => rangeOf(match.range).name
export const tint = hit => !hit ? 'none' : !hit.score ? 'm' : hit.score > 8 ? 'gold' : hit.score > 6 ? 'red' : hit.score > 4 ? 'blue' : hit.score > 2 ? 'black' : 'white'
export const Chip = ({ hit }) => <i className={'ac-chip ac-' + tint(hit)}>{hit ? label(hit) : ''}</i>

export function Sheet({ match, names }) {
  const ends = match.ends.filter(e => e.hits.flat().length)
  if (!ends.length) return null
  return <details className="ac-sheet" open={match.done || undefined}><summary>Phiếu điểm</summary>
    <div><table><thead><tr><th>Hiệp</th>{names.map((n, i) => <th key={i}>{n}</th>)}</tr></thead>
      <tbody>{ends.map((end, i) => <tr key={i}><th>{end.off ? '⚡' : i + 1}</th>{names.map((_, seat) => <td key={seat}>
        <span className="ac-chips">{end.hits[seat].map((h, k) => <Chip key={k} hit={h}/>)}</span>
        {!end.off && <b>{end.hits[seat].reduce((n, h) => n + h.score, 0)}</b>}
        {end.gain && match.rule === 'set' && !end.off && <small>+{end.gain[seat]}</small>}</td>)}</tr>)}</tbody></table></div>
  </details>
}
export function endNews(match, end, names) {
  if (match.rule === 'solo') return `Hiệp này được ${end.hits[0].reduce((n, h) => n + h.score, 0)}/30 điểm.`
  if (end.off) return end.gain[0] === end.gain[1] ? 'Vẫn bằng nhau, bắn phân định lại!' : `${names[end.gain[0] ? 0 : 1]} gần tâm hơn!`
  const [a, b] = end.hits.map(h => h.reduce((n, x) => n + x.score, 0))
  const text = `Hiệp ${match.ends.indexOf(end) + 1}: ${a} – ${b}. ` + (a === b ? 'Hòa hiệp' : names[a > b ? 0 : 1] + ' thắng hiệp')
  return text + (match.rule === 'set' ? a === b ? ', mỗi bên +1.' : ', +2 điểm.' : '.') + (match.ends.at(-1).off && !match.done ? ' Bằng điểm, bắn một mũi phân định!' : '')
}
