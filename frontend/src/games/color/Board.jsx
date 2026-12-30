import React, { useEffect, useImperativeHandle, useRef } from 'react'
import { colorAt, line, seatColors } from './rules.mjs'

const PAPER = '#fffdf6', LIFT = 80, SLOP = 5
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches

// Vẽ tranh nhỏ hoặc xuất tranh. `bare` là bỏ nền giấy.
export function drawPicture(canvas, pic, scale = 1) {
  canvas.width = canvas.height = pic.size * scale
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = PAPER
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  for (let i = 0; i < pic.cells.length; i++) {
    const c = colorAt(pic, i)
    if (!c) continue
    ctx.fillStyle = pic.palette[c - 1]
    ctx.fillRect(i % pic.size * scale, Math.floor(i / pic.size) * scale, scale, scale)
  }
}
export function Thumb({ pic, ...rest }) {
  const el = useRef(null)
  useEffect(() => drawPicture(el.current, pic), [pic])
  return <canvas ref={el} aria-hidden="true" {...rest}/>
}

// Bảng tô: một ngón (hoặc chuột) để tô, hai ngón để phóng và kéo, con lăn để phóng, phím để đi từng ô.
// onCell(ô, đầu nét) trả về false thì dừng nét đang kéo.
export default function Board({ pic, board, color, highlight, owners, reveal, mark, moving, label, onCell, onEnd, ref }) {
  const box = useRef(null), canvas = useRef(null)
  const view = useRef({ z: 1, x: 0, y: 0, w: 0 }), cursor = useRef(-1), frame = useRef(0)
  const latest = useRef({})
  latest.current = { pic, board, color, highlight, owners, reveal, mark, moving, onCell, onEnd }

  function draw() {
    const { pic, board, color, highlight, owners, reveal, mark } = latest.current
    const { z, x, y, w } = view.current, el = canvas.current
    if (!el || !w) return
    const ratio = Math.min(3, window.devicePixelRatio || 1), n = pic.size, s = w * z / n, ctx = el.getContext('2d')
    if (el.width !== Math.round(w * ratio)) el.width = el.height = Math.round(w * ratio)
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    ctx.fillStyle = PAPER
    ctx.fillRect(0, 0, w, w)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const x0 = Math.max(0, Math.floor(-x / s)), x1 = Math.min(n, Math.ceil((w - x) / s)), y0 = Math.max(0, Math.floor(-y / s)), y1 = Math.min(n, Math.ceil((w - y) / s))
    const font = Math.min(24, s * .58)
    for (let cy = y0; cy < y1; cy++) for (let cx = x0; cx < x1; cx++) {
      const i = cy * n + cx, c = colorAt(pic, i), px = x + cx * s, py = y + cy * s, seat = board[i]
      if (!c) continue
      if (reveal || seat !== '.') {
        ctx.fillStyle = pic.palette[c - 1]
        ctx.fillRect(px, py, s + .6, s + .6)
        if (owners && !reveal && seat !== '.' && s > 7) {
          ctx.fillStyle = '#fff'
          ctx.fillRect(px + s * .56, py + s * .56, s * .4, s * .4)
          ctx.fillStyle = seatColors[seat]
          ctx.fillRect(px + s * .62, py + s * .62, s * .28, s * .28)
        }
        continue
      }
      const lit = highlight && c === color
      ctx.fillStyle = lit ? '#ffd84d' : '#efeae0'
      ctx.fillRect(px, py, s, s)
      ctx.strokeStyle = lit ? '#c99700' : '#d3cabb'
      ctx.lineWidth = lit ? 1 : .6
      ctx.strokeRect(px + .5, py + .5, s - 1, s - 1)
      if (s >= 8) {
        ctx.fillStyle = lit ? '#201d35' : '#5f596c'
        ctx.font = (lit ? '800 ' : '600 ') + font + 'px Arial,sans-serif'
        ctx.fillText(c, px + s / 2, py + s / 2 + .5)
      }
    }
    const frameCell = (i, style, width) => {
      ctx.strokeStyle = style
      ctx.lineWidth = width
      ctx.strokeRect(x + i % n * s + 1, y + Math.floor(i / n) * s + 1, s - 2, s - 2)
    }
    if (reveal) return
    if (cursor.current >= 0 && el.matches(':focus-visible')) { frameCell(cursor.current, '#fff', 5); frameCell(cursor.current, '#7444eb', 3) }
    if (mark) {
      const px = x + mark.cell % n * s, py = y + Math.floor(mark.cell / n) * s
      if (mark.kind === 'miss') {
        frameCell(mark.cell, '#e03131', 3)
        ctx.beginPath()
        ctx.moveTo(px + s * .25, py + s * .25); ctx.lineTo(px + s * .75, py + s * .75)
        ctx.moveTo(px + s * .75, py + s * .25); ctx.lineTo(px + s * .25, py + s * .75)
        ctx.stroke()
      } else {
        for (const [style, width] of [['#fff', 7], ['#7444eb', 4]]) {
          ctx.strokeStyle = style
          ctx.lineWidth = width
          ctx.beginPath()
          ctx.arc(px + s / 2, py + s / 2, Math.max(14, s * .8), 0, 7)
          ctx.stroke()
        }
      }
    }
  }
  const redraw = () => { cancelAnimationFrame(frame.current); frame.current = requestAnimationFrame(draw) }
  function place(z, x, y) {
    const v = view.current, max = Math.max(2, 46 * latest.current.pic.size / (v.w || 1))
    v.z = Math.min(max, Math.max(1, z))
    v.x = Math.min(0, Math.max(v.w - v.w * v.z, x))
    v.y = Math.min(0, Math.max(v.w - v.w * v.z, y))
    redraw()
  }
  function zoom(factor, cx = view.current.w / 2, cy = cx) {
    const v = view.current, before = v.z, max = Math.max(2, 46 * latest.current.pic.size / (v.w || 1))
    const z = Math.min(max, Math.max(1, before * factor)), k = z / before
    place(z, cx - (cx - v.x) * k, cy - (cy - v.y) * k)
  }
  // Đưa một ô vào khung nhìn, không đổi độ phóng.
  function show(i) {
    const v = view.current, n = latest.current.pic.size, s = v.w * v.z / n, cx = v.x + (i % n + .5) * s, cy = v.y + (Math.floor(i / n) + .5) * s
    if (cx < s || cy < s || cx > v.w - s || cy > v.w - s) place(v.z, v.x + v.w / 2 - cx, v.y + v.w / 2 - cy)
  }
  useImperativeHandle(ref, () => ({
    zoom, show, reset: () => place(1, 0, 0),
    center: () => {
      const v = view.current, n = latest.current.pic.size, s = v.w * v.z / n
      return Math.floor((v.w / 2 - v.y) / s) * n + Math.floor((v.w / 2 - v.x) / s)
    }
  }))
  useEffect(() => {
    const seen = new ResizeObserver(([entry]) => {
      const w = entry.contentRect.width, v = view.current, k = v.w ? w / v.w : 1
      v.w = w
      place(v.z, v.x * k, v.y * k)
    })
    seen.observe(box.current)
    return () => { seen.disconnect(); cancelAnimationFrame(frame.current) }
  }, [])
  useEffect(redraw)
  useEffect(() => place(1, 0, 0), [pic.id, reveal])

  useEffect(() => {
    const el = canvas.current, down = new Map()
    let mode = '', last = -1, wait = 0, first = null, grip = null
    const spot = e => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
    const cellAt = p => {
      const v = view.current, n = latest.current.pic.size, s = v.w * v.z / n, x = Math.floor((p.x - v.x) / s), y = Math.floor((p.y - v.y) / s)
      return x < 0 || y < 0 || x >= n || y >= n ? -1 : y * n + x
    }
    function touchCell(i, start) {
      if (i < 0) return
      last = i
      if (latest.current.onCell(i, start) === false) mode = 'idle'
    }
    function begin() {
      clearTimeout(wait)
      mode = 'paint'
      touchCell(cellAt(first), true)
    }
    function hold() {
      const [a, b] = [...down.values()]
      grip = b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 } : { x: a.x, y: a.y, d: 1 }
    }
    function press(e) {
      if (e.pointerType === 'mouse' && e.button > 2) return
      e.preventDefault()
      el.focus({ preventScroll: true })
      el.setPointerCapture(e.pointerId)
      const p = spot(e)
      down.set(e.pointerId, p)
      if (down.size > 1) {
        // Ngón thứ hai tới kịp thì nét đầu chưa tô gì, chỉ phóng và kéo tranh.
        clearTimeout(wait)
        mode = 'pan'
        return hold()
      }
      if (latest.current.reveal) { mode = 'idle'; return }
      if (latest.current.moving || e.button) { mode = 'pan'; return hold() }
      first = p
      last = -1
      if (e.pointerType === 'touch') { mode = 'wait'; wait = setTimeout(begin, LIFT) } else begin()
    }
    function move(e) {
      if (!down.has(e.pointerId)) return
      const p = spot(e)
      down.set(e.pointerId, p)
      if (mode === 'wait' && Math.hypot(p.x - first.x, p.y - first.y) > SLOP) begin()
      if (mode === 'pan') {
        const old = grip
        hold()
        view.current.x += grip.x - old.x
        view.current.y += grip.y - old.y
        zoom(grip.d / old.d, grip.x, grip.y)
      }
      if (mode !== 'paint') return
      const i = cellAt(p)
      if (i < 0 || i === last) return
      for (const c of last < 0 ? [i] : line(latest.current.pic.size, last, i)) {
        touchCell(c, false)
        if (mode !== 'paint') break
      }
    }
    function lift(e) {
      if (!down.delete(e.pointerId)) return
      if (mode === 'wait' && e.type === 'pointerup') begin()
      clearTimeout(wait)
      if (!down.size) { mode = ''; latest.current.onEnd?.() }
      else { hold(); if (mode !== 'pan') mode = 'idle' }
    }
    function wheel(e) {
      if (latest.current.reveal) return
      e.preventDefault()
      const p = spot(e)
      zoom(Math.exp(-e.deltaY * .0015), p.x, p.y)
    }
    const menu = e => e.preventDefault()
    el.addEventListener('pointerdown', press)
    el.addEventListener('pointermove', move)
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(type, lift)
    el.addEventListener('wheel', wheel, { passive: false })
    el.addEventListener('contextmenu', menu)
    return () => {
      clearTimeout(wait)
      el.removeEventListener('pointerdown', press)
      el.removeEventListener('pointermove', move)
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) el.removeEventListener(type, lift)
      el.removeEventListener('wheel', wheel)
      el.removeEventListener('contextmenu', menu)
    }
  }, [])

  function key(e) {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], n = pic.size
    if (reveal || e.ctrlKey || e.metaKey || e.altKey) return
    if (step) {
      e.preventDefault()
      const at = cursor.current < 0 ? n * Math.floor(n / 2) + Math.floor(n / 2) : cursor.current
      const x = Math.min(n - 1, Math.max(0, at % n + step[0])), y = Math.min(n - 1, Math.max(0, Math.floor(at / n) + step[1]))
      cursor.current = y * n + x
      show(cursor.current)
      redraw()
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      if (cursor.current >= 0) { onCell(cursor.current, true); onEnd?.() }
    }
  }
  return <div className={'tm-paper' + (reveal && !calm() ? ' tm-reveal' : '')} ref={box}>
    <canvas ref={canvas} tabIndex={0} role="application" aria-label={label} onKeyDown={key} onFocus={redraw} onBlur={redraw}/>
  </div>
}
