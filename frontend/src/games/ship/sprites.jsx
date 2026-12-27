import React from 'react'
import { fleets } from './rules.mjs'

const names = ['Tàu sân bay','Thiết giáp hạm','Tàu tuần dương','Tàu ngầm','Tàu tuần tra','Soái hạm']
// The six-cell flagship of the 12×12 fleet comes last.
export const kindOf = (index,size) => fleets[size][index]===6 ? 5 : (index+10-fleets[size].length)%5
export const shipName = (index,size) => names[kindOf(index,size)]

const box = list => list.map(([x,y,w,h])=>`M${x} ${y}h${w}v${h}h${-w}z`).join('')

// One rectangle per pixel row gives the hull a stepped bow (right) and stern (left).
function hull(length,top,bottom,bow,stern) {
  const width = length*16, middle = (top+bottom)/2, half = (bottom-top)/2
  return Array.from({length:bottom-top+1},(_,row)=>{
    const slope = Math.abs(top+row-middle)/half
    const x = 2+Math.round(stern*slope**2)
    return [x,top+row,width-2-Math.round(bow*slope)-x,1]
  })
}
const grow = rows => rows.flatMap(([x,y,w,h])=>[[x-1,y,w+2,h],[x,y-1,w,h+2]])

const gun = x => <g key={x}>
  <path fill="#201d35" d={box([[x-1,4,8,8],[x+6,5,7,2],[x+6,9,7,2]])}/>
  <path fill="#f4f0ff" d={box([[x,5,6,6]])}/><path fill="#a59aba" d={box([[x,9,6,2],[x+6,6,6,1],[x+6,10,6,1]])}/>
</g>
const bridge = (x,w) => <g>
  <path fill="#201d35" d={box([[x-1,3,w+2,10]])}/><path fill="#fffdf6" d={box([[x,4,w,8]])}/>
  <path fill="#57caff" d={box([[x+w-3,5,2,6]])}/><path fill="#554e69" d={box([[x+2,6,4,4]])}/>
</g>

const designs = [
  {length:5,hull:[1,14,11,2],color:'#7650d8',light:'#b49aff',deck:<>
    <path fill="#f3f5f6" d={box([8,16,24,32,40,48,56].map((x,i)=>[x,10-Math.floor(i/2),4,1]))}/>
    <path fill="#f6c453" d={box([[50,8,20,1]])}/>
    <path fill="#dce7ee" d={box([[30,11,6,1],[32,10,2,3],[40,11,6,1],[42,10,2,3],[54,6,6,1],[56,4,2,5],[62,6,6,1],[64,4,2,5]])}/>
    <path fill="#201d35" d={box([[17,2,17,4]])}/><path fill="#b9c6d0" d={box([[18,2,15,3]])}/><path fill="#57caff" d={box([[28,3,3,1]])}/>
  </>},
  {length:4,hull:[2,13,15,2],color:'#f2bd2c',light:'#ffe88a',deck:<>
    <path fill="#0004" d={box([[6,5,12,1],[5,10,14,1],[44,5,10,1],[44,10,10,1]])}/>
    <path fill="#0002" d={box([[21,3,20,10]])}/>{gun(7)}{bridge(24,13)}{gun(41)}
  </>},
  {length:3,hull:[2,13,13,2],color:'#f0587c',light:'#ff9fb3',deck:<>
    {gun(4)}{bridge(18,11)}<path fill="#3a4854" d={box([[11,12,3,1],[31,11,6,1]])}/>{gun(30)}
  </>},
  {length:3,hull:[3,12,6,7],color:'#38325f',light:'#7467ad',deck:<>
    <path fill="#0005" d={box([[2,2,3,12],[8,8,30,1]])}/><path fill="#5d6c78" d={box([[21,5,11,6]])}/>
    <path fill="#201d35" d={box([[23,6,7,4]])}/><path fill="#b9c6d0" d={box([[27,7,2,1]])}/>
  </>},
  {length:2,hull:[3,12,9,1],color:'#2fae83',light:'#83edbd',deck:<>
    {bridge(9,9)}<path fill="#201d35" d={box([[20,6,4,4],[23,7,5,2]])}/><path fill="#5d6c78" d={box([[4,5,3,6]])}/>
  </>},
  {length:6,hull:[1,14,16,3],color:'#3d2f73',light:'#ffda50',deck:<>
    <path fill="#ffda50" d={box([[8,3,62,1],[8,12,62,1]])}/>{gun(6)}{gun(22)}{bridge(38,16)}{gun(58)}
    <path fill="#c4164b" d={box([[43,1,7,3]])}/>
  </>}
]

// Hull and highlight colours for each kind of ship. The classic colours are part of the designs.
const paints = {
  navy:[['#5c7391','#b5c7dc'],['#7d93ac','#d0ddea'],['#47617f','#9db5cf'],['#2f4159','#6f8aa8'],['#6c8f9c','#bcd8e0'],['#3b5270','#9db5cf']],
  sunset:[['#d9486e','#ff9db0'],['#f28a3c','#ffd09a'],['#b33f8c','#ee9bd2'],['#6a3275','#b57ac0'],['#f2b441','#ffe6a3'],['#8a2f6b','#ffd09a']],
  candy:[['#ff8fc0','#ffd4e7'],['#6fcff0','#ccf2ff'],['#b58cf5','#e6d6ff'],['#ff7a8a','#ffc6cc'],['#7fdcae','#d2f8e4'],['#ff9ed0','#fff0f7']],
  night:[['#2b2750','#7444eb'],['#33305c','#57caff'],['#2b2750','#ff6484'],['#1d1a38','#83edbd'],['#33305c','#ffda50'],['#2b2750','#57caff']],
  gold:[['#e0a81e','#fff0a8'],['#f0c040','#fff6cc'],['#cf9416','#ffe07a'],['#a8740f','#f3c64f'],['#f5cf5c','#fffbe0'],['#d99a12','#fff6cc']],
  coral:[['#ff7f6b','#ffd0c4'],['#25a7a0','#a8efe6'],['#ff9f7a','#ffe0cf'],['#1f6f86','#7fd3e0'],['#ffc2a1','#fff0e4'],['#e8604f','#ffcbb8']]
}

export function Ship({kind,down,look='',skin}) {
  const {length,hull:[top,bottom,bow,stern],deck} = designs[kind]
  const [color,light] = paints[skin]?.[kind] || [designs[kind].color,designs[kind].light]
  const rows = hull(length,top,bottom,bow,stern), long = length*16
  return <svg className={'ship-sprite '+look} viewBox={down ? `0 0 16 ${long}` : `0 0 ${long} 16`} shapeRendering="crispEdges" aria-hidden="true">
    <g transform={down ? `translate(0 ${long}) rotate(-90)` : undefined}>
      <path fill="#201d35" d={box(grow(rows))}/>
      <path fill={color} d={box(rows)}/>
      <path fill={light} d={box(rows.slice(0,1).concat(rows.slice(1,-1).map(([x,y,w])=>[x+w-1,y,1,1])))}/>
      <path fill="#0005" d={box(rows.slice(-2))}/>
      {deck}
      {look==='wreck' && <path fill="#14100e" d={box([[long*.3,2,2,5],[long*.3+2,6,2,4],[long*.3+1,10,2,4],[long*.68,2,3,3],[long*.68-2,5,3,5]])}/>}
    </g>
  </svg>
}

export const Splash = () => <svg className="ship-splash" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
  <path fill="#ffffff" d={box([[5,1,6,1],[3,2,2,1],[11,2,2,1],[2,3,1,2],[13,3,1,2],[1,5,1,6],[14,5,1,6],[2,11,1,2],[13,11,1,2],[3,13,2,1],[11,13,2,1],[5,14,6,1]])}/>
  <path fill="#3795cb" d={box([[5,3,6,10],[3,5,10,6],[4,4,8,8]])}/>
  <path fill="#f4fbff" d={box([[6,6,4,4]])}/><path fill="#c5e9fa" d={box([[6,9,4,1]])}/>
</svg>

export const Fire = () => <svg className="ship-fire" viewBox="0 -8 16 24" shapeRendering="crispEdges" aria-hidden="true">
  <g className="smoke" fill="#20262d"><path d={box([[6,-1,5,4],[8,-4,5,4],[5,1,4,3]])}/><path opacity=".55" d={box([[10,-7,4,3],[4,-3,3,3]])}/></g>
  <path fill="#2a1712" d={box([[3,6,10,7],[5,4,6,10]])}/>
  <path fill="#e4482b" d={box([[4,7,3,3],[8,5,3,4],[6,10,5,2],[11,9,1,2]])}/>
  <path fill="#ff9d2e" d={box([[5,8,2,2],[8,7,2,3],[7,10,2,1],[11,6,1,1],[4,5,1,1]])}/>
  <path fill="#ffe27a" d={box([[8,8,1,2],[5,9,1,1]])}/>
</svg>

export const Boom = () => <svg viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
  <path fill="#201d35" d={box([[5,0,6,16],[0,5,16,6],[2,2,12,12]])}/>
  <path fill="#ff6484" d={box([[6,1,4,14],[1,6,14,4],[3,3,10,10]])}/>
  <path fill="#ffda50" d={box([[6,3,4,10],[3,6,10,4],[5,5,6,6]])}/><path fill="#fff" d={box([[6,6,4,4]])}/>
</svg>

export const Crate = () => <svg viewBox="0 0 16 16" shapeRendering="crispEdges" role="img" aria-label="Thùng tiếp tế">
  <path fill="#201d35" d={box([[2,3,12,11]])}/><path fill="#c98a4b" d={box([[3,4,10,9]])}/><path fill="#8f5b3a" d={box([[3,7,10,1],[3,10,10,1]])}/>
  <path fill="#ffda50" d={box([[8,4,2,3],[6,7,4,2],[6,9,2,3]])}/>
</svg>

export const Mine = () => <svg viewBox="0 0 16 16" shapeRendering="crispEdges" role="img" aria-label="Thủy lôi">
  <path fill="#201d35" d={box([[7,1,2,14],[1,7,14,2],[3,3,2,2],[11,3,2,2],[3,11,2,2],[11,11,2,2],[4,4,8,8]])}/>
  <path fill="#554e69" d={box([[5,5,6,6]])}/><path fill="#ff6484" d={box([[7,7,2,2]])}/>
</svg>

export const Guard = () => <svg viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
  <path fill="#201d35" d="M2 2h12v7h-1v2h-2v2H9v1H7v-1H5v-2H3V9H2z"/><path fill="#57caff" d="M3 3h10v6h-1v1h-2v2H8v1H7v-1H6v-2H4V9H3z"/>
  <path fill="#fff" d="M4 4h3v5H4z"/>
</svg>

export function Avatar({name,bot}) {
  let hash = 7
  for (const letter of name) hash = (Math.imul(hash,31)+letter.codePointAt(0))>>>0
  const pick = (list,shift) => list[(hash>>>shift)%list.length]
  const skin = bot ? '#a9bac8' : pick(['#ffdcb8','#f2b98c','#c98a5c','#8f5b3a'],2)
  const hair = bot ? '#54697b' : pick(['#8dc63f','#f05454','#5b3a29','#2c2c3a','#f3c14b','#7a5cd6'],5)
  return <svg className="ship-avatar" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
    <path fill={bot ? '#cfe6f3' : pick(['#ffd5df','#d9e7ff','#fff0c2','#dcf5e4'],9)} d="M0 0h16v16H0z"/>
    <path fill={hair} d={bot ? 'M3 3h10v3H3zM7 0h2v3H7z' : pick(['M2 2h12v12h-2V6H4v8H2z','M3 1h2v1h2V1h3v1h3v5H3z','M3 2h10v5H3z','M2 3h2V1h9v2h1v4H2z'],12)}/>
    <path fill={skin} d="M4 5h8v7H4zM6 12h4v2H6z"/>
    <path fill="#fff" d="M5 7h2v2H5zm4 0h2v2H9z"/><path fill="#1f2433" d="M6 7h1v2H6zm3 0h1v2H9z"/>
    <path fill={bot ? '#3a4b5a' : '#c23b4a'} d="M6 10h4v1H6z"/>
    <path fill={bot ? '#54697b' : pick(['#1f2433','#3566a8','#b8445f','#f0ce6a'],15)} d="M3 14h10v2H3z"/>
  </svg>
}
