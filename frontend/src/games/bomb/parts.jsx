// Phần dùng chung của ván trên máy và ván online: điều khiển, khung vẽ 2D/3D, bảng thông tin.
import React, { useEffect, useRef } from 'react'
import SoundButton from '../../SoundButton'
import { W, H, ITEMS, ROUND_TIME } from './rules.mjs'
import { HEROES, THEMES } from './looks.mjs'
import { createView as create2D } from './view2d.mjs'
import { createSound } from './sound.mjs'

const KEYS = {
  KeyW: [0, 'up'], KeyS: [0, 'down'], KeyA: [0, 'left'], KeyD: [0, 'right'], Space: [0, 'bomb'],
  ArrowUp: [1, 'up'], ArrowDown: [1, 'down'], ArrowLeft: [1, 'left'], ArrowRight: [1, 'right'], Enter: [1, 'bomb'], NumpadEnter: [1, 'bomb']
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
  const held = useRef([[], []]), tap = useRef([false, false]), now = useRef()
  now.current = { idle, pause, away }
  useEffect(() => {
    const release = () => { held.current = [[], []]; tap.current = [false, false] }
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
    release: () => { held.current = [[], []]; tap.current = [false, false] },
    // Mỗi lần bấm đặt bom chỉ dùng cho một nhịp.
    read() {
      const out = held.current.map((list, i) => ({ dir: list.length ? (KEYS[list.at(-1)]?.[1] || list.at(-1)) : null, bomb: tap.current[i] }))
      tap.current = [false, false]
      return out
    },
    hold: dir => { held.current[0] = dir ? [dir] : [] },
    bomb: () => { tap.current[0] = true }
  }).current
}

export function Pad({ controls }) {
  // Kéo ngón tay trên cụm phím để đổi hướng mà không cần nhấc lên.
  function steer(e) {
    if (e.type === 'pointermove' && !e.currentTarget.hasPointerCapture(e.pointerId)) return
    const box = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - box.left - box.width / 2, y = e.clientY - box.top - box.height / 2
    if (Math.hypot(x, y) < 12) return
    controls.hold(Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up')
  }
  const letGo = () => controls.hold(null)
  return <div className="bomb-touch">
    <div className="bomb-pad" role="group" aria-label="Di chuyển" onPointerMove={steer} onPointerUp={letGo} onPointerCancel={letGo}
      onPointerDown={e => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); steer(e) }}>
      <i>▲</i><i>◀</i><i>▶</i><i>▼</i></div>
    <button type="button" aria-label="Đặt bom" onPointerDown={e => { e.preventDefault(); controls.bomb() }}>💣</button>
  </div>
}

export function Hud({ s, wins, goal, me = -1 }) {
  return <div className="bomb-hud">{s.players.map(p => <div key={p.id} className={p.alive ? '' : 'out'} style={{ '--hero': HEROES[p.id].color }}>
    <i aria-hidden="true">{p.alive ? HEROES[p.id].icon : '💀'}</i>
    <div><b>{p.name}{p.id === me && ' (bạn)'}</b>
      <small aria-label={`Thắng ${wins[p.id]} trên ${goal}`}>{'★'.repeat(wins[p.id]) + '☆'.repeat(Math.max(0, goal - wins[p.id]))}</small>
      <em>{ITEMS.bomb}{p.cap} {ITEMS.fire}{p.range} {ITEMS.shoe}{Math.round((p.speed - 3.6) / 0.4) + 1}{p.shield && ' ' + ITEMS.shield}{p.kick && ' ' + ITEMS.kick}</em></div>
  </div>)}</div>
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
    let view, id, stopped = false, last = 0, observer
    function tick(now) {
      id = requestAnimationFrame(tick)
      const dt = Math.min(0.1, (now - last) / 1000 || 0)
      last = now
      const { s, events, still } = next.current(dt)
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
      const fit = () => {
        if (!stage.current) return // Ván vừa đóng.
        const { clientWidth: w, clientHeight: h } = stage.current
        if (w && h) view.resize(w, h, Math.min(2, devicePixelRatio || 1))
      }
      fit()
      observer = new ResizeObserver(fit)
      observer.observe(stage.current)
      id = requestAnimationFrame(tick)
    }
    start()
    return () => { stopped = true; cancelAnimationFrame(id); observer?.disconnect(); view?.dispose() }
  }, [mode])
  return <div className="bomb-stage" ref={stage} style={{ '--ratio': (W + 1) / (H + 1) }}>
    <canvas key={mode} ref={canvas} role="img" aria-label="Bàn chơi Đặt bom mê cung"/>
    {children}
  </div>
}
