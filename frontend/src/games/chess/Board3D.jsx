import {calmMode} from '../../feedback.mjs'
import {resizeSurface} from '../../pixels.mjs'
import {lightMode} from '../../quality'
import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { P, N, B, R, Q, K } from './rules.mjs'
import { BOARDS, PIECES } from './looks.mjs'

const worldX = sq => (sq & 7) - 3.5
const worldZ = sq => (sq >> 3) - 3.5
const TILT = 0.62, TOP = 0.02

// Đường viền [bán kính, độ cao] để tiện tròn từng quân.
const FOOT = [[0, 0], [0.36, 0], [0.36, 0.07], [0.32, 0.12], [0.33, 0.16], [0.25, 0.22]]
const PROFILES = {
  [P]: [...FOOT, [0.14, 0.34], [0.11, 0.5], [0.19, 0.54], [0.19, 0.57], [0.11, 0.6]],
  [R]: [...FOOT, [0.2, 0.34], [0.18, 0.66], [0.26, 0.72], [0.27, 0.86], [0.18, 0.86], [0.18, 0.8], [0, 0.8]],
  [N]: [...FOOT, [0.25, 0.28], [0, 0.28]],
  [B]: [...FOOT, [0.15, 0.38], [0.11, 0.68], [0.2, 0.73], [0.2, 0.76], [0.12, 0.79], [0.18, 0.9], [0.16, 1.03], [0.05, 1.18], [0, 1.19]],
  [Q]: [...FOOT, [0.17, 0.42], [0.12, 0.86], [0.22, 0.92], [0.22, 0.95], [0.14, 0.99], [0.25, 1.24], [0.19, 1.24], [0, 1.3]],
  [K]: [...FOOT, [0.18, 0.44], [0.13, 0.94], [0.24, 1], [0.24, 1.04], [0.15, 1.08], [0.22, 1.32], [0.17, 1.38], [0, 1.42]]
}

function buildShapes() {
  const shapes = {}
  for (const type of [P, N, B, R, Q, K]) {
    shapes[type] = [new THREE.LatheGeometry(PROFILES[type].map(([x, y]) => new THREE.Vector2(x, y)), 36)]
  }
  const ball = (radius, x, y, z) => new THREE.SphereGeometry(radius, 20, 14).translate(x, y, z)
  const box = (w, h, d, y) => new THREE.BoxGeometry(w, h, d).translate(0, y, 0)
  shapes[P].push(ball(0.18, 0, 0.73, 0))
  shapes[B].push(ball(0.06, 0, 1.23, 0))
  shapes[K].push(box(0.07, 0.26, 0.07, 1.54), box(0.2, 0.07, 0.07, 1.56))
  shapes[Q].push(ball(0.07, 0, 1.33, 0))
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4
    shapes[Q].push(ball(0.045, Math.cos(a) * 0.22, 1.27, Math.sin(a) * 0.22))
  }
  for (let i = 0; i < 6; i++) {
    shapes[R].push(new THREE.BoxGeometry(0.09, 0.12, 0.15).translate(0.225, 0.91, 0).rotateY(i * Math.PI / 3))
  }
  // Đầu ngựa hướng về +x.
  const head = new THREE.Shape()
  head.moveTo(-0.22, 0.26)
  head.bezierCurveTo(-0.3, 0.6, -0.24, 0.92, 0.02, 1)
  head.lineTo(0.06, 1.12)
  head.lineTo(0.13, 0.97)
  head.bezierCurveTo(0.2, 0.9, 0.26, 0.8, 0.36, 0.7)
  head.quadraticCurveTo(0.38, 0.6, 0.29, 0.56)
  head.quadraticCurveTo(0.18, 0.64, 0.08, 0.64)
  head.bezierCurveTo(0.08, 0.5, 0.24, 0.44, 0.22, 0.26)
  head.closePath()
  const depth = 0.16
  shapes[N].push(new THREE.ExtrudeGeometry(head, {
    depth, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.035, bevelSegments: 4, curveSegments: 14
  }).translate(0, 0, -depth / 2))
  for (const side of [-1, 1]) shapes[N].push(ball(0.03, 0.12, 0.85, side * 0.125))
  return shapes
}

function labelTexture(text) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#ffda50'
  ctx.font = 'bold 44px Arial'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, 32, 34)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function createWorld(container, onPick) {
  const renderer = new THREE.WebGLRenderer({ antialias: !lightMode() })
  renderer.shadowMap.enabled = !lightMode()
  renderer.shadowMap.type = THREE.PCFShadowMap
  container.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#cfc3ff')
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100)
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enablePan = false
  controls.minDistance = 8
  controls.maxDistance = 20
  controls.maxPolarAngle = 1.4

  scene.add(new THREE.HemisphereLight('#ffffff', '#a493d8', 1.6))
  const sun = new THREE.DirectionalLight('#fff4dd', 2.4)
  sun.position.set(-5, 10, 4)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.03
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 })
  scene.add(sun)

  const material = (color, roughness = 0.55) => new THREE.MeshStandardMaterial({ color, roughness })
  const frame = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.4, 9.2), material('#2b2650'))
  frame.position.y = -0.24
  frame.receiveShadow = true
  scene.add(frame)
  const tile = new THREE.BoxGeometry(1, 0.1, 1)
  const shades = [material(BOARDS.violet.light), material(BOARDS.violet.dark)]
  for (let sq = 0; sq < 64; sq++) {
    const mesh = new THREE.Mesh(tile, shades[((sq >> 3) + sq) & 1])
    mesh.position.set(worldX(sq), -0.05, worldZ(sq))
    mesh.receiveShadow = true
    scene.add(mesh)
  }
  const labels = []
  const labelPlane = new THREE.PlaneGeometry(0.42, 0.42).rotateX(-Math.PI / 2)
  for (let i = 0; i < 8; i++) {
    for (const [text, spots] of [
      ['abcdefgh'[i], [[i - 3.5, 4.3], [i - 3.5, -4.3]]],
      [String(8 - i), [[-4.3, i - 3.5], [4.3, i - 3.5]]]
    ]) {
      const mat = new THREE.MeshBasicMaterial({ map: labelTexture(text), transparent: true })
      for (const [x, z] of spots) {
        const label = new THREE.Mesh(labelPlane, mat)
        label.position.set(x, -0.03, z)
        scene.add(label)
        labels.push(label)
      }
    }
  }

  const shapes = buildShapes()
  const skins = { 1: material(PIECES.classic.white[0], 0.35), [-1]: material(PIECES.classic.black[0], 0.32) }
  const markers = new THREE.Group()
  scene.add(markers)
  const flat = geometry => geometry.rotateX(-Math.PI / 2)
  const markerShapes = {
    square: flat(new THREE.PlaneGeometry(1, 1)),
    dot: flat(new THREE.CircleGeometry(0.16, 28)),
    ring: flat(new THREE.RingGeometry(0.39, 0.48, 40))
  }
  const glow = (color, opacity) => new THREE.MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false })
  const markerSkins = {
    last: glow('#ffd23d', 0.8), selected: glow('#ffc400', 0.85), check: glow('#ff2f5b', 0.75), target: glow('#12b886', 0.9)
  }

  const pieces = new Map()
  const leaving = []
  const sparks = []
  const chip = new THREE.BoxGeometry(0.09, 0.09, 0.09)
  const festive = ['#ffda50', '#ff6484', '#57caff', '#12b886'].map(color => material(color))
  let struck = 0, crowned = false, dressed = ''
  // Mảnh vỡ bắn lên rồi rơi xuống mặt bàn.
  function burst(sq, skinList, count, power, wait) {
    if (calm) return
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(chip, skinList[i % skinList.length])
      const angle = Math.random() * Math.PI * 2, speed = power * (0.4 + Math.random() * 0.6)
      mesh.position.set(worldX(sq), 0.4, worldZ(sq))
      mesh.visible = false
      scene.add(mesh)
      sparks.push({ mesh, t: -wait, speed: new THREE.Vector3(Math.cos(angle) * speed * 0.5, speed * 1.5, Math.sin(angle) * speed * 0.5) })
    }
  }
  const calm = calmMode()
  let frameId = 0, previous = 0, swing = null, facing = 0, interactive = () => false, disposed = false

  function makePiece(code) {
    const group = new THREE.Group()
    const side = Math.sign(code)
    for (const geometry of shapes[Math.abs(code)]) {
      const mesh = new THREE.Mesh(geometry, skins[side])
      mesh.castShadow = mesh.receiveShadow = true
      group.add(mesh)
    }
    // Mã đứng chếch để nhìn từ hai phía đều thấy đầu ngựa.
    group.rotation.y = side * Math.PI / 2 - (Math.abs(code) === N ? 0.75 : 0)
    group.userData.code = code
    scene.add(group)
    return group
  }

  // Chỉ vẽ khi có thay đổi để không tốn pin lúc người chơi đang nghĩ.
  function wake() {
    if (!frameId && !disposed) { previous = 0; frameId = requestAnimationFrame(tick) }
  }
  function tick(now) {
    frameId = 0
    const dt = previous ? Math.min((now - previous) / 1000, 0.05) : 0.016
    previous = now
    let busy = false
    for (const entry of pieces.values()) {
      const { group } = entry
      if (entry.t < 1) {
        entry.t = calm ? 1 : Math.min(1, entry.t + dt / 0.38)
        const e = entry.t * entry.t * (3 - 2 * entry.t)
        group.position.lerpVectors(entry.from, entry.to, e)
        if (Math.abs(group.userData.code) === N) group.position.y += Math.sin(e * Math.PI) * 1.3
        busy ||= entry.t < 1
      } else {
        const tilt = entry.fallen ? 1 : 0
        if (entry.tilt !== tilt) {
          const step = calm ? 1 : dt / 0.55
          entry.tilt = tilt ? Math.min(1, entry.tilt + step) : Math.max(0, entry.tilt - step)
          group.rotation.z = -entry.tilt * entry.tilt * 1.5
          busy = true
        }
        const lift = entry.lifted ? 0.18 : entry.tilt * 0.3
        const gap = lift - group.position.y
        group.position.y = calm || Math.abs(gap) < 0.004 ? lift : group.position.y + gap * Math.min(1, dt * 16)
        busy ||= group.position.y !== lift
      }
    }
    for (let i = leaving.length - 1; i >= 0; i--) {
      const entry = leaving[i]
      entry.t += dt
      const scale = calm ? 0 : Math.min(1, 1 - (entry.t - 0.2) / 0.25)
      if (scale <= 0) { scene.remove(entry.group); leaving.splice(i, 1) }
      else entry.group.scale.setScalar(scale)
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const { mesh, speed } = sparks[i]
      sparks[i].t += dt
      if (sparks[i].t < 0) continue
      mesh.visible = true
      speed.y -= 14 * dt
      mesh.position.addScaledVector(speed, dt)
      if (mesh.position.y < 0.05) { mesh.position.y = 0.05; speed.set(speed.x * 0.4, -speed.y * 0.3, speed.z * 0.4) }
      mesh.rotation.x += dt * 9
      mesh.rotation.y += dt * 7
      mesh.scale.setScalar(Math.max(0.001, Math.min(1, (1.5 - sparks[i].t) * 2)))
      if (sparks[i].t > 1.5) { scene.remove(mesh); sparks.splice(i, 1) }
    }
    busy ||= leaving.length > 0 || sparks.length > 0
    if (swing) {
      swing.t = calm ? 1 : Math.min(1, swing.t + dt / 0.6)
      const e = swing.t * swing.t * (3 - 2 * swing.t)
      const mix = key => swing.from[key] + (swing.to[key] - swing.from[key]) * e
      camera.position.setFromSphericalCoords(mix('radius'), mix('phi'), mix('theta'))
      controls.update()
      if (swing.t === 1) swing = null
      else busy = true
    }
    renderer.render(scene, camera)
    if (busy) frameId = requestAnimationFrame(tick)
    else previous = 0
  }

  const homeRadius = () => camera.aspect < 0.95 ? 16.5 : 14.8
  function look(phi, instant) {
    const from = new THREE.Spherical().setFromVector3(camera.position)
    const theta = facing ? Math.PI : 0
    const to = { radius: homeRadius(), phi, theta }
    if (instant) {
      camera.position.setFromSphericalCoords(to.radius, phi, theta)
      controls.update()
    } else {
      if (from.theta - theta > Math.PI) from.theta -= Math.PI * 2
      if (theta - from.theta > Math.PI) from.theta += Math.PI * 2
      swing = { from, to, t: 0 }
    }
    wake()
  }
  controls.addEventListener('change', wake)
  controls.addEventListener('start', () => { swing = null })

  const raycaster = new THREE.Raycaster()
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  let down = null
  const cancelTap = () => { down = null }
  const onDown = e => { down = e.isPrimary && !e.button ? { id:e.pointerId, x:e.clientX, y:e.clientY } : null }
  const onMove = e => {
    if (down && e.pointerId === down.id && Math.hypot(e.clientX-down.x,e.clientY-down.y) > (e.pointerType==='touch'?10:7)) cancelTap()
  }
  const onUp = e => {
    onMove(e)
    if (!down || e.pointerId !== down.id) return
    cancelTap()
    const rect = renderer.domElement.getBoundingClientRect()
    raycaster.setFromCamera(new THREE.Vector2(
      (e.clientX - rect.left) / rect.width * 2 - 1, 1 - (e.clientY - rect.top) / rect.height * 2), camera)
    const point = raycaster.ray.intersectPlane(ground, new THREE.Vector3())
    const col = point ? Math.floor(point.x + 4) : -1, row = point ? Math.floor(point.z + 4) : -1
    const floor = col >= 0 && col < 8 && row >= 0 && row < 8 ? row * 8 + col : -1
    const hit = raycaster.intersectObjects([...pieces.values()].map(p => p.group), true)[0]
    const standing = hit ? hit.object.parent.userData.sq : -1
    // Quân cao có thể che ô phía sau: ưu tiên quân, rồi tới ô đi được trên mặt bàn.
    const pick = standing >= 0 && interactive(standing) ? standing : floor >= 0 && interactive(floor) ? floor : -1
    onPick(pick)
  }
  renderer.domElement.addEventListener('pointerdown', onDown)
  renderer.domElement.addEventListener('pointerup', onUp)
  renderer.domElement.addEventListener('pointermove', onMove)
  renderer.domElement.addEventListener('pointercancel', cancelTap)
  window.addEventListener('blur', cancelTap)

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = container
    if (!w || !h) return
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    resizeSurface(renderer,w,h,window.devicePixelRatio,lightMode())
    // Vẽ ngay vì setSize xóa trắng khung hình.
    renderer.render(scene, camera)
  }
  const observer = new ResizeObserver(resize)
  observer.observe(container)
  resize()

  return {
    look,
    face(black) {
      facing = black
      for (const label of labels) label.rotation.y = black ? Math.PI : 0
    },
    update({ pos, selected, targets, last, check, canMove, strike, mated, look: { board = 'violet', pieces: set = 'classic' } = {} }) {
      if (dressed !== board + set) {
        dressed = board + set
        const colors = BOARDS[board] || BOARDS.violet, style = PIECES[set] || PIECES.classic
        shades[0].color.set(colors.light)
        shades[1].color.set(colors.dark)
        frame.material.color.set(colors.frame)
        skins[1].color.set(style.white[0])
        skins[-1].color.set(style.black[0])
        for (const side of [1, -1]) skins[side].metalness = (style.metal || 0) * 0.5
      }
      if (strike && strike.id !== struck) burst(strike.sq, [skins[strike.side]], 16, 3, 0.3)
      struck = strike?.id || 0
      if (mated >= 0 && !crowned) burst(mated, festive, 60, 5, 0.7)
      crowned = mated >= 0
      interactive = sq => canMove(sq) || targets.includes(sq)
      const alive = new Set()
      pos.board.forEach((code, sq) => {
        if (!code) return
        const id = pos.ids[sq]
        alive.add(id)
        let entry = pieces.get(id)
        const to = new THREE.Vector3(worldX(sq), 0, worldZ(sq))
        if (entry && entry.group.userData.code !== code) {
          const group = makePiece(code)
          group.position.copy(entry.group.position)
          scene.remove(entry.group)
          entry.group = group
        }
        if (!entry) {
          entry = { group: makePiece(code), from: to, to, t: 1, tilt: 0 }
          entry.group.position.copy(to)
          pieces.set(id, entry)
        } else if (!entry.to.equals(to)) {
          Object.assign(entry, { from: entry.group.position.clone(), to, t: 0 })
        }
        entry.group.userData.sq = sq
        entry.lifted = sq === selected
        entry.fallen = sq === mated
      })
      for (const [id, entry] of pieces) {
        if (alive.has(id)) continue
        pieces.delete(id)
        leaving.push({ group: entry.group, t: 0 })
      }
      markers.clear()
      const mark = (sq, shape, skin, y) => {
        const mesh = new THREE.Mesh(markerShapes[shape], markerSkins[skin])
        mesh.position.set(worldX(sq), y, worldZ(sq))
        markers.add(mesh)
      }
      if (last) for (const sq of [last.from, last.to]) mark(sq, 'square', 'last', 0.006)
      if (check >= 0) mark(check, 'square', 'check', 0.01)
      if (selected >= 0) mark(selected, 'square', 'selected', 0.012)
      for (const sq of targets) mark(sq, pos.board[sq] ? 'ring' : 'dot', 'target', 0.016)
      wake()
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(frameId)
      observer.disconnect()
      renderer.domElement.removeEventListener('pointerdown', onDown)
      renderer.domElement.removeEventListener('pointermove', onMove)
      renderer.domElement.removeEventListener('pointerup', onUp)
      renderer.domElement.removeEventListener('pointercancel', cancelTap)
      window.removeEventListener('blur', cancelTap)
      controls.dispose()
      const used = new Set([tile, labelPlane, chip, ...festive, ...Object.values(shapes).flat(), ...Object.values(markerShapes),
        ...Object.values(skins), ...Object.values(markerSkins), ...shades, frame.geometry, frame.material, sun.shadow])
      for (const { material: mat } of labels) { used.add(mat); used.add(mat.map) }
      for (const item of used) item.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    }
  }
}

export default function Board3D(props) {
  const { flipped, onSquare } = props
  const mount = useRef(null)
  const world = useRef(null)
  const pick = useRef(onSquare)
  const [top, setTop] = useState(false)
  const [failed, setFailed] = useState(false)
  pick.current = onSquare

  useEffect(() => {
    try {
      world.current = createWorld(mount.current, sq => pick.current(sq))
      world.current.face(flipped)
      world.current.look(TILT, true)
    } catch (error) {
      console.error(error)
      setFailed(true)
    }
    return () => { world.current?.dispose(); world.current = null }
  }, [])
  useEffect(() => { world.current?.update(props) })
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    world.current?.face(flipped)
    world.current?.look(top ? TOP : TILT)
  }, [flipped, top])

  return <div className="chess-3d">
    <div className="chess-scene" ref={mount} role="img" aria-label="Bàn cờ vua 3D. Dùng bàn 2D nếu chơi bằng bàn phím.">
      {failed && <p>Trình duyệt không bật được đồ họa 3D. Hãy chuyển sang bàn 2D để chơi tiếp.</p>}
    </div>
    <div className="chess-3d-tools">
      <small>Kéo để xoay, cuộn hoặc chụm để phóng to</small>
      <button type="button" onClick={() => setTop(!top)}>{top ? 'Nhìn nghiêng' : 'Nhìn từ trên'}</button>
      <button type="button" onClick={() => world.current?.look(top ? TOP : TILT)}>Đặt lại góc nhìn</button>
    </div>
  </div>
}
