import {pixelRatio} from '../../pixels.mjs'
import {lightMode} from '../../quality'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { W, H, WALL, CRATE, LAVA, ITEMS, MOBS, portals, bombSpot, closingSoon } from './rules.mjs'
import { HEROES, createParticles } from './looks.mjs'

const X = x => x - (W - 1) / 2, Z = y => y - (H - 1) / 2
const ANGLE = { down: 0, right: Math.PI / 2, up: Math.PI, left: -Math.PI / 2 }

function texture(size, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  draw(canvas.getContext('2d'))
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  return map
}

export function createView(canvas, theme) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lightMode() })
  renderer.shadowMap.enabled = !lightMode()
  const scene = new THREE.Scene(), dust = createParticles()
  scene.background = new THREE.Color(theme.sky)
  const camera = new THREE.PerspectiveCamera(23.4, (W + 1) / (H + 1), 0.1, 80)
  const eye = new THREE.Vector3(0, 29, 12)
  scene.add(new THREE.HemisphereLight('#ffffff', theme.wallDark, 2.1))
  const sun = new THREE.DirectionalLight('#fff3d6', 2.6)
  sun.position.set(-6, 14, 5)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.03
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10 })
  scene.add(sun)
  const flash = new THREE.PointLight(theme.fire[1], 0, 9)
  scene.add(flash)

  const std = (color, more) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...more })
  const ball = new THREE.SphereGeometry(1, 20, 14), cone = new THREE.ConeGeometry(1, 1, 4), cube = new THREE.BoxGeometry(1, 1, 1)
  const mesh = (geometry, material, x, y, z, sx = 1, sy = sx, sz = sx) => {
    const m = new THREE.Mesh(geometry, material)
    m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true
    return m
  }

  const base = mesh(new RoundedBoxGeometry(W + 1, 0.8, H + 1, 3, 0.25), std(theme.rim), 0, -0.45, 0)
  const floor = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.1, 1), std('#ffffff', { roughness: 0.9 }), W * H)
  base.receiveShadow = floor.receiveShadow = true
  scene.add(base, floor)

  const many = (geometry, material, count, shadow = true) => {
    const m = new THREE.InstancedMesh(geometry, material, count)
    m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = shadow
    scene.add(m)
    return m
  }
  const blockShape = new RoundedBoxGeometry(0.96, 0.9, 0.96, 3, 0.14)
  const walls = many(blockShape, std(theme.wall), W * H)
  const crates = many(new RoundedBoxGeometry(0.9, 0.82, 0.9, 2, 0.07), std('#ffffff', { map: texture(128, c => {
    c.fillStyle = theme.crate; c.fillRect(0, 0, 128, 128)
    c.strokeStyle = theme.crateDark; c.lineWidth = 14; c.strokeRect(9, 9, 110, 110)
    c.lineWidth = 12; c.beginPath(); c.moveTo(18, 18); c.lineTo(110, 110); c.moveTo(110, 18); c.lineTo(18, 110); c.stroke()
  }) }), W * H)
  const glow = color => new THREE.MeshBasicMaterial({ color })
  const flames = [0, 1].map(i => many(ball, glow(theme.fire[i ? 0 : 1]), W * H, false))
  const halo = many(ball, new THREE.MeshBasicMaterial({ color: theme.fire[2], transparent: true, opacity: 0.28, depthWrite: false }), W * H, false)
  const sparks = many(cube, new THREE.MeshStandardMaterial({ roughness: 0.6 }), 400, false)

  const spot = new THREE.Object3D(), tint = new THREE.Color()
  function put(target, i, x, y, z, size, turn = 0) {
    spot.position.set(x, y, z); spot.scale.setScalar(size); spot.rotation.set(turn, turn, 0); spot.updateMatrix()
    target.setMatrixAt(i, spot.matrix)
  }
  for (let i = 0; i < W * H; i++) {
    const x = i % W, y = Math.floor(i / W)
    put(floor, i, X(x), -0.05, Z(y), 1)
    floor.setColorAt(i, tint.set((x + y) % 2 ? theme.a : theme.b))
  }

  // Gộp các khối cùng chất liệu thành một lần vẽ, màu nằm ở từng đỉnh.
  function merge(parts, material) {
    const shapes = parts.map(part => {
      part.updateMatrix()
      const shape = part.geometry.clone().applyMatrix4(part.matrix), { color } = part.material
      shape.setAttribute('color', new THREE.BufferAttribute(new Float32Array(shape.attributes.position.count * 3).map((_, i) => [color.r, color.g, color.b][i % 3]), 3))
      return shape
    })
    const m = mesh(mergeGeometries(shapes), material, 0, 0, 0)
    for (const shape of shapes) shape.dispose()
    return m
  }
  const heroSkin = std('#ffffff', { vertexColors: true }), heroEyes = std('#ffffff', { vertexColors: true, roughness: 0.2 })
  function makeHero(id) {
    const look = HEROES[id], skin = std(look.color), dark = std(look.dark), white = std('#ffffff'), black = std('#201d35', { roughness: 0.2 })
    const root = new THREE.Group(), body = new THREE.Group()
    const feet = [-1, 1].map(s => mesh(ball, dark, s * 0.14, 0.09, 0, 0.12, 0.09, 0.16))
    const parts = []
    parts.push(mesh(ball, dark, 0, 0.32, 0, 0.24, 0.26, 0.21), mesh(ball, skin, 0, 0.72, 0, 0.36, 0.33, 0.33), mesh(ball, white, 0, 0.64, 0.24, 0.17, 0.12, 0.11), mesh(ball, black, 0, 0.7, 0.345, 0.045, 0.035, 0.03))
    for (const s of [-1, 1]) {
      parts.push(mesh(ball, black, s * 0.14, 0.78, 0.28, 0.06, 0.085, 0.05), mesh(ball, white, s * 0.14 + 0.02, 0.81, 0.325, 0.02), mesh(ball, skin, s * 0.25, 0.36, 0.04, 0.08, 0.13, 0.09))
      if (look.ears === 'cat') parts.push(mesh(cone, skin, s * 0.2, 1.05, 0, 0.14, 0.26, 0.1))
      else if (look.ears === 'long') parts.push(mesh(ball, skin, s * 0.13, 1.2, -0.03, 0.08, 0.27, 0.06))
      else parts.push(mesh(ball, skin, s * 0.25, 1, 0, 0.13, 0.13, 0.09))
    }
    body.add(merge(parts.filter(p => p.material !== black), heroSkin), merge(parts.filter(p => p.material === black), heroEyes))
    for (const m of [skin, white, black]) m.dispose()
    const shield = mesh(ball, new THREE.MeshStandardMaterial({ color: '#5fe3ff', transparent: true, opacity: 0.28, depthWrite: false }), 0, 0.6, 0, 0.68)
    shield.castShadow = false
    root.add(...feet, body, shield)
    scene.add(root)
    return { root, body, feet, shield, dead: 0 }
  }
  const heroes = []

  const bombSkin = std('#2a2540', { roughness: 0.2, metalness: 0.3 }), rope = std('#c79a5b'), spark = glow('#ffd23e')
  const bombs = Array.from({ length: 24 }, () => {
    const g = new THREE.Group(), skin = bombSkin.clone()
    const light = mesh(ball, spark, 0.16, 0.9, 0, 0.07)
    g.add(mesh(ball, skin, 0, 0.38, 0, 0.36), mesh(cube, rope, 0.1, 0.78, 0, 0.09, 0.2, 0.09), light)
    g.visible = false
    scene.add(g)
    return { g, skin, light }
  })
  const itemSkins = Object.fromEntries(Object.entries(ITEMS).map(([type, icon]) => [type, new THREE.SpriteMaterial({ map: texture(128, c => {
    c.fillStyle = '#201d35'; c.beginPath(); c.roundRect(6, 6, 116, 116, 34); c.fill()
    c.fillStyle = '#fffdf6'; c.beginPath(); c.roundRect(13, 13, 102, 102, 28); c.fill()
    c.fillStyle = '#201d35'; c.font = '68px "Segoe UI Emoji","Apple Color Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(icon, 64, 69)
  }) })]))
  const mobSkins = Object.fromEntries(Object.entries(MOBS).map(([kind, { icon }]) => [kind, new THREE.SpriteMaterial({ map: texture(128, c => {
    c.font = '100px "Segoe UI Emoji","Apple Color Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(icon, 64, 70)
  }) })]))
  const mobs = []
  const rings = ['#9b3dff', '#9b3dff', '#0a84d6', '#0a84d6'].map(color => {
    const m = mesh(new THREE.TorusGeometry(0.34, 0.08, 8, 24), glow(color), 0, 0.08, 0)
    m.rotation.x = Math.PI / 2; m.castShadow = m.visible = false
    scene.add(m)
    return m
  })
  const frost = many(cube, new THREE.MeshBasicMaterial({ color: '#9fe6ff', transparent: true, opacity: 0.5, depthWrite: false }), 16, false)
  const items = [], fallen = new Map()
  const RED = new THREE.Color('#ff2840'), HOT = new THREE.Color('#ff7a1e'), SPOOK = new THREE.Color('#c78bff'), GOLD = new THREE.Color('#ffc02e')
  let clock = 0, built = '', lit = true

  const finish = (target, n) => { target.count = n; target.instanceMatrix.needsUpdate = true; if (target.instanceColor) target.instanceColor.needsUpdate = true }

  return {
    resize(width, height, ratio, rich) {
      sun.castShadow = rich
      renderer.setPixelRatio(pixelRatio(width,height,ratio,lightMode()))
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    },
    react(events) {
      dust.react(events, W, theme)
      for (const e of events) {
        if (e.type === 'wall') fallen.set(e.cell, clock)
        if (e.type === 'boom') { flash.position.set(X(e.cell % W), 1.6, Z(Math.floor(e.cell / W))); flash.intensity = 60 }
      }
    },
    draw(s, dt) {
      clock += dt
      dust.update(dt)
      flash.intensity = Math.max(0, flash.intensity - dt * 160)
      const k = dust.shake * 0.7
      camera.position.set(eye.x + (Math.random() - 0.5) * k, eye.y, eye.z + (Math.random() - 0.5) * k)
      camera.lookAt(0, 0, 0)

      // Tường và thùng chỉ dựng lại khi bàn đổi hoặc có tường đang rơi.
      const grid = s.grid.join('')
      if (grid !== built || fallen.size) {
        built = grid
        let w = 0, c = 0
        for (let i = 0; i < W * H; i++) {
          const x = X(i % W), z = Z(Math.floor(i / W))
          if (s.grid[i] === WALL) put(walls, w++, x, 0.45 + Math.max(0, 1 - (clock - (fallen.get(i) ?? -9)) * 5) * 5, z, 1)
          else if (s.grid[i] === CRATE) put(crates, c++, x, 0.41, z, 1)
        }
        finish(walls, w); finish(crates, c)
        for (const [cell, at] of fallen) if (clock - at > 0.2) fallen.delete(cell)
      }

      const warn = new Set(closingSoon(s)), warm = new Set((s.warm || []).map(w => w.cell))
      const glowing = warn.size > 0 || warm.size > 0 || s.grid.includes(LAVA)
      if (glowing || lit) for (let i = 0; i < W * H; i++) {
        tint.set((i % W + Math.floor(i / W)) % 2 ? theme.a : theme.b)
        if (warn.has(i)) tint.lerp(RED, 0.55 + Math.sin(clock * 16) * 0.35)
        if (warm.has(i)) tint.lerp(theme.warm ? SPOOK : HOT, 0.55 + Math.sin(clock * 14) * 0.35)
        if (s.grid[i] === LAVA) tint.set('#ff4a12').lerp(GOLD, 0.3 + Math.sin(clock * 2 + i) * 0.25)
        floor.setColorAt(i, tint)
      }
      if (glowing || lit) floor.instanceColor.needsUpdate = true
      lit = glowing

      s.fires.forEach((f, i) => {
        const x = X(f.cell % W), z = Z(Math.floor(f.cell / W)), size = Math.min(1, f.left * 6) * (0.9 + Math.random() * 0.15)
        put(halo, i, x, 0.4, z, size * 0.6); put(flames[0], i, x, 0.42, z, size * 0.46); put(flames[1], i, x, 0.55, z, size * 0.34)
      })
      for (const m of [halo, ...flames]) finish(m, s.fires.length)

      bombs.forEach(({ g, skin, light }, i) => {
        const b = s.bombs[i]
        g.visible = Boolean(b)
        if (!b) return
        const [x, y] = bombSpot(b), hot = b.fuse < 0.8
        g.position.set(X(x), 0, Z(y))
        g.scale.setScalar(1 + Math.sin(clock * (hot ? 26 : 9)) * 0.07)
        skin.color.set(hot && Math.sin(clock * 26) > 0 ? '#e02d40' : '#2a2540')
        light.scale.setScalar(0.06 + Math.random() * 0.07)
      })

      while (items.length < s.items.length) { const sprite = new THREE.Sprite(itemSkins.fire); scene.add(sprite); items.push(sprite) }
      items.forEach((sprite, i) => {
        const item = s.items[i]
        sprite.visible = Boolean(item)
        if (!item) return
        sprite.material = itemSkins[item.type]
        sprite.scale.setScalar(0.72)
        sprite.position.set(X(item.cell % W), 0.55 + Math.sin(clock * 4 + item.cell) * 0.08, Z(Math.floor(item.cell / W)))
      })

      const gates = portals(s).flat()
      rings.forEach((ring, i) => {
        ring.visible = gates[i] !== undefined
        if (ring.visible) { ring.position.set(X(gates[i] % W), 0.08, Z(Math.floor(gates[i] / W))); ring.scale.setScalar(1 + Math.sin(clock * 4 + i) * 0.1) }
      })
      while (mobs.length < (s.mobs?.length || 0)) { const sprite = new THREE.Sprite(mobSkins.slime); scene.add(sprite); mobs.push(sprite) }
      mobs.forEach((sprite, i) => {
        const m = s.mobs?.[i]
        sprite.visible = Boolean(m) && (s.time >= m.safeUntil || Math.sin(clock * 30) > 0)
        if (!m) return
        sprite.material = mobSkins[m.kind]
        sprite.scale.setScalar(m.kind === 'boss' ? 1.6 : 1)
        sprite.position.set(X(m.x), 0.6 + Math.abs(Math.sin(clock * 6 + m.id)) * 0.1, Z(m.y))
      })
      const cold = [...s.players.filter(p => p.alive), ...s.mobs || []].filter(o => s.time < o.frozen)
      cold.forEach((o, i) => put(frost, i, X(o.x), 0.55, Z(o.y), 0.95))
      finish(frost, cold.length)

      for (const p of s.players) {
        const h = heroes[p.id] ||= makeHero(p.id)
        h.dead = p.alive ? 0 : h.dead + dt * 1.6
        h.root.visible = h.dead < 1 && (!p.alive || s.time >= p.safeUntil || Math.sin(clock * 30) > 0)
        h.root.position.set(X(p.x), h.dead * 2.2, Z(p.y))
        h.root.scale.setScalar(1 - h.dead * 0.8)
        const turn = ANGLE[p.face] - h.root.rotation.y
        h.root.rotation.y += p.alive ? Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 16) : dt * 14
        const swing = p.moving ? Math.sin(clock * 14) : 0
        h.feet[0].position.z = swing * 0.15; h.feet[1].position.z = -swing * 0.15
        h.body.position.y = p.moving ? Math.abs(swing) * 0.08 : Math.sin(clock * 3 + p.id) * 0.015
        h.shield.visible = p.shield
      }

      dust.list.forEach((p, i) => { put(sparks, i, X(p.x), p.z, Z(p.y), p.size * 1.4, p.life * 9); sparks.setColorAt(i, tint.set(p.color)) })
      finish(sparks, dust.list.length)
      renderer.render(scene, camera)
    },
    dispose() {
      scene.traverse(o => {
        o.geometry?.dispose()
        for (const m of [o.material].flat()) if (m) { m.map?.dispose(); m.dispose() }
        if (o.isInstancedMesh) o.dispose()
      })
      for (const m of [...Object.values(itemSkins), ...Object.values(mobSkins)]) { m.map.dispose(); m.dispose() }
      sun.shadow.dispose()
      renderer.dispose()
    }
  }
}
