import {calmMode} from '../../feedback.mjs'
// Màu sắc dùng chung cho bản 2D và 3D.
export const HEROES = [
  { name: 'Mèo', icon: '🐱', color: '#ff9d3c', dark: '#c4611a', ears: 'cat' },
  { name: 'Thỏ', icon: '🐰', color: '#ff86b5', dark: '#c4447b', ears: 'long' },
  { name: 'Ếch', icon: '🐸', color: '#5fd068', dark: '#2b8a43', ears: 'round' },
  { name: 'Gấu', icon: '🐻', color: '#6fa8ff', dark: '#3563c0', ears: 'round' }
]
export const THEMES = {
  garden: { name: 'Vườn kẹo', icon: '🍭', map: 'portal', rule: 'Cổng dịch chuyển', a: '#a5e07a', b: '#93d267', wall: '#8b7bd8', wallDark: '#5c4bb0', crate: '#e5a35a', crateDark: '#a8672c', sky: '#bfeaff', rim: '#6c5ac4', fire: ['#fff6b0', '#ffb52e', '#ff5a36'] },
  snow: { name: 'Băng tuyết', icon: '❄️', map: 'ice', rule: 'Băng trơn, ai cũng đẩy được bom', a: '#e4f3ff', b: '#d0e8fb', wall: '#6aa9dd', wallDark: '#3d74ab', crate: '#c58f6b', crateDark: '#865a3d', sky: '#c9d9ff', rim: '#4c82bb', fire: ['#ffffff', '#7fe3ff', '#3a8dff'] },
  lava: { name: 'Núi lửa', icon: '🌋', map: 'lava', rule: 'Dung nham lan dần', a: '#5b4a5e', b: '#514155', wall: '#38303f', wallDark: '#1f1926', crate: '#b8683d', crateDark: '#713a1e', sky: '#3a1f33', rim: '#2a212f', fire: ['#fff3a0', '#ff8a1e', '#e82c1c'] },
  sub: { name: 'Tàu ngầm', icon: '🌊', map: 'flow', rule: 'Nước đẩy bom trôi mỗi 5 giây', a: '#4fb3c4', b: '#43a3b6', wall: '#d9a441', wallDark: '#8f6420', crate: '#5f7d95', crateDark: '#34495c', sky: '#0f4a66', rim: '#1c5f78', fire: ['#ffffff', '#ffd23e', '#ff6a3d'] },
  haunt: { name: 'Nhà ma', icon: '👻', map: 'haunt', rule: 'Thùng ma hiện ra từ hư không', a: '#6d6690', b: '#625b84', wall: '#3b3357', wallDark: '#241d3a', crate: '#9a7bd0', crateDark: '#5b3f8f', sky: '#251b3d', rim: '#352a55', warm: '#c78bff', fire: ['#e9ffd0', '#8df04a', '#2fae5a'] }
}

// Hạt nổ: vị trí theo ô, z là độ cao.
export function createParticles() {
  const saving=calmMode()
  const list = []
  const spray = (x, y, color, n, power) => {
    for (let i = 0; i < (saving ? n / 4 : n) && list.length < 400; i++) {
      const a = Math.random() * Math.PI * 2, v = Math.random() * power
      list.push({ x, y, z: 0.3, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 2 + Math.random() * 4, size: 0.06 + Math.random() * 0.1, color, life: 0.5 + Math.random() * 0.4 })
    }
  }
  return {
    list,
    shake: 0,
    react(events, W, theme) {
      for (const e of events) {
        const x = e.cell % W, y = Math.floor(e.cell / W)
        if (e.type === 'boom') { if (!saving) this.shake = 0.25; for (const c of e.cells) spray(c % W, Math.floor(c / W), theme.fire[1], 3, 2) }
        if (e.type === 'crate') spray(x, y, theme.crate, 9, 3)
        if (e.type === 'wall') { spray(x, y, theme.wall, 5, 2); if (!saving) this.shake = Math.max(this.shake, 0.08) }
        if (e.type === 'warp') spray(x, y, '#c77dff', 12, 2)
        if (e.type === 'lava') spray(x, y, '#ff7a1e', 8, 2)
        if (e.type === 'haunt') spray(x, y, '#c78bff', 9, 2)
        if (e.type === 'mob') spray(e.x, e.y, '#9be15d', 24, 3)
        if (e.type === 'item') spray(x, y, '#ffe14d', 10, 2)
        if (e.type === 'die') spray(e.x, e.y, HEROES[e.id].color, 34, 4)
      }
    },
    update(dt) {
      this.shake = Math.max(0, this.shake - dt)
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i]
        p.life -= dt
        if (p.life <= 0) { list.splice(i, 1); continue }
        p.vz -= 14 * dt
        p.x += p.vx * dt; p.y += p.vy * dt; p.z = Math.max(0.05, p.z + p.vz * dt)
      }
    }
  }
}
