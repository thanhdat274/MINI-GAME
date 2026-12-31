import {calmMode} from '../../feedback.mjs'
import React, { useEffect, useRef, useState } from 'react'
import { bombArea, cellsOf, crateEnergy, fleets, radarArea } from './rules.mjs'
import { Boom, Crate, Fire, Guard, Mine, Ship, Splash, kindOf, shipName } from './sprites'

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
function Shell({own,cell,size,count,blocked}) {
  const column = cell%size, row = Math.floor(cell/size)
  return <div className={'ship-spot ship-shell'+(count ? ' bomb' : '')} style={{...place(cell,false,1,size),
    '--across':own ? -column-3 : size-column+2,'--along':own ? -row-3 : size-row+2}}><i/></div>
}

function Impact({impact:{own,cell,kind,combo,ships,struck,found=[]},size}) {
  const row = Math.floor(cell/size), unit = 100/size
  const cells = [...new Set([...ships.flatMap(ship=>cellsOf(ship,fleets[size][ship.index],size)),...struck])]
  const sunk = ships.map(ship=>shipName(ship.index,size)).join(' và ')
  const note = kind==='shield' ? own ? 'Khiên của bạn đã chặn!' : 'Khiên đối thủ đã chặn!' :
    sunk ? own ? sunk+' của bạn đã chìm!' : 'Đã hạ '+sunk+'!' :
    found.map(item=>item.kind==='crate' ? `Thùng tiếp tế: ${own ? 'đối thủ ' : ''}+${crateEnergy} năng lượng` : own ? 'Đối thủ trúng thủy lôi!' : 'Trúng thủy lôi, mất lượt kế!').join(' · ')
  return <>
    {cells.map((c,i)=><div key={c} className="ship-spot ship-boom" style={{...place(c,false,1,size),'--delay':i*90+'ms'}}><Boom/></div>)}
    {combo>1 && <b className="ship-combo" style={{left:Math.max(20,Math.min(80,(cell%size+.5)*unit))+'%',
      top:(row ? row-.6 : row+1.6)*unit+'%'}}>Combo ×{combo}</b>}
    {kind==='shield' && <div className="ship-spot ship-guard" style={place(cell,false,1,size)}><Guard/></div>}
    {note && <strong className="ship-sunk" role="status" style={{top:row<size/2 ? '72%' : '28%'}}>{note}</strong>}
  </>
}

export default function Board({size,label,report,ships=[],last,shell,impact,onShot,disabled,tool,skin,children}) {
  const sunk = report?.sunk || []
  const drawn = ships.map((ship,index)=>({...ship,index})).filter(ship=>!sunk.some(s=>s.index===ship.index))
  const items = new Map((report?.items || []).map(item=>[item.cell,item.kind]))
  const name = cell => 'Hàng '+(Math.floor(cell/size)+1)+', cột '+(cell%size+1)
  const board = useRef(null)
  // The first press aims, a second press on the same cell fires.
  const [aim,setAim] = useState(-1)
  useEffect(()=>{setAim(-1)},[disabled,tool])
  const aimed = aim<0 ? [] : tool==='radar' ? radarArea(aim,size) : tool==='bomb' ? bombArea(aim,size) : [aim]
  const blocked = (report?.blocks || []).filter(b=>!b.bomb && !report.shots.includes(b.cell)).map(b=>b.cell)
  function press(cell) {
    if (cell!==aim) return setAim(cell)
    setAim(-1)
    onShot(cell)
  }
  function onGridKey(e,cell) {
    const step = {ArrowLeft:-1,ArrowRight:1,ArrowUp:-size,ArrowDown:size}[e.key]
    if (step !== undefined) {
      e.preventDefault()
      const next = cell + step
      if (next >= 0 && next < size * size && (step !== -1 || cell % size > 0) && (step !== 1 || cell % size < size - 1)) {
        setAim(next)
        e.currentTarget.parentElement?.children[next]?.focus()
      }
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      press(cell)
    }
  }
  useEffect(()=>{
    if (!impact || ['miss','shield'].includes(impact.kind) || calmMode()) return
    const far = impact.kind==='sunk' ? 7 : 3
    board.current.animate([0,-1,.8,-.6,.4,0].map((x,i)=>({transform:`translate(${x*far}px,${(i%2 ? .5 : -.4)*x*far}px)`})),
      {duration:impact.kind==='sunk' ? 480 : 240})
  },[impact])
  return <div ref={board} className={'ship-board'+(onShot && !disabled ? ' aiming' : '')} role="group" aria-label={label}
    style={{'--size':size,'--water':water}}>
    {[...drawn,...sunk].map(ship=>{
      const wreck = sunk.includes(ship)
      return <div key={ship.index} className="ship-spot" style={place(ship.at,ship.down,fleets[size][ship.index],size)}>
        <Ship kind={kindOf(ship.index,size)} skin={skin} down={ship.down} look={wreck ? 'wreck' : onShot ? 'ghost' : ''}/>
      </div>
    })}
    {report?.shots.map(cell=><div key={cell} className="ship-spot mark" style={place(cell,false,1,size)}>
      {report.hits.includes(cell) ? <Fire/> : items.has(cell) ? <span className="ship-item">{items.get(cell)==='crate' ? <Crate/> : <Mine/>}</span> : <Splash/>}
    </div>)}
    {[...new Set(blocked)].map(cell=><div key={'b'+cell} className="ship-spot blocked" style={place(cell,false,1,size)}><Guard/></div>)}
    {[...new Map(report?.scans?.map(scan=>[scan.cell,scan])).values()].map(({cell,left})=>{
      const area = place(radarArea(cell,size)[0],false,3,size)
      return <div key={'r'+cell} className={'ship-spot ship-scan'+(left ? '' : ' empty')} style={{...area,height:area.width}}
        role="img" aria-label={'Radar: vùng quanh '+name(cell).toLowerCase()+' còn '+left+' ô tàu'}><b>{left}</b></div>
    })}
    {last>=0 && <div key={'last'+last} className="ship-spot latest" style={place(last,false,1,size)}/>}
    {onShot && <div className="ship-cells">{Array.from({length:size*size},(_,cell)=>{
      const shot = report.shots.includes(cell)
      return <button key={cell} disabled={disabled || (shot && !tool)} className={cell===aim ? 'aimed' : aimed.includes(cell) ? 'in-reach' : ''} onClick={()=>press(cell)} onKeyDown={e=>onGridKey(e,cell)}
        aria-label={name(cell)+(cell===aim ? ', đang ngắm, nhấn lại để bắn' : shot ? report.hits.includes(cell) ? ', trúng' : ', trượt' : '')}/>
    })}</div>}
    {shell && <Shell key={shell.id} {...shell} size={size}/>}
    {impact && <Impact key={impact.id} impact={impact} size={size}/>}
    {children}
  </div>
}
