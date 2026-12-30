import React from 'react'

export function Campfire() {
  return (
    <div className="wolfFire" aria-hidden="true">
      <svg viewBox="0 0 32 32" shapeRendering="crispEdges">
        {/* Stone ring */}
        <rect x="8" y="24" width="16" height="4" fill="#6b5e54" />
        <rect x="6" y="22" width="4" height="4" fill="#857568" />
        <rect x="22" y="22" width="4" height="4" fill="#52473f" />
        <rect x="10" y="26" width="12" height="3" fill="#463c35" />
        <rect x="13" y="27" width="6" height="2" fill="#706257" />
        {/* Logs */}
        <rect x="9" y="20" width="14" height="3" fill="#5c351e" />
        <rect x="10" y="21" width="12" height="2" fill="#3f2212" />
        <rect x="11" y="18" width="10" height="3" fill="#754324" />
        <rect x="14" y="19" width="4" height="2" fill="#4e2b16" />
        {/* Outer flame */}
        <g className="wolfFlameOuter">
          <rect x="12" y="14" width="8" height="7" fill="#e85d1a" />
          <rect x="10" y="16" width="12" height="4" fill="#e85d1a" />
          <rect x="14" y="10" width="4" height="5" fill="#f07818" />
          <rect x="13" y="12" width="6" height="4" fill="#f07818" />
          <rect x="15" y="7" width="2" height="3" fill="#ff9d2e" />
        </g>
        {/* Inner flame */}
        <g className="wolfFlameInner">
          <rect x="13" y="15" width="6" height="5" fill="#ffc233" />
          <rect x="14" y="12" width="4" height="4" fill="#ffc233" />
          <rect x="14" y="16" width="4" height="3" fill="#fff2a6" />
          <rect x="15" y="14" width="2" height="2" fill="#fffbe0" />
        </g>
        {/* Sparks */}
        <rect className="wolfSpark wolfSpark1" x="11" y="9" width="1" height="1" fill="#ffd26a" />
        <rect className="wolfSpark wolfSpark2" x="20" y="7" width="1" height="1" fill="#ff9d2e" />
        <rect className="wolfSpark wolfSpark3" x="16" y="4" width="1" height="1" fill="#fff2a6" />
      </svg>
    </div>
  )
}

const HAIR = ['#1d1826', '#4a2b1c', '#7d4a26', '#c88d3a', '#35436e', '#7e2a49', '#2b5e4a', '#a8b0bf']
const SKIN = ['#f6d2b6', '#eac09d', '#d89d74', '#b87a52', '#ffe0c8']
const SHIRT = ['#4d67a8', '#b84b58', '#4d9b6f', '#c28b3b', '#7b52a1', '#3b8c9c', '#b5633c', '#5e6b7a']
const BG = ['#2b3150', '#312b4a', '#263a45', '#3e2d3b', '#2b3d35', '#3b3528']

function hashStr(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function PlayerAvatar({ name = '', index = 0, isBot = false, dead = false }) {
  const h = hashStr(name + ':' + index)
  const hair = HAIR[h % HAIR.length]
  const skin = SKIN[(h >>> 4) % SKIN.length]
  const shirt = SHIRT[(h >>> 8) % SHIRT.length]
  const bg = BG[(h >>> 12) % BG.length]

  return (
    <div className={'wolfAvatar' + (dead ? ' is-dead' : '')} aria-hidden="true">
      <svg viewBox="0 0 16 16" shapeRendering="crispEdges">
        <rect width="16" height="16" fill={dead ? '#1d1f2b' : bg} />
        {isBot ? (
          <>
            <rect x="7" y="1" width="2" height="2" fill="#9ea8c4" />
            <rect x="6" y="0" width="4" height="1" fill="#ffcf6b" />
            <rect x="3" y="3" width="10" height="8" fill="#cbd5e1" />
            <rect x="4" y="4" width="8" height="6" fill="#94a3b8" />
            <rect x="4" y="5" width="8" height="3" fill="#1e293b" />
            <rect x="5" y="6" width="2" height="1" fill={dead ? '#64748b' : '#38bdf8'} />
            <rect x="9" y="6" width="2" height="1" fill={dead ? '#64748b' : '#38bdf8'} />
            <rect x="6" y="9" width="4" height="1" fill="#334155" />
            <rect x="4" y="12" width="8" height="4" fill={shirt} />
            <rect x="6" y="12" width="4" height="2" fill="#475569" />
          </>
        ) : (
          <>
            {/* Hair back */}
            <rect x="3" y="2" width="10" height="6" fill={hair} />
            {/* Face */}
            <rect x="4" y="4" width="8" height="6" fill={skin} />
            {/* Hair fringe */}
            <rect x="3" y="2" width="10" height="2" fill={hair} />
            {h % 2 === 0 && <rect x="3" y="4" width="1" height="4" fill={hair} />}
            {h % 2 === 0 && <rect x="12" y="4" width="1" height="4" fill={hair} />}
            {/* Eyes */}
            <rect x="5" y="6" width="2" height="2" fill="#1a1a2e" />
            <rect x="9" y="6" width="2" height="2" fill="#1a1a2e" />
            <rect x="5" y="6" width="1" height="1" fill="#ffffff" />
            <rect x="9" y="6" width="1" height="1" fill="#ffffff" />
            {/* Mouth */}
            <rect x="7" y="9" width="2" height="1" fill="#b46a55" />
            {/* Body */}
            <rect x="3" y="11" width="10" height="5" fill={shirt} />
            <rect x="6" y="11" width="4" height="2" fill="#f1e9d2" />
          </>
        )}
        {dead && (
          <>
            <rect width="16" height="16" fill="#0d111a" opacity="0.58" />
            <rect x="4" y="3" width="8" height="7" fill="#d8dee9" />
            <rect x="5" y="10" width="6" height="3" fill="#d8dee9" />
            <rect x="5" y="5" width="2" height="2" fill="#1b1e2e" />
            <rect x="9" y="5" width="2" height="2" fill="#1b1e2e" />
            <rect x="7" y="8" width="2" height="1" fill="#1b1e2e" />
          </>
        )}
      </svg>
    </div>
  )
}

function RoleSvg({ role }) {
  switch (role) {
    case 'wolf':
      return (
        <>
          <rect width="24" height="34" fill="#18202c" />
          <rect y="20" width="24" height="14" fill="#23302b" />
          <rect x="2" y="17" width="20" height="5" fill="#1b2621" />
          <rect x="5" y="14" width="12" height="10" fill="#3a2f28" />
          <rect x="6" y="11" width="7" height="6" fill="#4f4036" />
          <rect x="6" y="8" width="2" height="3" fill="#4f4036" />
          <rect x="11" y="9" width="2" height="2" fill="#4f4036" />
          <rect x="4" y="14" width="4" height="2" fill="#2b221d" />
          <rect x="7" y="12" width="1" height="1" fill="#ffd447" />
          <rect x="10" y="12" width="1" height="1" fill="#ffd447" />
          <rect x="14" y="21" width="6" height="3" fill="#2c231e" />
        </>
      )
    case 'alpha':
      return (
        <>
          <rect width="24" height="34" fill="#1a122e" />
          <rect x="14" y="3" width="6" height="6" fill="#e879f9" />
          <rect x="15" y="4" width="4" height="4" fill="#fae8ff" />
          <rect x="6" y="14" width="12" height="20" fill="#231936" />
          <rect x="8" y="8" width="8" height="8" fill="#181226" />
          <rect x="8" y="5" width="2" height="4" fill="#181226" />
          <rect x="14" y="5" width="2" height="4" fill="#181226" />
          <rect x="10" y="11" width="1" height="1" fill="#f43f5e" />
          <rect x="13" y="11" width="1" height="1" fill="#f43f5e" />
          <rect x="11" y="18" width="2" height="2" fill="#c084fc" />
          <rect x="9" y="22" width="2" height="2" fill="#a855f7" />
        </>
      )
    case 'white':
      return (
        <>
          <rect width="24" height="34" fill="#24293e" />
          <rect x="5" y="6" width="14" height="28" fill="#463a6b" />
          <rect x="7" y="8" width="10" height="10" fill="#1e1b2e" />
          <rect x="8" y="10" width="8" height="8" fill="#cbd5e1" />
          <rect x="9" y="12" width="2" height="1" fill="#38bdf8" />
          <rect x="13" y="12" width="2" height="1" fill="#38bdf8" />
          <rect x="11" y="14" width="2" height="2" fill="#475569" />
          <rect x="7" y="19" width="10" height="15" fill="#94a3b8" />
        </>
      )
    case 'seer':
      return (
        <>
          <rect width="24" height="34" fill="#9cb5c4" />
          <rect y="22" width="24" height="12" fill="#708b9e" />
          <rect x="5" y="14" width="14" height="20" fill="#2b4f78" />
          <rect x="7" y="6" width="10" height="9" fill="#5e7a94" />
          <rect x="8" y="8" width="8" height="6" fill="#ecc4a1" />
          <rect x="8" y="12" width="8" height="5" fill="#b8c4cf" />
          <rect x="9" y="10" width="1" height="1" fill="#1e293b" />
          <rect x="14" y="10" width="1" height="1" fill="#1e293b" />
          <rect x="9" y="18" width="6" height="6" fill="#e0f2fe" />
          <rect x="10" y="19" width="3" height="2" fill="#ffffff" />
          <rect x="18" y="14" width="2" height="20" fill="#4a3121" />
        </>
      )
    case 'guard':
      return (
        <>
          <rect width="24" height="34" fill="#364a66" />
          <rect x="4" y="24" width="16" height="10" fill="#3b5e38" />
          <rect x="7" y="14" width="10" height="14" fill="#64748b" />
          <rect x="8" y="5" width="8" height="9" fill="#94a3b8" />
          <rect x="9" y="8" width="6" height="5" fill="#e6b895" />
          <rect x="10" y="10" width="1" height="1" fill="#1e293b" />
          <rect x="13" y="10" width="1" height="1" fill="#1e293b" />
          <rect x="10" y="12" width="4" height="1" fill="#6b4423" />
          <rect x="3" y="15" width="7" height="10" fill="#1d4ed8" />
          <rect x="4" y="16" width="5" height="8" fill="#2563eb" />
          <rect x="6" y="17" width="1" height="6" fill="#facc15" />
          <rect x="4" y="19" width="5" height="1" fill="#facc15" />
          <rect x="19" y="5" width="1" height="24" fill="#94a3b8" />
          <rect x="18" y="3" width="3" height="3" fill="#e2e8f0" />
        </>
      )
    case 'cupid':
      return (
        <>
          <rect width="24" height="34" fill="#3f334a" />
          <rect x="2" y="10" width="6" height="10" fill="#f8fafc" />
          <rect x="16" y="10" width="6" height="10" fill="#f8fafc" />
          <rect x="8" y="6" width="8" height="4" fill="#facc15" />
          <rect x="9" y="9" width="6" height="6" fill="#f3c6a5" />
          <rect x="10" y="11" width="1" height="1" fill="#1e293b" />
          <rect x="13" y="11" width="1" height="1" fill="#1e293b" />
          <rect x="8" y="15" width="8" height="19" fill="#e11d48" />
          <rect x="10" y="15" width="4" height="8" fill="#fb7185" />
          <rect x="5" y="13" width="14" height="2" fill="#f59e0b" />
        </>
      )
    case 'witch':
      return (
        <>
          <rect width="24" height="34" fill="#1e1c28" />
          <rect x="6" y="16" width="12" height="18" fill="#2d2938" />
          <rect x="9" y="10" width="6" height="6" fill="#9ca3af" />
          <rect x="6" y="8" width="12" height="2" fill="#181622" />
          <rect x="8" y="4" width="8" height="4" fill="#272436" />
          <rect x="10" y="2" width="4" height="2" fill="#272436" />
          <rect x="3" y="18" width="4" height="5" fill="#22c55e" />
          <rect x="17" y="18" width="4" height="5" fill="#a855f7" />
        </>
      )
    case 'hunter':
      return (
        <>
          <rect width="24" height="34" fill="#26332c" />
          <rect y="24" width="24" height="10" fill="#1d2820" />
          <rect x="7" y="15" width="10" height="14" fill="#4f6b3c" />
          <rect x="8" y="8" width="8" height="7" fill="#e5b892" />
          <rect x="6" y="6" width="12" height="3" fill="#3f4d28" />
          <rect x="14" y="4" width="3" height="2" fill="#dc2626" />
          <rect x="10" y="10" width="1" height="1" fill="#1e293b" />
          <rect x="13" y="10" width="1" height="1" fill="#1e293b" />
          <rect x="16" y="10" width="2" height="18" fill="#6b4423" />
          <rect x="18" y="12" width="1" height="14" fill="#cbd5e1" />
        </>
      )
    case 'girl':
      return (
        <>
          <rect width="24" height="34" fill="#2b2640" />
          <rect x="6" y="15" width="12" height="19" fill="#be123c" />
          <rect x="8" y="7" width="8" height="8" fill="#f6d2b6" />
          <rect x="6" y="5" width="12" height="3" fill="#5c3317" />
          <rect x="6" y="8" width="2" height="7" fill="#5c3317" />
          <rect x="16" y="8" width="2" height="7" fill="#5c3317" />
          <rect x="9" y="10" width="2" height="2" fill="#1e293b" />
          <rect x="13" y="10" width="2" height="2" fill="#1e293b" />
          <rect x="9" y="10" width="1" height="1" fill="#ffffff" />
          <rect x="13" y="10" width="1" height="1" fill="#ffffff" />
          <rect x="10" y="21" width="4" height="4" fill="#fde047" />
        </>
      )
    case 'elder':
      return (
        <>
          <rect width="24" height="34" fill="#2a2836" />
          <rect x="6" y="15" width="12" height="19" fill="#5c4033" />
          <rect x="8" y="7" width="8" height="7" fill="#e6b895" />
          <rect x="7" y="5" width="10" height="3" fill="#cbd5e1" />
          <rect x="8" y="13" width="8" height="7" fill="#e2e8f0" />
          <rect x="10" y="10" width="1" height="1" fill="#1e293b" />
          <rect x="13" y="10" width="1" height="1" fill="#1e293b" />
          <rect x="18" y="12" width="2" height="22" fill="#3f281a" />
        </>
      )
    case 'fool':
      return (
        <>
          <rect width="24" height="34" fill="#2c1e38" />
          <rect x="6" y="15" width="6" height="19" fill="#e11d48" />
          <rect x="12" y="15" width="6" height="19" fill="#facc15" />
          <rect x="8" y="8" width="8" height="7" fill="#f3c6a5" />
          <rect x="6" y="4" width="6" height="4" fill="#e11d48" />
          <rect x="12" y="4" width="6" height="4" fill="#facc15" />
          <rect x="5" y="4" width="2" height="2" fill="#fde047" />
          <rect x="17" y="4" width="2" height="2" fill="#f43f5e" />
          <rect x="10" y="11" width="1" height="1" fill="#1e293b" />
          <rect x="13" y="11" width="1" height="1" fill="#1e293b" />
          <rect x="10" y="13" width="4" height="1" fill="#b91c1c" />
        </>
      )
    case 'bear':
      return (
        <>
          <rect width="24" height="34" fill="#1f2e26" />
          <rect x="4" y="14" width="16" height="16" fill="#5c3a21" />
          <rect x="6" y="8" width="12" height="8" fill="#6b4423" />
          <rect x="5" y="6" width="3" height="3" fill="#4e2e16" />
          <rect x="16" y="6" width="3" height="3" fill="#4e2e16" />
          <rect x="9" y="11" width="6" height="4" fill="#a87952" />
          <rect x="9" y="10" width="1" height="1" fill="#111827" />
          <rect x="14" y="10" width="1" height="1" fill="#111827" />
          <rect x="11" y="12" width="2" height="1" fill="#1e1510" />
        </>
      )
    case 'fox':
      return (
        <>
          <rect width="24" height="34" fill="#1e2436" />
          <rect x="6" y="16" width="12" height="14" fill="#ea580c" />
          <rect x="9" y="17" width="6" height="10" fill="#fff7ed" />
          <rect x="7" y="9" width="10" height="7" fill="#f97316" />
          <rect x="7" y="5" width="3" height="4" fill="#c2410c" />
          <rect x="14" y="5" width="3" height="4" fill="#c2410c" />
          <rect x="9" y="11" width="2" height="1" fill="#1e293b" />
          <rect x="13" y="11" width="2" height="1" fill="#1e293b" />
          <rect x="11" y="13" width="2" height="1" fill="#1e293b" />
        </>
      )
    case 'knight':
      return (
        <>
          <rect width="24" height="34" fill="#283044" />
          <rect x="6" y="15" width="12" height="19" fill="#64748b" />
          <rect x="8" y="6" width="8" height="9" fill="#94a3b8" />
          <rect x="9" y="9" width="6" height="2" fill="#0f172a" />
          <rect x="10" y="2" width="4" height="4" fill="#dc2626" />
          <rect x="18" y="10" width="2" height="18" fill="#e2e8f0" />
          <rect x="16" y="20" width="6" height="2" fill="#f59e0b" />
        </>
      )
    case 'robber':
      return (
        <>
          <rect width="24" height="34" fill="#1a1c29" />
          <rect x="6" y="15" width="12" height="19" fill="#1e293b" />
          <rect x="8" y="7" width="8" height="8" fill="#334155" />
          <rect x="9" y="10" width="6" height="2" fill="#e6b895" />
          <rect x="10" y="10" width="1" height="1" fill="#0f172a" />
          <rect x="13" y="10" width="1" height="1" fill="#0f172a" />
          <rect x="15" y="18" width="6" height="7" fill="#d97706" />
        </>
      )
    case 'trouble':
      return (
        <>
          <rect width="24" height="34" fill="#2a1f3d" />
          <rect x="5" y="16" width="14" height="18" fill="#6d28d9" />
          <rect x="8" y="8" width="8" height="7" fill="#f6d2b6" />
          <rect x="6" y="5" width="12" height="4" fill="#a855f7" />
          <rect x="4" y="12" width="3" height="3" fill="#facc15" />
          <rect x="17" y="10" width="3" height="3" fill="#38bdf8" />
          <rect x="10" y="10" width="1" height="1" fill="#1e293b" />
          <rect x="13" y="10" width="1" height="1" fill="#1e293b" />
        </>
      )
    default:
      return (
        <>
          <rect width="24" height="34" fill="#263445" />
          <rect y="23" width="24" height="11" fill="#35523b" />
          <rect x="7" y="15" width="10" height="14" fill="#4f6d8c" />
          <rect x="8" y="7" width="8" height="8" fill="#e8be9e" />
          <rect x="7" y="5" width="10" height="3" fill="#6b4423" />
          <rect x="10" y="10" width="1" height="1" fill="#1e293b" />
          <rect x="13" y="10" width="1" height="1" fill="#1e293b" />
        </>
      )
  }
}

export function RoleArt({ role }) {
  return (
    <svg className="wolfRoleSvg" viewBox="0 0 24 34" shapeRendering="crispEdges" aria-hidden="true">
      <RoleSvg role={role} />
    </svg>
  )
}

// Bìa rừng quanh làng, vẽ bằng ô vuông. Vị trí cố định nên không nhảy khi vẽ lại.
const rand = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x) }
const TREES = Array.from({ length: 64 }, (_, i) => {
  const t = i / 64 * 2 * Math.PI, far = 1 + rand(i) * .16
  return [Math.round(160 + 158 * far * Math.cos(t)), Math.round(100 + 98 * far * Math.sin(t)), 9 + Math.floor(rand(i + 99) * 8), i % 3]
}).sort((a, b) => a[1] - b[1])
const TUFTS = Array.from({ length: 46 }, (_, i) => [Math.round(35 + rand(i + 300) * 250), Math.round(28 + rand(i + 400) * 145), 2 + Math.floor(rand(i + 500) * 4)])
const FLIES = [[70, 40], [250, 52], [286, 120], [48, 128], [210, 172], [110, 178], [236, 24]]

export function Scene() {
  return (
    <svg className="wolfScene" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges" aria-hidden="true">
      <rect className="wolfGrass" width="320" height="200" />
      <path className="wolfGround" d="M70 24h60v-6h70v6h50v10h24v16h14v30h8v44h-10v22h-18v14h-34v10h-52v8h-66v-8h-40v-10h-30v-16h-16v-26h-8v-42h10v-28h16v-16h22z" />
      <path className="wolfPath" d="M186 0h22v14h-6v18h-10v20h-12v-24h6zM72 74h18v10h10v26h-8v16h-20v-10h-8v-26h8zM206 104h22v12h8v10h-28v-8h-8v-14zM126 150h30v10h-8v8h-26v-10h4z" />
      {TUFTS.map(([x, y, w], i) => <rect key={i} className="wolfTuft" x={x} y={y} width={w} height="1" />)}
      {TREES.map(([x, y, r, kind], i) => <g key={i} className={'wolfTree wolfTree' + kind}>
        <rect x={x - r} y={y - r * .5} width={r * 2} height={r} />
        <rect x={x - r * .7} y={y - r * .9} width={r * 1.4} height={r * 1.7} />
        <rect className="wolfLeaf" x={x - r * .5} y={y - r * .7} width={r * .5} height="2" />
        <rect className="wolfLeaf" x={x + r * .1} y={y - r * .3} width={r * .4} height="2" />
      </g>)}
      {[[18, 160], [32, 163], [25, 176]].map(([x, y]) => <g key={x}>
        <rect x={x} y={y + 1} width="8" height="9" fill="#39414f" />
        <rect x={x + 1} y={y} width="6" height="2" fill="#4d5667" />
        <rect x={x + 2} y={y + 4} width="4" height="1" fill="#252b36" />
      </g>)}
      {[[276, 58], [284, 104], [40, 52], [244, 158]].map(([x, y]) => <g key={x}>
        <rect x={x} y={y} width="7" height="5" fill="#333b4a" /><rect x={x + 1} y={y} width="4" height="1" fill="#4a5366" />
      </g>)}
      <rect className="wolfFog" x="-20" y="38" width="240" height="10" />
      <rect className="wolfFog" x="120" y="146" width="240" height="12" />
      {FLIES.map(([x, y], i) => <rect key={i} className="wolfFly" style={{ animationDelay: i * -.7 + 's' }} x={x} y={y} width="1.4" height="1.4" />)}
    </svg>
  )
}
