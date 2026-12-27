import React, { useEffect, useRef, useState } from 'react'
import { cellsOf, fleets } from './rules.mjs'
import { Boom, Fire, Ship, Splash, kindOf, shipName } from './sprites'

export function place(at,down,length,size) {
  const unit = 100/size
  return {left:at%size*unit+'%',top:Math.floor(at/size)*unit+'%',
    width:(down ? 1 : length)*unit+'%',height:(down ? length : 1)*unit+'%'}
}

// Deterministic pixel water, shared by all boards.
let seed = 11
const random = n => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296*n|0
const patches = (count,color,w,h) => `<path fill="${color}" d="${Array.from({length:count},()=>{
  const width = w+random(w*2)
  return `M${random(160)} ${random(160)}h${width}v${h+random(h*2)}h-${width}z`
}).join('')}"/>`
const water = 'url("data:image/svg+xml,'+encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" shape-rendering="crispEdges"><path fill="#8ed8f5" d="M0 0h160v160H0z"/>'+
  patches(34,'#7bcbed',10,6)+patches(30,'#a4e2f9',9,5)+patches(30,'#7bcbed',4,2)+patches(38,'#ffffff',2,1)+'</svg>')+'")'

// Shells come from the other board: beside it on wide screens, above or below it on phones.
function Shell({own,cell,size}) {
  const column = cell%size, row = Math.floor(cell/size)
  return <div className="ship-spot ship-shell" style={{...place(cell,false,1,size),
    '--across':own ? -column-3 : size-column+2,'--along':own ? -row-3 : size-row+2}}><i/></div>
}

function Impact({impact:{own,cell,kind,combo,ship},size}) {
  const row = Math.floor(cell/size), unit = 100/size
  const cells = ship ? cellsOf(ship,fleets[size][ship.index],size) : kind==='hit' ? [cell] : []
  return <>
    {cells.map((c,i)=><div key={c} className="ship-spot ship-boom" style={{...place(c,false,1,size),'--delay':i*90+'ms'}}><Boom/></div>)}
    {combo>1 && <b className="ship-combo" style={{left:Math.max(20,Math.min(80,(cell%size+.5)*unit))+'%',
      top:(row ? row-.6 : row+1.6)*unit+'%'}}>Combo ×{combo}</b>}
    {ship && <strong className="ship-sunk" role="status" style={{top:row<size/2 ? '72%' : '28%'}}>
      {own ? shipName(ship.index,size)+' của bạn đã chìm!' : 'Đã hạ '+shipName(ship.index,size)+'!'}</strong>}
  </>
}

export default function Board({size,label,report,ships=[],last,shell,impact,onShot,disabled,children}) {
  const sunk = report?.sunk || []
  const drawn = ships.map((ship,index)=>({...ship,index})).filter(ship=>!sunk.some(s=>s.index===ship.index))
  const name = cell => 'Hàng '+(Math.floor(cell/size)+1)+', cột '+(cell%size+1)
  const board = useRef(null)
  // The first press aims, a second press on the same cell fires.
  const [aim,setAim] = useState(-1)
  useEffect(()=>{if (disabled) setAim(-1)},[disabled])
  function press(cell) {
    if (cell!==aim) return setAim(cell)
    setAim(-1)
    onShot(cell)
  }
  useEffect(()=>{
    if (!impact || impact.kind==='miss' || matchMedia('(prefers-reduced-motion:reduce)').matches) return
    const far = impact.kind==='sunk' ? 7 : 3
    board.current.animate([0,-1,.8,-.6,.4,0].map((x,i)=>({transform:`translate(${x*far}px,${(i%2 ? .5 : -.4)*x*far}px)`})),
      {duration:impact.kind==='sunk' ? 480 : 240})
  },[impact])
  return <div ref={board} className={'ship-board'+(onShot && !disabled ? ' aiming' : '')} role="group" aria-label={label}
    style={{'--size':size,'--water':water}}>
    {[...drawn,...sunk].map(ship=>{
      const wreck = sunk.includes(ship)
      return <div key={ship.index} className="ship-spot" style={place(ship.at,ship.down,fleets[size][ship.index],size)}>
        <Ship kind={kindOf(ship.index,size)} down={ship.down} look={wreck ? 'wreck' : onShot ? 'ghost' : ''}/>
      </div>
    })}
    {report?.shots.map(cell=><div key={cell} className="ship-spot mark" style={place(cell,false,1,size)}>
      {report.hits.includes(cell) ? <Fire/> : <Splash/>}
    </div>)}
    {last>=0 && <div key={'last'+last} className="ship-spot latest" style={place(last,false,1,size)}/>}
    {onShot && <div className="ship-cells">{Array.from({length:size*size},(_,cell)=>{
      const shot = report.shots.includes(cell)
      return <button key={cell} disabled={disabled || shot} className={cell===aim ? 'aimed' : ''} onClick={()=>press(cell)}
        aria-label={name(cell)+(cell===aim ? ', đang ngắm, nhấn lại để bắn' : shot ? report.hits.includes(cell) ? ', trúng' : ', trượt' : '')}/>
    })}</div>}
    {shell && <Shell key={shell.id} {...shell} size={size}/>}
    {impact && <Impact key={impact.id} impact={impact} size={size}/>}
    {children}
  </div>
}
