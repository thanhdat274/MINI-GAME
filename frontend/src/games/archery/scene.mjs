import {pixelRatio} from '../../pixels.mjs'
import {lightMode as lowPower} from '../../quality'
// Cảnh 3D của sân bắn. Bán kính mặt bia luôn là 1 đơn vị, sân được thu ngắn lại cho dễ nhìn.
// Giữ nhẹ cho điện thoại: không đổ bóng thật, cây cối gộp bằng InstancedMesh, máy chậm thì tự giảm độ nét.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PLAIN } from './skins.mjs'

const VIEW = { r18: { far: 13, zoom: 2 }, move: { far: 16, zoom: 2.7 }, r50: { far: 19, zoom: 2.2 }, r70: { far: 25, zoom: 2.5 } }
const WIDE = 5, EYE = 2, BUTT = 1.25
export const COLORS = ['#ff4d6d', '#2f86ff']
const FACE = ['#ffffff', '#ffffff', '#23212e', '#23212e', '#39a8ea', '#39a8ea', '#ee3b42', '#ee3b42', '#ffd93b', '#ffd93b']

function canvas(width, height, draw, repeat) {
  const el = document.createElement('canvas')
  el.width = width; el.height = height
  draw(el.getContext('2d'))
  const map = new THREE.CanvasTexture(el)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  if (repeat) { map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(...repeat) }
  return map
}
const faceMap = () => canvas(1024, 1024, c => {
  FACE.forEach((color, i) => {
    c.beginPath(); c.arc(512, 512, 510 * (10 - i) / 10, 0, 7)
    c.fillStyle = color; c.fill()
    c.lineWidth = 2.5; c.strokeStyle = i === 3 ? '#fff' : '#23212e'; c.stroke()
  })
  c.beginPath(); c.arc(512, 512, 510 * 0.05, 0, 7); c.stroke()
  c.beginPath(); c.moveTo(504, 512); c.lineTo(520, 512); c.moveTo(512, 504); c.lineTo(512, 520); c.stroke()
})
const skyMap = (top, low) => canvas(4, 256, c => {
  const fill = c.createLinearGradient(0, 0, 0, 256)
  fill.addColorStop(0, top); fill.addColorStop(0.62, low); fill.addColorStop(1, low)
  c.fillStyle = fill; c.fillRect(0, 0, 4, 256)
})

export function createScene(box, range, { calm = false } = {}) {
  const indoor = range === 'r18', { far, zoom: near } = VIEW[range]
  const renderer = new THREE.WebGLRenderer({ antialias: !lowPower(), powerPreference: lowPower()?'low-power':'high-performance' })
  let ratio = Math.min(devicePixelRatio, 1.75)

  box.appendChild(renderer.domElement)
  const scene = new THREE.Scene()
  scene.background = indoor ? skyMap('#5d5488', '#a99cd6') : skyMap('#3f9fe6', '#d8f1ff')
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 160)
  scene.add(camera, new THREE.HemisphereLight('#ffffff', indoor ? '#b08a62' : '#7fae6a', 2.1))
  const sun = new THREE.DirectionalLight('#fff1d6', 2)
  sun.position.set(-6, 10, 12)
  scene.add(sun)

  const paint = (color, more) => new THREE.MeshLambertMaterial({ color, ...more })
  const mesh = (geometry, material, x = 0, y = 0, z = 0, parent = scene) => {
    const m = new THREE.Mesh(geometry, material)
    m.position.set(x, y, z)
    parent.add(m)
    return m
  }
  const boxOf = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z)
  // Nhiều vật giống nhau vẽ trong một lần. spots: [x, y, z, cỡ]
  function many(geometry, material, spots, tint) {
    const all = new THREE.InstancedMesh(geometry, material, spots.length), at = new THREE.Matrix4()
    spots.forEach(([x, y, z, size = 1], i) => {
      all.setMatrixAt(i, at.makeScale(size, size, size).setPosition(x, y, z))
      if (tint) all.setColorAt(i, new THREE.Color(tint(i)))
    })
    scene.add(all)
  }

  // Mặt sân
  const floor = canvas(128, 128, c => {
    c.fillStyle = indoor ? '#d9a566' : '#6cbf5e'; c.fillRect(0, 0, 128, 128)
    c.fillStyle = indoor ? '#cf9857' : '#63b556'
    if (indoor) for (let i = 0; i < 4; i++) c.fillRect(i * 32, 0, 2, 128)
    else c.fillRect(0, 64, 128, 64)
  }, indoor ? [16, 6] : [1, 22])
  mesh(new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2), paint('#fff', { map: floor }), 0, 0, -10)
  const white = new THREE.MeshBasicMaterial({ color: '#f7fbff' })
  mesh(mergeGeometries([-7.2, -2.4, 2.4, 7.2].map(x => new THREE.PlaneGeometry(0.07, far + 6).rotateX(-Math.PI / 2).translate(x, 0.01, far / 2 - 3))
    .concat([0.3, 0.55, 0.8].map(p => new THREE.PlaneGeometry(14.4, 0.07).rotateX(-Math.PI / 2).translate(0, 0.012, far * p)))), white)

  if (indoor) {
    const wall = paint('#7a6bb5')
    mesh(boxOf(40, 9, 0.4), wall, 0, 4.5, -5)
    mesh(boxOf(40, 1.1, 0.1), paint('#ffda50'), 0, 5.6, -4.75)
    for (const side of [-1, 1]) mesh(boxOf(0.4, 9, 40), wall, side * 12, 4.5, 10)
    mesh(boxOf(40, 0.3, 50), paint('#4c427a'), 0, 9, 8)
    mesh(mergeGeometries([-6, 0, 6].flatMap(x => [0, 6, 12].map(z => boxOf(2.6, 0.08, 0.7, x, 8.7, z)))), new THREE.MeshBasicMaterial({ color: '#fffbe8' }))
  } else {
    const hills = [[-26, -40, 16], [4, -46, 20], [32, -42, 15], [-52, -44, 19], [58, -46, 20]]
    many(new THREE.SphereGeometry(1, 20, 10).scale(1.5, 0.55, 0.6), paint('#fff'), hills.map(([x, z, s]) => [x, -1, z, s]), i => ['#86c98a', '#79bf86', '#8fd19a'][i % 3])
    const trees = Array.from({ length: 34 }, (_, i) => [(i - 16.5) * 2.7 + Math.sin(i * 7) * 0.8, 0, -15 - (i * 5 % 7), 1 + (i * 3 % 5) * 0.13])
    many(new THREE.CylinderGeometry(0.16, 0.22, 1.4, 6).translate(0, 0.7, 0), paint('#8a5a3a'), trees)
    many(mergeGeometries([new THREE.IcosahedronGeometry(1.25, 1).translate(0, 2.3, 0), new THREE.IcosahedronGeometry(0.85, 1).translate(0.5, 3.2, 0.1)]), paint('#fff'), trees, i => ['#3f9d57', '#4cb062', '#358a50'][i % 3])
    many(new THREE.IcosahedronGeometry(1, 1).scale(1.8, 0.6, 0.8), new THREE.MeshBasicMaterial({ color: '#ffffff' }), [[-15, 17, -45, 2.4], [-11, 17.6, -45, 1.7], [12, 21, -45, 2.2], [16, 20.3, -45, 1.6], [34, 15, -45, 2.4], [-37, 20, -45, 2.4]])
    // Khán đài hai bên
    const fans = []
    for (const side of [-1, 1]) for (let row = 0; row < 3; row++) {
      mesh(boxOf(1, 0.5 + row * 0.5, far * 0.55), paint(['#7444eb', '#8a61f0', '#a283f5'][row]), side * (10 + row), (0.5 + row * 0.5) / 2, far * 0.35)
      for (let i = 0; i < 11; i++) if ((i * 7 + row * 3 + side) % 4) fans.push([side * (10 + row), 0.5 + row * 0.5, far * (0.1 + i * 0.05)])
    }
    many(new THREE.CapsuleGeometry(0.2, 0.35, 2, 8).translate(0, 0.32, 0), paint('#fff'), fans, i => ['#ff5c7a', '#ffda50', '#79ddc5', '#fffdf6', '#3f8cff'][i * 3 % 5])
    many(new THREE.SphereGeometry(0.17, 8, 6).translate(0, 0.86, 0), paint('#ffd9b8'), fans)
  }

  // Bia: đế rơm, mặt giấy và giá gỗ.
  const straw = paint('#e3bd77'), wood = paint('#9a6238'), paper = new THREE.MeshBasicMaterial({ map: faceMap() })
  const buttShape = boxOf(BUTT * 2, BUTT * 2, 0.4, 0, 0, -0.22)
  const legs = mergeGeometries([[-0.95, 0.12], [0.95, -0.12]].map(([x, lean]) => new THREE.CylinderGeometry(0.07, 0.07, EYE + 1, 6).rotateZ(lean).translate(x, -EYE / 2 + 0.4, -0.5))
    .concat(new THREE.CylinderGeometry(0.07, 0.07, EYE + 0.9, 6).rotateX(0.45).translate(0, -EYE / 2 + 0.3, -1.05)))
  const disc = new THREE.CircleGeometry(1, 64)
  function stand(x) {
    const group = new THREE.Group()
    group.position.set(x, EYE, 0)
    mesh(buttShape, straw, 0, 0, 0, group)
    mesh(legs, wood, 0, 0, 0, group)
    mesh(disc, paper, 0, 0, 0, group)
    scene.add(group)
    return group
  }
  const target = stand(0)
  if (range !== 'move') { stand(-4.8); stand(4.8) }
  else mesh(boxOf(6.4, 0.12, 0.5), paint('#474266'), 0, 0.06, -0.5)
  const shade = canvas(64, 64, c => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, '#201d3570'); g.addColorStop(1, '#201d3500'); c.fillStyle = g; c.fillRect(0, 0, 64, 64) })
  mesh(new THREE.PlaneGeometry(3.4, 1.8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false }), 0, -EYE + 0.02, -0.3, target)

  // Cờ gió: bay theo hướng và độ mạnh của gió.
  const flags = []
  if (!indoor) for (const x of [-2, 2]) {
    mesh(new THREE.CylinderGeometry(0.03, 0.03, 4.6, 6), white, x, 2.3, -0.9)
    const cloth = new THREE.PlaneGeometry(0.9, 0.5, 8, 1).translate(0.45, 0, 0)
    mesh(cloth, paint('#ff5c7a', { side: THREE.DoubleSide }), x, 4.3, -0.9)
    flags.push(cloth)
  }

  // Mũi tên: đầu tên ở gốc tọa độ, thân kéo dài về phía người bắn.
  const metal = paint('#3a3650')
  const shaft = mergeGeometries([new THREE.CylinderGeometry(0.012, 0.012, 1.3, 8).rotateX(Math.PI / 2).translate(0, 0, 0.65), new THREE.ConeGeometry(0.02, 0.09, 8).rotateX(-Math.PI / 2).translate(0, 0, -0.04)])
  const vanes = mergeGeometries([0, 1, 2].map(i => new THREE.PlaneGeometry(0.075, 0.26).rotateX(-Math.PI / 2).translate(0.045, 0, 1.12).rotateZ(i * Math.PI * 2 / 3 + 0.5)))
  const dyes = COLORS.map(color => paint(color, { side: THREE.DoubleSide, emissive: color, emissiveIntensity: 0.35 }))
  const shafts = new Map([[PLAIN.arrow.shaft, metal]])
  const shaftOf = ({ shaft: color }) => { if (!shafts.has(color)) shafts.set(color, paint(color, { emissive: color, emissiveIntensity: 0.25 })); return shafts.get(color) }
  const tail = new THREE.ConeGeometry(0.05, 3.2, 10, 1, true).rotateX(Math.PI / 2).translate(0, 0, 2.7)
  function makeArrow(by, look = PLAIN.arrow) {
    const group = new THREE.Group()
    mesh(shaft, shaftOf(look), 0, 0, 0, group)
    mesh(vanes, dyes[by], 0, 0, 0, group)
    return group
  }
  const stuck = new THREE.Group()
  target.add(stuck)

  // Cung gắn vào mắt nhìn, luôn cùng cỡ trên màn hình dù phóng to hay thu nhỏ.
  const bow = new THREE.Group()
  camera.add(bow)
  const RISER = 0.2, REST = -0.12, Z = -2
  const tube = (points, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), 20, r, 7)
  const limb = side => tube([[RISER, side * 0.2, Z], [RISER + 0.01, side * 0.36, Z - 0.03], [RISER + 0.02, side * 0.5, Z + 0.06], [RISER + 0.02, side * 0.57, Z + 0.02]], 0.011)
  const riser = paint(PLAIN.bow.riser), limbs = paint(PLAIN.bow.limb)
  mesh(tube([[RISER, -0.21, Z], [RISER + 0.03, -0.08, Z], [RISER + 0.012, 0, Z], [RISER + 0.03, 0.09, Z], [RISER, 0.21, Z]], 0.019), riser, 0, 0, 0, bow)
  mesh(mergeGeometries([limb(1), limb(-1)]), limbs, 0, 0, 0, bow)
  mesh(boxOf(RISER - 0.045, 0.008, 0.008, (RISER + 0.045) / 2, 0, Z), metal, 0, 0, 0, bow)
  const top = { transparent: true, depthTest: false, depthWrite: false }
  const ring = mesh(new THREE.RingGeometry(0.036, 0.045, 40), new THREE.MeshBasicMaterial({ color: '#201d35', ...top }), 0, 0, Z, bow)
  const pin = mesh(new THREE.CircleGeometry(0.0055, 16), new THREE.MeshBasicMaterial({ color: '#00e08a', ...top }), 0, 0, Z, bow)
  const edge = mesh(new THREE.RingGeometry(0.0055, 0.0085, 20), new THREE.MeshBasicMaterial({ color: '#201d35', ...top }), 0, 0, Z, bow)
  ring.renderOrder = edge.renderOrder = pin.renderOrder = 9
  const cord = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3))
  const line = new THREE.Line(cord, new THREE.LineBasicMaterial({ color: PLAIN.bow.cord }))
  line.frustumCulled = false
  bow.add(line)
  const nocked = [0, 1].map(by => { const a = makeArrow(by); bow.add(a); return a })
  let worn = PLAIN.bow
  function dress(looks) {
    if (looks.bow !== worn) {
      worn = looks.bow
      riser.color.set(worn.riser); limbs.color.set(worn.limb); line.material.color.set(worn.cord)
    }
    for (const a of nocked) a.children[0].material = shaftOf(looks.arrow)
  }
  function pull(draw, by, loaded) {
    const x = RISER - 0.03, y = REST - draw * 0.03, z = Z + 0.12 + draw * 0.55
    cord.attributes.position.array.set([RISER + 0.02, 0.57, Z + 0.02, x, y, z, RISER + 0.02, -0.57, Z + 0.02])
    cord.attributes.position.needsUpdate = true
    nocked.forEach((a, i) => { a.visible = loaded && i === by; a.scale.set(0.7, 0.7, 1); a.position.set(x - 0.07, y + 0.05, z - 1.24); a.rotation.set(0.04, 0.056, 0) })
  }

  const state = { x: 0, y: 0, draw: 0, by: 0, armed: false, wind: 0, targetX: 0, looks: PLAIN }
  let flight = null, zoom = 0, hold = null, stopped = false, frame = 0, last = 0, slow = 0, seen = 0, odd = false
  const look = new THREE.Vector3(), ease = t => t * t * (3 - 2 * t)

  function resize() {
    const { clientWidth: w, clientHeight: h } = box
    if (!w || !h) return
    renderer.setPixelRatio(pixelRatio(w,h,ratio,lowPower()))
    renderer.setSize(w, h)
    camera.aspect = w / h
  }
  const watch = new ResizeObserver(resize)
  watch.observe(box)
  resize()
  // `half`: nửa bề rộng thấy được ở cách `distance`, tính theo cạnh ngắn của màn hình.
  function lens(half, distance) {
    const tan = half / distance / Math.min(1, camera.aspect)
    camera.fov = Math.atan(tan) * 360 / Math.PI
    camera.updateProjectionMatrix()
    const k = tan * 2 / 0.62 * Math.min(1, camera.aspect * 1.05)
    bow.scale.set(k, k, 1)
  }

  // Đặt các mũi tên đang cắm. list: [{ x, y, by, look }], trượt ra ngoài thì bỏ qua.
  function arrows(list) {
    stuck.clear()
    for (const { x, y, by, look } of list) if (x !== null && Math.abs(x) < BUTT && Math.abs(y) < BUTT) {
      const a = makeArrow(by, look)
      a.position.set(x, y, -0.12)
      a.rotation.set(0.05 + y * 0.05, x * 0.06, 0)
      stuck.add(a)
    }
  }
  // Tên bay từ cung tới điểm chạm. seconds: giờ bay thật, landed(): lúc chạm, done(): xem xong.
  function fly({ from, hit, by, look, seconds, landed, done }) {
    const inside = Math.abs(hit.x) < BUTT && Math.abs(hit.y) < BUTT
    const arrow = makeArrow(by, look)
    if (look?.trail && !calm) mesh(tail, new THREE.MeshBasicMaterial({ color: look.trail, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide }), 0, 0, 0, arrow)
    scene.add(arrow)
    flight = { from, hit, by, skin: look, inside, arrow, seconds, landed, done, at: performance.now(), hitAt: 0 }
  }
  function moveFlight(now) {
    const f = flight, s = Math.min(1, (now - f.at) / 1000 / f.seconds)
    const endX = state.targetX + f.hit.x, endY = EYE + f.hit.y
    if (s < 1) {
      const lift = far * 0.03
      const place = (p, v) => v.set(f.from.x * p + (endX - f.from.x) * p * p, (EYE - 0.12) * (1 - p) + endY * p + lift * 4 * p * (1 - p), (far - 1.5) * (1 - p) - 0.12 * p)
      place(s, f.arrow.position)
      place(Math.max(0, s - 0.02), look)
      f.arrow.lookAt(look)
      f.arrow.rotateZ(s * 14)
      if (!s) f.arrow.rotation.set(0, 0, 0)
    } else if (!f.hitAt) {
      f.hitAt = now
      if (f.inside) {
        scene.remove(f.arrow)
        f.arrow = makeArrow(f.by, f.skin)
        stuck.add(f.arrow)
        f.arrow.position.set(f.hit.x, f.hit.y, -0.12)
      } else f.arrow.visible = false
      f.landed(f.inside)
    }
    if (f.hitAt) {
      const t = (now - f.hitAt) / 1000, shake = calm ? 0 : Math.sin(t * 60) * Math.exp(-t * 9) * 0.05
      f.arrow.rotation.set(0.05 + f.hit.y * 0.05 + shake, f.hit.x * 0.06, 0)
      if (t > 1.5) { flight = null; hold = calm ? null : now; if (!f.inside) scene.remove(f.arrow); f.done() }
    }
    // Máy quay bay theo tên rồi dừng lại nhìn gần mặt bia.
    const go = calm ? Number(s === 1) : f.hitAt ? 0.8 + 0.2 * ease(Math.min(1, (now - f.hitAt) / 350)) : s * s * 0.8
    const stay = 5.2
    camera.position.set((state.targetX + 0.9) * go, EYE + 0.5 * go, far + (stay - far) * go)
    camera.lookAt(state.targetX * go + f.from.x * (1 - go), EYE + f.from.y * (1 - go), 0)
    lens(near + (1.75 - near) * go, camera.position.z)
    bow.visible = go < 0.03
    pull(0, f.by, false)
  }

  function tick(now) {
    if (stopped) return
    frame = requestAnimationFrame(tick)
    const gap = Math.min(0.1, (now - last) / 1000)
    odd = !odd
    // Đứng yên thì vẽ một nửa số khung hình để đỡ tốn pin.
    if (odd && !flight && !state.draw && !hold && zoom < 0.01 && range !== 'move' && !state.armed) return
    last = now
    api.onFrame(now, gap)
    target.position.x = state.targetX
    dress(state.looks)
    zoom += (Number(state.draw > 0) - zoom) * Math.min(1, gap * 7)
    if (flight) { moveFlight(now); zoom = 0 }
    else {
      const back = hold ? ease(Math.min(1, (now - hold) / 450)) : 1
      if (back === 1) hold = null
      camera.position.set(0.9 * (1 - back), EYE + 0.5 * (1 - back), 5.2 + (far - 5.2) * back)
      camera.lookAt(state.x * back, EYE + state.y * back, 0)
      const half = WIDE + (near - WIDE) * zoom
      lens(1.75 + (half - 1.75) * back, camera.position.z)
      bow.visible = back > 0.97
      pull(state.draw, state.by, state.armed)
      ring.visible = pin.visible = edge.visible = state.armed
    }
    for (const cloth of flags) {
      const p = cloth.attributes.position, force = Math.min(1, Math.abs(state.wind) / 3), way = state.wind < 0 ? -1 : 1
      for (let i = 0; i < p.count; i++) {
        const u = (i % 9) / 8, side = i < 9 ? 0.25 : -0.25
        p.setXYZ(i, u * 0.9 * way * (0.25 + 0.75 * force), side - u * 0.75 * (1 - force), calm ? 0 : Math.sin(u * 6 - now / 160) * 0.09 * u * (0.3 + force))
      }
      p.needsUpdate = true
    }
    renderer.render(scene, camera)
    // Máy yếu: 40 khung hình liền chậm hơn 30 hình/giây thì giảm độ nét một lần.
    if (state.armed || flight) { slow += gap; if (++seen === 40) { if (slow / seen > 0.034 && ratio > 1) { ratio = 1; resize() } slow = seen = 0 } }
  }

  const api = {
    state, arrows, fly, onFrame() {},
    flying: () => Boolean(flight),
    // Một điểm ảnh kéo tay ứng với bao nhiêu trên bia.
    scale: () => (WIDE + (near - WIDE) * zoom) * 2 / Math.min(box.clientWidth, box.clientHeight),
    info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, ratio }),
    dispose() {
      stopped = true
      cancelAnimationFrame(frame)
      watch.disconnect()
      scene.traverse(o => {
        o.geometry?.dispose()
        for (const m of [o.material].flat()) if (m) { m.map?.dispose(); m.dispose() }
        if (o.isInstancedMesh) o.dispose()
      })
      scene.background.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    }
  }
  frame = requestAnimationFrame(tick)
  return api
}
