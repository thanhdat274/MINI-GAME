// Cảnh 3D của đường băng. rules.mjs tính trước toàn bộ cú ném, cảnh chỉ diễn lại từng khung.
// Trục z của luật chạy về phía ky, trong cảnh là -z.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { pixelRatio } from '../../pixels.mjs'
import { lightMode as lowPower } from '../../quality'
import { ALL, BALL, HEAD, LANE, SPOTS, pathOf } from './rules.mjs'

export const COLORS = ['#e0325c', '#2f7bff', '#16a375', '#f08a1d']
const PITCH = 2.05, END = HEAD + 1.05, FAR = END + 1.6, DOTS = 16
export const LIFT = 0.05             // Bóng được nhấc cao chừng này khi cầm.
const ease = t => t * t * (3 - 2 * t), clamp01 = t => Math.max(0, Math.min(1, t))

function canvas(width, height, draw) {
  const el = document.createElement('canvas')
  el.width = width; el.height = height
  draw(el.getContext('2d'))
  const map = new THREE.CanvasTexture(el)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  return map
}
// Mặt gỗ kèm các chấm và mũi tên dẫn hướng.
const laneMap = () => canvas(256, 2048, c => {
  const woods = ['#e9b877', '#e2ae6b', '#eec184', '#dfa864']
  for (let i = 0; i < 16; i++) { c.fillStyle = woods[i * 7 % 4]; c.fillRect(i * 16, 0, 16, 2048); c.fillStyle = '#b97f3e55'; c.fillRect(i * 16, 0, 1, 2048) }
  const y = z => 2048 * (1 - z / END), x = v => 128 + v / LANE * 128
  c.fillStyle = '#201d35'
  c.fillRect(0, y(0.05), 256, 8)
  for (let i = -3; i <= 3; i++) {
    const cx = x(i * 0.13), cy = y(4.9 - Math.abs(i) * 0.28)
    c.beginPath(); c.moveTo(cx, cy - 26); c.lineTo(cx + 8, cy + 10); c.lineTo(cx - 8, cy + 10); c.fill()
    if (i) { c.beginPath(); c.ellipse(cx, y(2.2), 4, 8, 0, 0, 7); c.fill() }
  }
})
const signMap = () => canvas(1024, 192, c => {
  const g = c.createLinearGradient(0, 0, 1024, 0)
  g.addColorStop(0, '#5b2bd1'); g.addColorStop(0.5, '#d5307c'); g.addColorStop(1, '#5b2bd1')
  c.fillStyle = g; c.fillRect(0, 0, 1024, 192)
  c.fillStyle = '#ffda50'
  for (let i = 0; i < 26; i++) for (const y of [14, 178]) { c.beginPath(); c.arc(20 + i * 39.4, y, 5, 0, 7); c.fill() }
  c.textAlign = 'center'; c.textBaseline = 'middle'
  c.font = '900 104px Arial, sans-serif'
  c.lineWidth = 16; c.lineJoin = 'round'; c.strokeStyle = '#201d35'; c.fillStyle = '#fffdf6'
  c.strokeText('CHƠI VUI', 512, 100); c.fillText('CHƠI VUI', 512, 100)
})
const ballMap = color => canvas(256, 128, c => {
  c.fillStyle = color; c.fillRect(0, 0, 256, 128)
  c.lineWidth = 9; c.lineCap = 'round'
  for (let i = 0; i < 14; i++) {
    c.strokeStyle = i % 2 ? '#ffffff38' : '#00000030'
    const x = i * 41 % 256, y = 14 + i * 29 % 100
    c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + 34, y - 26, x + 44, y + 30, x + 80, y + 4); c.stroke()
  }
  c.fillStyle = '#17142a'
  for (const [x, y] of [[122, 52], [136, 52], [129, 72]]) { c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill() }
})
function pinShape() {
  const outline = [[0, 0], [0.026, 0], [0.034, 0.02], [0.05, 0.07], [0.0605, 0.115], [0.056, 0.16], [0.042, 0.205], [0.028, 0.24], [0.0235, 0.262], [0.0245, 0.29], [0.031, 0.32], [0.0325, 0.342], [0.027, 0.365], [0.015, 0.378], [0, 0.381]]
  // Làm mượt đường viền rồi tô hai vạch đỏ ở cổ ky.
  const curve = new THREE.SplineCurve(outline.map(p => new THREE.Vector2(...p))).getPoints(lowPower() ? 26 : 44).map(p => new THREE.Vector2(Math.max(0, p.x), p.y))
  const shape = new THREE.LatheGeometry(curve, lowPower() ? 14 : 22), at = shape.attributes.position, colors = new Float32Array(at.count * 3)
  const white = new THREE.Color('#fffdf8'), red = new THREE.Color('#d8203f')
  for (let i = 0; i < at.count; i++) {
    const y = at.getY(i), c = (y > 0.236 && y < 0.252) || (y > 0.268 && y < 0.284) ? red : white
    colors.set([c.r, c.g, c.b], i * 3)
  }
  return shape.setAttribute('color', new THREE.BufferAttribute(colors, 3))
}

export function createScene(box, { calm = false } = {}) {
  const light = lowPower()
  const renderer = new THREE.WebGLRenderer({ antialias: !light, powerPreference: light ? 'low-power' : 'high-performance' })
  let ratio = Math.min(devicePixelRatio, 1.75)
  box.appendChild(renderer.domElement)
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#1b1638')
  scene.fog = new THREE.Fog('#1b1638', 24, 42)
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60)
  scene.add(new THREE.HemisphereLight('#ffffff', '#8a6bd0', 1.9))
  const lamp = new THREE.DirectionalLight('#fff3dc', 2.1)
  lamp.position.set(-2, 6, 5)
  scene.add(lamp)

  const paint = (color, more) => new THREE.MeshLambertMaterial({ color, ...more })
  const mesh = (geometry, material, x = 0, y = 0, z = 0, parent = scene) => {
    const m = new THREE.Mesh(geometry, material)
    m.position.set(x, y, z)
    parent.add(m)
    return m
  }
  // Đồ đứng yên cùng loại chất liệu gộp thành một lần vẽ, màu nằm ở từng đỉnh.
  const still = { paint: [], glow: [] }
  const fixed = (kind, geometry, color, x = 0, y = 0, z = 0) => {
    const c = new THREE.Color(color), n = geometry.attributes.position.count, data = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) c.toArray(data, i * 3)
    geometry.deleteAttribute('uv')
    still[kind].push(geometry.translate(x, y, z).setAttribute('color', new THREE.BufferAttribute(data, 3)))
  }
  const boxOf = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z)
  const flat = (w, d, x = 0, y = 0, z = 0) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, y, z)

  // Ba đường băng: đường giữa để chơi, hai đường bên để trang trí. Đường giữa hơi trong để thấy bóng phản chiếu.
  const wood = laneMap(), sides = [-PITCH, PITCH]
  mesh(flat(LANE * 2, END, 0, 0, -END / 2), paint('#ffffff', { map: wood, transparent: true, opacity: light ? 1 : 0.84 })).renderOrder = 1
  mesh(mergeGeometries(sides.map(x => flat(LANE * 2, END, x, 0, -END / 2))), paint('#cfc4de', { map: wood }))
  fixed('paint', flat(12, 8, 0, -0.012, 4), '#caa06a')
  const lanes = [0, ...sides]
  fixed('paint', mergeGeometries(lanes.flatMap(x => [-1, 1].map(s => flat(0.23, END, x + s * (LANE + 0.115), -0.075, -END / 2)))), '#37305c')
  fixed('paint', mergeGeometries([-1.5, -0.5, 0.5, 1.5].map(x => boxOf(PITCH - (LANE + 0.23) * 2, 0.12, END, x * PITCH, -0.03, -END / 2))), '#6a4bbd')
  fixed('glow', mergeGeometries([-1.5, -0.5, 0.5, 1.5].map(x => boxOf(0.05, 0.02, END, x * PITCH, 0.04, -END / 2))), '#ff5fa8')
  fixed('paint', flat(8.4, FAR + 1, 0, -0.62, -FAR / 2), '#120f26')
  // Vách ngăn cạnh ky, hố sau và bảng hiệu phía trên.
  fixed('paint', mergeGeometries([-1.5, -0.5, 0.5, 1.5].map(x => boxOf(PITCH - (LANE + 0.23) * 2, 1, 2.6, x * PITCH, 0.45, -(HEAD + 1.0)))), '#4b3a94')
  fixed('paint', boxOf(9, 2.2, 0.1, 0, 0.4, -FAR), '#241d49')
  const sign = signMap()
  mesh(new THREE.PlaneGeometry(PITCH * 3, 1.15), new THREE.MeshBasicMaterial({ map: sign }), 0, 1.5, -(HEAD - 0.35))
  fixed('glow', boxOf(PITCH * 3, 0.05, 0.05, 0, 0.92, -(HEAD - 0.34)), '#ffda50')
  fixed('paint', boxOf(14, 3.4, 0.2, 0, 3.7, -(HEAD - 0.2)), '#33296b')
  fixed('paint', mergeGeometries([-1, 1].map(s => boxOf(0.2, 6, 32, s * 3.7, 2, -8))), '#3a2f78')
  fixed('glow', mergeGeometries([-1, 1].flatMap(s => [1.2, 1.55].map(y => boxOf(0.06, 0.07, 26, s * 3.58, y, -7)))), '#36d6e7')
  fixed('paint', boxOf(8, 0.2, 32, 0, 3.6, -8), '#2a2258')
  fixed('glow', mergeGeometries([2, 6, 10, 14].map(z => boxOf(3.4, 0.06, 0.5, 0, 3.48, -z))), '#fff2d0')
  mesh(mergeGeometries(still.paint), paint('#ffffff', { vertexColors: true }))
  mesh(mergeGeometries(still.glow), new THREE.MeshBasicMaterial({ vertexColors: true }))
  for (const geometry of [...still.paint, ...still.glow]) geometry.dispose()
  scene.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false })
  camera.matrixAutoUpdate = lamp.matrixAutoUpdate = true

  // Ky
  const pinForm = pinShape(), pinPaint = paint('#ffffff', { vertexColors: true })
  const shade = canvas(64, 64, c => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, '#201d3590'); g.addColorStop(1, '#201d3500'); c.fillStyle = g; c.fillRect(0, 0, 64, 64) })
  const shadePaint = new THREE.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false })
  const shadeForm = flat(1, 1)
  const blot = size => { const m = mesh(shadeForm, shadePaint); m.scale.setScalar(size); m.renderOrder = 2; return m }
  const spare = new THREE.InstancedMesh(pinForm, pinPaint, 20), place = new THREE.Matrix4()
  sides.forEach((side, s) => SPOTS.forEach(([x, z], i) => spare.setMatrixAt(s * 10 + i, place.makeTranslation(x + side, 0, -z))))
  spare.frustumCulled = false
  scene.add(spare)
  const twin = !light                     // Máy khỏe mới vẽ bóng phản chiếu.
  const mirror = new THREE.Group()
  mirror.scale.y = -1
  if (twin) scene.add(mirror)
  // Hình lật ngược nên phải vẽ mặt trong.
  const mirrorPaint = twin && paint('#ffffff', { vertexColors: true, side: THREE.DoubleSide })
  const ten = (geometry, material, parent = scene) => {
    const m = new THREE.InstancedMesh(geometry, material, 10)
    m.frustumCulled = false
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    parent.add(m)
    return m
  }
  const bodies = ten(pinForm, pinPaint), ghosts = twin && ten(pinForm, mirrorPaint, mirror), shades = ten(shadeForm, shadePaint)
  shades.renderOrder = 2
  const pin = new THREE.Object3D()
  const clearPins = () => { bodies.count = shades.count = 0; if (ghosts) ghosts.count = 0 }
  const sendPins = () => { for (const m of [bodies, ghosts, shades]) if (m) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true } }

  // Bóng
  const ballForm = new THREE.SphereGeometry(BALL, light ? 20 : 32, light ? 14 : 22)
  const skins = COLORS.map(color => new THREE.MeshPhongMaterial({ map: ballMap(color), shininess: 90, specular: '#8d8d99' }))
  const ball = mesh(ballForm, skins[0]), ballGhost = twin && mesh(ballForm, skins[0], 0, 0, 0, mirror), ballShade = blot(0.36)

  // Vạch ngắm
  const guide = new THREE.InstancedMesh(new THREE.CircleGeometry(0.026, 14).rotateX(-Math.PI / 2).scale(1, 1, 5), new THREE.MeshBasicMaterial({ color: '#7444eb', transparent: true, opacity: 0.95, depthWrite: false }), DOTS)
  guide.renderOrder = 3; guide.frustumCulled = false
  scene.add(guide)
  const tip = mesh(new THREE.ShapeGeometry(new THREE.Shape([[0, 0.34], [0.085, 0], [-0.085, 0]].map(p => new THREE.Vector2(...p)))).rotateX(-Math.PI / 2), guide.material)
  tip.renderOrder = 3

  const state = { x: 0, a: 0, s: 0, p: 0.8, by: 0, armed: false, pull: 0, held: 0 }
  let standing = ALL, rackAt = -1e9, flight = null, back = null, stopped = false, frame = 0, last = 0, slow = 0, seen = 0, shown = ''
  const axis = new THREE.Vector3(), left = new THREE.Vector3(-1, 0, 0), side = new THREE.Vector3(0, 0, -1)
  const eye = new THREE.Vector3(), look = new THREE.Vector3()

  function resize() {
    const { clientWidth: w, clientHeight: h } = box
    if (!w || !h) return
    renderer.setPixelRatio(pixelRatio(w, h, ratio, lowPower()))
    renderer.setSize(w, h)
    camera.aspect = w / h
    shown = ''
  }
  const watch = new ResizeObserver(resize)
  watch.observe(box)
  resize()

  function setPin(x, z, y, dir, tilt, roll = 0) {
    pin.quaternion.identity()
    if (tilt) {
      pin.quaternion.setFromAxisAngle(axis.set(-dir.z, 0, -dir.x), tilt * Math.PI / 2)
      pin.rotateY(roll)
    }
    // Ky ngã quanh giữa thân nên lùi gốc lại và nâng lên bằng bán kính.
    const shift = tilt * 0.16
    pin.position.set(x - (dir?.x || 0) * shift, y + tilt * 0.056, -z + (dir?.z || 0) * shift)
    pin.updateMatrix()
    bodies.setMatrixAt(bodies.count++, pin.matrix)
    // Ky rơi xuống hố sau thì không còn bóng và hình phản chiếu.
    if (z >= END || y <= -0.05) return
    if (ghosts) ghosts.setMatrixAt(ghosts.count++, pin.matrix)
    shades.setMatrixAt(shades.count++, place.makeScale(0.24, 0.24, 0.24).setPosition(x, 0.004, -z))
  }
  function setBall(x, z, turn, lean, y = BALL) {
    ball.visible = true
    ball.position.set(x, y, -z)
    ball.rotation.set(0, 0, 0)
    ball.rotateOnWorldAxis(left, turn)
    ball.rotateOnWorldAxis(side, lean)
    ballShade.visible = y > 0
    ballShade.position.set(x, 0.005, -z)
    if (ballGhost) { ballGhost.visible = y > 0; ballGhost.position.copy(ball.position); ballGhost.quaternion.copy(ball.quaternion) }
  }
  // Dựng lại ky. drop: thả ky từ trên xuống.
  function rack(mask, drop = true) {
    standing = mask
    shown = ''
    rackAt = drop && !calm ? performance.now() : -1e9
  }
  // Diễn một cú ném: hit() khi bóng chạm ky, settled() khi ky đứng yên, done() khi xem xong.
  // lift: độ cao của bóng lúc rời tay.
  function fly({ sim, mask, by, lift = 0, hit, settled, done }) {
    standing = mask
    rackAt = -1e9
    flight = { sim, by, lift, hit, settled, done, time: 0, rate: 1, phase: 0, turn: 0, z: 0 }
  }
  function drawFlight(gap) {
    const f = flight, { frames, falls, step, hitAt } = f.sim
    f.time += gap * f.rate
    const at = Math.min(frames.length - 1, f.time / step), i = Math.floor(at), mix = at - i
    const a = frames[i], b = frames[Math.min(i + 1, frames.length - 1)], mid = k => a[k] + (b[k] - a[k]) * mix
    const x = mid(0), z = mid(1), sunk = Math.abs(x) > LANE + 0.05
    f.turn += Math.max(0, z - f.z) / BALL; f.z = z
    const fall = z > END ? Math.min(0.6, (z - END) * 1.6) : 0
    setBall(x, z, f.turn, (x - frames[0][0]) * 5, BALL - (sunk ? 0.07 : 0) - fall + f.lift * (1 - clamp01(z / 0.8) ** 2))
    if (z > FAR - 0.25) ball.visible = false
    const now = Math.min(f.time, frames.length * step)
    clearPins()
    for (let n = 0; n < 10; n++) {
      if (!(standing & 1 << n)) continue
      const px = mid(2 + n * 2), pz = mid(3 + n * 2), t = falls[n] && now >= falls[n].t ? now - falls[n].t : 0
      if (!t) { setPin(px, pz, 0, null, 0); continue }
      const tilt = ease(clamp01(t / 0.34)), away = pz > END ? Math.min(0.55, (pz - END) * 1.8 + t * 0.1) : 0
      const hop = Math.sin(clamp01(t / 0.42) * Math.PI) * 0.09
      setPin(px, pz, hop - away, falls[n], tilt, Math.min(t, 1) * 5)
    }
    sendPins()
    if (f.phase === 0 && (hitAt !== null ? f.time >= hitAt : f.sim.gutter && sunk)) { f.phase = 1; f.hit() }
    if (f.phase < 2 && f.time >= frames.length * step) { f.phase = 2; f.endAt = f.time; f.settled() }
    if (f.phase === 2 && f.time > f.endAt + (f.rate > 1 ? 1.4 : 1.15)) { flight = null; back = calm ? null : { at: performance.now() }; f.done() }
    // Máy quay chạy theo bóng rồi dừng trước giàn ky.
    const stop = HEAD - 3.7, go = calm ? stop : Math.min(stop, Math.max(-5, z - 5)), near = calm ? 1 : ease(clamp01((go + 5) / (stop + 5)))
    eye.set(x * 0.25 * (1 - near), 1.95 - 0.35 * near, -go)
    look.set(0, 0.12 * near, -(go + 8.5 + (HEAD + 0.35 - go - 8.5) * near))
    aimCamera(26 + 5 * near)
  }
  function aimCamera(angle) {
    // Màn hình rất dọc thì mở rộng góc để vẫn thấy hết bề ngang đường băng.
    camera.fov = camera.aspect < 0.66 ? Math.atan(Math.tan(angle * Math.PI / 360) * 0.66 / camera.aspect) * 360 / Math.PI : angle
    camera.position.copy(eye)
    camera.lookAt(look)
    camera.updateProjectionMatrix()
  }
  function drawReady(now) {
    // Đang cầm: bóng nhấc khỏi sàn và lùi ra sau theo tay.
    const pull = state.pull
    setBall(state.x, -pull * 1.3, -pull * 4, state.x * 6, BALL + state.held * LIFT)
    ball.material = skins[state.by]
    if (ballGhost) ballGhost.material = ball.material
    const drop = clamp01((now - rackAt) / 520), y = (1 - drop * drop) * 0.75
    clearPins()
    for (let i = 0; i < 10; i++) if (standing & 1 << i) setPin(SPOTS[i][0], SPOTS[i][1], y, null, 0)
    sendPins()
    guide.visible = tip.visible = state.armed
    if (state.armed) {
      const path = pathOf(state, 10.2, DOTS + 1)
      for (let i = 0; i < DOTS; i++) guide.setMatrixAt(i, place.makeTranslation(path[i + 1][0], 0.006, -path[i + 1][1]))
      guide.instanceMatrix.needsUpdate = true
      const [[x0, z0], [x1, z1]] = path.slice(-2)
      tip.position.set(x1, 0.006, -z1)
      tip.rotation.y = -Math.atan((x1 - x0) / (z1 - z0))
    }
    const k = back ? ease(clamp01((now - back.at) / 500)) : 1
    if (k === 1) back = null
    const from = HEAD - 3.7
    eye.set(state.x * 0.25 * k, 1.6 + 0.35 * k, -(from + (-5 - from) * k))
    look.set(state.x * 0.2 * k, 0.12 * (1 - k), -(HEAD + 0.35 + (3.5 - HEAD - 0.35) * k))
    aimCamera(31 - 5 * k)
  }

  function tick(now) {
    if (stopped) return
    frame = requestAnimationFrame(tick)
    // Cảnh tĩnh chỉ cần 20 hình mỗi giây.
    const quiet = !flight && !back && now - rackAt > 700
    if (last && now - last < 49 && quiet && !state.armed) return
    const gap = Math.min(0.1, (now - last) / 1000)
    last = now
    api.onFrame(now, gap)
    // Không ai chạm vào thì khung hình cũ vẫn đúng, khỏi vẽ lại.
    const { x, a, s, p, by, armed, pull, held } = state, pose = quiet ? [x, a, s, p, by, armed, pull, held].join() : ''
    if (pose && pose === shown) return
    shown = pose
    if (flight) { ball.material = skins[flight.by]; if (ballGhost) ballGhost.material = ball.material; guide.visible = tip.visible = false; drawFlight(gap) }
    else drawReady(now)
    renderer.render(scene, camera)
    // Máy yếu: 40 khung hình liền chậm hơn 30 hình/giây thì giảm độ nét một lần.
    if (state.armed || flight) { slow += gap; if (++seen === 40) { if (slow / seen > 0.034 && ratio > 1) { ratio = 1; resize() } slow = seen = 0 } }
  }

  const api = {
    state, rack, fly, onFrame() {},
    // Độ nghiêng của vạch ngắm trên màn hình: lệch ngang chia cho quãng đi lên.
    heading() {
      const [a, b] = [0, 10].map(z => new THREE.Vector3(state.x + state.a * z, 0, -z).project(camera))
      return (b.x - a.x) * camera.aspect / (b.y - a.y)
    },
    hurry() { if (flight) flight.rate = 3 },
    stop() { flight = null; shown = '' },
    info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, ratio }),
    dispose() {
      stopped = true
      cancelAnimationFrame(frame)
      watch.disconnect()
      const gone = new Set([wood, sign, shade, ...skins, ...skins.map(s => s.map)])
      scene.traverse(o => {
        if (o.geometry) gone.add(o.geometry)
        if (o.material) gone.add(o.material)
        if (o.isInstancedMesh) gone.add(o)
      })
      for (const item of gone) item.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    }
  }
  frame = requestAnimationFrame(tick)
  return api
}
