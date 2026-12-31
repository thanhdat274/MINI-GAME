import {pixelRatio} from '../../pixels.mjs'
import {lightMode} from '../../quality'
import {buzz} from '../../feel'
// Phần dùng chung của ván trên máy và ván online: điều khiển, khung vẽ 2D/3D, bảng thông tin.
import React, { useEffect, useRef } from 'react'
import SoundButton from '../../SoundButton'
import { W, H, ITEMS, MOBS, ROUND_TIME, flowNext } from './rules.mjs'
import { HEROES, THEMES } from './looks.mjs'
import { createView as create2D } from './view2d.mjs'
import { createSound } from './sound.mjs'

const KEYS = {
  KeyW: [0, 'up'], KeyS: [0, 'down'], KeyA: [0, 'left'], KeyD: [0, 'right'], Space: [0, 'bomb'],
  ArrowUp: [1, 'up'], ArrowDown: [1, 'down'], ArrowLeft: [1, 'left'], ArrowRight: [1, 'right'], Enter: [1, 'bomb'], NumpadEnter: [1, 'bomb']
}
// Độ nét và bóng đổ: máy vẽ không kịp thì tự lùi một bậc. Nhớ lại để ván sau khỏi dò từ đầu.
const QUALITY = [[2, true], [1.5, true], [1.25, false], [1, false], [0.75, false]]
const quality = { '3d': 0, '2d': 0 }
let switched = false // Chỉ tự chuyển sang 2D một lần, người chơi bật lại 3D thì thôi.
// Trả về 'fit' khi vừa đổi bậc, 'slow' khi 3D quá sức máy. Lùi mà không nhanh hơn
// (máy khóa 30 hình/giây để tiết kiệm pin) thì trả lại độ nét.
function createTuner(mode) {
  const worst = QUALITY.length - 1
  let total = 0, frames = 0, skip = true, before = null, from = 0, tried = 0, done = false
  return dt => {
    if (done || dt <= 0) return null
    total += dt; frames++
    if (total < 1.2) return null
    const mean = total / frames
    total = frames = 0
    if (skip) { skip = false; return null } // Lúc mới dựng cảnh luôn chậm.
    if (before !== null) {
      tried = mean > before * 0.9 ? tried + 1 : 0
      if (!tried) from = quality[mode]
    }
    before = null
    if (mean < 0.022) return null
    if (mode === '3d' && mean > 0.045 && quality[mode] === worst && !switched) { switched = done = true; return 'slow' }
    if (tried === 2) { quality[mode] = from; done = true; return 'fit' }
    if (quality[mode] === worst) return null
    if (!tried) from = quality[mode]
    before = mean; skip = true
    quality[mode] = mean > 0.045 ? worst : quality[mode] + 1
    return 'fit'
  }
}

export const LEVELS = [['easy', 'Dễ'], ['medium', 'Vừa'], ['hard', 'Khó']]

export function Choice({ label, value, options, onChange, disabled }) {
  return <div className="bomb-choice" role="group" aria-label={label}><b>{label}</b><div>
    {options.map(([id, name]) => <button key={String(id)} type="button" disabled={disabled} aria-pressed={value === id} onClick={() => onChange(id)}>{name}</button>)}
  </div></div>
}

export function usePlay(enabled) {
  const audio = useRef(null), loud = useRef(enabled)
  loud.current = enabled
  useEffect(() => () => { audio.current?.close(); audio.current = null }, [])
  return useRef(name => { if (loud.current) (audio.current ||= createSound()).play(name) }).current
}

// solo: cả hai bộ phím điều khiển một người. idle(): đang không nhận phím. pause: bấm P hoặc Esc. away: rời cửa sổ.
export function useControls({ solo, idle, pause, away }) {
  const pad = useRef(null), held = useRef([[], []]), tap = useRef([false, false]), now = useRef()
  now.current = { idle, pause, away }
  useEffect(() => {
    const release = () => { pad.current = null; held.current = [[], []]; tap.current = [false, false] }
    function down(e) {
      if (document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea')) return
      if (now.current.pause && (e.code === 'KeyP' || e.code === 'Escape')) { if (!e.repeat) now.current.pause(); return }
      const key = KEYS[e.code]
      if (!key || now.current.idle()) return
      // Nút đang được chọn bằng Tab vẫn bấm được bằng Enter hoặc Space.
      if (key[1] === 'bomb' && e.target.matches?.('button:focus-visible,a:focus-visible')) return
      e.preventDefault()
      const seat = solo ? 0 : key[0]
      if (key[1] === 'bomb') { if (!e.repeat) tap.current[seat] = true }
      else if (!e.repeat) held.current[seat] = [...held.current[seat].filter(d => d !== e.code), e.code]
    }
    function up(e) { held.current = held.current.map(list => list.filter(d => d !== e.code)) }
    function leave() { release(); now.current.away?.() }
    const hidden = () => document.hidden && leave()
    addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', leave)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', leave)
      document.removeEventListener('visibilitychange', hidden)
    }
  }, [])
  return useRef({
    release: () => { pad.current = null; held.current = [[], []]; tap.current = [false, false] },
    // Mỗi lần bấm đặt bom chỉ dùng cho một nhịp.
    read() {
      const out = held.current.map((list, i) => ({ dir: i === 0 && pad.current ? pad.current : list.length ? KEYS[list.at(-1)][1] : null, bomb: tap.current[i] }))
      tap.current = [false, false]
      return out
    },
    hold: dir => { pad.current = dir },
    bomb: () => { tap.current[0] = true }
  }).current
}

export function Pad({ controls }) {
  const finger = useRef(null)
  useEffect(() => {
    function reset() { finger.current = null; controls.hold(null) }
    window.addEventListener('blur', reset)
    return () => { window.removeEventListener('blur', reset); reset() }
  }, [controls])
  // Kéo ngón tay trên cụm phím để đổi hướng mà không cần nhấc lên.
  function steer(e) {
    if (finger.current !== e.pointerId) return
    const box = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - box.left - box.width / 2, y = e.clientY - box.top - box.height / 2
    if (x*x + y*y < 144) return controls.hold(null)
    controls.hold(Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up')
  }
  function letGo(e) {
    if (finger.current !== e.pointerId) return
    finger.current = null
    controls.hold(null)
  }
  return <div className="bomb-touch">
    <div className="bomb-pad" role="group" aria-label="Di chuyển" onPointerMove={steer} onPointerUp={letGo} onPointerCancel={letGo} onLostPointerCapture={letGo}
      onPointerDown={e => {
        if (finger.current !== null || e.button !== 0) return
        e.preventDefault()
        finger.current = e.pointerId
        e.currentTarget.setPointerCapture(e.pointerId)
        steer(e)
      }}>
      <i>▲</i><i>◀</i><i>▶</i><i>▼</i></div>
    <button type="button" aria-label="Đặt bom" onPointerDown={e => { e.preventDefault(); controls.bomb() }}>💣</button>
  </div>
}

const ARROWS = { right: '➡️', down: '⬇️', left: '⬅️', up: '⬆️' }

export function Hud({ s, wins, goal, me = -1 }) {
  return <div className="bomb-hud">{s.players.map(p => <div key={p.id} data-team={s.teams ? p.id >> 1 : undefined} className={p.alive ? '' : 'out'} style={{ '--hero': HEROES[p.id].color }}>
    <i aria-hidden="true">{p.alive ? HEROES[p.id].icon : '💀'}</i>
    <div><b>{s.teams ? p.id < 2 ? '🔵 ' : '🔴 ' : ''}{p.name}{p.id === me && ' (bạn)'}</b>
      {goal > 0 && <small aria-label={`Thắng ${wins[p.id]} trên ${goal}`}>{'★'.repeat(wins[p.id]) + '☆'.repeat(Math.max(0, goal - wins[p.id]))}</small>}
      <em><span title="Bom còn đặt được / sức chứa" style={{color:'inherit'}}>{ITEMS.bomb}{Math.max(0,p.cap-s.bombs.filter(b=>b.owner===p.id).length)}/{p.cap}</span> {ITEMS.fire}{p.range} {ITEMS.shoe}{Math.round((p.speed - 3.6) / 0.4) + 1}{p.shield && ' ' + ITEMS.shield}{p.kick && ' ' + ITEMS.kick}{p.pierce && ' ' + ITEMS.pierce}</em></div>
  </div>)}
    {s.mobs && <div style={{ '--hero': '#b3261e' }}><i aria-hidden="true">👹</i><div><b>Còn {s.mobs.length} quái vật</b>
      <em>{Object.keys(MOBS).map(k => [k, s.mobs.filter(m => m.kind === k).length]).filter(x => x[1]).map(([k, n]) => MOBS[k].icon + n).join(' ')}</em></div></div>}
    {s.map === 'flow' && <div className="bomb-flow" style={{ '--hero': '#1c9bb8' }}><i aria-hidden="true">{ARROWS[flowNext(s).dir]}</i><div><b>Dòng nước</b><em>{Math.ceil(flowNext(s).left)} giây nữa</em></div></div>}</div>
}

export function Bar({ time, mode, setMode, sound, children }) {
  const left = Math.max(0, Math.ceil(ROUND_TIME - time))
  return <div className="bomb-bar">
    <strong className={left <= 10 ? 'late' : ''}>{left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Tường đang khép lại!'}</strong>
    <div role="group" aria-label="Hiển thị">{['3d', '2d'].map(m => <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>{m.toUpperCase()}</button>)}</div>
    <SoundButton sound={sound}/>
    {children}
  </div>
}

// frame(giây trôi qua) → { s, events, still }. Đổi 2D/3D chỉ thay phần vẽ, ván đang chơi giữ nguyên.
export function Stage({ mode, theme, onFail, frame, children }) {
  const canvas = useRef(null), stage = useRef(null), next = useRef(frame)
  next.current = frame
  useEffect(() => {
    const tune = createTuner(mode), target = canvas.current
    let view, id, stopped = false, last = 0, observer, fit
    // Máy hết bộ nhớ đồ họa thì trình duyệt thu lại cảnh 3D.
    const lost = () => { if (!stopped && mode === '3d') onFail() }
    target.addEventListener('webglcontextlost', lost)
    function tick(now) {
      id = requestAnimationFrame(tick)
      const dt = Math.min(0.1, (now - last) / 1000 || 0)
      last = now
      const { s, events, still } = next.current(dt)
      const verdict = still ? null : tune(dt)
      if (verdict === 'fit') fit()
      if (verdict === 'slow') return onFail()
      if (events.some(e => e.type === 'boom' || e.type === 'die') && matchMedia('(pointer:coarse)').matches && navigator.userActivation?.hasBeenActive) buzz(events.some(e => e.type === 'die') ? 90 : 25)
      view.react(events)
      view.draw(s, still ? 0 : dt)
    }
    async function start() {
      let make = create2D
      try { if (mode === '3d') make = (await import('./view3d.mjs')).createView } catch { onFail(); return }
      if (stopped) return
      try { view = make(canvas.current, THEMES[theme]) } catch (error) {
        if (mode === '2d') throw error
        onFail()
        return
      }
      fit = () => {
        if (!stage.current) return // Ván vừa đóng.
        const { clientWidth: w, clientHeight: h } = stage.current
        const [ratio, rich] = QUALITY[quality[mode]]
        if (w && h) view.resize(w, h, pixelRatio(w,h,Math.min(ratio, devicePixelRatio || 1),lightMode()), rich && !lightMode())
      }
      fit()
      observer = new ResizeObserver(fit)
      observer.observe(stage.current)
      id = requestAnimationFrame(tick)
    }
    start()
    return () => { stopped = true; cancelAnimationFrame(id); target.removeEventListener('webglcontextlost', lost); observer?.disconnect(); view?.dispose() }
  }, [mode])
  return <div className="bomb-field"><div className="bomb-stage" ref={stage} style={{ '--ratio': (W + 1) / (H + 1) }}>
    <canvas key={mode} ref={canvas} role="img" aria-label="Bàn chơi Đặt bom mê cung"/>
    {children}
  </div></div>
}
