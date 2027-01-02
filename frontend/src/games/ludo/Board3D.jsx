import {calmMode} from '../../feedback.mjs'
import {resizeSurface} from '../../pixels.mjs'
import {lightMode} from '../../quality'
import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {
  COLORS, TRACK_COORDS, HOME_COORDS, YARD_COORDS, BOLT_CELLS, SHIELD_CELLS, getPawnGridPos
} from './board.mjs'
import { PIPS } from './Dice'

const TILE_TOP = 0.1
const DICE_REST = 0.62
const TILT = 0.84
const TOP = 1.5
const isCalm = () => calmMode()

function gridToWorld(col, row) {
  return { x: col - 7, z: row - 7 }
}

const homeHeight = step => 0.12 + (step - 1) * 0.05

function pawnTarget(colorIdx, pawnIdx, pawn) {
  const [col, row] = getPawnGridPos(colorIdx, pawnIdx, pawn)
  const y = pawn.zone === 'home' ? homeHeight(pawn.step) : TILE_TOP
  return { ...gridToWorld(col, row), y }
}

// Horses look along the track, or up their home column
function headingFor(colorIdx, pawn) {
  if (pawn.zone === 'yard') return colorIdx === 0 || colorIdx === 3 ? 0 : Math.PI
  const [a, b] = pawn.zone === 'home'
    ? HOME_COORDS[colorIdx]
    : [TRACK_COORDS[pawn.pos], TRACK_COORDS[(pawn.pos + 1) % TRACK_COORDS.length]]
  return Math.atan2(a[1] - b[1], b[0] - a[0])
}

const matte = (color, roughness = 0.5) => new THREE.MeshStandardMaterial({ color, roughness })

function canvasTexture(draw) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  draw(canvas.getContext('2d'))
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function emojiTexture(text, background) {
  return canvasTexture(ctx => {
    ctx.fillStyle = background
    ctx.fillRect(0, 0, 128, 128)
    ctx.font = '84px "Segoe UI Emoji", "Apple Color Emoji", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#201d35'
    ctx.fillText(text, 64, 70)
  })
}

function numberTexture(n) {
  return canvasTexture(ctx => {
    ctx.beginPath()
    ctx.arc(64, 64, 56, 0, Math.PI * 2)
    ctx.fillStyle = '#fff'
    ctx.fill()
    ctx.lineWidth = 10
    ctx.strokeStyle = '#201d35'
    ctx.stroke()
    ctx.font = '900 74px Arial'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#201d35'
    ctx.fillText(n, 64, 69)
  })
}

function hatTexture(icon) {
  return canvasTexture(ctx => {
    ctx.font = '96px "Segoe UI Emoji", "Apple Color Emoji", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(icon, 64, 70)
  })
}

function createDice() {
  // Box sides in three.js order: +x, -x, +y, -y, +z, -z. Opposite sides add up to 7.
  const materials = [3, 4, 1, 6, 2, 5].map(value => new THREE.MeshStandardMaterial({
    roughness: 0.25,
    map: canvasTexture(ctx => {
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, 128, 128)
      ctx.fillStyle = value === 1 ? '#e63e64' : '#201d35'
      for (const [x, y] of PIPS[value]) {
        ctx.beginPath()
        ctx.arc(32 + x * 32, 32 + y * 32, value === 1 ? 20 : 13, 0, Math.PI * 2)
        ctx.fill()
      }
    })
  }))
  const dice = new THREE.Mesh(new RoundedBoxGeometry(0.84, 0.84, 0.84, 4, 0.13), materials)
  dice.castShadow = true
  dice.userData.dice = true
  return dice
}

// Rotation that brings each value to the top
const FACE_UP = [
  null, [0, 0, 0], [-Math.PI / 2, 0, 0], [0, 0, Math.PI / 2],
  [0, 0, -Math.PI / 2], [Math.PI / 2, 0, 0], [Math.PI, 0, 0]
].map(angles => angles && new THREE.Quaternion().setFromEuler(new THREE.Euler(...angles)))

function createPawnGeometry() {
  const head = new THREE.Shape()
  head.moveTo(-0.2, 0)
  head.bezierCurveTo(-0.34, 0.3, -0.32, 0.62, -0.06, 0.76)
  head.lineTo(0.02, 0.92)
  head.lineTo(0.12, 0.74)
  head.quadraticCurveTo(0.32, 0.62, 0.42, 0.44)
  head.quadraticCurveTo(0.42, 0.28, 0.28, 0.3)
  head.lineTo(0.1, 0.34)
  head.quadraticCurveTo(0.12, 0.18, 0.22, 0)
  head.closePath()

  const mane = new THREE.Shape()
  mane.moveTo(-0.2, 0.02)
  mane.bezierCurveTo(-0.42, 0.3, -0.4, 0.68, -0.05, 0.84)
  mane.bezierCurveTo(-0.24, 0.6, -0.24, 0.3, -0.12, 0.02)
  mane.closePath()

  const extrude = (shape, depth) => {
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 10
    })
    geometry.translate(0, 0.2, -depth / 2)
    return geometry
  }
  return {
    base: new THREE.CylinderGeometry(0.33, 0.4, 0.2, 28),
    head: extrude(head, 0.16),
    mane: extrude(mane, 0.05),
    eye: new THREE.SphereGeometry(0.04, 10, 10),
    ring: new THREE.RingGeometry(0.43, 0.56, 32)
  }
}

function createPawn(color, geometry, label) {
  const group = new THREE.Group()
  const body = matte(color.hex, 0.32)
  const dark = matte(color.dark, 0.4)
  const add = (geo, material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geo, material)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    group.add(mesh)
    return mesh
  }
  group.scale.setScalar(1.12)
  add(geometry.base, dark, 0, 0.1)
  add(geometry.head, body)
  add(geometry.mane, dark)
  const eyes = matte('#201d35', 0.2)
  add(geometry.eye, eyes, 0.14, 0.76, 0.125)
  add(geometry.eye, eyes, 0.14, 0.76, -0.125)

  const ring = add(geometry.ring, new THREE.MeshBasicMaterial({ color: '#ffb300', side: THREE.DoubleSide }), 0, 0.03)
  ring.rotation.x = -Math.PI / 2
  ring.castShadow = false
  const badge = new THREE.Sprite(new THREE.SpriteMaterial({ map: label, depthTest: false }))
  badge.scale.setScalar(0.62)
  badge.position.y = 1.55
  badge.renderOrder = 2
  group.add(badge)
  ring.visible = badge.visible = false
  group.userData.marks = [ring, badge]
  return group
}

function createBoard(scene, special) {
  const box = (w, h, d, material, x, y, z) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material)
    mesh.position.set(x, y, z)
    mesh.receiveShadow = true
    scene.add(mesh)
    return mesh
  }

  const table = new THREE.Mesh(new THREE.CircleGeometry(40, 48), matte('#c9d3ff', 0.9))
  table.rotation.x = -Math.PI / 2
  table.position.y = -0.8
  table.receiveShadow = true
  scene.add(table)

  const base = new THREE.Mesh(new RoundedBoxGeometry(16, 0.8, 16, 4, 0.3), matte('#7444de', 0.45))
  base.position.y = -0.4
  base.castShadow = base.receiveShadow = true
  scene.add(base)
  box(15.2, 0.04, 15.2, matte('#2f2858', 0.7), 0, 0, 0)

  COLORS.forEach((color, idx) => {
    const x = idx === 0 || idx === 3 ? -4.5 : 4.5
    const z = idx < 2 ? -4.5 : 4.5
    box(5.8, 0.1, 5.8, matte(color.hex), x, 0.02, z)
    box(4.6, 0.06, 4.6, matte('#fffdf6'), x, 0.06, z)
    for (const [col, row] of YARD_COORDS[idx]) {
      const spot = gridToWorld(col, row)
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.02, 32), matte(color.light))
      disc.position.set(spot.x, 0.095, spot.z)
      disc.receiveShadow = true
      scene.add(disc)
    }
  })

  const white = matte('#ffffff')
  const bolt = special && new THREE.MeshStandardMaterial({ map: emojiTexture('⚡', '#ffe27a'), roughness: 0.5 })
  const shield = special && new THREE.MeshStandardMaterial({ map: emojiTexture('🛡️', '#c6dcff'), roughness: 0.5 })
  TRACK_COORDS.forEach(([col, row], idx) => {
    const owner = COLORS.find(c => c.start === idx)
    let material = owner ? matte(owner.hex) : white
    if (special && BOLT_CELLS.includes(idx)) material = bolt
    if (special && SHIELD_CELLS.includes(idx)) material = shield
    const { x, z } = gridToWorld(col, row)
    box(0.9, TILE_TOP, 0.9, material, x, TILE_TOP / 2, z)
  })

  HOME_COORDS.forEach((cells, colorIdx) => {
    cells.forEach(([col, row], i) => {
      const h = homeHeight(i + 1)
      const { x, z } = gridToWorld(col, row)
      const shade = new THREE.Color(COLORS[colorIdx].light).lerp(new THREE.Color(COLORS[colorIdx].hex), i / 7)
      box(0.9, h, 0.9, matte(shade), x, h / 2, z)
    })
  })

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.2, 32), matte('#ffda50', 0.35))
  pedestal.position.y = 0.1
  pedestal.receiveShadow = true
  scene.add(pedestal)
}

function disposeScene(scene) {
  scene.traverse(node => {
    node.geometry?.dispose()
    for (const material of [node.material].flat()) {
      material?.map?.dispose()
      material?.dispose()
    }
  })
}

export default function Board3D(props) {
  const mountRef = useRef(null)
  const worldRef = useRef(null)
  const propsRef = useRef(props)
  propsRef.current = props
  const { state, legalMoves, roll, dice, rollMs, stepMs, special } = props
  const [camView, setCamView] = useState('tilt')
  const [failed, setFailed] = useState(false)

  // Build the scene once per match
  useEffect(() => {
    const container = mountRef.current
    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !lightMode() })
    } catch {
      setFailed(true)
      return
    }
    const canvas = renderer.domElement
    renderer.shadowMap.enabled = !lightMode()
    renderer.shadowMap.type = THREE.PCFShadowMap
    container.appendChild(canvas)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#dfe5ff')
    scene.fog = new THREE.Fog('#dfe5ff', 28, 48)
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100)
    const view = { yaw: 0, pitch: TILT, goal: null }

    scene.add(new THREE.HemisphereLight('#ffffff', '#b9b4e6', 2.1))
    const sun = new THREE.DirectionalLight('#fff4dc', 2.4)
    sun.position.set(-7, 16, 8)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.normalBias = 0.03
    Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12 })
    scene.add(sun)

    createBoard(scene, special)
    const diceMesh = createDice()
    diceMesh.position.y = DICE_REST
    diceMesh.quaternion.copy(FACE_UP[propsRef.current.dice])
    scene.add(diceMesh)

    const pawnGeometry = createPawnGeometry()
    const labels = [1, 2, 3, 4].map(numberTexture)
    const targetGeometry = new THREE.RingGeometry(0.3, 0.42, 4, 1, Math.PI / 4)
    const targets = labels.map(() => {
      const mesh = new THREE.Mesh(targetGeometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }))
      mesh.rotation.x = -Math.PI / 2
      mesh.visible = false
      scene.add(mesh)
      return mesh
    })
    // Chỉ vẽ khi có thứ thay đổi; đứng yên thì không tốn pin.
    let frameId = 0, last = 0, disposed = false
    function wake() {
      if (frameId || disposed) return
      last = 0
      frameId = requestAnimationFrame(tick)
    }
    const world = { scene, view, diceMesh, targets, pawnGeometry, labels, pawns: new Map(), roll: null, wake }
    worldRef.current = world

    // Drag to orbit, tap a pawn or its destination to move, tap the dice to roll
    const raycaster = new THREE.Raycaster()
    let drag = null
    const pick = e => {
      const rect = canvas.getBoundingClientRect()
      raycaster.setFromCamera(new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        1 - ((e.clientY - rect.top) / rect.height) * 2
      ), camera)
      const now = propsRef.current
      const options = []
      if (now.canRoll) options.push(diceMesh)
      for (const move of now.legalMoves) options.push(world.pawns.get(`${now.state.turn}-${move.pawnIdx}`).group)
      options.push(...targets.filter(t => t.visible))
      let node = raycaster.intersectObjects(options, true)[0]?.object
      while (node && node.userData.pawnIdx === undefined && !node.userData.dice) node = node.parent
      if (node || e.pointerType !== 'touch') return node?.userData
      // Ngón tay che mất quân nhỏ: chạm lệch thì lấy thứ gần nhất trong tầm 28px.
      let near = 28
      for (const option of options) {
        const at = option.getWorldPosition(new THREE.Vector3()).project(camera)
        const away = Math.hypot(rect.left + (at.x + 1) / 2 * rect.width - e.clientX, rect.top + (1 - at.y) / 2 * rect.height - e.clientY)
        if (away < near) { near = away; node = option }
      }
      return node?.userData
    }
    const onDown = e => {
      if (!e.isPrimary || e.button!==0) { drag=null; return }
      canvas.setPointerCapture(e.pointerId)
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY, moved: false }
    }
    const onMove = e => {
      if (!drag) {
        if (e.target === canvas) canvas.style.cursor = pick(e) ? 'pointer' : ''
        return
      }
      if (e.pointerId !== drag.id) return
      if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > (e.pointerType === 'touch' ? 14 : 6)) drag.moved = true
      if (drag.moved) {
        view.goal = null
        view.yaw -= (e.clientX - drag.x) * 0.008
        view.pitch = Math.max(0.35, Math.min(TOP, view.pitch + (e.clientY - drag.y) * 0.008))
        wake()
      }
      drag.x = e.clientX
      drag.y = e.clientY
    }
    const onUp = e => {
      if (!drag || e.pointerId !== drag.id) return
      const moved = drag.moved || Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY) > (e.pointerType==='touch'?14:6)
      drag = null
      if (moved) return
      const hit = pick(e)
      if (hit?.dice) propsRef.current.onRoll()
      else if (hit) propsRef.current.onSelectPawn(hit.pawnIdx)
    }
    const onCancel = () => { drag = null }
    canvas.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onCancel)
    window.addEventListener('blur', onCancel)
    canvas.addEventListener('lostpointercapture', onCancel)

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = container
      if (!w || !h) return
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      resizeSurface(renderer,w,h,window.devicePixelRatio,lightMode())
      wake()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(container)
    canvas.addEventListener('webglcontextrestored', wake)

    const spin = new THREE.Quaternion()
    const axis = new THREE.Vector3(0.7, 0.35, 0.6).normalize()
    function tick(now) {
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016
      last = now
      let busy = false
      const calm = isCalm()
      if (view.goal !== null) {
        const ease = calm ? 1 : 1 - Math.exp(-dt * 7)
        view.pitch += (view.goal - view.pitch) * ease
        view.yaw -= view.yaw * ease
        if (Math.abs(view.goal - view.pitch) + Math.abs(view.yaw) < 0.001) {
          view.pitch = view.goal
          view.yaw = 0
          view.goal = null
        } else busy = true
      }
      const distance = 25
      const flat = Math.cos(view.pitch) * distance
      camera.position.set(Math.sin(view.yaw) * flat, Math.sin(view.pitch) * distance, Math.cos(view.yaw) * flat)
      // Aim slightly towards the viewer so the near edge stays in frame
      camera.lookAt(0, 0, Math.cos(view.pitch) * 1.2 * Math.cos(view.yaw))

      const pulse = calm ? 1 : 1 + Math.sin(now / 160) * 0.12
      for (const { group, tween, heading } of world.pawns.values()) {
        if (tween.t < 1) {
          tween.t = calm ? 1 : Math.min(1, tween.t + (dt * 1000) / tween.ms)
          group.position.lerpVectors(tween.from, tween.to, tween.t)
          group.position.y += Math.sin(tween.t * Math.PI) * tween.arc
          busy = true
        }
        // Turn the short way round
        const turn = Math.atan2(Math.sin(heading - group.rotation.y), Math.cos(heading - group.rotation.y))
        if (calm || Math.abs(turn) < 0.002) group.rotation.y = heading
        else {
          group.rotation.y += turn * (1 - Math.exp(-dt * 16))
          busy = true
        }
        group.userData.marks[0].scale.setScalar(pulse)
        if (group.userData.marks[0].visible && !calm) busy = true
      }
      for (const target of targets) target.scale.setScalar(pulse)

      if (world.roll) {
        busy = true
        const { start, ms, value } = world.roll
        world.roll.start ??= now
        const p = calm ? 1 : Math.min(1, (now - (start ?? now)) / ms)
        const left = (1 - p) ** 2
        spin.setFromAxisAngle(axis, left * Math.PI * 7)
        diceMesh.quaternion.copy(FACE_UP[value]).premultiply(spin)
        diceMesh.position.y = DICE_REST + Math.abs(Math.cos(p * Math.PI * 2.5)) * left * 2.6
        if (p === 1) world.roll = null
      }
      renderer.render(scene, camera)
      frameId = busy ? requestAnimationFrame(tick) : 0
    }
    resize()
    wake()

    return () => {
      disposed = true
      cancelAnimationFrame(frameId)
      canvas.removeEventListener('webglcontextrestored', wake)
      observer.disconnect()
      canvas.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onCancel)
      window.removeEventListener('blur', onCancel)
      canvas.removeEventListener('lostpointercapture', onCancel)
      disposeScene(scene)
      Object.values(pawnGeometry).forEach(geometry => geometry.dispose())
      labels.forEach(label => label.dispose())
      renderer.dispose()
      canvas.remove()
      worldRef.current = null
    }
  }, [special])

  // Move pawns and markers to match the game
  useEffect(() => {
    const world = worldRef.current
    if (!world) return
    const selectable = new Set(legalMoves.map(m => `${state.turn}-${m.pawnIdx}`))

    state.players.forEach((player, pIdx) => {
      player.pawns.forEach((pawn, qIdx) => {
        const key = `${pIdx}-${qIdx}`
        const to = pawnTarget(player.colorIdx, qIdx, pawn)
        let entry = world.pawns.get(key)
        if (!entry) {
          const group = createPawn(player.color, world.pawnGeometry, world.labels[qIdx])
          group.userData.pawnIdx = qIdx
          if (player.hat) {
            const hat = new THREE.Sprite(new THREE.SpriteMaterial({ map: hatTexture(player.hat) }))
            hat.scale.setScalar(0.56)
            hat.position.set(0.02, 1.22, 0)
            group.add(hat)
          }
          group.position.copy(to)
          const point = new THREE.Vector3().copy(to)
          const heading = headingFor(player.colorIdx, pawn)
          group.rotation.y = heading
          entry = { group, heading, tween: { from: point.clone(), to: point, t: 1, ms: 1, arc: 0 } }
          world.scene.add(group)
          world.pawns.set(key, entry)
        } else if (!entry.tween.to.equals(to)) {
          const kicked = pawn.zone === 'yard'
          entry.tween = {
            from: entry.group.position.clone(),
            to: new THREE.Vector3().copy(to),
            t: 0,
            ms: kicked ? 560 : stepMs * 0.92,
            arc: kicked ? 3.2 : 0.55
          }
          entry.heading = headingFor(player.colorIdx, pawn)
        }
        for (const mark of entry.group.userData.marks) mark.visible = selectable.has(key)
      })
    })

    world.targets.forEach((mesh, i) => {
      const move = legalMoves[i]
      mesh.visible = Boolean(move)
      if (!move) return
      const { colorIdx } = state.players[state.turn]
      const spot = pawnTarget(colorIdx, move.pawnIdx, {
        zone: move.targetZone, pos: move.targetPos, step: move.targetStep
      })
      mesh.position.set(spot.x, spot.y + 0.03, spot.z)
      mesh.material.color.set(move.kick ? '#ff1744' : COLORS[colorIdx].dark)
      mesh.userData.pawnIdx = move.pawnIdx
    })
    world.wake()
  }, [state, legalMoves, stepMs, special])

  useEffect(() => {
    const world = worldRef.current
    if (!world) return
    if (roll) world.roll = { value: roll, ms: rollMs * 0.95, start: undefined }
    else {
      world.roll = null
      world.diceMesh.quaternion.copy(FACE_UP[dice])
      world.diceMesh.position.y = DICE_REST
    }
    world.wake()
  }, [roll, dice, rollMs, special])

  if (failed) {
    return <p className="ludo-message">Thiết bị này không hiển thị được 3D. Hãy chuyển sang bản 2D để chơi tiếp.</p>
  }

  const toggleCamera = () => {
    const next = camView === 'tilt' ? 'top' : 'tilt'
    worldRef.current.view.goal = next === 'top' ? TOP : TILT
    worldRef.current.wake()
    setCamView(next)
  }

  return (
    <div className="ludo-board-3d-wrap">
      <div className="ludo-board-3d" ref={mountRef} role="img" aria-label="Bàn cờ cá ngựa 3D" />
      <div className="ludo-3d-hint">
        <span>Kéo để xoay, chạm xúc xắc để tung</span>
        <button type="button" className="ludo-cam-btn" onClick={toggleCamera}>
          {camView === 'tilt' ? '📐 Nhìn từ trên' : '🎥 Góc nghiêng'}
        </button>
      </div>
    </div>
  )
}
