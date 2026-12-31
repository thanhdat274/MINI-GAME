// Đường băng: cảnh 3D, ngắm, thanh lực, đồng hồ. Dùng chung cho chơi tại chỗ, thử thách và phòng online.
import React, { useEffect, useRef, useState } from 'react'
import { calmMode } from '../../feedback.mjs'
import { AIM, MIN_POWER, MOVE, SECONDS, SPOTS, SWEET, countOf, finished, frameAt, labelOf, marksOf, runningScores, speedOf, totalOf } from './rules.mjs'
import { COLORS, LIFT, createScene } from './scene.mjs'
import { readSwing } from './swing.mjs'

const TIP = 'Cầm bóng, kéo lùi rồi vung lên để ném'
const CLIMB = 1000                   // Mili giây để thanh lực chạy từ đáy lên đỉnh.
const clamp = (v, m) => Math.max(-m, Math.min(m, v))
const fresh = () => ({ x: 0.12, a: -0.0075, s: 0 })
// Giữ nút thì lực chạy lên rồi xuống, tay hơi rung qua lại.
const powerAt = held => { const t = held / CLIMB % 2; return MIN_POWER + (1 - MIN_POWER) * (t < 1 ? t : 2 - t) }
const swayAt = held => Math.sin(held / 270) * 0.0042

// Nói lại cú ném vừa rồi để người chơi biết mà chỉnh tay.
function tellShot(p, off, s) {
  const side = Math.abs(off) < 0.0025 ? 'đúng hướng ngắm' : (Math.abs(off) < 0.008 ? 'hơi lệch ' : 'lệch ') + (off < 0 ? 'trái' : 'phải')
  return `${Math.round(speedOf(p) * 3.6)} km/h · ${side}${Math.abs(s) < 0.1 ? '' : ' · xoáy ' + (s < 0 ? 'trái' : 'phải')}`
}

// id đổi ở mỗi lần ném. flight: kết quả của bowl() cần diễn, kèm mine. can: tới lượt người ở máy này.
export default function Field({ id, standing, by, flight, can, paused = false, timed, sound, note, onShot, onLanded, children }) {
  const box = useRef(null), world = useRef(null), meter = useRef(null), live = useRef({})
  const hand = useRef(null)            // Đang giữ nút ném: { held }
  const aims = useRef([])              // Mỗi người chơi giữ hướng ngắm riêng.
  const keys = useRef(new Set())
  const [, redraw] = useState(0)
  const point = useRef(null)           // Ngón tay hoặc chuột đang kéo trên đường băng.
  const [grab, setGrab] = useState(false)
  const [told, setTold] = useState('')
  const [holding, setHolding] = useState(false)
  const [left, setLeft] = useState(SECONDS)
  const [tip, setTip] = useState(TIP)
  const [pop, setPop] = useState(null)
  const [broken, setBroken] = useState(false)
  const aim = aims.current[by] ||= fresh()
  const ready = can && !flight
  live.current = { can: ready && !paused, by, sound, onShot, onLanded }

  function change(more) {
    if (!live.current.can) return
    const now = aims.current[live.current.by], next = { ...now, ...more }
    aims.current[live.current.by] = { x: clamp(next.x, MOVE), a: clamp(next.a, AIM), s: clamp(next.s, 1) }
    redraw(n => n + 1)
  }
  function press() {
    if (!live.current.can || hand.current || point.current || document.querySelector('dialog[open]')) return
    live.current.sound.prepare()
    hand.current = { held: 0 }
    setHolding(true)
  }
  function letGo() { point.current = null; setGrab(false) }
  function drop(text) {
    letGo()
    if (!hand.current) return
    hand.current = null
    setHolding(false)
    if (text) setTip(text)
  }
  function release() {
    if (!hand.current) return
    const { held } = hand.current, { by, onShot } = live.current
    if (held < 220) return drop('Giữ nút lâu hơn để lấy đà rồi hãy thả')
    const p = powerAt(held), sway = swayAt(held), { x, a, s } = aims.current[by]
    drop(TIP)
    // Lấy đà quá tay thì bóng dễ lệch theo phía tay đang rung.
    const wild = p > SWEET[1] ? (p - SWEET[1]) * (sway < 0 ? -0.09 : 0.09) : 0
    setTold(tellShot(p, sway + wild, s))
    onShot({ x, a: a + sway + wild, p, s })
  }
  // Buông bóng sau khi vung. Trả về false nếu chưa đủ đà để thành cú ném.
  function toss() {
    const swing = readSwing(point.current.trail, point.current.height, world.current.heading())
    if (!swing) return false
    const { by, onShot } = live.current, { x, a, s } = aims.current[by], spin = clamp(s + swing.s, 1)
    letGo()
    setTip(TIP)
    setTold(tellShot(swing.p, swing.a, spin))
    onShot({ x, a: a + swing.a, p: swing.p, s: spin })
    return true
  }
  const calls = useRef({})
  calls.current = { press, release, drop, change }

  useEffect(() => {
    let scene
    try { scene = createScene(box.current, { calm: calmMode() }) } catch { setBroken(true); return }
    world.current = scene
    scene.onFrame = (now, gap) => {
      const { can, by } = live.current, h = hand.current, at = aims.current[by], held = code => Number(keys.current.has(code))
      if (can && keys.current.size && !h) {
        const turn = held('ArrowRight') - held('ArrowLeft'), step = held('KeyD') - held('KeyA'), spin = held('KeyE') - held('KeyQ')
        if (turn || step || spin) calls.current.change({ a: at.a + turn * gap * 0.02, x: at.x + step * gap * 0.35, s: at.s + spin * gap * 1.2 })
      }
      let sway = 0, p = 0.8
      if (h) {
        h.held += gap * 1000
        p = powerAt(h.held); sway = swayAt(h.held)
        if (meter.current) {
          meter.current.style.width = (p - MIN_POWER) / (1 - MIN_POWER) * 100 + '%'
          meter.current.dataset.zone = p < SWEET[0] ? 'low' : p > SWEET[1] ? 'high' : 'good'
        }
      }
      const mine = aims.current[by] || fresh()
      Object.assign(scene.state, { x: mine.x, a: mine.a + sway, s: mine.s, p, by, armed: can, held: Number(Boolean(point.current?.ball)), pull: point.current?.pull || 0 })
    }
    box.current.sceneInfo = scene.info // Chỉ để kiểm tra độ nặng của cảnh.
    return () => { world.current = null; scene.dispose() }
  }, [])

  useEffect(() => {
    if (flight) return
    drop()
    setPop(null)
    world.current?.rack(standing)
  }, [id, standing, Boolean(flight)])
  useEffect(() => { if (!can) drop() }, [can])

  useEffect(() => {
    if (!flight) return
    const { sim, by, before, kind, down, mine } = flight, { sound } = live.current
    let current = true
    const show = () => {
      if (!current) return
      setPop({ text: labelOf(flight), good: kind === 'strike' || kind === 'spare', by })
      if (kind === 'strike' || kind === 'spare') live.current.sound.play('strike')
      else if (!down) live.current.sound.play('miss')
    }
    if (!sim || !world.current) { // Hết giờ, không có bóng để lăn.
      show()
      const timer = setTimeout(() => current && live.current.onLanded(), 1300)
      return () => { current = false; clearTimeout(timer) }
    }
    if (!mine) aims.current[by] = { ...aims.current[by] || fresh(), x: flight.shot.x }
    sound.play('roll')
    world.current.fly({ sim, mask: before, by, lift: mine ? LIFT : 0, settled: show,
      hit: () => current && live.current.sound.play(sim.gutter ? 'gutter' : down > 3 ? 'crash' : 'tick'),
      done: () => current && live.current.onLanded() })
    return () => { current = false }
  }, [flight])

  const pausedRef = useRef(paused)
  pausedRef.current = paused
  // Đồng hồ chỉ chạy khi tới lượt mình. Chơi tại chỗ thì dừng lúc ẩn trang hoặc tạm dừng.
  useEffect(() => {
    setLeft(SECONDS)
    if (!ready || !timed) return
    let used = 0, last = performance.now()
    const timer = setInterval(() => {
      const now = performance.now()
      if (!pausedRef.current && (timed === 'server' || (!document.hidden && !document.querySelector('dialog[open]')))) used += now - last
      last = now
      setLeft(Math.max(0, Math.ceil(SECONDS - used / 1000)))
      if (used >= SECONDS * 1000) { clearInterval(timer); calls.current.drop(); live.current.onShot(null) }
    }, 200)
    return () => clearInterval(timer)
  }, [ready, timed, id])

  useEffect(() => {
    const codes = ['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', 'KeyQ', 'KeyE']
    function down(e) {
      if (!live.current.can || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || e.target.closest?.('button,input,select,a,summary')) return
      if (codes.includes(e.code)) { e.preventDefault(); keys.current.add(e.code) }
      if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) calls.current.press() }
      if (e.code === 'Escape') calls.current.drop('Đã dừng lấy đà')
    }
    function up(e) {
      keys.current.delete(e.code)
      if (e.code === 'Space' && hand.current) { e.preventDefault(); calls.current.release() }
    }
    const away = () => { keys.current.clear(); calls.current.drop() }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', away)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', away) }
  }, [])

  // Phần dưới là cầm bóng: kéo ngang để đổi chỗ đứng, kéo lùi rồi vung lên để ném. Kéo phía trên để xoay hướng.
  const lane = {
    onPointerDown(e) {
      if (flight) return world.current?.hurry()
      if (e.button || point.current || hand.current || !live.current.can) return
      e.currentTarget.setPointerCapture(e.pointerId)
      const r = e.currentTarget.getBoundingClientRect(), ball = (e.clientY - r.top) / r.height > 0.62
      live.current.sound.prepare()
      point.current = { id: e.pointerId, x: e.clientX, y0: e.clientY, ball, pull: 0, height: r.height, unit: Math.min(r.width, r.height * 0.75), trail: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }] }
      setGrab(ball)
    },
    onPointerMove(e) {
      const p = point.current
      if (!p || p.id !== e.pointerId) return
      const d = (e.clientX - p.x) / p.unit, at = aims.current[by], dy = (e.clientY - p.y0) / p.height
      p.x = e.clientX
      if (!p.ball) return change({ a: at.a + d * 0.075 })
      p.trail.push({ x: e.clientX, y: e.clientY, t: e.timeStamp })
      if (p.trail.length > 400) p.trail.splice(0, 200)
      // Đã bắt đầu vung thì chân đứng yên.
      if (Math.abs(dy) > 0.04) p.swinging = true
      if (!p.swinging) return change({ x: at.x + d * 1.25 })
      p.pull = Math.max(0, Math.min(1, dy * 4))
      if (dy < -0.28) toss() // Tay đã qua vạch ném thì bóng tự rời tay.
    },
    onPointerUp(e) {
      const p = point.current
      if (p?.id !== e.pointerId) return
      if (!p.ball) return letGo()
      p.trail.push({ x: e.clientX, y: e.clientY, t: e.timeStamp })
      if (!toss()) { letGo(); if (p.swinging) setTip('Vung lên nhanh hơn rồi buông tay') }
    },
    onPointerCancel: e => { if (point.current?.id === e.pointerId) letGo() }
  }
  const button = {
    onPointerDown(e) { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); press() },
    onPointerUp: release,
    onPointerCancel: () => drop(),
    onContextMenu: e => e.preventDefault(),
    onKeyDown(e) { if (['Space', 'Enter'].includes(e.code)) { e.preventDefault(); if (!e.repeat) press() } },
    onKeyUp(e) { if (['Space', 'Enter'].includes(e.code)) { e.preventDefault(); release() } },
    onBlur: () => drop()
  }

  if (broken) return <p className="bw-note" role="alert">Máy này không bật được đồ họa 3D (WebGL). Hãy thử trình duyệt khác.</p>
  const pins = flight && pop ? flight.left : flight ? flight.before : standing
  const slider = (label, key, max, low, high) => <label className="bw-slider">
    <span>{label}</span>
    <i aria-hidden="true">{low}</i>
    <input type="range" min={-max} max={max} step={max / 100} value={aim[key]} disabled={!ready} aria-label={label} onChange={e => change({ [key]: Number(e.target.value) })}/>
    <i aria-hidden="true">{high}</i>
  </label>
  return <>
    <div className="bw-field">
      <div className={'bw-view' + (ready ? ' bw-ready' : '') + (grab ? ' bw-grab' : '')} ref={box} {...lane} role="img" aria-label={`Đường băng, còn ${countOf(pins)} ky đứng`}/>
      <div className="bw-hud">
        <svg className="bw-rack" viewBox="0 0 74 64" role="img" aria-label={`Còn ${countOf(pins)} ky`}>
          {SPOTS.map(([x], i) => { const row = i < 1 ? 0 : i < 3 ? 1 : i < 6 ? 2 : 3
            return <circle key={i} cx={37 + x * 59} cy={55 - row * 15.5} r="6" fill={pins & 1 << i ? '#fffdf6' : 'none'} stroke={pins & 1 << i ? '#e0325c' : '#ffffff55'} strokeWidth="2"/> })}
        </svg>
        {ready && timed && <b className={'bw-clock' + (left <= 5 ? ' bw-late' : '')} role="timer" aria-label={`Còn ${left} giây`}>{left}</b>}
      </div>
      {pop && <b className={'bw-pop' + (pop.good ? ' bw-good' : '')} role="status">{pop.text}</b>}
      {!React.Children.toArray(children).length && <div className="bw-foot">
        {holding && <div className="bw-power" aria-hidden="true"><i ref={meter}/><u style={{ left: (SWEET[0] - MIN_POWER) / (1 - MIN_POWER) * 100 + '%', width: (SWEET[1] - SWEET[0]) / (1 - MIN_POWER) * 100 + '%' }}/></div>}
        <p>{grab ? '' : holding ? 'Thả tay khi lực vào vùng xanh' : ready ? tip : flight ? flight.mine && flight.sim && told ? told : 'Chạm để tua nhanh' : note}</p>
      </div>}
      {children}
    </div>
    <details className="bw-more"><summary>Chỉnh bằng thanh trượt và nút</summary>
    <div className="bw-panel">
      {slider('Chỗ đứng', 'x', MOVE, '◀', '▶')}
      {slider('Hướng', 'a', AIM, '↖', '↗')}
      {slider('Xoáy', 's', 1, '↶', '↷')}
      <button type="button" className="primary bw-throw" disabled={!ready} aria-label="Giữ để lấy đà, thả để ném" {...button}>{holding ? 'Thả!' : '🎳 Giữ để ném'}</button>
    </div>
    </details>
  </>
}

const Frames = ({ match, p, turn }) => {
  const sheet = match.sheet[p], sums = runningScores(sheet, match.frames), now = turn === p ? frameAt(match, p) : -1
  return <ol className="bw-frames" style={{ '--frames': match.frames }}>{Array.from({ length: match.frames }, (_, f) => {
    const marks = marksOf(sheet[f] || []), last = f === match.frames - 1
    return <li key={f} className={(f === now ? 'bw-now' : '') + (last ? ' bw-last' : '')}>
      <small>{f + 1}</small>
      <span>{last ? [0, 1, 2].map(i => <i key={i}>{marks[i] || ' '}</i>) : marks[0] === 'X' ? <i>X</i> : [0, 1].map(i => <i key={i}>{marks[i] || ' '}</i>)}</span>
      <b>{sums[f] ?? ' '}</b>
    </li>
  })}</ol>
}
// Tên và tổng điểm từng người, kèm bảng lượt của người đang ném.
export function Score({ match, names, turn, focus = 0 }) {
  const shown = turn ?? focus
  return <section className="bw-score" aria-label="Điểm">
    {match.players > 1 && <ul>{names.map((name, p) => <li key={p} className={(turn === p ? 'bw-turn' : '') + (match.out[p] ? ' bw-out' : '')} style={{ '--team': COLORS[p] }}>
      <strong>{name}</strong><b>{match.out[p] ? 'Rời' : totalOf(match.sheet[p])}</b></li>)}</ul>}
    <Frames match={match} p={shown} turn={turn}/>
  </section>
}
export function Sheet({ match, names }) {
  return <details className="bw-sheet"><summary>Bảng điểm đầy đủ</summary>
    <div>{names.map((name, p) => <section key={p} style={{ '--team': COLORS[p] }}><h3>{name}<b>{totalOf(match.sheet[p])}</b></h3><Frames match={match} p={p} turn={match.done || finished(match, p) ? null : match.turn}/></section>)}</div>
  </details>
}
