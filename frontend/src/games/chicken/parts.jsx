import {pixelRatio} from '../../pixels.mjs'
import {lightMode} from '../../quality'
import React, { useEffect, useRef, useState } from 'react'
import { feel } from '../../feel'
import { ALL_WAVES, BOSSES, H, LEGS, LEVELS, MAX_POWER, MODES, W, WEAPONS, bossesOf, isOver, timesOf, waveTitle } from './rules.mjs'
import { PILOTS, createView } from './view.mjs'
import { createSound } from './sound.mjs'

export const levelOptions = Object.entries(LEVELS).map(([id, l]) => [id, l.name, `${l.lives} mạng · điểm ×${l.worth.toLocaleString('vi-VN')}`])
export const weekOption = ['weekly', '📅 Tuần này', 'Luật đổi mỗi tuần']
export const modeOptions = [['campaign', MODES.campaign, `${ALL_WAVES} đợt, ${BOSSES.length} trùm`], ['endless', MODES.endless, 'Càng lâu càng khó']]
export const GUNS = { ion: '🔹', fan: '✳️', beam: '⚡' }
const KEYS = {
  KeyW: [0, 'up'], KeyS: [0, 'down'], KeyA: [0, 'left'], KeyD: [0, 'right'], Space: [0, 'fire'], KeyE: [0, 'rocket'],
  ArrowUp: [1, 'up'], ArrowDown: [1, 'down'], ArrowLeft: [1, 'left'], ArrowRight: [1, 'right'], Enter: [1, 'fire'], NumpadEnter: [1, 'fire'], Slash: [1, 'rocket'], Numpad0: [1, 'rocket']
}

export function useSound(enabled) {
  const audio = useRef(null), loud = useRef(enabled)
  loud.current = enabled
  useEffect(() => () => { audio.current?.close(); audio.current = null }, [])
  return useRef({
    play(name) { if (loud.current) (audio.current ||= createSound()).play(name) },
    music(on, boss) { if (on && loud.current) (audio.current ||= createSound()).music(true, boss); else audio.current?.music(false) }
  }).current
}

// solo: cả hai bộ phím và chuột điều khiển một tàu. ship(id): tàu đang vẽ. idle(): đang không nhận phím.
// pause: bấm P hoặc Esc. away: rời cửa sổ.
export function useControls({ solo, ship, idle, pause, away }) {
  const make = () => [0, 1].map(() => ({ held: new Set(), to: null, press: false, rocket: false }))
  const seats = useRef(null), fingers = useRef(new Map()), now = useRef()
  seats.current ||= make()
  now.current = { solo, ship, idle, pause, away }
  const release = () => { seats.current = make(); fingers.current.clear() }
  useEffect(() => {
    function down(e) {
      if (document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea')) return
      if (now.current.pause && (e.code === 'KeyP' || e.code === 'Escape')) { if (!e.repeat) now.current.pause(); return }
      const key = KEYS[e.code]
      if (!key || now.current.idle()) return
      // Nút đang được chọn bằng Tab vẫn bấm được bằng Enter hoặc Space.
      if (key[1] === 'fire' && e.target.matches?.('button:focus-visible,a:focus-visible')) return
      e.preventDefault()
      const seat = seats.current[now.current.solo ? 0 : key[0]]
      if (key[1] === 'rocket') { if (!e.repeat) seat.rocket = true; return }
      seat.held.add(e.code)
      if (key[1] !== 'fire') seat.to = null // Đang dùng phím thì bỏ chỗ chuột vừa trỏ.
    }
    function up(e) { for (const seat of seats.current) seat.held.delete(e.code) }
    function leave() { release(); now.current.away?.() }
    const hidden = () => document.hidden && leave()
    addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', leave)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', leave)
      document.removeEventListener('visibilitychange', hidden)
    }
  }, [])
  const spot = e => {
    const box = e.currentTarget.getBoundingClientRect()
    return { x: (e.clientX - box.left) / box.width * W, y: (e.clientY - box.top) / box.height * H }
  }
  return useRef({
    release,
    rocket(id) { seats.current[id].rocket = true },
    // Mỗi lần bấm tên lửa chỉ dùng cho một nhịp.
    read() {
      return seats.current.map(seat => {
        const key = { x: 0, y: 0, to: seat.to, fire: seat.press, rocket: seat.rocket }
        let left=false, right=false, up=false, down=false
        for (const code of seat.held) {
          switch (KEYS[code][1]) {
            case 'left': left=true; break
            case 'right': right=true; break
            case 'up': up=true; break
            case 'down': down=true; break
            case 'fire': key.fire=true; break
          }
        }
        key.x = right-left
        key.y = down-up
        seat.rocket = false
        return key
      })
    },
    // Chuột: tàu đi theo con trỏ, giữ chuột trái để bắn, chuột phải phóng tên lửa.
    // Ngón tay: kéo ở đâu cũng được, tàu đi theo quãng kéo và tự bắn.
    pointer: {
      onPointerDown(e) {
        if (now.current.idle()) return
        e.preventDefault()
        const at = spot(e)
        if (e.pointerType === 'mouse' && now.current.solo) {
          if (e.button === 2) { seats.current[0].rocket = true; return }
          if (e.button) return
          e.currentTarget.setPointerCapture(e.pointerId)
          Object.assign(seats.current[0], { to: at, press: true })
          return
        }
        if (e.button) return
        const taken = [...fingers.current.values()].map(f => f.id)
        const id = now.current.solo ? 0 : [0, 1].filter(n => !taken.includes(n)).sort((a, b) => Math.abs(now.current.ship(a).x - at.x) - Math.abs(now.current.ship(b).x - at.x))[0]
        if (id === undefined || taken.includes(id)) return
        e.currentTarget.setPointerCapture(e.pointerId)
        const p = now.current.ship(id)
        if (!p) return
        fingers.current.set(e.pointerId, { id, dx: p.x - at.x, dy: p.y - at.y })
        Object.assign(seats.current[id], { to: { x: p.x, y: p.y }, press: true })
      },
      onPointerMove(e) {
        const at = spot(e), finger = fingers.current.get(e.pointerId)
        if (finger) {
          // Kéo quá mép thì kéo ngược lại là tàu đi ngay.
          const to = { x: Math.min(W - 26, Math.max(26, at.x + finger.dx)), y: Math.min(H - 34, Math.max(H * .3, at.y + finger.dy)) }
          finger.dx = to.x - at.x; finger.dy = to.y - at.y
          seats.current[finger.id].to = to
        } else if (e.pointerType === 'mouse' && now.current.solo && !now.current.idle()) seats.current[0].to = at
      },
      onPointerUp: lift, onPointerCancel: lift, onLostPointerCapture: lift,
      onContextMenu: e => e.preventDefault()
    }
  }).current
  function lift(e) {
    const finger = fingers.current.get(e.pointerId)
    if (finger) { fingers.current.delete(e.pointerId); Object.assign(seats.current[finger.id], { to: null, press: false }) }
    else if (e.pointerType === 'mouse' && (e.type !== 'pointerup' || !e.button)) seats.current[0].press = false
  }
}

// frame(dt) trả về { s, events, names, still }. s rỗng khi chưa có dữ liệu.
export function Stage({ frame, controls, sound, children }) {
  const canvas = useRef(null), stage = useRef(null), next = useRef(frame)
  next.current = frame
  useEffect(() => {
    const view = createView(canvas.current)
    let id, last = 0
    const fit = () => {
      const { clientWidth: w, clientHeight: h } = stage.current || {}
      if (w && h) view.resize(w, h, pixelRatio(w,h,devicePixelRatio || 1,lightMode()))
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(stage.current)
    function tick(now) {
      id = requestAnimationFrame(tick)
      const dt = Math.min(.1, (now - last) / 1000 || 0)
      last = now
      const { s, events, names, still } = next.current(dt)
      if (!s) return
      for (const e of events) sound.play(e.type === 'shot' ? e.kind : e.type)
      if (events.some(e => e.type === 'dead')) feel('hit')
      if (events.some(e => e.type === 'won')) feel('win')
      sound.music(!still && !isOver(s), bossesOf(s).length > 0)
      view.react(events)
      if (view.draw(s, still ? 0 : dt, names)) sound.play('splat')
    }
    id = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(id); observer.disconnect(); sound.music(false) }
  }, [])
  return <div className="ga-stage" ref={stage}>
    <canvas ref={canvas} role="img" aria-label="Bàn chơi Bắn gà vũ trụ" {...controls.pointer}/>
    {children}
  </div>
}

// Cuộn để cả bàn chơi nằm trong màn hình.
export function useFit() {
  useEffect(() => {
    const fit = () => { if (document.querySelector('.ga-stage')?.getBoundingClientRect().bottom > innerHeight) document.querySelector('.ga').scrollIntoView() }
    const id = requestAnimationFrame(fit)
    window.addEventListener('resize', fit)
    return () => { cancelAnimationFrame(id); window.removeEventListener('resize', fit) }
  }, [])
}

// Vẽ lại bảng điểm mười lần mỗi giây là đủ, không cần theo từng khung hình.
export function useTicking() {
  const [, redraw] = useState(0)
  useEffect(() => {
    const id = setInterval(() => redraw(n => n + 1), 100)
    return () => clearInterval(id)
  }, [])
}

export const number = n => n.toLocaleString('vi-VN')

export function Hud({ s, names, seat, faces }) {
  const times = timesOf(s)
  return <div className={'ga-hud' + (s.ships.length > 1 ? ' two' : '')}>
    <div className="ga-score"><small>Điểm</small><b>{number(s.score)}</b><span>Đợt {s.wave + 1}{times > 1 && <em>×{times}</em>}</span></div>
    {s.ships.map((p, id) => <div key={id} className={'ga-pilot' + (p.alive ? '' : ' out')} style={{ '--ship': PILOTS[id] }}>
      {names && <strong>{names[id]}{seat === id && ' (bạn)'}</strong>}
      <span aria-label={p.lives + ' mạng'}>{p.alive && p.lives===1 ? '⚠️ 1' : '❤️ '+Math.max(0,p.lives)}</span>
      <span aria-label={`${WEAPONS[p.weapon].name}, sức mạnh ${p.power} trên ${MAX_POWER}`}>{GUNS[p.weapon]} <i className="ga-pips">{'●'.repeat(p.power)}<u>{'●'.repeat(MAX_POWER - p.power)}</u></i></span>
      <span className="ga-meter"><span aria-label={p.rockets + ' tên lửa'}>🚀 {p.rockets}</span> 🍗 <progress max={LEGS} value={p.legs} aria-label={`${p.legs} trên ${LEGS} đùi gà`}/></span>
      {faces?.[id]}
    </div>)}
  </div>
}

export function RocketButton({ p, controls, id, side }) {
  const ready = p.alive && p.rockets > 0
  // Tàu bay vào góc này thì nút mờ đi để vẫn thấy tàu.
  const near = p.y > H - 140 && (side === 'left' ? p.x < 130 : p.x > W - 130)
  return <button type="button" className={'ga-rocket ' + side + (ready ? ' ready' : '') + (near ? ' near' : '')} aria-label={ready ? `Phóng tên lửa, còn ${p.rockets}` : `Hết tên lửa, đã nhặt ${p.legs} trên ${LEGS} đùi gà`} aria-disabled={!ready}
    style={{ '--fill': p.legs / LEGS * 100 + '%' }} onPointerDown={e => { e.preventDefault(); controls.rocket(id) }} onClick={e => { if (!e.detail) controls.rocket(id) }}>🚀{ready ? <b>{p.rockets}</b> : p.alive && <b title="Còn thiếu để nạp tên lửa">{LEGS-p.legs}🍗</b>}</button>
}

// Tên đợt, máu trùm và số đếm, nằm trên bàn chơi.
export function Banner({ s, count = 0 }) {
  const bosses = bossesOf(s), title = waveTitle(s)
  return <>
    {bosses.length > 0 && <div className="ga-boss"><b>{title.main}</b>
      <progress max="1" value={bosses.reduce((n, f) => n + f.hp / f.max, 0) / (bosses[0].twins || Math.max(1, bosses.length))} aria-label="Máu của trùm"/></div>}
    {count > 0 ? <div className="ga-title"><b className="ga-count">{Math.ceil(count)}</b></div>
      : s.phase === 'intro' && <div className="ga-title" key={s.wave} role="status"><small>{title.top}</small><b className={title.boss ? 'boss' : ''}>{title.main}</b></div>}
  </>
}

export function Facts({ score, cleared, kills, best }) {
  return <dl className={'ga-facts' + (best === undefined ? ' three' : '')}>
    <div><dt>Điểm</dt><dd>{number(score)}</dd></div><div><dt>Đợt đã qua</dt><dd>{cleared}</dd></div>
    <div><dt>Hạ được</dt><dd>{kills}</dd></div>{best !== undefined && <div><dt>Chuỗi dài nhất</dt><dd>{best}</dd></div>}
  </dl>
}
