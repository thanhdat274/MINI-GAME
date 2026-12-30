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
