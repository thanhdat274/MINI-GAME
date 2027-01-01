import React, { Suspense, lazy, useEffect, useRef, useState } from 'react'
import {
  BALL_COLORS,
  BALL_R,
  FOOT_X,
  FOOT_Y,
  HEAD_X,
  MAX_POWER,
  BREAK_POWER,
  SHOT_POWER,
  POCKETS,
  TABLE_H,
  TABLE_W,
  clampCueBall,
  computeAimPreview,
  getBall,
  isStripe
} from './rules.mjs'
import { caromColor, isCarom } from './carom.mjs'

const RAIL = 44
const Scene3D = lazy(() => import('./Scene3D.jsx'))

function usePortraitTable() {
  const [portrait, setPortrait] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 720 && window.innerHeight > window.innerWidth
  )
  useEffect(() => {
    const update = () => setPortrait(window.innerWidth < 720 && window.innerHeight > window.innerWidth)
    window.addEventListener('resize', update)
    window.addEventListener('orientationchange', update)
    return () => {
      window.removeEventListener('resize', update)
      window.removeEventListener('orientationchange', update)
    }
  }, [])
  return portrait
}

export default function Table({
  state,
  aimAngle,
  setAimAngle,
  power,
  setPower,
  spin,
  setSpin,
  onShoot,
  onPlaceCue,
  onCallPocket,
  isMoving,
  isBotTurn,
  needCallPocket,
  view = '2d',
  onFail
}) {
  const canvasRef = useRef(null)
  const dragRef = useRef(null)
  const powerBarRef = useRef(null)
  const portrait = usePortraitTable()
  const carom = isCarom(state)
  const deep = view === '3d'
  const label = carom ? 'Bàn bi-a carom' : `Bàn bida ${state.kind || 8} bóng`

  const logicalW = portrait ? TABLE_H + RAIL * 2 : TABLE_W + RAIL * 2
  const logicalH = portrait ? TABLE_W + RAIL * 2 : TABLE_H + RAIL * 2

  const canInteract = state.winner === null && !isMoving && !isBotTurn
  const kbChargeRef = useRef(null)
  const powerRef = useRef(power)
  powerRef.current = power

  // Keyboard controls: Left/Right aim (Shift for fine aim), Space hold/release to shoot
  useEffect(() => {
    if (!canInteract) {
      if (kbChargeRef.current) {
        clearInterval(kbChargeRef.current)
        kbChargeRef.current = null
      }
      return
    }
    const down = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || e.target.closest?.('button,input,select,a')) return
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
        e.preventDefault()
        const step = e.shiftKey ? 0.008 : 0.035
        setAimAngle(a => a + (e.code === 'ArrowLeft' ? -step : step))
      } else if (e.code === 'Space' && !e.repeat && !kbChargeRef.current) {
        e.preventDefault()
        let dir = 1
        let val = 2
        setPower(val)
        kbChargeRef.current = setInterval(() => {
          val += dir * 0.65
          if (val >= MAX_POWER) { val = MAX_POWER; dir = -1 }
          else if (val <= 1.5) { val = 1.5; dir = 1 }
          setPower(Math.round(val * 10) / 10)
        }, 30)
      } else if (e.code === 'Escape' && kbChargeRef.current) {
        clearInterval(kbChargeRef.current)
        kbChargeRef.current = null
        setPower(0)
      }
    }
    const up = e => {
      if (e.code === 'Space' && kbChargeRef.current) {
        e.preventDefault()
        clearInterval(kbChargeRef.current)
        kbChargeRef.current = null
        const p = powerRef.current
        setPower(0)
        if (p >= 1.5) onShoot(p)
      }
    }
    const blur = () => {
      if (kbChargeRef.current) {
        clearInterval(kbChargeRef.current)
        kbChargeRef.current = null
        setPower(0)
      }
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
      if (kbChargeRef.current) {
        clearInterval(kbChargeRef.current)
        kbChargeRef.current = null
      }
    }
  }, [canInteract, setAimAngle, setPower, onShoot])

  // Convert pointer event to world table coordinates (0..TABLE_W, 0..TABLE_H)
  function pointerToWorld(e) {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    const lx = ((e.clientX - rect.left) / rect.width) * logicalW - RAIL
    const ly = ((e.clientY - rect.top) / rect.height) * logicalH - RAIL
    if (portrait) {
      // Portrait rotates table 90° clockwise: (wx, wy) -> (TABLE_H - wy, wx)
      return { x: ly, y: TABLE_H - lx }
    }
    return { x: lx, y: ly }
  }

  function handlePointerDown(e) {
    if (!canInteract) return
    const p = pointerToWorld(e)

    // Check pocket click when calling 8-ball pocket
    if (needCallPocket) {
      for (const pocket of POCKETS) {
        if (Math.hypot(p.x - pocket.x, p.y - pocket.y) < pocket.r + 22) {
          onCallPocket(pocket.id)
          return
        }
      }
    }

    const cue = getBall(state.balls, 0)
    if (state.ballInHand && cue && Math.hypot(p.x - cue.x, p.y - cue.y) < BALL_R + 28) {
      dragRef.current = { type: 'cue' }
      e.currentTarget.setPointerCapture?.(e.pointerId)
      return
    }

    if (cue && !cue.pocketed) {
      setAimAngle(Math.atan2(p.y - cue.y, p.x - cue.x))
      dragRef.current = { type: 'aim' }
      e.currentTarget.setPointerCapture?.(e.pointerId)
    }
  }

  function handlePointerMove(e) {
    if (!dragRef.current || !canInteract) return
    const p = pointerToWorld(e)
    if (dragRef.current.type === 'cue') {
      const zone = state.ballInHand === 'kitchen' ? 'kitchen' : 'anywhere'
      const pos = clampCueBall(state.balls, p.x, p.y, zone)
      onPlaceCue(pos.x, pos.y)
    } else if (dragRef.current.type === 'aim') {
      const cue = getBall(state.balls, 0)
      if (cue) setAimAngle(Math.atan2(p.y - cue.y, p.x - cue.x))
    }
  }

  function handlePointerUp(e) {
    if (!dragRef.current) return
    e.currentTarget.releasePointerCapture?.(e.pointerId)
    dragRef.current = null
  }

  // Pull-back power bar: ngang ở bàn 2D, dọc ở bàn 3D (kéo cơ xuống rồi thả).
  function updatePowerFromEvent(e) {
    const bar = powerBarRef.current
    if (!bar) return 0
    const rect = bar.getBoundingClientRect()
    const ratio = deep ? (e.clientY - rect.top - 12) / (rect.height - 24) : (e.clientX - rect.left) / rect.width
    const clamped = Math.max(0, Math.min(1, ratio))
    const val = Math.round(clamped * MAX_POWER * 10) / 10
    setPower(val)
    return val
  }

  function handlePowerDown(e) {
    if (!canInteract) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    updatePowerFromEvent(e)
  }

  function handlePowerMove(e) {
    if (!e.buttons && e.pointerType === 'mouse') return
    if (!canInteract) return
    updatePowerFromEvent(e)
  }

  function handlePowerUp(e) {
    if (!canInteract) return
    e.currentTarget.releasePointerCapture?.(e.pointerId)
    const val = updatePowerFromEvent(e)
    if (val >= 1.5) {
      onShoot(val)
    }
    setPower(0)
  }

  // Render canvas
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(logicalW * dpr)
    canvas.height = Math.round(logicalH * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    // Outer mahogany frame
    const frameGrad = ctx.createLinearGradient(0, 0, logicalW, logicalH)
    frameGrad.addColorStop(0, '#6e3a1c')
    frameGrad.addColorStop(0.5, '#4f2710')
    frameGrad.addColorStop(1, '#3b1c0b')
    ctx.fillStyle = frameGrad
    ctx.beginPath()
    ctx.roundRect(0, 0, logicalW, logicalH, 22)
    ctx.fill()

    // Inner rail bevel
    ctx.strokeStyle = '#8d512c'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.roundRect(5, 5, logicalW - 10, logicalH - 10, 18)
    ctx.stroke()

    // Translate into world table coordinates
    ctx.save()
    ctx.translate(RAIL, RAIL)
    if (portrait) {
      ctx.translate(TABLE_H, 0)
      ctx.rotate(Math.PI / 2)
    }

    // Felt surface
    const feltGrad = ctx.createRadialGradient(TABLE_W / 2, TABLE_H / 2, 60, TABLE_W / 2, TABLE_H / 2, TABLE_W * 0.65)
    feltGrad.addColorStop(0, carom ? '#2b78bd' : '#1e8a55')
    feltGrad.addColorStop(1, carom ? '#14487c' : '#0f5934')
    ctx.fillStyle = feltGrad
    ctx.fillRect(0, 0, TABLE_W, TABLE_H)

    // Cushion border shadow
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'
    ctx.lineWidth = 10
    ctx.strokeRect(0, 0, TABLE_W, TABLE_H)

    // Bàn carom: chấm ngắm trên thành băng.
    if (carom) {
      ctx.fillStyle = '#f4e3bd'
      const dot = (x, y) => { ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill() }
      for (let i = 1; i < 8; i++) { dot(TABLE_W * i / 8, -20); dot(TABLE_W * i / 8, TABLE_H + 20) }
      for (let i = 1; i < 4; i++) { dot(-20, TABLE_H * i / 4); dot(TABLE_W + 20, TABLE_H * i / 4) }
    }

    // Head string (kitchen line)
    if (!carom) {
    ctx.save()
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'
    ctx.lineWidth = 2
    ctx.setLineDash([8, 6])
    ctx.beginPath()
    ctx.moveTo(HEAD_X, 4)
    ctx.lineTo(HEAD_X, TABLE_H - 4)
    ctx.stroke()
    ctx.restore()
    }

    // Foot spot
    ctx.fillStyle = 'rgba(255,255,255,0.35)'
    ctx.beginPath()
    ctx.arc(FOOT_X, FOOT_Y, 4, 0, Math.PI * 2)
    ctx.fill()

    // Kitchen zone highlight during break/kitchen ball-in-hand
    if (canInteract && state.ballInHand === 'kitchen') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)'
      ctx.fillRect(0, 0, HEAD_X, TABLE_H)
    }

    // Pockets
    for (const p of carom ? [] : POCKETS) {
      ctx.fillStyle = '#0c0c0e'
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
      ctx.fill()

      // Brass/leather rim
      ctx.strokeStyle = '#c49a47'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.r + 1.5, 0, Math.PI * 2)
      ctx.stroke()

      // Called pocket indicator
      if (state.calledPocket === p.id) {
        ctx.strokeStyle = '#facc15'
        ctx.lineWidth = 4
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r + 9, 0, Math.PI * 2)
        ctx.stroke()
      } else if (needCallPocket && canInteract) {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)'
        ctx.lineWidth = 3
        ctx.setLineDash([5, 5])
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r + 10, 0, Math.PI * 2)
        ctx.stroke()
        ctx.setLineDash([])
      }
    }

    // Aiming line & ghost ball
    const cue = getBall(state.balls, 0)
    if (canInteract && cue && !cue.pocketed) {
      const preview = computeAimPreview(state.balls, aimAngle)
      if (preview) {
        ctx.save()
        ctx.strokeStyle = 'rgba(255,255,255,0.72)'
        ctx.lineWidth = 2
        ctx.setLineDash([7, 7])
        ctx.beginPath()
        ctx.moveTo(cue.x, cue.y)
        ctx.lineTo(preview.ghostX, preview.ghostY)
        ctx.stroke()

        // Ghost ball circle
        ctx.setLineDash([])
        ctx.strokeStyle = 'rgba(255,255,255,0.85)'
        ctx.lineWidth = 1.8
        ctx.beginPath()
        ctx.arc(preview.ghostX, preview.ghostY, BALL_R, 0, Math.PI * 2)
        ctx.stroke()

        // Target ball deflection guide
        if (preview.hitBallId !== null) {
          const hit = getBall(state.balls, preview.hitBallId)
          if (hit) {
            ctx.strokeStyle = 'rgba(250,204,21,0.85)'
            ctx.lineWidth = 2
            ctx.beginPath()
            ctx.moveTo(hit.x, hit.y)
            ctx.lineTo(hit.x + preview.targetDirX * 56, hit.y + preview.targetDirY * 56)
            ctx.stroke()
          }
        }
        ctx.restore()
      }
    }

    // Balls
    for (const b of state.balls) {
      if (b.pocketed) continue

      // Ball-in-hand halo on cue ball
      if (b.id === 0 && canInteract && state.ballInHand) {
        ctx.strokeStyle = 'rgba(250,204,21,0.9)'
        ctx.lineWidth = 2.5
        ctx.beginPath()
        ctx.arc(b.x, b.y, BALL_R + 7, 0, Math.PI * 2)
        ctx.stroke()
      }

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.32)'
      ctx.beginPath()
      ctx.arc(b.x + 2.5, b.y + 3.5, BALL_R, 0, Math.PI * 2)
      ctx.fill()

      const color = carom ? caromColor(b.id, state.turn) : BALL_COLORS[b.id] || '#fff'
      if (isStripe(b.id)) {
        // White base with colored stripe band
        ctx.fillStyle = '#f8f9fa'
        ctx.beginPath()
        ctx.arc(b.x, b.y, BALL_R, 0, Math.PI * 2)
        ctx.fill()

        ctx.save()
        ctx.beginPath()
        ctx.arc(b.x, b.y, BALL_R, 0, Math.PI * 2)
        ctx.clip()
        ctx.fillStyle = color
        ctx.fillRect(b.x - BALL_R, b.y - BALL_R * 0.56, BALL_R * 2, BALL_R * 1.12)
        ctx.restore()
      } else {
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.arc(b.x, b.y, BALL_R, 0, Math.PI * 2)
        ctx.fill()
      }

      // Number circle for 1..15
      if (b.id !== 0 && !carom) {
        ctx.fillStyle = '#fff'
        ctx.beginPath()
        ctx.arc(b.x, b.y, BALL_R * 0.48, 0, Math.PI * 2)
        ctx.fill()

        ctx.fillStyle = '#111'
        ctx.font = 'bold 9.5px system-ui, sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(String(b.id), b.x, b.y + 0.5)
      }

      // Specular highlight
      ctx.fillStyle = 'rgba(255,255,255,0.32)'
      ctx.beginPath()
      ctx.arc(b.x - BALL_R * 0.34, b.y - BALL_R * 0.34, BALL_R * 0.28, 0, Math.PI * 2)
      ctx.fill()
    }

    // Cue stick with pull-back animation
    if (canInteract && cue && !cue.pocketed) {
      const pull = 10 + (power / MAX_POWER) * 90
      ctx.save()
      ctx.translate(cue.x, cue.y)
      ctx.rotate(aimAngle + Math.PI)
      // Tip
      ctx.fillStyle = '#38bdf8'
      ctx.fillRect(BALL_R + pull, -3, 5, 6)
      // Shaft
      ctx.fillStyle = '#ebd0a2'
      ctx.fillRect(BALL_R + pull + 5, -3.5, 110, 7)
      // Butt
      ctx.fillStyle = '#5c3118'
      ctx.fillRect(BALL_R + pull + 115, -4.5, 78, 9)
      ctx.restore()
    }

    ctx.restore()
  }, [state, aimAngle, power, portrait, logicalW, logicalH, canInteract, needCallPocket, carom])

  const pct = Math.round((power / MAX_POWER) * 100)

  return (
    <div className={`bida-stage ${deep ? 'is-3d' : portrait ? 'is-portrait' : 'is-landscape'}`}>
      {deep ? <Suspense fallback={<p className="bida-wait" role="status">Đang dựng bàn…</p>}>
        <Scene3D state={state} angle={aimAngle} setAngle={setAimAngle} power={power} spin={spin} can={canInteract} moving={isMoving} call={needCallPocket}
          onPlaceCue={onPlaceCue} onCallPocket={onCallPocket} onFail={onFail} label={label}/>
      </Suspense> : <canvas
        ref={canvasRef}
        className="bida-canvas"
        style={{ aspectRatio: `${logicalW} / ${logicalH}` }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        aria-label={label}
      />}

      <div className="bida-controls" aria-label="Điều khiển cú đánh">
        <div
          ref={powerBarRef}
          className="bida-power"
          role="slider"
          aria-label="Lực bắn"
          aria-orientation={deep ? 'vertical' : 'horizontal'}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          tabIndex={0}
          onPointerDown={handlePowerDown}
          onPointerMove={handlePowerMove}
          onPointerUp={handlePowerUp}
          onPointerCancel={() => setPower(0)}
        >
          <div
            className="bida-power-fill"
            style={deep ? { height: `${pct}%` } : { width: `${pct}%` }}
          />
          {deep && <i className="bida-power-cue" style={{ '--pull': pct / 100 }} aria-hidden="true"/>}
          <span className="bida-power-label">{deep ? pct + '%' : `Lực ${pct}%`}<span className="keys-only"> · Phím ←/→ ngắm, giữ Space đánh</span></span>
        </div>

        <div className="bida-subcontrols">
          <div className="bida-fine-aim">
            <button
              type="button"
              disabled={!canInteract}
              aria-label="Xoay cơ sang trái nhỏ"
              onClick={() => setAimAngle(a => a - 0.008)}
            >
              −
            </button>
            <span>Ngắm tinh</span>
            <button
              type="button"
              disabled={!canInteract}
              aria-label="Xoay cơ sang phải nhỏ"
              onClick={() => setAimAngle(a => a + 0.008)}
            >
              +
            </button>
          </div>

          <div className="bida-spin-control">
            <div
              className="bida-spin-pad"
              role="application"
              aria-label="Chỉnh áp-phê 2D (kéo chấm đỏ để xoáy trái, phải, trô, kéo)"
              tabIndex={0}
              onPointerDown={e => {
                if (!canInteract) return
                e.currentTarget.setPointerCapture?.(e.pointerId)
                const rect = e.currentTarget.getBoundingClientRect()
                const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1
                const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1)
                const r = Math.hypot(nx, ny)
                const scale = r > 0.9 ? 0.9 / r : 1
                setSpin({ x: Math.round(nx * scale * 100) / 100, y: Math.round(ny * scale * 100) / 100 })
              }}
              onPointerMove={e => {
                if (!canInteract || (!e.buttons && e.pointerType === 'mouse')) return
                const rect = e.currentTarget.getBoundingClientRect()
                const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1
                const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1)
                const r = Math.hypot(nx, ny)
                const scale = r > 0.9 ? 0.9 / r : 1
                setSpin({ x: Math.round(nx * scale * 100) / 100, y: Math.round(ny * scale * 100) / 100 })
              }}
              onDoubleClick={() => canInteract && setSpin({ x: 0, y: 0 })}
            >
              <i
                className="bida-spin-dot"
                style={{ '--sx': spin.x, '--sy': spin.y, transform: `translate(${spin.x * 19}px, ${-spin.y * 19}px)` }}
              />
            </div>
            {(spin.x !== 0 || spin.y !== 0) && (
              <button
                type="button"
                className="bida-spin-reset"
                disabled={!canInteract}
                aria-label="Đưa áp-phê về tâm"
                onClick={() => setSpin({ x: 0, y: 0 })}
              >
                Tâm
              </button>
            )}
          </div>

          <button
            type="button"
            className="primary bida-shoot-btn"
            disabled={!canInteract}
            onClick={() => onShoot(state.isBreak ? BREAK_POWER : SHOT_POWER)}
          >
            Đánh
          </button>
        </div>
      </div>
    </div>
  )
}
