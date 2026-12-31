import React, { useEffect, useRef, useState } from 'react'
import Course from './Course'
import { MAX_POWER, PLAYER_COLORS } from './rules.mjs'
import { createScene } from './scene.mjs'

const MAX_DRAG = 140
const calmMode = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// Sân nổi khối. Máy không bật được WebGL thì dùng sân phẳng trong Course.jsx.
export default function Course3D(props) {
  const { course, balls, turn, time, canAim, onShoot } = props
  const host = useRef(null)
  const world = useRef(null)
  const drag = useRef(null)
  const [aim, setAim] = useState(null)
  const [broken, setBroken] = useState(false)
  const kbRef = useRef({})
  kbRef.current = { canAim, aim, balls, turn, course, onShoot }

  useEffect(() => {
    if (!canAim) { drag.current = null; setAim(null) }
  }, [canAim])

  useEffect(() => {
    const onKey = e => {
      const { canAim: ok, aim: cur, balls: bs, turn: t, course: c, onShoot: fire } = kbRef.current
      if (e.code === 'Escape' && (drag.current || cur)) {
        e.preventDefault()
        drag.current = null
        setAim(null)
        return
      }
      if (!ok || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || e.target.closest?.('input,select,textarea')) return
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        if (e.code === 'Space' && e.target.closest?.('button,a')) return
        e.preventDefault()
        const ball = bs[t]
        if (!ball || ball.inHole) return
        const base = cur || { angle: Math.atan2(c.hole.y - ball.y, c.hole.x - ball.x), power: MAX_POWER * 0.5 }
        if (e.code === 'ArrowLeft') setAim({ ...base, angle: base.angle - (e.shiftKey ? 0.015 : 0.05) })
        else if (e.code === 'ArrowRight') setAim({ ...base, angle: base.angle + (e.shiftKey ? 0.015 : 0.05) })
        else if (e.code === 'ArrowUp') setAim({ ...base, power: Math.min(MAX_POWER, base.power + 0.6) })
        else if (e.code === 'ArrowDown') setAim({ ...base, power: Math.max(0.8, base.power - 0.6) })
        else if (e.code === 'Space' && !e.repeat && base.power >= 0.8) {
          setAim(null)
          fire(base.angle, base.power)
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    let scene
    try { scene = createScene(host.current, { calm: calmMode(), colors: PLAYER_COLORS }) } catch { setBroken(true); return }
    world.current = scene
    host.current.golfScene = scene // Chỉ để kiểm tra bằng trình duyệt.
    const lost = () => setBroken(true)
    scene.canvas.addEventListener('webglcontextlost', lost)
    return () => {
      scene.canvas.removeEventListener('webglcontextlost', lost)
      world.current = null
      scene.dispose()
    }
  }, [])

  useEffect(() => {
    world.current?.update({ course, balls, turn, time, canAim, aim })
  }, [course, balls, turn, time, canAim, aim])

  if (broken) return <Course {...props} />

  function start(e) {
    if (!canAim || drag.current || !balls[turn] || balls[turn].inHole) return
    const from = world.current?.pick(e.clientX, e.clientY)
    if (!from) return
    drag.current = { from, id: e.pointerId, aim: null }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function move(e) {
    if (!drag.current || e.pointerId !== drag.current.id) return
    const at = world.current?.pick(e.clientX, e.clientY)
    if (!at) return
    const dx = drag.current.from.x - at.x, dy = drag.current.from.y - at.y, far = Math.hypot(dx, dy)
    drag.current.aim = far < 6 ? null : { angle: Math.atan2(dy, dx), power: Math.min(far, MAX_DRAG) / MAX_DRAG * MAX_POWER }
    setAim(drag.current.aim)
  }
  function end(e, shoot) {
    if (!drag.current || e.pointerId !== drag.current.id) return
    const last = drag.current.aim
    drag.current = null
    setAim(null)
    if (shoot && last && last.power >= 0.8) onShoot(last.angle, last.power)
  }

  return (
    <div className="golf-board-wrap">
      <div
        ref={host}
        className={`golf-canvas golf-world ${canAim ? 'is-aiming' : ''}`}
        role="img"
        aria-label={`Sân golf: ${course.name}`}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={e => end(e, true)}
        onPointerCancel={e => end(e, false)}
      />
      {aim && aim.power >= 0.8 && (
        <div className="golf-power-badge">Lực {Math.round(aim.power / MAX_POWER * 100)}%</div>
      )}
    </div>
  )
}
