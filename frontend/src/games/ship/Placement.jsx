import React, { useEffect, useEffectEvent, useRef, useState } from 'react'
import Board, { place } from './Board'
import { Ship, kindOf, shipName } from './sprites'
import { canPlace, cellsOf, fleets, randomFleet, rotate } from './rules.mjs'

export default function Placement({room,deadline,busy,submit}) {
  const {rules} = room, {size} = rules
  const [ships,setShips] = useState(()=>randomFleet(rules))
  const [drag,setDrag] = useState(null)
  const area = useRef(null)
  const pointer = useRef(null)
  const locked = room.ready[room.seat], skin = room.looks?.[room.seat]?.skin
  const expire = useEffectEvent(()=>{if (!locked) submit(ships)})
  useEffect(()=>{
    if (locked) return cancel()
    const timer = setTimeout(()=>expire(),Math.max(0,deadline-performance.now()))
    return ()=>clearTimeout(timer)
  },[deadline,locked])

  function target(event) {
    const {index,x,y} = pointer.current, box = area.current.getBoundingClientRect(), unit = box.width/size
    const ship = ships[index], length = fleets[size][index]
    const limit = (value,span) => Math.max(0,Math.min(size-span,value))
    const col = limit(Math.round((event.clientX-x-box.left)/unit),ship.down ? 1 : length)
    const row = limit(Math.round((event.clientY-y-box.top)/unit),ship.down ? length : 1)
    const next = {at:row*size+col,down:ship.down}
    return {index,ship:next,valid:canPlace(ships,index,next,rules)}
  }
  function press(event,index) {
    if (event.button || pointer.current) return // Đang kéo thì ngón thứ hai không giành tàu.
    const box = event.currentTarget.getBoundingClientRect()
    event.currentTarget.setPointerCapture(event.pointerId)
    pointer.current = {id:event.pointerId,index,x:event.clientX-box.left,y:event.clientY-box.top,startX:event.clientX,startY:event.clientY,moved:false}
  }
  function move(event) {
    const held = pointer.current
    if (held?.id !== event.pointerId) return
    if (Math.hypot(event.clientX-held.startX,event.clientY-held.startY)>6) held.moved = true
    if (held.moved) setDrag(target(event))
  }
  function release(event) {
    const held = pointer.current
    if (held?.id !== event.pointerId) return
    if (held.moved) {
      const {index,ship,valid} = target(event)
      if (valid) setShips(ships.map((s,i)=>i===index ? ship : s))
    } else setShips(rotate(ships,held.index,rules))
    cancel()
  }
  function cancel() {
    pointer.current = null
    setDrag(null)
  }
  function key(event,index) {
    const step = {ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key]
    if (event.key==='Enter' || event.key===' ' || event.code==='KeyR') {
      event.preventDefault()
      setShips(rotate(ships,index,rules))
    } else if (step) {
      event.preventDefault()
      const ship = ships[index]
      let x = ship.at%size+step[0], y = Math.floor(ship.at/size)+step[1]
      // Jump over positions blocked by another ship.
      for (;x>=0 && y>=0 && x<size && y<size;x+=step[0],y+=step[1]) {
        const next = {at:y*size+x,down:ship.down}
        if (!canPlace(ships,index,next,rules)) continue
        setShips(ships.map((s,i)=>i===index ? next : s))
        break
      }
    }
  }

  return <div className="ship-placing">
    <div ref={area} className="ship-area">
      <Board size={size} label="Hạm đội của bạn" skin={skin} ships={locked ? room.own.ships : []}>
        {drag && cellsOf(drag.ship,fleets[size][drag.index],size) && <div className={'ship-spot drop'+(drag.valid ? '' : ' invalid')}
          style={place(drag.ship.at,drag.ship.down,fleets[size][drag.index],size)}/>}
        {!locked && ships.map((ship,index)=><button key={index} className={'ship-spot movable'+(drag?.index===index ? ' held' : '')}
          aria-label={shipName(index,size)+', hàng '+(Math.floor(ship.at/size)+1)+', cột '+(ship.at%size+1)+(ship.down ? ', dọc' : ', ngang')}
          style={place(...(drag?.index===index ? [drag.ship.at,drag.ship.down] : [ship.at,ship.down]),fleets[size][index],size)}
          onPointerDown={e=>press(e,index)} onPointerMove={move} onPointerUp={release} onPointerCancel={e=>{if (pointer.current?.id === e.pointerId) cancel()}} onKeyDown={e=>key(e,index)}>
          <Ship kind={kindOf(index,size)} skin={skin} down={ship.down}/>
        </button>)}
      </Board>
    </div>
    {!locked && <>
      <p>Kéo để di chuyển, chạm để xoay. {rules.touch ? 'Các tàu được chạm nhau.' : 'Các tàu phải cách nhau ít nhất một ô.'}</p>
      <div className="ship-actions">
        <button onClick={()=>setShips(randomFleet(rules))}>Ngẫu nhiên</button>
        <button className="main" disabled={busy} onClick={()=>submit(ships)}>Sẵn sàng</button>
      </div>
    </>}
  </div>
}
