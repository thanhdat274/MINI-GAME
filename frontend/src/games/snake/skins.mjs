// Rich snake skins for Rắn săn mồi online

export const DEFAULT_SKIN_ID = 'emerald'

export const SKINS = [
  {
    id: 'emerald',
    name: 'Ngọc lục bảo',
    colors: ['#10b981', '#34d399', '#059669', '#6ee7b7'],
    pattern: 'stripe',
    headColor: '#10b981',
    accentColor: '#a7f3d0',
    glowColor: 'rgba(16, 185, 129, 0.65)',
    trailColor: '#34d399',
    eyeStyle: 'round',
    eyeColor: '#ffffff',
    pupilColor: '#064e3b',
  },
  {
    id: 'fire',
    name: 'Rồng lửa',
    colors: ['#ef4444', '#f97316', '#f59e0b', '#fbbf24'],
    pattern: 'gradient',
    headColor: '#dc2626',
    accentColor: '#fde047',
    glowColor: 'rgba(249, 115, 22, 0.72)',
    trailColor: '#fb923c',
    eyeStyle: 'fierce',
    eyeColor: '#fef08a',
    pupilColor: '#7f1d1d',
  },
  {
    id: 'galaxy',
    name: 'Ngân hà',
    colors: ['#312e81', '#4f46e5', '#7c3aed', '#06b6d4', '#a855f7'],
    pattern: 'dots',
    headColor: '#4f46e5',
    accentColor: '#67e8f9',
    glowColor: 'rgba(124, 58, 237, 0.7)',
    trailColor: '#38bdf8',
    eyeStyle: 'star',
    eyeColor: '#e0f2fe',
    pupilColor: '#1e1b4b',
  },
  {
    id: 'rainbow',
    name: 'Cầu vồng',
    colors: ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#a855f7'],
    pattern: 'rainbow',
    headColor: '#f43f5e',
    accentColor: '#ffffff',
    glowColor: 'rgba(236, 72, 153, 0.65)',
    trailColor: '#facc15',
    eyeStyle: 'cute',
    eyeColor: '#ffffff',
    pupilColor: '#1e293b',
  },
  {
    id: 'frost',
    name: 'Băng giá',
    colors: ['#0ea5e9', '#38bdf8', '#7dd3fc', '#e0f2fe'],
    pattern: 'stripe',
    headColor: '#0284c7',
    accentColor: '#f0f9ff',
    glowColor: 'rgba(56, 189, 248, 0.72)',
    trailColor: '#7dd3fc',
    eyeStyle: 'cyber',
    eyeColor: '#e0f2fe',
    pupilColor: '#0c4a6e',
  },
  {
    id: 'gold',
    name: 'Hoàng kim',
    colors: ['#ca8a04', '#eab308', '#facc15', '#fef08a', '#d97706'],
    pattern: 'band',
    headColor: '#eab308',
    accentColor: '#fef9c3',
    glowColor: 'rgba(250, 204, 21, 0.75)',
    trailColor: '#fde047',
    eyeStyle: 'fierce',
    eyeColor: '#ffffff',
    pupilColor: '#713f12',
  },
  {
    id: 'neon',
    name: 'Neon tím',
    colors: ['#9333ea', '#c026d3', '#ec4899', '#a855f7'],
    pattern: 'gradient',
    headColor: '#c026d3',
    accentColor: '#f5d0fe',
    glowColor: 'rgba(217, 70, 239, 0.78)',
    trailColor: '#e879f9',
    eyeStyle: 'cyber',
    eyeColor: '#fae8ff',
    pupilColor: '#4a044e',
  },
  {
    id: 'cobra',
    name: 'Hổ mang',
    colors: ['#1e293b', '#0f172a', '#84cc16', '#334155'],
    pattern: 'band',
    headColor: '#0f172a',
    accentColor: '#a3e635',
    glowColor: 'rgba(132, 204, 22, 0.65)',
    trailColor: '#a3e635',
    eyeStyle: 'slit',
    eyeColor: '#bef264',
    pupilColor: '#020617',
  },
  {
    id: 'sakura',
    name: 'Hoa anh đào',
    colors: ['#f472b6', '#f9a8d4', '#fbcfe8', '#ec4899'],
    pattern: 'dots',
    headColor: '#ec4899',
    accentColor: '#fdf2f8',
    glowColor: 'rgba(244, 114, 182, 0.68)',
    trailColor: '#f9a8d4',
    eyeStyle: 'cute',
    eyeColor: '#ffffff',
    pupilColor: '#831843',
  },
  {
    id: 'ocean',
    name: 'Đại dương',
    colors: ['#1d4ed8', '#2563eb', '#06b6d4', '#14b8a6'],
    pattern: 'stripe',
    headColor: '#1d4ed8',
    accentColor: '#99f6e4',
    glowColor: 'rgba(6, 182, 212, 0.68)',
    trailColor: '#22d3ee',
    eyeStyle: 'round',
    eyeColor: '#ffffff',
    pupilColor: '#172554',
  },
]

const SKIN_MAP = new Map(SKINS.map((s) => [s.id, s]))

export function getSkin(id) {
  return SKIN_MAP.get(id) || SKINS[0]
}

export function getSegmentColor(skinOrId, index, time = 0) {
  const skin = typeof skinOrId === 'string' ? getSkin(skinOrId) : (skinOrId || SKINS[0])
  if (skin.pattern === 'rainbow') {
    const hue = (index * 16 - time * 90) % 360
    return `hsl(${(hue + 360) % 360}, 90%, 58%)`
  }
  const palette = skin.colors
  if (!palette || palette.length === 0) return skin.headColor || '#10b981'
  if (skin.pattern === 'band') {
    return palette[Math.floor(index / 3) % palette.length]
  }
  if (skin.pattern === 'gradient') {
    const wave = Math.floor(index / 2) % (palette.length * 2 - 2 || 1)
    const idx = wave < palette.length ? wave : (palette.length * 2 - 2 - wave)
    return palette[Math.max(0, Math.min(palette.length - 1, idx))]
  }
  return palette[index % palette.length]
}

export function randomSkinId(excludeIds = [], rng = Math.random) {
  const excluded = new Set(excludeIds)
  const pool = SKINS.filter((s) => !excluded.has(s.id))
  const list = pool.length > 0 ? pool : SKINS
  return list[Math.floor(rng() * list.length)].id
}
