// Cảnh 3D của bàn bi-a: bàn, bi lăn có số, cây cơ, khán đài và máy quay.
// Chỉ đọc trạng thái ván để vẽ, không tính luật. 100 đơn vị trên bàn trong rules.mjs bằng 1 đơn vị ở đây.
import * as T from 'three'
import { calmMode } from '../../feedback.mjs'
import { lightMode } from '../../quality'
import { sizer } from '../../three-kit.mjs'
import { BALL_COLORS, BALL_R, HEAD_X, MAX_POWER, POCKETS, TABLE_H, TABLE_W, computeAimPreview, getBall, isStripe } from './rules.mjs'
import { caromColor, isCarom } from './carom.mjs'

const K = 100, W = TABLE_W / K / 2, H = TABLE_H / K / 2, R = BALL_R / K
const CUSHION = .34, RAIL = .5, TOP = .22, FLOOR = -3.9
const ax = x => (x - TABLE_W / 2) / K, az = y => (y - TABLE_H / 2) / K
export const TILT = { min: .13, max: 1.25, start: .3 }

function picture(w, h, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  draw(canvas.getContext('2d'), w, h)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

// Ảnh bọc quanh bi: dải màu của bi sọc và số ở hai phía đối diện.
function ballPicture(id, color, plain) {
  return picture(512, 256, (c, w, h) => {
    c.fillStyle = !plain && isStripe(id) ? '#f7f5ee' : color
    c.fillRect(0, 0, w, h)
    if (!plain && isStripe(id)) { c.fillStyle = color; c.fillRect(0, h * .29, w, h * .42) }
    const dot = (x, y, r, fill) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill() }
    if (plain || id === 0) {
      // Chấm trên bi cái để thấy bi xoáy.
      const ink = color === '#dc2626' ? '#ffd9d4' : '#d61f26'
      for (const x of [0, .25, .5, .75, 1]) dot(w * x, h / 2, 15, ink)
      c.fillStyle = ink; c.fillRect(0, 0, w, 7); c.fillRect(0, h - 7, w, 7)
      return
    }
    for (const x of [.25, .75]) {
      dot(w * x, h / 2, 37, '#15151a'); dot(w * x, h / 2, 33, '#fbfaf5')
      c.fillStyle = '#131318'; c.font = `900 ${id > 9 ? 38 : 46}px Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'
      c.fillText(String(id), w * x, h / 2 + 3)
      if (id === 6 || id === 9) c.fillRect(w * x - 11, h / 2 + 20, 22, 4)
    }
  })
}

// Băng quảng cáo chạy quanh khán đài.
const banner = () => picture(2048, 340, (c, w, h) => {
  c.fillStyle = '#050b1e'; c.fillRect(0, 0, w, h)
  for (let i = -3; i < 26; i++) {
    const x = i * 88, g = c.createLinearGradient(x, 0, x + 120, 0)
    g.addColorStop(0, '#0a2a7a00'); g.addColorStop(.5, i % 3 ? '#1246b4aa' : '#21506088'); g.addColorStop(1, '#0a2a7a00')
    c.fillStyle = g; c.beginPath(); c.moveTo(x + 130, 0); c.lineTo(x + 190, 0); c.lineTo(x + 60, h); c.lineTo(x, h); c.fill()
  }
  c.fillStyle = '#f4f8ff'; c.fillRect(0, 14, w, 8); c.fillStyle = '#25b4ea'; c.fillRect(0, 0, w, 14)
  c.textBaseline = 'middle'; c.textAlign = 'center'
  for (const [x, tag, big] of [[512, 'TRỰC TIẾP  •  GIẢI CHƠI VUI', 'CHƠI VUI'], [1536, 'BÀN SỐ 1  •  CHUNG KẾT', 'VUA BI-A']]) {
    c.fillStyle = '#f9bd2e'; c.fillRect(x - 250, 52, 500, 52)
    c.fillStyle = '#10142a'; c.font = '800 31px Arial, sans-serif'; c.fillText(tag, x, 80)
    c.fillStyle = '#fff'; c.font = '900 150px Arial, sans-serif'; c.fillText(big, x, 205)
  }
})

// Ánh sáng phản chiếu trên mặt bi: phòng tối có vài tấm đèn.
function reflections(renderer) {
  const room = new T.Scene(), box = new T.BoxGeometry(), made = []
  const put = (color, power, x, y, z, w, h, d) => {
    const m = new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power), side: T.DoubleSide })
    made.push(m)
    const mesh = new T.Mesh(box, m); mesh.position.set(x, y, z); mesh.scale.set(w, h, d); room.add(mesh)
  }
  put('#0a1024', .6, 0, 0, 0, 40, 24, 40); put('#0c6fd0', .55, 0, -5, 0, 24, .2, 24)
  for (const x of [-4, 0, 4]) put('#fff', 16, x, 9, 0, 2, .2, 5)
  put('#57b8ff', 4, -14, 5, -6, .3, 5, 5); put('#ffc14d', 4, 14, 5, 6, .3, 5, 5); put('#fff', 3, 0, 4, 15, 9, 1, .3)
  const gen = new T.PMREMGenerator(renderer), map = gen.fromScene(room, .02)
  gen.dispose(); box.dispose(); for (const m of made) m.dispose()
  return map
}

export function makeScene(canvas, { fail } = {}) {
  const light = lightMode(), calm = calmMode()
  const renderer = new T.WebGLRenderer({ canvas, antialias: !light, powerPreference: 'high-performance' })
  renderer.toneMapping = T.NeutralToneMapping
  renderer.shadowMap.enabled = !light
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene(); scene.background = new T.Color('#03050d')
  const camera = new T.PerspectiveCamera(40, 1, .05, 80), want = new T.PerspectiveCamera()
  const ready = sizer(renderer, canvas, 2), env = reflections(renderer)
  scene.environment = env.texture; scene.environmentIntensity = .55

  // ---- Đèn ----
  scene.add(new T.HemisphereLight('#cfe4ff', '#0b1a33', .8))
  const lamp = new T.SpotLight('#fff6e6', 300, 26, .82, .7, 1.9)
  lamp.position.set(-1.2, 9.5, 1.4); lamp.castShadow = !light
  lamp.shadow.mapSize.setScalar(2048); lamp.shadow.bias = -.0004; lamp.shadow.radius = 4
  lamp.shadow.camera.near = 4; lamp.shadow.camera.far = 16
  scene.add(lamp, lamp.target)

  const std = (color, more) => new T.MeshStandardMaterial({ color, roughness: .5, ...more })
  const glow = (color, more) => new T.MeshBasicMaterial({ color, toneMapped: false, ...more })
  const add = (geo, mat, { x = 0, y = 0, z = 0, cast = false, catchLight = true, to = scene } = {}) => {
    const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = catchLight; to.add(m); return m
  }

  // ---- Khán đài ----
  add(new T.CircleGeometry(15, 48).rotateX(-Math.PI / 2), std('#0a1226', { roughness: .35 }), { y: FLOOR })
  const ads = banner(); ads.wrapS = T.RepeatWrapping; ads.repeat.x = -2
  add(new T.CylinderGeometry(13, 13, 6.2, 72, 1, true), glow('#d9d9d9', { map: ads, side: T.BackSide }), { y: FLOOR + 3.1, catchLight: false })
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + .42
    add(new T.BoxGeometry(.3, 9, .3), glow(i % 2 ? '#1e90ff' : '#ffb629'), { x: Math.cos(a) * 13.3, y: 5, z: Math.sin(a) * 13.3, catchLight: false })
  }
  if (!light) {
    const seats = 420, crowd = new T.InstancedMesh(new T.CapsuleGeometry(.3, .5, 2, 6), glow('#fff'), seats), at = new T.Matrix4(), tone = new T.Color()
    for (let i = 0; i < seats; i++) {
      const row = i % 4, a = i / seats * Math.PI * 2 * 1.003 + row * .2, far = 14.3 + row * 1.1
      crowd.setMatrixAt(i, at.makeTranslation(Math.cos(a) * far, 2 + row * .75 + (i * 7 % 5) * .05, Math.sin(a) * far))
      crowd.setColorAt(i, tone.setHSL((i * 37 % 100) / 100, .4, .022 + (i * 13 % 7) * .004))
    }
    scene.add(crowd)
  }

  // ---- Bàn: dựng lại khi đổi giữa bàn có lỗ và bàn carom ----
  let table, rings = [], tableKind = null
  const clear = root => root.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { m.map?.dispose(); m.dispose() } })
  function buildTable(carom) {
    if (table) { scene.remove(table); clear(table) }
    table = new T.Group(); rings = []; scene.add(table)
    const cloth = carom ? '#07704c' : '#0560b4'
    const grain = picture(128, 128, (c, w) => {
      c.fillStyle = '#fff'; c.fillRect(0, 0, w, w)
      for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(0,20,60,${.03 + Math.random() * .05})`; c.fillRect(Math.random() * w, Math.random() * w, 1, 2) }
    })
    grain.wrapS = grain.wrapT = T.RepeatWrapping; grain.repeat.setScalar(.9)
    const felt = std(cloth, { roughness: 1, envMapIntensity: .25, map: grain }), side = std(cloth, { roughness: .95, envMapIntensity: .3 })
    const wood = std('#15161c', { roughness: .32, metalness: .2 }), leather = std('#08080a', { roughness: .6 }), brass = std('#d9a441', { roughness: .3, metalness: .8 })
    const put = (geo, mat, more) => add(geo, mat, { to: table, ...more })
    const flat = geo => geo.rotateX(Math.PI / 2) // Hình vẽ trên mặt phẳng (x, z), đùn xuống dưới.
    const block = (points, height, top, mat, more) => put(flat(new T.ExtrudeGeometry(new T.Shape(points.map(p => new T.Vector2(...p))), { depth: height, bevelEnabled: false })), mat, { y: top, ...more })

    const lw = W + CUSHION, lh = H + CUSHION
    const bed = new T.Shape([[-lw, -lh], [lw, -lh], [lw, lh], [-lw, lh]].map(p => new T.Vector2(...p)))
    const holes = carom ? [] : POCKETS.map(p => ({ id: p.id, x: ax(p.x), z: az(p.y), r: p.r / K + .03, mid: p.x === TABLE_W / 2 }))
    for (const o of holes) bed.holes.push(new T.Path().absarc(o.x, o.z, o.r, 0, Math.PI * 2, true))
    put(flat(new T.ShapeGeometry(bed, 24)).scale(1, 1, 1), felt).material.side = T.DoubleSide

    // Băng: mép trong đúng chỗ bi bật lại.
    const near = .4, mid = .31, back = .13
    const long = carom ? [[-W, W, CUSHION, CUSHION]] : [[-W + near, -mid, back, back * .5], [mid, W - near, back * .5, back]]
    for (const s of [-1, 1]) {
      for (const [a, b, p, q] of long) block([[a, s * H], [b, s * H], [b + q, s * lh], [a - p, s * lh]], .15, TOP - .02, side, { cast: true })
      const e = carom ? H : H - near, k = carom ? CUSHION : back
      block([[s * W, -e], [s * W, e], [s * lw, e + k], [s * lw, -e - k]], .15, TOP - .02, side, { cast: true })
    }
    // Thành bàn bo góc, chân bàn.
    const ow = lw + RAIL, oh = lh + RAIL, r = .42
    const frame = new T.Shape()
    frame.moveTo(-ow + r, -oh); frame.lineTo(ow - r, -oh); frame.absarc(ow - r, -oh + r, r, -Math.PI / 2, 0); frame.lineTo(ow, oh - r); frame.absarc(ow - r, oh - r, r, 0, Math.PI / 2)
    frame.lineTo(-ow + r, oh); frame.absarc(-ow + r, oh - r, r, Math.PI / 2, Math.PI); frame.lineTo(-ow, -oh + r); frame.absarc(-ow + r, -oh + r, r, Math.PI, Math.PI * 1.5)
    frame.holes.push(new T.Path([[-lw, -lh], [-lw, lh], [lw, lh], [lw, -lh]].map(p => new T.Vector2(...p))))
    put(flat(new T.ExtrudeGeometry(frame, { depth: .75, bevelSize: .04, bevelThickness: .04, bevelSegments: 3, curveSegments: 10 })), wood, { y: TOP - .04, cast: true })
    put(new T.BoxGeometry(ow * 1.8, .7, oh * 1.75), wood, { y: -1.05 })
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(new T.CylinderGeometry(.42, .3, 3.1, 16), wood, { x: sx * W * .78, y: FLOOR + 1.5, z: sz * H * .7 })
    // Chấm ngắm trên thành bàn.
    const gem = new T.CylinderGeometry(.045, .045, .01, 4), spots = []
    for (let i = 1; i < 8; i++) if (carom || i !== 4) for (const s of [-1, 1]) spots.push([-W + i * W / 4, s * (lh + RAIL * .5)])
    for (let i = 1; i < 4; i++) for (const s of [-1, 1]) spots.push([s * (lw + RAIL * .5), -H + i * H / 2])
    for (const [x, z] of spots) put(gem.clone(), brass, { x, y: TOP + .006, z })
    gem.dispose()

    for (const o of holes) {
      put(new T.CylinderGeometry(o.r, o.r * .85, .8, 28, 1, true), glow('#020203', { side: T.BackSide }), { x: o.x, y: -.4, z: o.z, catchLight: false })
      put(new T.CircleGeometry(o.r, 28).rotateX(-Math.PI / 2), glow('#000'), { x: o.x, y: -.66, z: o.z, catchLight: false })
      // Vành lỗ ôm phía ngoài, hở về phía mặt bàn.
      const open = Math.atan2(-o.z, o.mid ? 0 : -o.x), gap = o.mid ? 1.45 : 1.12, shape = new T.Shape()
      shape.absarc(0, 0, o.r + .15, open + gap, open + Math.PI * 2 - gap, false); shape.absarc(0, 0, o.r - .01, open + Math.PI * 2 - gap, open + gap, true)
      put(flat(new T.ExtrudeGeometry(shape, { depth: .5, bevelSize: .02, bevelThickness: .02, bevelSegments: 2, curveSegments: 20 })), leather, { x: o.x, y: TOP + .03, z: o.z, cast: true })
      const ring = put(new T.TorusGeometry(o.r + .07, .035, 8, 36).rotateX(Math.PI / 2), glow('#ffd23d', { transparent: true }), { x: o.x, y: TOP + .1, z: o.z, catchLight: false })
      ring.visible = false; rings.push([o.id, ring])
    }
    const chalk = more => glow('#fff', { transparent: true, depthWrite: false, ...more })
    if (!carom) put(new T.PlaneGeometry(.018, H * 2).rotateX(-Math.PI / 2), chalk({ opacity: .3 }), { x: ax(HEAD_X), y: .004, catchLight: false })
    put(new T.CircleGeometry(.04, 16).rotateX(-Math.PI / 2), chalk({ opacity: .55 }), { x: W / 2, y: .004, catchLight: false })
  }

  // ---- Bi ----
  const sphere = new T.SphereGeometry(R, light ? 24 : 40, light ? 16 : 28), blobMap = picture(64, 64, c => {
    const g = c.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, '#000000d0'); g.addColorStop(.45, '#00000070'); g.addColorStop(1, '#00000000')
    c.fillStyle = g; c.fillRect(0, 0, 64, 64)
  })
  const blobGeo = new T.PlaneGeometry(R * 3.3, R * 3.3).rotateX(-Math.PI / 2), blobMat = new T.MeshBasicMaterial({ map: blobMap, transparent: true, depthWrite: false, opacity: .75 })
  const skins = new Map(), balls = new Map()
  function skin(id, color, plain) {
    const key = (plain ? 'c' : id) + color
    if (!skins.has(key)) {
      const look = { map: ballPicture(id, color, plain), roughness: .12, envMapIntensity: 1 }
      skins.set(key, light ? new T.MeshStandardMaterial(look) : new T.MeshPhysicalMaterial({ ...look, roughness: .3, clearcoat: 1, clearcoatRoughness: .04 }))
    }
    return skins.get(key)
  }
  function ballOf(id) {
    let b = balls.get(id)
    if (!b) {
      b = { mesh: add(sphere, blobMat, { cast: true }), blob: add(blobGeo, blobMat, { y: .006, catchLight: false }), x: null, z: null, out: false, drop: 0 }
      b.blob.renderOrder = 1
      // Số quay lên và về phía người phá bi, mỗi bi lệch một chút.
      b.mesh.rotation.set(0, 0, -.75 + (id * 5 % 7) * .07); b.mesh.rotateY(-Math.PI / 2 + ((id * 3 % 5) - 2) * .22)
      balls.set(id, b)
    }
    return b
  }

  // ---- Cơ ----
  const stick = new T.Group(); scene.add(stick)
  const stickLook = { shaft: std('#efd7a8', { roughness: .35 }), dark: std('#121318', { roughness: .25 }), tip: std('#2f8fd0', { roughness: .9 }), white: std('#f5f5f0'), grip: std('#2b62c9', { roughness: .4 }) }
  for (const [from, to, r1, r2, look] of [[0, .05, .05, .052, 'tip'], [.05, .2, .052, .054, 'white'], [.2, 3.5, .054, .078, 'shaft'], [3.5, 3.62, .079, .08, 'white'], [3.62, 4.7, .08, .092, 'dark'], [4.7, 5.9, .092, .1, 'grip'], [5.9, 6.5, .1, .104, 'dark']]) {
    add(new T.CylinderGeometry(r2, r1, to - from, 16).rotateZ(-Math.PI / 2).translate((from + to) / 2, 0, 0), stickLook[look], { cast: true, to: stick })
  }
  stick.rotation.order = 'YXZ'

  // ---- Đường ngắm ----
  const strip = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(.5, 0, 0)
  const mark = (color, opacity) => glow(color, { transparent: true, opacity, depthWrite: false })
  const aimLine = add(strip, mark('#fff', .8), { y: .012, catchLight: false }), hitLine = add(strip, mark('#ffd23d', .95), { y: .013, catchLight: false })
  const ghost = add(new T.RingGeometry(R * .86, R, 32).rotateX(-Math.PI / 2), mark('#fff', .95), { catchLight: false }), halo = add(new T.RingGeometry(R * 1.35, R * 1.6, 36).rotateX(-Math.PI / 2), mark('#ffd23d', .95), { y: .014, catchLight: false })
  ghost.position.y = .014
  const zone = add(new T.PlaneGeometry(HEAD_X / K, H * 2).rotateX(-Math.PI / 2), mark('#fff', .09), { x: -W + HEAD_X / K / 2, y: .003, catchLight: false })
  const lay = (m, x, z, dx, dz, long, wide) => { m.position.x = x; m.position.z = z; m.rotation.y = Math.atan2(-dz, dx); m.scale.set(Math.max(.001, long), 1, wide) }

  // ---- Máy quay ----
  let now = null, view = 'cue', tilt = TILT.start, far = 2.5, hold = false, shot = null, pads = [0, 0, 0, 0], first = true, fov = 40
  const spot = new T.Vector3(), up = new T.Vector3(0, 1, 0), focus = new T.Vector3()
  function frameCamera() {
    const aspect = ready.width / ready.height, tall = aspect < .85
    want.up.copy(up)
    const wide = tall ? .66 : .6 // Nửa góc nhìn ngang tối thiểu, tính theo tang.
    fov = Math.max(40, Math.min(74, 2 * Math.atan(wide * .62 / aspect) * 180 / Math.PI))
    const tan = Math.tan(fov * Math.PI / 360), cue = now && getBall(now.state.balls, 0)
    if (view === 'top') {
      const sw = (W + CUSHION + RAIL + .1) * 2, sh = (H + CUSHION + RAIL + .1) * 2, [pt, pb, pl, pr] = pads, px = canvas.clientHeight
      const roomY = Math.max(.4, 1 - (pt + pb) / px)
      const d = Math.max((tall ? sw : sh) / 2 / tan / roomY, (tall ? sh : sw) / 2 / tan / aspect / Math.max(.4, 1 - (pl + pr) / canvas.clientWidth))
      const slide = (pt - pb) / px * d * tan, across = (pr - pl) / px * d * tan // Dời bàn ra khỏi chỗ bảng tỉ số và nút che.
      want.up.set(tall ? 1 : 0, 0, tall ? 0 : -1)
      focus.set(tall ? slide : across, 0, tall ? across : -slide); want.position.set(focus.x, d, focus.z)
    } else if (shot || !now?.can || !cue || cue.pocketed) {
      if (shot) {
        const { x, z, dx, dz } = shot, d = tall ? 5.6 : 4.4
        want.position.set(x - dx * d, tall ? 5 : 3.1, z - dz * d); focus.set(x + dx * 2.1, 0, z + dz * 2.1)
      } else if (tall) { want.position.set(-9.6, 7.6, 0); focus.set(-.6, 0, 0) }
      else { want.position.set(.35, 6.9, 9.7); focus.set(.35, 0, .5) }
    } else {
      const dx = Math.cos(now.angle), dz = Math.sin(now.angle), x = ax(cue.x), z = az(cue.y), lean = tall ? Math.min(TILT.max, tilt + .14) : tilt
      const d = far * (tall ? 1.35 : 1) + lean * 1.9
      want.position.set(x - dx * d * Math.cos(lean), R + d * Math.sin(lean), z - dz * d * Math.cos(lean)); focus.set(x + dx * 1.5, .1, z + dz * 1.5)
    }
    want.lookAt(focus)
  }

  const turn = new T.Quaternion(), axis = new T.Vector3()
  let tableDirty = true, raf = 0, last = 0, rest = 0, stroke = 0, wasMoving = false
  const wake = () => {
    rest = 0
    if (!raf) raf = requestAnimationFrame(draw)
  }
  const observer = new ResizeObserver(wake)
  observer.observe(canvas)

  function syncBalls(dt) {
    const carom = isCarom(now.state)
    let busy = false
    for (const b of now.state.balls) {
      const o = ballOf(b.id), x = ax(b.x), z = az(b.y)
      o.mesh.material = skin(b.id, carom ? caromColor(b.id, now.state.turn) : BALL_COLORS[b.id], carom)
      if (b.pocketed) {
        if (!o.out) { o.out = true; o.drop = o.x === null ? 1 : 0 }
        if (o.drop < 1) {
          // Bi trượt vào giữa lỗ rồi rơi xuống.
          o.drop = Math.min(1, o.drop + dt / .38); busy = true
          const p = POCKETS.reduce((a, c) => Math.hypot(ax(c.x) - o.x, az(c.y) - o.z) < Math.hypot(ax(a.x) - o.x, az(a.y) - o.z) ? c : a), k = Math.min(1, o.drop * 2)
          o.mesh.position.set(o.x + (ax(p.x) - o.x) * k * .8, R - o.drop * o.drop * .9, o.z + (az(p.y) - o.z) * k * .8)
        }
        o.mesh.visible = o.drop < 1; o.blob.visible = false
        continue
      }
      if (o.x !== null && !o.out) {
        const mx = x - o.x, mz = z - o.z, go = Math.hypot(mx, mz)
        if (go > 1e-5 && go < 1.2 && now.moving) o.mesh.quaternion.premultiply(turn.setFromAxisAngle(axis.set(mz / go, 0, -mx / go), go / R))
      }
      o.out = false; o.x = x; o.z = z; o.mesh.visible = o.blob.visible = true
      o.mesh.position.set(x, R, z); o.blob.position.x = x + .02; o.blob.position.z = z + .01
    }
    for (const [id, o] of balls) if (!getBall(now.state.balls, id)) o.mesh.visible = o.blob.visible = false
    return busy
  }

  function syncAim(t) {
    const { state, angle, power, spin, can, call } = now, cue = getBall(state.balls, 0), on = can && cue && !cue.pocketed
    let busy = false
    for (const [id, ring] of rings) {
      const picked = state.calledPocket === id
      ring.visible = picked || call
      ring.material.opacity = picked ? 1 : calm ? .6 : .45 + Math.sin(t / 220) * .3
      if (call && !calm) busy = true
    }
    const plan = on && computeAimPreview(state.balls, angle), dx = Math.cos(angle), dz = Math.sin(angle)
    aimLine.visible = ghost.visible = Boolean(plan); hitLine.visible = Boolean(plan) && plan.hitBallId !== null
    halo.visible = Boolean(on && state.ballInHand); zone.visible = Boolean(can && state.ballInHand === 'kitchen')
    if (on) { halo.position.x = ax(cue.x); halo.position.z = az(cue.y) }
    if (plan) {
      const x = ax(cue.x), z = az(cue.y), gx = ax(plan.ghostX), gz = az(plan.ghostY), thick = view === 'top' ? .045 : .022
      lay(aimLine, x + dx * R, z + dz * R, dx, dz, Math.hypot(gx - x, gz - z) - R * 2, thick)
      ghost.position.x = gx; ghost.position.z = gz
      const hit = hitLine.visible && getBall(state.balls, plan.hitBallId)
      if (hit) lay(hitLine, ax(hit.x) + plan.targetDirX * R, az(hit.y) + plan.targetDirY * R, plan.targetDirX, plan.targetDirY, .75, thick)
    }
    // Cơ: lùi theo lực, lúc đánh thì đâm tới rồi nhấc đi.
    let aim = null, pull = 0
    if (on) { aim = { x: ax(cue.x), z: az(cue.y), dx, dz }; pull = .07 + power / MAX_POWER * 1.1 }
    else if (shot && stroke < 1) { aim = shot; pull = -Math.min(.14, stroke * .6); busy = true }
    stick.visible = Boolean(aim)
    if (aim) {
      // Nghiêng cơ vừa đủ để không đâm vào thành bàn phía sau.
      const edge = Math.min(aim.dx > .01 ? (aim.x + W) / aim.dx : aim.dx < -.01 ? (aim.x - W) / aim.dx : 99, aim.dz > .01 ? (aim.z + H) / aim.dz : aim.dz < -.01 ? (aim.z - H) / aim.dz : 99)
      const lift = Math.max(.075, Math.min(.55, Math.atan2(TOP + .12 - R, Math.max(.16, edge)))), sx = on ? spin.x : 0, sy = on ? spin.y : 0
      const back = R + pull, c = Math.cos(lift)
      stick.rotation.y = Math.atan2(aim.dz, -aim.dx); stick.rotation.z = lift
      stick.position.set(aim.x - aim.dx * back * c - aim.dz * sx * R * .62, R + sy * R * .62 + back * Math.sin(lift), aim.z - aim.dz * back * c + aim.dx * sx * R * .62)
    }
    return busy
  }

  function draw(t) {
    raf = 0
    if (!now || !ready(t)) return
    const dt = Math.min(.05, (t - last) / 1000 || 0); last = t
    if (tableDirty) { const carom = isCarom(now.state); if (tableKind !== carom) { buildTable(carom); tableKind = carom }; tableDirty = false }
    if (now.moving && !wasMoving) {
      const cue = getBall(now.state.balls, 0), v = Math.hypot(cue.vx, cue.vy)
      if (v > 0) { const o = ballOf(0), fresh = o.x !== null && !o.out; shot = { x: fresh ? o.x : ax(cue.x), z: fresh ? o.z : az(cue.y), dx: cue.vx / v, dz: cue.vy / v }; stroke = 0; wasMoving = true }
    } else if (!now.moving) { shot = null; wasMoving = false }
    stroke = Math.min(1, stroke + dt / .45)
    let busy = syncBalls(dt); busy = syncAim(t) || busy || now.moving
    if (!hold) frameCamera()
    const k = first || calm ? 1 : 1 - Math.exp(-dt * (now.can && view === 'cue' ? 9 : view === 'top' ? 7 : 4))
    if (camera.position.distanceTo(want.position) > .003 || camera.quaternion.angleTo(want.quaternion) > .001 || camera.fov !== fov) busy = true
    camera.position.lerp(want.position, k); camera.quaternion.slerp(want.quaternion, k)
    camera.fov = Math.abs(camera.fov - fov) < .05 ? fov : camera.fov + (fov - camera.fov) * k
    camera.aspect = ready.width / ready.height; camera.updateProjectionMatrix()
    first = false; rest = busy ? 0 : rest + 1
    renderer.render(scene, camera)
    if (rest <= 4 && !raf) raf = requestAnimationFrame(draw)
  }
  raf = requestAnimationFrame(draw)
  const lost = e => { e.preventDefault(); fail?.() }
  canvas.addEventListener('webglcontextlost', lost)

  const ray = new T.Raycaster(), plane = new T.Plane(up, -R)
  return {
    set(next) { if (!now || isCarom(now.state) !== isCarom(next.state)) tableDirty = true; now = next; wake() },
    look(next) { view = next; wake() },
    pad(...room) { pads = room; wake() },
    tip(by) { tilt = Math.max(TILT.min, Math.min(TILT.max, tilt + by)); wake() },
    zoom(by) { far = Math.max(1.5, Math.min(5, far + by)); wake() },
    hold(on) { hold = on; wake() },
    // Điểm trên mặt bàn nằm dưới con trỏ, theo tọa độ của rules.mjs.
    at(clientX, clientY) {
      const box = canvas.getBoundingClientRect()
      ray.setFromCamera(new T.Vector2((clientX - box.left) / box.width * 2 - 1, 1 - (clientY - box.top) / box.height * 2), camera)
      return ray.ray.intersectPlane(plane, spot) ? { x: (spot.x + W) * K, y: (spot.z + H) * K } : null
    },
    dispose() {
      observer.disconnect(); ready.dispose()
      cancelAnimationFrame(raf); canvas.removeEventListener('webglcontextlost', lost)
      clear(scene); for (const m of skins.values()) { m.map.dispose(); m.dispose() }
      blobMap.dispose(); env.dispose(); renderer.dispose()
    }
  }
}
