// Cảnh 3D của sân golf. rules.mjs vẫn tính bóng trên mặt phẳng 800 x 480, cảnh chỉ dựng khối.
// Trục x, y của luật là x, z trong cảnh; trục y của cảnh hướng lên.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { pixelRatio } from '../../pixels.mjs'
import { lightMode as lowPower } from '../../quality'
import { THEMES } from './themes.mjs'
import {
  BALL_R, BORDER, COURSE_H, COURSE_W, HOLE_R, MAX_POWER, SPINNER_HALF, WELL_CORE, getMoverRect, insideOutline
} from './rules.mjs'

const BASE = -36, RAIL = 16, WALL = 26, PIT = -11
const TILT = 0.88, FOV = 28
const UP = new THREE.Vector3(0, 1, 0)

// ---------- Khối tĩnh: mọi mảnh được nhuộm màu rồi gộp thành một lưới ----------
function part(geometry, color) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry
  if (g !== geometry) geometry.dispose()
  g.deleteAttribute('uv')
  const c = new THREE.Color(color), n = g.attributes.position.count, data = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) data.set([c.r, c.g, c.b], i * 3)
  return g.setAttribute('color', new THREE.BufferAttribute(data, 3))
}
const box = (w, h, d, x, y, z, color, r = 2.5) => part(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)).translate(x, y, z), color)
const ball = (r, x, y, z, color, detail = 12) => part(new THREE.SphereGeometry(r, detail, Math.ceil(detail * 0.7)).translate(x, y, z), color)
const rock = (r, x, y, z, color) => part(new THREE.DodecahedronGeometry(r).scale(1, 0.8, 1).translate(x, y, z), color)
const tube = (top, bottom, h, x, y, z, color, sides = 12) => part(new THREE.CylinderGeometry(top, bottom, h, sides).translate(x, y + h / 2, z), color)
const cone = (r, h, x, y, z, color, sides = 8) => tube(0, r, h, x, y, z, color, sides)
const tilted = (g, angle, x, y, z) => g.rotateZ(angle).translate(x, y, z)

// Vật trang trí: chân ở y = 0, mặt quay về +z.
const pine = s => [tube(4, 5, 12, 0, 0, 0, '#7a5230'), ...[[21, 24, 9], [17, 22, 22], [12, 20, 35]].flatMap(([r, h, y]) => [cone(r, h, 0, y, 0, '#4f9a5a'), ...(s ? [cone(r * 0.62, h * 0.55, 0, y + h * 0.47, 0, '#ffffff')] : [])])]
const tree = () => [tube(4, 6, 22, 0, 0, 0, '#8a5a30'), ball(18, 0, 34, 0, '#3f9b45'), ball(13, 12, 27, 5, '#57b356'), ball(12, -12, 28, 4, '#4caa4c'), ball(10, 3, 47, 2, '#6cc566')]
const flowers = () => [[-10, 0, '#ff7aa8'], [5, 6, '#ffd447'], [9, -8, '#ffffff']].flatMap(([x, z, c]) => [tube(1, 1, 9, x, 0, z, '#4a9a48', 5), ball(5, x, 11, z, c, 8), ball(2.4, x, 14, z + 2, '#f39b2b', 6)])
const stones = c => () => [rock(14, 0, 8, 0, c), rock(9, 14, 5, 6, c), rock(7, -12, 4, 8, c)]
const cactus = () => [part(new THREE.CapsuleGeometry(8, 34, 4, 10).translate(0, 24, 0), '#3f9a55'), part(new THREE.CapsuleGeometry(4.5, 14, 3, 8).translate(17, 32, 0), '#4cab62'), part(new THREE.CapsuleGeometry(4.5, 10, 3, 8).translate(-16, 25, 0), '#4cab62'), tilted(tube(4, 4, 12, 0, 0, 0, '#4cab62', 8), Math.PI / 2, 17, 25, 0), tilted(tube(4, 4, 12, 0, 0, 0, '#4cab62', 8), Math.PI / 2, -5, 20, 0), ball(4.5, 0, 50, 0, '#ff6f9c', 8)]
const pyramid = () => [cone(30, 34, 0, 0, 0, '#e8b862', 4), cone(9, 10.4, 0, 24.5, 0, '#fff0bd', 4)]
const snowman = () => [ball(16, 0, 12, 0, '#ffffff'), ball(11.5, 0, 33, 0, '#ffffff'), ball(8.5, 0, 48, 0, '#ffffff'), part(new THREE.TorusGeometry(8.5, 2.8, 6, 14).rotateX(Math.PI / 2).translate(0, 41, 0), '#e2475f'), tilted(part(new THREE.ConeGeometry(2, 10, 6).rotateX(Math.PI / 2), '#ff8b2e'), 0, 0, 48, 12), ball(1.5, -3.2, 51, 7.6, '#1d2433', 6), ball(1.5, 3.2, 51, 7.6, '#1d2433', 6), tube(7, 7, 9, 0, 54, 0, '#2f78d0'), tube(11, 11, 2, 0, 54, 0, '#2f78d0')]
const penguin = () => [part(new THREE.SphereGeometry(11, 14, 10).scale(1, 1.45, 0.95).translate(0, 17, 0), '#3b4763'), part(new THREE.SphereGeometry(8.6, 12, 9).scale(1, 1.4, 0.7).translate(0, 15, 5), '#ffffff'), ball(2, -3.6, 27, 8.6, '#ffffff', 7), ball(2, 3.6, 27, 8.6, '#ffffff', 7), ball(1.1, -3.6, 27, 10.4, '#111827', 6), ball(1.1, 3.6, 27, 10.4, '#111827', 6), part(new THREE.ConeGeometry(2.6, 7, 6).rotateX(Math.PI / 2).translate(0, 23, 12), '#ff9d2e'), box(7, 3, 9, -5, 1.5, 5, '#ff9d2e', 1), box(7, 3, 9, 5, 1.5, 5, '#ff9d2e', 1), tilted(box(3, 17, 8, 0, 0, 0, '#2f3a54'), -0.35, -12, 16, 0), tilted(box(3, 17, 8, 0, 0, 0, '#2f3a54'), 0.35, 12, 16, 0)]
const igloo = () => [part(new THREE.SphereGeometry(26, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#d8f0ff'), part(new THREE.CylinderGeometry(11, 11, 16, 14, 1, false).rotateX(Math.PI / 2).translate(0, 4, 24), '#b5ddf5'), part(new THREE.CircleGeometry(8, 14).translate(0, 5, 32.3), '#33557c')]
const palm = () => [tilted(tube(3, 5, 42, 0, 0, 0, '#a9743d', 8), -0.16, 0, 0, 0), ...Array.from({ length: 7 }, (_, i) => part(new THREE.SphereGeometry(13, 8, 5).scale(1.35, 0.16, 0.42).translate(14, 0, 0).rotateZ(-0.38).rotateY(i * 0.9).translate(7, 43, 0), i % 2 ? '#3fae58' : '#58c26a')), ball(3.6, 4, 38, 4, '#7a4a22', 7), ball(3.6, 10, 38, 2, '#7a4a22', 7)]
const boat = () => [part(new THREE.CylinderGeometry(15, 9, 11, 12).scale(1.6, 1, 0.75).translate(0, 5, 0), '#c0563a'), tube(1.4, 1.4, 46, 0, 8, 0, '#7a4a22', 6), part(new THREE.ConeGeometry(15, 34, 3).scale(1, 1, 0.12).translate(5, 33, 0), '#fffdf2')]
const islet = () => [part(new THREE.SphereGeometry(26, 14, 7).scale(1, 0.28, 0.8), '#f1d998'), ...palm().map(g => g.translate(-3, 5, 0))]
const mountain = () => [tube(9, 30, 38, 0, 0, 0, '#4a3539', 9), tube(7.5, 7.5, 1.5, 0, 37.5, 0, '#ff7a1f', 9), tilted(box(4, 24, 3, 0, 0, 0, '#ff5a1c'), 0, 3, 26, 17), tilted(box(3, 17, 3, 0, 0, 0, '#ffb02e'), 0, -5, 29, 15)]
const flame = () => [cone(10, 28, 0, 0, 0, '#ff5a1c', 7), cone(6.5, 19, 2, 0, 5, '#ffc23a', 7), rock(8, 10, 3, 2, '#3b2b2f'), rock(7, -9, 3, 3, '#3b2b2f')]
const planet = () => [ball(17, 0, 24, 0, '#f0965a', 18), part(new THREE.TorusGeometry(27, 2.6, 5, 28).rotateX(1.25).translate(0, 24, 0), '#ffe0a0')]
const moon = () => [ball(14, 0, 18, 0, '#c9cfe6', 14), ball(4, 6, 24, 9, '#9ea7c9', 8), ball(3, -5, 16, 12, '#9ea7c9', 8)]
const rocket = () => [part(new THREE.CapsuleGeometry(9, 22, 5, 12).translate(0, 26, 0), '#f5f7ff'), cone(8.6, 15, 0, 38, 0, '#e8485f', 12), ball(4, 0, 30, 7, '#49b8f0', 9), box(24, 10, 3, 0, 10, 0, '#e8485f', 1), box(3, 10, 24, 0, 10, 0, '#e8485f', 1), part(new THREE.ConeGeometry(6, 14, 8).rotateX(Math.PI).translate(0, 1, 0), '#ffb02e')]
const DECOR = {
  meadow: [tree, flowers, () => pine(false), stones('#9aa3a8'), tree, flowers],
  desert: [cactus, stones('#c98d4e'), pyramid, cactus, stones('#d9a05c')],
  snow: [() => pine(true), penguin, snowman, stones('#9fb0c9'), igloo, penguin],
  sea: [islet, boat, stones('#8b98a8'), islet],
  volcano: [mountain, stones('#54424a'), flame, stones('#46353b')],
  space: [planet, moon, rocket, stones('#8a80b8')]
}

// ---------- Hoa văn vẽ bằng canvas ----------
function texture(width, height, draw, repeat) {
  const el = document.createElement('canvas')
  el.width = width; el.height = height
  draw(el.getContext('2d'))
  const map = new THREE.CanvasTexture(el)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  if (repeat) map.wrapS = map.wrapT = THREE.RepeatWrapping
  return map
}
const rippleMap = () => texture(128, 128, c => {
  c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 128)
  c.lineCap = 'round'; c.lineWidth = 5
  for (const [x, y, w, k] of [[14, 24, 40, '#00000022'], [70, 52, 36, '#00000030'], [24, 86, 34, '#00000024'], [78, 108, 30, '#0000001c']]) {
    c.strokeStyle = k; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w / 2, y - 10, x + w, y); c.stroke()
  }
}, true)
const chevronMap = () => texture(64, 64, c => {
  c.fillStyle = '#ff9d1c'; c.fillRect(0, 0, 64, 64)
  c.strokeStyle = '#fff3b8'; c.lineWidth = 11; c.lineJoin = 'miter'
  c.beginPath(); c.moveTo(16, 13); c.lineTo(38, 32); c.lineTo(16, 51); c.stroke()
}, true)
const swirlMap = color => texture(256, 256, c => {
  const g = c.createRadialGradient(128, 128, 8, 128, 128, 128)
  g.addColorStop(0, color); g.addColorStop(0.7, color + 'aa'); g.addColorStop(1, color + '00')
  c.fillStyle = g; c.beginPath(); c.arc(128, 128, 128, 0, 7); c.fill()
  c.lineCap = 'round'
  for (let arm = 0; arm < 4; arm++) for (let i = 0; i < 46; i++) {
    const k = i / 46, a = arm * Math.PI / 2 + k * 3.6, b = a + 0.1, r = 18 + k * 102
    c.strokeStyle = `rgba(255,255,255,${0.75 * (1 - k)})`; c.lineWidth = 3 + k * 5
    c.beginPath(); c.moveTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); c.lineTo(128 + Math.cos(b) * (r + 3), 128 + Math.sin(b) * (r + 3)); c.stroke()
  }
})
const ballMap = color => texture(256, 128, c => {
  c.fillStyle = color; c.fillRect(0, 0, 256, 128)
  c.fillStyle = '#0000001f'
  for (let y = 8; y < 128; y += 16) for (let x = (y / 8 % 4) * 4; x < 256; x += 16) { c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill() }
  c.fillStyle = '#e0325c'; c.fillRect(0, 60, 256, 8)
})
const badge = n => texture(64, 64, c => {
  c.fillStyle = '#18142c'; c.beginPath(); c.arc(32, 32, 30, 0, 7); c.fill()
  c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = 4; c.stroke()
  c.font = '900 40px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, 32, 35)
})

function trace(c, z, r = 14) {
  c.beginPath()
  if (z.r) c.arc(z.x, z.y, z.r, 0, Math.PI * 2)
  else c.roundRect(z.x, z.y, z.w, z.h, Math.min(r, z.w / 2, z.h / 2))
}
// Mặt sân: ô vuông xen kẽ, cát, băng, dốc. Chỗ có nước và lỗ được khoét trong suốt.
const turfMap = (course, theme) => texture(1600, 960, c => {
  c.scale(2, 2)
  c.fillStyle = theme.grass; c.fillRect(0, 0, COURSE_W, COURSE_H)
  c.fillStyle = theme.stripe
  for (let i = 0; i * 48 < COURSE_W; i++) for (let j = 0; j * 48 < COURSE_H; j++) if ((i + j) % 2) c.fillRect(BORDER + i * 48, BORDER + j * 48, 48, 48)
  for (const z of course.ice) {
    trace(c, z); c.fillStyle = '#d9f7ff'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#8fdcf5'; c.stroke()
    c.save(); c.clip(); c.strokeStyle = '#ffffff'; c.lineWidth = 7
    const b = z.r ? { x: z.x - z.r, y: z.y - z.r, w: z.r * 2, h: z.r * 2 } : z
    for (let x = b.x - b.h; x < b.x + b.w; x += 64) { c.beginPath(); c.moveTo(x, b.y + b.h); c.lineTo(x + b.h, b.y); c.stroke() }
    c.restore()
  }
  for (const s of course.slopes) {
    trace(c, s, 10); c.fillStyle = '#ffffff30'; c.fill()
    c.strokeStyle = '#ffffffb0'; c.lineWidth = 4; c.lineCap = c.lineJoin = 'round'
    const a = Math.atan2(s.ay, s.ax)
    for (let x = s.x + 28; x < s.x + s.w - 12; x += 44) for (let y = s.y + 28; y < s.y + s.h - 12; y += 44) {
      c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(-7, -8); c.lineTo(5, 0); c.lineTo(-7, 8); c.stroke(); c.restore()
    }
  }
  for (const z of course.sand) {
    trace(c, z, 22); c.fillStyle = '#f0d590'; c.fill(); c.lineWidth = 6; c.strokeStyle = '#cda558'; c.stroke()
    c.save(); c.clip(); c.fillStyle = '#d9b769'
    const b = z.r ? { x: z.x - z.r, y: z.y - z.r, w: z.r * 2, h: z.r * 2 } : z
    for (let x = b.x + 8, i = 0; x < b.x + b.w; x += 13, i++) for (let y = b.y + 8 + i % 2 * 7; y < b.y + b.h; y += 14) { c.beginPath(); c.arc(x, y, 1.7, 0, 7); c.fill() }
    c.restore()
  }
  for (const z of course.water) {
    trace(c, z, 0.1); c.lineWidth = 9; c.strokeStyle = theme.waterEdge; c.stroke()
    c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.fill(); c.globalCompositeOperation = 'source-over'
  }
  c.beginPath(); c.arc(course.tee.x, course.tee.y, 17, 0, 7); c.fillStyle = '#ffffff40'; c.fill(); c.strokeStyle = '#ffffffc0'; c.lineWidth = 3; c.stroke()
  c.beginPath(); c.arc(course.hole.x, course.hole.y, HOLE_R + 1, 0, 7); c.strokeStyle = '#ffffff'; c.lineWidth = 6; c.stroke()
  c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.fill()
})
const landMap = theme => texture(512, 512, c => {
  c.fillStyle = theme.outside; c.fillRect(0, 0, 512, 512)
  c.fillStyle = theme.speck; c.globalAlpha = 0.2
  for (let i = 0; i < 22; i++) { c.beginPath(); c.ellipse((i * 197 + 60) % 460 + 26, (i * 131 + 40) % 460 + 26, 10 + i % 5 * 5, 4 + i % 3 * 3, 0, 0, 7); c.fill() }
}, true)

function polygon(course) {
  const a = BORDER, b = COURSE_W - BORDER, d = COURSE_H - BORDER
  const points = course.outline || [[a, a], [b, a], [b, d], [a, d]]
  let area = 0
  points.forEach(([x, y], i) => { const [u, v] = points[(i + 1) % points.length]; area += x * v - u * y })
  return area > 0 ? points : [...points].reverse()
}
// Đẩy các đỉnh ra ngoài để thành sân không lấn vào chỗ bóng lăn.
function pushOut(points, by) {
  const n = points.length
  const normal = i => { const [x, y] = points[i], [u, v] = points[(i + 1) % n], l = Math.hypot(u - x, v - y); return [(v - y) / l, (x - u) / l] }
  return points.map(([x, y], i) => {
    const a = normal((i + n - 1) % n), b = normal(i)
    const mx = a[0] + b[0], my = a[1] + b[1], k = by * Math.min(2, 2 / Math.max(0.2, mx * mx + my * my))
    return [x + mx * k, y + my * k]
  })
}
function beam(x1, z1, x2, z2, width, bottom, top, color, r) {
  const length = Math.hypot(x2 - x1, z2 - z1)
  return part(new RoundedBoxGeometry(length, top - bottom, width, 2, r).rotateY(-Math.atan2(z2 - z1, x2 - x1)).translate((x1 + x2) / 2, (top + bottom) / 2, (z1 + z2) / 2), color)
}
// Tường ghép từ các khối vuông như gạch.
function blocks(w, color, other) {
  const nx = Math.max(1, Math.round(w.w / 26)), nz = Math.max(1, Math.round(w.h / 26)), a = w.w / nx, b = w.h / nz, list = []
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) list.push(box(a - 0.8, WALL, b - 0.8, w.x + a * (i + 0.5), WALL / 2, w.y + b * (j + 0.5), (i + j) % 2 ? color : other, 3))
  return list
}
function scatter(course, points) {
  let seed = [...course.id].reduce((n, c) => Math.imul(n, 31) + c.charCodeAt(0) | 0, 7)
  const random = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  const far = (x, y) => Math.min(...points.map(([a, b], i) => {
    const [u, v] = points[(i + 1) % points.length], dx = u - a, dy = v - b
    const t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy)))
    return Math.hypot(x - a - dx * t, y - b - dy * t)
  }))
  const list = []
  for (let i = 0; i < 900 && list.length < 46; i++) {
    const x = -260 + random() * 1320, y = -230 + random() * 940, size = 0.8 + random() * 0.45
    if (insideOutline(course, x, y) || far(x, y) < 24 + 30 * size || list.some(d => Math.hypot(d.x - x, d.y - y) < 68)) continue
    list.push({ x, y, size, spin: random() - 0.5 })
  }
  return list
}

export function createScene(host, { calm = false, colors = [] } = {}) {
  const light = lowPower()
  const renderer = new THREE.WebGLRenderer({ antialias: !light, powerPreference: light ? 'low-power' : 'high-performance' })
  renderer.shadowMap.enabled = !light
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  host.appendChild(renderer.domElement)
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 20, 6000)
  scene.add(new THREE.HemisphereLight('#ffffff', '#93a3c8', 2))
  const sun = new THREE.DirectionalLight('#fff4dd', 2)
  sun.position.set(COURSE_W / 2 - 260, 620, COURSE_H / 2 + 130)
  sun.target.position.set(COURSE_W / 2, 0, COURSE_H / 2)
  sun.castShadow = !light
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -620, right: 620, top: 520, bottom: -520, near: 50, far: 1500 })
  sun.shadow.normalBias = 1.2
  scene.add(sun, sun.target)

  // Thứ dùng chung cho mọi hố.
  const kept = new Set()
  const keep = item => { kept.add(item); return item }
  const solid = keep(new THREE.MeshLambertMaterial({ vertexColors: true }))
  const glow = (color, opacity = 1, more) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, ...more })
  const ripple = keep(rippleMap()), chevron = keep(chevronMap())
  const dark = keep(glow('#0d0a18'))

  let world = null, moving = [], course = null, turned = false, first = 0
  const view = { target: new THREE.Vector3(), distance: 900 }
  const state = { balls: [], turn: 0, time: 0, canAim: false, aim: null }
  let dirty = true, awake = 0, drawn = 0 // Chỉ vẽ lại khi có gì đó đổi.

  function add(geometry, material, x = 0, y = 0, z = 0, shadow = false) {
    const m = new THREE.Mesh(geometry, material)
    m.position.set(x, y, z)
    m.castShadow = shadow
    m.receiveShadow = shadow
    world.add(m)
    return m
  }
  const disc = r => new THREE.CircleGeometry(r, 36).rotateX(-Math.PI / 2)
  const merged = (list, x = 0, y = 0, z = 0) => { const g = mergeGeometries(list); list.forEach(p => p.dispose()); return add(g, solid, x, y, z, true) }

  function clearWorld() {
    if (!world) return
    scene.remove(world)
    const gone = new Set()
    world.traverse(o => { if (o.geometry) gone.add(o.geometry); if (o.material) { gone.add(o.material); if (o.material.map) gone.add(o.material.map) } })
    for (const item of gone) if (!kept.has(item)) item.dispose()
  }

  function build() {
    clearWorld()
    world = new THREE.Group()
    scene.add(world)
    moving = []
    const theme = THEMES[course.map], points = polygon(course), space = course.map === 'space'
    scene.background = new THREE.Color(theme.outside)

    // Mặt sân
    const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, -y)))
    const turf = new THREE.ShapeGeometry(shape), at = turf.attributes.position, uv = turf.attributes.uv
    for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / COURSE_W, 1 + at.getY(i) / COURSE_H)
    add(turf.rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: turfMap(course, theme), alphaTest: 0.5 })).receiveShadow = true

    // Thành sân, đế và tường
    const edge = pushOut(points, 7), list = []
    edge.forEach(([x, y], i) => {
      const [u, v] = edge[(i + 1) % edge.length]
      list.push(beam(x, y, u, v, 14, -4, RAIL, theme.rail, 3), beam(x, y, u, v, 13, BASE, -3, theme.railDark, 1))
      list.push(tube(7, 7, RAIL + 3.6, x, -4, y, theme.rail, 14), tube(6.5, 6.5, -3 - BASE, x, BASE, y, theme.railDark, 14))
    })
    for (const w of course.walls) list.push(...blocks(w, theme.block, theme.blockAlt))
    for (const s of course.segments) list.push(beam(s.x1, s.y1, s.x2, s.y2, 10, -1, WALL, theme.block, 3), tube(5, 5, WALL, s.x1, 0, s.y1, theme.blockAlt), tube(5, 5, WALL, s.x2, 0, s.y2, theme.blockAlt))
    merged(list)

    // Khung cảnh
    if (!space) {
      const map = landMap(theme)
      map.repeat.set(9, 9)
      add(new THREE.PlaneGeometry(4600, 4600).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map }), 400, BASE, 240).receiveShadow = true
      if (course.map === 'sea' && !calm) moving.push(t => map.offset.set(Math.sin(t * 0.3) * 0.03, t * 0.008))
    } else {
      const spots = new Float32Array(900)
      for (let i = 0; i < 300; i++) spots.set([(i * 733) % 2400 - 800, -260, (i * 1187) % 2000 - 800], i * 3)
      const stars = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(spots, 3))
      world.add(new THREE.Points(stars, new THREE.PointsMaterial({ color: '#fff6c9', size: 5 })))
    }
    const kinds = DECOR[course.map], props = scatter(course, points).flatMap((d, i) =>
      kinds[i % kinds.length]().map(g => g.scale(d.size, d.size, d.size).rotateY((turned ? -Math.PI / 2 : 0) + d.spin).translate(d.x, BASE, d.y)))
    if (props.length) merged(props)

    // Hồ nước, dung nham: hố lõm có mặt nước bên dưới mặt sân
    for (const z of course.water) {
      const w = z.r ? z.r * 2 : z.w, h = z.r ? z.r * 2 : z.h, x = z.r ? z.x : z.x + w / 2, y = z.r ? z.y : z.y + h / 2
      const wall = z.r ? new THREE.CylinderGeometry(z.r, z.r, -PIT, 40, 1, true) : new THREE.BoxGeometry(w, -PIT, h)
      add(wall, new THREE.MeshLambertMaterial({ color: theme.railDark, side: THREE.BackSide }), x, PIT / 2, y)
      const top = z.r ? new THREE.CircleGeometry(z.r, 40) : new THREE.PlaneGeometry(w, h), p = top.attributes.position
      for (let i = 0; i < p.count; i++) top.attributes.uv.setXY(i, (p.getX(i) + x) / 90, (p.getY(i) - y) / 90)
      add(top.rotateX(-Math.PI / 2), course.map === 'volcano' ? glow(theme.water, 1, { map: ripple }) : new THREE.MeshPhongMaterial({ color: theme.water, map: ripple, shininess: 90 }), x, PIT + 0.6, y)
    }
    if (course.water.length && !calm) moving.push(t => ripple.offset.set(Math.sin(t * 0.7) * 0.12, t * 0.05))

    for (const s of course.boosts) {
      const g = new THREE.PlaneGeometry(s.w, s.h).rotateX(-Math.PI / 2), p = g.attributes.position, l = Math.hypot(s.ax, s.ay), ux = s.ax / l, uy = s.ay / l
      for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, (p.getX(i) * ux + p.getZ(i) * uy) / 34, (p.getZ(i) * ux - p.getX(i) * uy) / 40 + 0.5)
      add(g, glow('#ffffff', 1, { map: chevron }), s.x + s.w / 2, 0.8, s.y + s.h / 2)
    }
    if (course.boosts.length) moving.push(t => { chevron.offset.x = calm ? 0 : -(t * 1.5) % 1 })

    for (const w of course.wells) {
      const pull = w.pull > 0, color = pull ? (course.map === 'sea' ? '#0a4f86' : '#7a3cff') : '#ff6fb5'
      const swirl = add(disc(w.r), new THREE.MeshBasicMaterial({ map: swirlMap(color), transparent: true, depthWrite: false }), w.x, 1, w.y)
      if (pull) {
        add(disc(WELL_CORE), dark, w.x, 1.6, w.y)
        add(new THREE.TorusGeometry(WELL_CORE + 2, 3, 8, 30).rotateX(Math.PI / 2), glow(course.map === 'sea' ? '#d9f4ff' : '#ffb35c'), w.x, 2, w.y)
      }
      const rings = [0, 1, 2].map(() => add(new THREE.TorusGeometry(1, 0.025, 5, 40).rotateX(Math.PI / 2), glow('#ffffff', 0.5, { depthWrite: false }), w.x, 2, w.y))
      const dome = !pull && add(new THREE.SphereGeometry(15, 18, 12), new THREE.MeshPhongMaterial({ color: '#ffa3d2', emissive: '#a02868', shininess: 90 }), w.x, 4, w.y)
      moving.push(t => {
        if (calm) t = 0
        swirl.rotation.y = t * (pull ? 1.8 : -0.8)
        rings.forEach((ring, i) => { const f = (t * 0.4 + i / 3) % 1, k = pull ? 1 - f : f; ring.scale.setScalar(Math.max(1, w.r * k)); ring.material.opacity = 0.6 * (1 - k) })
        if (dome) dome.scale.setScalar(1 + Math.sin(t * 4) * 0.08)
      })
    }

    course.portals.forEach((p, n) => [[p.ax, p.ay, '#9b5cff'], [p.bx, p.by, '#ff8f3f']].forEach(([x, y, color]) => {
      add(disc(p.r * 0.95), dark, x, 1, y)
      const swirl = add(disc(p.r * 0.95), new THREE.MeshBasicMaterial({ map: swirlMap(color), transparent: true, depthWrite: false }), x, 1.6, y)
      add(new THREE.TorusGeometry(p.r, 4, 10, 36).rotateX(Math.PI / 2), new THREE.MeshPhongMaterial({ color, emissive: color, emissiveIntensity: 0.45, shininess: 80 }), x, 4, y, true)
      add(new THREE.CylinderGeometry(p.r * 1.05, p.r * 0.95, 34, 32, 1, true), glow(color, 0.22, { side: THREE.DoubleSide, depthWrite: false }), x, 18, y)
      moving.push(t => { swirl.rotation.y = calm ? 0 : t * 3 })
      if (course.portals.length > 1) {
        const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: badge(n + 1), depthTest: false }))
        tag.scale.setScalar(26); tag.position.set(x, 44, y); tag.renderOrder = 6
        world.add(tag)
      }
    }))

    // Cục nảy: thân theo chủ đề, luôn có vành cam ở chân cho dễ nhận ra
    for (const b of course.bumpers) {
      const r = b.r, ring = part(new THREE.TorusGeometry(r - 3, 4, 8, 28).rotateX(Math.PI / 2).translate(0, 5, 0), '#ff7a2f')
      const body = {
        desert: () => [part(new THREE.SphereGeometry(r - 2, 12, 9).scale(1, 1.15, 1).translate(0, r * 0.8, 0), '#3f9a55'), ...Array.from({ length: 8 }, (_, i) => part(new THREE.TorusGeometry(r - 1.5, 1.4, 4, 14, Math.PI).scale(1, 1.15, 1).rotateY(i * Math.PI / 4).translate(0, r * 0.8, 0), '#79c97f')), ball(r * 0.3, 0, r * 1.95, 0, '#ff6f9c', 8)],
        snow: () => [ball(r - 1, 0, r * 0.75, 0, '#ffffff', 18), ball(2.4, -r * 0.3, r * 1.2, r * 0.8, '#1d2433', 6), ball(2.4, r * 0.3, r * 1.2, r * 0.8, '#1d2433', 6), part(new THREE.ConeGeometry(3, 12, 7).rotateX(Math.PI / 2).translate(0, r * 0.95, r + 3), '#ff8b2e')].map((g, i) => i && turned ? g.rotateY(-Math.PI / 2) : g),
        volcano: () => [rock(r, 0, r * 0.7, 0, '#59434a'), tube(r * 0.42, r * 0.5, 5, 0, r * 1.25, 0, '#ff7a1f', 7)],
        space: () => [rock(r, 0, r * 0.7, 0, '#8d86c4'), ball(r * 0.25, r * 0.4, r * 1.2, r * 0.3, '#6c64a6', 7), ball(r * 0.2, -r * 0.4, r * 1.25, 0, '#6c64a6', 7)]
      }[course.map] || (() => [tube(r * 0.55, r * 0.7, r * 0.8, 0, 0, 0, '#fff3dc', 18), part(new THREE.SphereGeometry(r, 20, 10, 0, 7, 0, Math.PI / 2).scale(1, 0.8, 1).translate(0, r * 0.65, 0), '#ef4f4f'), ...[[0, 0], [0.55, 0.2], [-0.4, 0.45], [-0.2, -0.55]].map(([x, z]) => ball(r * 0.17, x * r, r * (0.65 + 0.8 * Math.sqrt(1 - x * x - z * z)) - r * 0.06, z * r, '#ffffff', 8))])
      const m = merged([ring, ...body()], b.x, 0, b.y)
      let kick = 0
      moving.push((t, gap) => {
        const hit = state.balls[state.turn]
        if (hit && !hit.inHole && Math.hypot(hit.x - b.x, hit.y - b.y) < r + BALL_R + 2 && Math.hypot(hit.vx, hit.vy) > 0.5) kick = 1
        kick = Math.max(0, kick - gap * 4)
        m.scale.set(1 + kick * 0.14, 1 - kick * 0.2, 1 + kick * 0.14)
      })
    }
    for (const w of course.movers) {
      const long = w.w > w.h, size = Math.max(w.w, w.h), n = Math.max(2, Math.round(size / 18)), step = size / n
      const m = merged(Array.from({ length: n }, (_, i) => { const p = (i + 0.5) * step - size / 2; return box(long ? step : w.w, WALL + 4, long ? w.h : step, long ? p : 0, WALL / 2 + 2, long ? 0 : p, i % 2 ? '#fff6ea' : '#e23f46', 3) }))
      moving.push(t => { const r = getMoverRect(w, t); m.position.set(r.x + r.w / 2, 0, r.y + r.h / 2) })
    }
    for (const s of course.spinners) {
      const m = merged([
        ...Array.from({ length: s.arms }, (_, i) => mergeGeometries([box(s.len * 0.6, 15, SPINNER_HALF * 2, s.len * 0.3, 11, 0, '#e23f46', 4), box(s.len * 0.4 + SPINNER_HALF, 15, SPINNER_HALF * 2, s.len * 0.8 + SPINNER_HALF / 2, 11, 0, '#fff6ea', 4)]).rotateY(-i * Math.PI * 2 / s.arms)),
        tube(12, 14, 24, 0, 0, 0, '#ffcf3d', 20), ball(8, 0, 24, 0, '#e23f46', 14)
      ], s.x, 0, s.y)
      moving.push(t => { m.rotation.y = -t * s.speed })
    }

    // Lỗ và cờ
    add(new THREE.CylinderGeometry(HOLE_R, HOLE_R, 26, 30, 1, true), new THREE.MeshLambertMaterial({ color: '#4a4454', side: THREE.BackSide }), course.hole.x, -13, course.hole.y)
    add(disc(HOLE_R), dark, course.hole.x, -25, course.hole.y)
    const pole = add(new THREE.CylinderGeometry(1.7, 1.7, 88, 8), new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true }), course.hole.x, 24, course.hole.y, true)
    const cloth = new THREE.PlaneGeometry(34, 22, 8, 1).translate(17, 0, 0)
    const flag = add(cloth, new THREE.MeshLambertMaterial({ color: '#ff3d63', side: THREE.DoubleSide, transparent: true, emissive: '#6a0f24' }), course.hole.x, 56, course.hole.y)
    flag.castShadow = true
    flag.rotation.y = turned ? -Math.PI / 2 : 0
    moving.push(t => {
      const p = cloth.attributes.position
      for (let i = 0; i < p.count; i++) p.setZ(i, calm ? 0 : Math.sin(p.getX(i) * 0.2 - t * 6) * p.getX(i) * 0.09)
      p.needsUpdate = true
      const b = state.balls[state.turn]
      pole.material.opacity = flag.material.opacity = b && Math.hypot(b.x - course.hole.x, b.y - course.hole.y) < 60 ? 0.5 : 1
    })
    dirty = true
    fit(points)
  }

  // Đặt máy quay sao cho cả hố vừa khung, tự canh giữa.
  const dir = (spin = 0) => new THREE.Vector3(0, Math.sin(TILT), Math.cos(TILT)).applyAxisAngle(UP, (turned ? -Math.PI / 2 : 0) + spin)
  function look(distance, spin) {
    camera.position.copy(view.target).addScaledVector(dir(spin), distance)
    camera.lookAt(view.target)
    camera.updateMatrixWorld()
  }
  function fit(points) {
    const xs = points.map(p => p[0]), ys = points.map(p => p[1])
    const x1 = Math.min(...xs) - 18, x2 = Math.max(...xs) + 18, y1 = Math.min(...ys) - 18, y2 = Math.max(...ys) + 18
    const marks = [[x1, y1], [x2, y1], [x1, y2], [x2, y2]].flatMap(([x, z]) => [new THREE.Vector3(x, RAIL, z), new THREE.Vector3(x, BASE, z)])
    marks.push(new THREE.Vector3(course.hole.x, 70, course.hole.y))
    view.target.set((x1 + x2) / 2, 0, (y1 + y2) / 2)
    view.distance = 1400
    const half = Math.tan(FOV * Math.PI / 360), ahead = dir().setY(0).normalize().negate(), right = new THREE.Vector3().crossVectors(ahead, UP)
    camera.updateProjectionMatrix()
    for (let i = 0; i < 14; i++) {
      look(view.distance)
      const seen = marks.map(m => m.clone().project(camera)), sx = seen.map(p => p.x), sy = seen.map(p => p.y)
      const ax = (Math.max(...sx) + Math.min(...sx)) / 2, ay = (Math.max(...sy) + Math.min(...sy)) / 2
      view.target.addScaledVector(right, ax * view.distance * half * camera.aspect).addScaledVector(ahead, ay * view.distance * half / Math.sin(TILT))
      view.distance *= Math.max(Math.max(...sx) - Math.min(...sx), Math.max(...sy) - Math.min(...sy)) / 1.94
    }
    look(view.distance)
  }

  // ---------- Bóng, bóng đổ và đường ngắm ----------
  const ballForm = keep(new THREE.SphereGeometry(BALL_R, 28, 18)), flat = keep(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2))
  const overlay = { depthTest: false, depthWrite: false }
  const pieces = colors.map(color => {
    const skin = new THREE.MeshPhongMaterial({ map: ballMap(color), shininess: 70, specular: '#777777' })
    const body = new THREE.Mesh(ballForm, skin)
    body.castShadow = true
    // Hình mờ để vẫn thấy bóng khi nằm sau tường.
    const ghost = new THREE.Mesh(ballForm, glow(color, 0.35, overlay)); ghost.renderOrder = 4
    const spot = new THREE.Mesh(flat, glow('#000000', light ? 0.32 : 0.16, { depthWrite: false })); spot.scale.setScalar(BALL_R * 1.05)
    scene.add(body, ghost, spot)
    return { body, ghost, spot, x: null, y: null, sink: 0 }
  })
  const ring = new THREE.Mesh(new THREE.RingGeometry(BALL_R + 5, BALL_R + 9, 40).rotateX(-Math.PI / 2), glow('#ffffff', 0.9, overlay))
  ring.renderOrder = 5
  const dots = Array.from({ length: 9 }, () => { const m = new THREE.Mesh(flat, glow('#ffffff', 0.95, overlay)); m.renderOrder = 5; scene.add(m); return m })
  const head = new THREE.Mesh(new THREE.CircleGeometry(13, 3).rotateX(-Math.PI / 2), glow('#ffffff', 0.98, overlay))
  head.renderOrder = 5
  scene.add(ring, head)

  const bits = new THREE.InstancedMesh(new THREE.SphereGeometry(3.4, 7, 5), new THREE.MeshBasicMaterial(), 36), drops = []
  bits.frustumCulled = false
  bits.count = 0
  scene.add(bits)
  const place = new THREE.Matrix4(), tint = new THREE.Color()
  function burst(x, y, color, n = 16) {
    if (calm) return
    for (let i = 0; i < n && drops.length < 36; i++) { const a = i / n * 6.283, s = 50 + i * 37 % 60; drops.push({ x, y: 4, z: y, vx: Math.cos(a) * s, vy: 130 + i * 53 % 90, vz: Math.sin(a) * s, life: 0.75, color }) }
  }
  const axis = new THREE.Vector3(), roll = new THREE.Quaternion()

  function drawBalls(gap) {
    pieces.forEach((p, i) => {
      const b = state.balls[i], shown = b && (!b.inHole || p.sink < 1)
      p.body.visible = Boolean(shown)
      p.ghost.visible = p.spot.visible = Boolean(shown && !b.inHole)
      if (!b) return
      const active = i === state.turn
      if (p.x !== null) {
        const dx = b.x - p.x, dy = b.y - p.y, far = Math.hypot(dx, dy)
        if (far > 45) {
          // Bóng nhảy chỗ: về vị trí cũ là vừa rơi nước hoặc hố đen, còn lại là qua cổng.
          const lost = b.x === b.lastX && b.y === b.lastY
          burst(p.x, p.y, lost ? THEMES[course.map].water : '#c59bff')
          if (!lost) burst(b.x, b.y, '#ffb35c')
        } else if (far > 0.01) {
          p.body.quaternion.premultiply(roll.setFromAxisAngle(axis.set(dy / far, 0, -dx / far), far / BALL_R))
        }
      }
      if (b.inHole) {
        if (!p.sink) burst(course.hole.x, course.hole.y, '#ffda50', 22)
        p.sink = Math.min(1, p.sink + (calm ? 1 : gap * 3.2))
      } else p.sink = 0
      p.x = b.x; p.y = b.y
      const pull = Math.min(1, p.sink * 2)
      p.body.position.set(b.inHole ? THREE.MathUtils.lerp(b.x, course.hole.x, pull) : b.x, BALL_R - p.sink * p.sink * 32, b.inHole ? THREE.MathUtils.lerp(b.y, course.hole.y, pull) : b.y)
      p.ghost.position.copy(p.body.position)
      p.spot.position.set(b.x + 1, 2.2, b.y + 1)
      p.ghost.material.opacity = active ? 0.4 : 0.2
    })
    const b = state.balls[state.turn], aim = state.aim, power = aim ? aim.power / MAX_POWER : 0, aiming = Boolean(b && !b.inHole && state.canAim && power > 0.03)
    ring.visible = Boolean(b && !b.inHole && state.canAim)
    const color = power > 0.78 ? '#ff4545' : power > 0.45 ? '#ffb020' : '#35d46a'
    if (ring.visible) {
      ring.position.set(b.x, 2, b.y)
      ring.scale.setScalar(aiming || calm ? 1 : 1 + Math.sin(state.time * 5) * 0.08)
      ring.material.color.set(aiming ? color : '#ffffff')
    }
    head.visible = aiming
    const length = 36 + power * 150, cx = aiming ? Math.cos(aim.angle) : 0, cy = aiming ? Math.sin(aim.angle) : 0
    dots.forEach((d, i) => {
      const at = 26 + i * 17
      d.visible = aiming && at < length - 8
      if (d.visible) { d.position.set(b.x + cx * at, 3, b.y + cy * at); d.scale.setScalar(4.4 - i * 0.18) }
    })
    if (aiming) { head.position.set(b.x + cx * length, 3, b.y + cy * length); head.rotation.y = -aim.angle; head.material.color.set(color) }
  }
  function drawBits(gap) {
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i]
      d.life -= gap; d.vy -= 420 * gap
      d.x += d.vx * gap; d.y += d.vy * gap; d.z += d.vz * gap
      if (d.life <= 0) drops.splice(i, 1)
    }
    bits.count = drops.length
    bits.visible = drops.length > 0
    if (!bits.visible) return
    drops.forEach((d, i) => { bits.setMatrixAt(i, place.makeScale(d.life + 0.3, d.life + 0.3, d.life + 0.3).setPosition(d.x, d.y, d.z)); bits.setColorAt(i, tint.set(d.color)) })
    bits.instanceMatrix.needsUpdate = true
    if (bits.instanceColor) bits.instanceColor.needsUpdate = true
  }

  let ratio = Math.min(devicePixelRatio, 2), slow = 0, seen = 0
  function resize() {
    const { clientWidth: w, clientHeight: h } = host
    if (!w || !h) return
    dirty = true
    renderer.setPixelRatio(pixelRatio(w, h, ratio, light))
    renderer.setSize(w, h)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    // Khung dọc (điện thoại): xoay sân để phát bóng từ dưới lên.
    const was = turned
    turned = w < h
    if (!course) return
    if (was !== turned) build()
    else fit(polygon(course))
  }
  const watch = new ResizeObserver(resize)
  watch.observe(host)
  resize()

  let frame = 0, rest = 0, last = performance.now()
  function tick(now) {
    frame = requestAnimationFrame(tick)
    if (!course) return
    // Bóng lăn, đang ngắm, vừa đổi hố: vẽ đủ mọi khung. Còn lại chỉ vẽ khi đồng hồ của ván nhích.
    if (state.balls.some((b, i) => pieces[i] && (b.x !== pieces[i].x || b.y !== pieces[i].y || b.inHole && pieces[i].sink < 1))) awake = now + 500
    const busy = now < awake || first < 1 || drops.length > 0
    if (!busy && !dirty && state.time === drawn) { last = now; return }
    const gap = Math.min(0.05, (now - last) / 1000), real = (now - last) / 1000
    last = now
    // Bóng đổ của cờ phất chậm nên bốn khung mới vẽ lại một lần.
    if (busy || dirty || course.movers.length || course.spinners.length || ++rest % 4 === 0) renderer.shadowMap.needsUpdate = true
    dirty = false
    drawn = state.time
    for (const move of moving) move(state.time, gap)
    drawBalls(gap)
    drawBits(gap)
    // Mở đầu mỗi hố máy quay lượn nhẹ từ xa vào.
    first = Math.min(1, first + (calm ? 1 : gap / 0.9))
    const left = (1 - first) ** 3
    look(view.distance * (1 + left * 0.45), left * 0.5)
    renderer.render(scene, camera)
    // Máy yếu thì giảm độ nét.
    if (busy && real < 0.2) { slow += real; if (++seen === 60) { if (slow / seen > 0.034 && ratio > 1) { ratio = 1; resize() } slow = seen = 0 } }
  }
  frame = requestAnimationFrame(tick)

  const ray = new THREE.Raycaster(), ground = new THREE.Plane(UP, 0), hit = new THREE.Vector3()
  return {
    canvas: renderer.domElement,
    info: renderer.info,
    update(next) {
      if (next.aim !== state.aim || next.canAim !== state.canAim || next.turn !== state.turn || next.balls !== state.balls) dirty = true
      Object.assign(state, next)
      if (next.course && next.course !== course) {
        course = next.course
        first = 0
        drops.length = 0
        for (const p of pieces) { p.x = p.y = null; p.sink = 0 }
        build()
      }
    },
    // Điểm trên mặt sân nằm dưới ngón tay, theo tọa độ của luật chơi.
    pick(clientX, clientY) {
      const r = renderer.domElement.getBoundingClientRect()
      ray.setFromCamera(new THREE.Vector2((clientX - r.left) / r.width * 2 - 1, 1 - (clientY - r.top) / r.height * 2), camera)
      return ray.ray.intersectPlane(ground, hit) ? { x: hit.x, y: hit.z } : null
    },
    // Chiều ngược lại, để kiểm tra bằng trình duyệt.
    toScreen(x, y) {
      const r = renderer.domElement.getBoundingClientRect(), p = new THREE.Vector3(x, 0, y).project(camera)
      return { x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height }
    },
    dispose() {
      cancelAnimationFrame(frame)
      watch.disconnect()
      clearWorld()
      const gone = new Set(kept)
      scene.traverse(o => { if (o.geometry) gone.add(o.geometry); if (o.material) { gone.add(o.material); if (o.material.map) gone.add(o.material.map) } })
      for (const item of gone) item.dispose()
      bits.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    }
  }
}
