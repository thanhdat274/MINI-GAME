import { BORDER, COURSE_H, COURSE_W, insideOutline } from './rules.mjs'

const wood = { rail: '#7c4d25', railDark: '#4f2f14', wall: '#8b5a2b', wallEdge: '#5a3618', wallLight: '#b9824f' }

export const THEMES = {
  hoian: {
    ...wood,block:'#edad54',blockAlt:'#bf633d',outside:'#77364a',speck:'#ffcd78',grass:'#549678',stripe:'#60a684',
    water:'#287da1',waterEdge:'#a8ece5',rail:'#ffb34a',railDark:'#913520',decor:['🏮','🌼','🏮','🪷']
  },
  halong: {
    ...wood,block:'#6f9186',blockAlt:'#48655e',outside:'#116779',speck:'#84d0cb',grass:'#4a9d83',stripe:'#59af93',
    water:'#0f6995',waterEdge:'#adeee6',rail:'#e9d2a2',railDark:'#81674d',decor:['⛵','🪨','🌴','🐚']
  },
  meadow: {
    ...wood, block: '#b87a42', blockAlt: '#a56a36', outside: '#2f7d41', speck: '#ffffff', grass: '#3ea152', stripe: '#4ab15e',
    water: '#2b95d6', waterEdge: '#1b6fa3', decor: ['🌳', '🌼']
  },
  desert: {
    ...wood, block: '#e3b469', blockAlt: '#d3a054', outside: '#e2b566', speck: '#a9772f', grass: '#8a9f45', stripe: '#97ac50',
    rail: '#b5713a', railDark: '#7d4820', water: '#2ba6c9', waterEdge: '#1a7590', decor: ['🌵', '🪨', '🌵', '🐪']
  },
  snow: {
    ...wood, block: '#a5e9fb', blockAlt: '#c4f3ff', outside: '#cfeaf8', speck: '#8fb4cc', grass: '#86bde6', stripe: '#9acbee',
    rail: '#f7fbff', railDark: '#8fb0c6', wall: '#7186a8', wallEdge: '#3f5170', wallLight: '#b5c5de',
    water: '#1d4f86', waterEdge: '#12365f', decor: ['🌲', '⛄', '🌲', '❄️']
  },
  sea: {
    ...wood, block: '#b98248', blockAlt: '#a87139', outside: '#1f8fc4', speck: '#d6f3ff', grass: '#3fae7c', stripe: '#4bbb89',
    rail: '#f0d9a0', railDark: '#b99552', water: '#1b7fc0', waterEdge: '#d9f4ff', decor: ['🌴', '🐠', '⛵', '🐚']
  },
  volcano: {
    ...wood, block: '#4b383e', blockAlt: '#58434a', outside: '#2b1a1c', speck: '#ff7a3c', grass: '#64565a', stripe: '#6f6064',
    rail: '#3d2a2c', railDark: '#d9481c', wall: '#33262a', wallEdge: '#150d0f', wallLight: '#6b5358',
    water: '#f4511e', waterEdge: '#ffc83d', decor: ['🌋', '🪨', '🔥', '🪨']
  },
  space: {
    ...wood, block: '#a9b6e6', blockAlt: '#8f9dd3', outside: '#120e2b', speck: '#fff6c9', grass: '#453b86', stripe: '#4e4495',
    rail: '#8fa3d9', railDark: '#36427a', wall: '#8794c4', wallEdge: '#2a3160', wallLight: '#c8d2f3',
    water: '#0b0716', waterEdge: '#7a3cff', decor: ['⭐', '🪐', '✨', '☄️']
  }
}

// Hình trang trí nằm hẳn ngoài mặt sân. Vị trí cố định cho mỗi hố.
const cache = new WeakMap()
export function decorOf(course) {
  if (cache.has(course)) return cache.get(course)
  const icons = THEMES[course.map].decor
  const found = []
  let seed = [...course.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7)
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let i = 0; i < 260 && found.length < 14; i++) {
    const size = 20 + Math.round(random() * 14)
    const x = BORDER + random() * (COURSE_W - BORDER * 2)
    const y = BORDER + random() * (COURSE_H - BORDER * 2)
    const gap = size / 2 + 14
    let clear = !insideOutline(course, x, y) && found.every(d => Math.hypot(d.x - x, d.y - y) > 58)
    for (let a = 0; clear && a < 12; a++) {
      if (insideOutline(course, x + Math.cos((a * Math.PI) / 6) * gap, y + Math.sin((a * Math.PI) / 6) * gap)) clear = false
    }
    if (clear) found.push({ x, y, size, icon: icons[found.length % icons.length] })
  }
  cache.set(course, found)
  return found
}
