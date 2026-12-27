import { useEffect, useRef, useState } from 'react'
import { land, nextShot } from './replay.mjs'

const flight = 550   // Matches the ship-shell animation.
const between = 250
const finale = 1500  // Lets the last sinking play out before the result appears.
const impactTime = 1800

// Follows the server room, but shows each new shot flying before its result.
export default function useReplay(match) {
  const [shown,setShown] = useState(match)
  const [shell,setShell] = useState(null)
  const [impact,setImpact] = useState(null)
  const latest = useRef(match)
  const current = useRef(match)
  const timer = useRef(0)
  const count = useRef(0)

  function show(next) {
    current.current = next
    setShown(next)
  }
  function step() {
    timer.current = 0
    const next = latest.current, shot = nextShot(current.current?.room,next?.room)
    if (!shot || document.hidden) {
      if (current.current!==next) show(next)
      return
    }
    setShell({...shot,id:++count.current})
    timer.current = setTimeout(()=>{
      setShell(null)
      const target = latest.current, before = current.current
      const same = nextShot(before.room,target?.room)
      if (!same) return step()
      const {room,impact} = land(before.room,target.room,same)
      const more = nextShot(room,target.room), over = target.room.phase==='done'
      show(more || over ? {...before,room} : target)
      setImpact({...impact,id:count.current})
      timer.current = setTimeout(step,over && !more ? finale : between)
    },flight)
  }
  useEffect(()=>{
    latest.current = match
    if (!timer.current) step()
  },[match])
  useEffect(()=>()=>clearTimeout(timer.current),[])
  useEffect(()=>{
    if (!impact) return
    const end = setTimeout(()=>setImpact(null),impactTime)
    return ()=>clearTimeout(end)
  },[impact])

  // Another room or round is never held back by an old replay.
  const view = match && shown?.room.code===match.room.code && shown.room.round===match.room.round ? shown : match
  return {view,shell,impact,locked:!!shell || view!==match}
}
