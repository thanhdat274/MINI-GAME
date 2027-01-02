import React, { useEffect, useRef, useState } from 'react'
import { BALL_R, POCKETS, clampCueBall, getBall } from './rules.mjs'
import { makeScene } from './scene.mjs'

// Mặt bàn 3D. Kéo ngang để xoay hướng đánh, kéo dọc để nâng máy quay, chạm để ngắm vào chỗ đó.
export default function Scene3D({ state, angle, setAngle, power, spin, can, moving, call, onPlaceCue, onCallPocket, onFail, label }) {
  const canvas = useRef(null), scene = useRef(null), drag = useRef(null)
  const [view, setView] = useState('cue')
  const shown = call && can ? 'top' : view // Chọn lỗ thì phải thấy đủ sáu lỗ.

  useEffect(() => {
    try { scene.current = makeScene(canvas.current, { fail: onFail }) } catch { onFail(); return }
    const wheel = e => { e.preventDefault(); scene.current.zoom(Math.sign(e.deltaY) * .25) }
    const el = canvas.current
    el.addEventListener('wheel', wheel, { passive: false })
    return () => { el.removeEventListener('wheel', wheel); scene.current.dispose(); scene.current = null }
  }, [])
  useEffect(() => { scene.current?.set({ state, angle, power, spin, can, moving, call }) })
  useEffect(() => { scene.current?.look(shown) }, [shown])
  useEffect(() => {
    const main = canvas.current.closest('main')
    const measure = () => {
      const box = canvas.current?.getBoundingClientRect(), hud = main?.querySelector('.bida-hud')?.getBoundingClientRect()
      if (box && hud) scene.current?.pad(Math.max(0, hud.bottom - box.top) + 40, ...(box.height > box.width ? [120, 0, 0] : [10, 125, 205]))
    }
    const watch = new ResizeObserver(measure)
    watch.observe(canvas.current); measure()
    return () => watch.disconnect()
  }, [])

  const aimAt = p => {
    const cue = getBall(state.balls, 0)
    if (p && cue && !cue.pocketed && Math.hypot(p.x - cue.x, p.y - cue.y) > BALL_R) setAngle(Math.atan2(p.y - cue.y, p.x - cue.x))
  }
  function down(e) {
    if (!can || drag.current || !scene.current) return
    const p = scene.current.at(e.clientX, e.clientY)
    if (call && p) {
      const hole = POCKETS.find(o => Math.hypot(p.x - o.x, p.y - o.y) < o.r + 22)
      if (hole) return onCallPocket(hole.id)
    }
    const cue = getBall(state.balls, 0), held = state.ballInHand && p && cue && Math.hypot(p.x - cue.x, p.y - cue.y) < BALL_R + (shown === 'top' ? 28 : 12)
    drag.current = { id: e.pointerId, type: held ? 'cue' : 'aim', x: e.clientX, y: e.clientY, far: false }
    if (held) scene.current.hold(true)
    else if (shown === 'top') aimAt(p)
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  function move(e) {
    const d = drag.current
    if (!d || d.id !== e.pointerId || !can) return
    if (d.type === 'cue') {
      const p = scene.current.at(e.clientX, e.clientY)
      if (p) { const at = clampCueBall(state.balls, p.x, p.y, state.ballInHand === 'kitchen' ? 'kitchen' : 'anywhere'); onPlaceCue(at.x, at.y) }
      return
    }
    if (shown === 'top') return aimAt(scene.current.at(e.clientX, e.clientY))
    const mx = e.clientX - d.x, my = e.clientY - d.y
    if (!d.far && Math.hypot(mx, my) < 7) return
    d.far = true; d.x = e.clientX; d.y = e.clientY
    setAngle(a => a + mx * (e.shiftKey ? .0006 : .0026))
    scene.current.tip(my * .004)
  }
  function up(e) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    drag.current = null
    scene.current.hold(false)
    // Chạm nhẹ một cái: quay cơ về đúng chỗ vừa chạm.
    if (e.type === 'pointerup' && d.type === 'aim' && !d.far && shown === 'cue') aimAt(scene.current.at(e.clientX, e.clientY))
  }
  useEffect(() => { if (!can && drag.current) { drag.current = null; scene.current?.hold(false) } }, [can])
  useEffect(() => {
    const cancel = () => { drag.current = null; scene.current?.hold(false) }
    window.addEventListener('blur',cancel)
    return () => window.removeEventListener('blur',cancel)
  }, [])

  return <>
    <canvas ref={canvas} className="bida-canvas" aria-label={label} data-view={shown}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}/>
    <button type="button" className="bida-look" disabled={Boolean(call && can)} aria-pressed={shown === 'top'} aria-label={view === 'top' ? 'Nhìn từ sau cây cơ' : 'Nhìn từ trên xuống'} onClick={() => setView(v => v === 'top' ? 'cue' : 'top')}>
      <span aria-hidden="true">🎥</span> {view === 'top' ? 'Sau cơ' : 'Từ trên'}
    </button>
  </>
}
