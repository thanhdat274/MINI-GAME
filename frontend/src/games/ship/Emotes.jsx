import React, { useEffect, useRef, useState } from 'react'
import { emotes } from './rules.mjs'

export function Reaction({emote}) {
  const [visible,setVisible] = useState(true)
  useEffect(()=>{
    const timer = setTimeout(()=>setVisible(false),3000)
    return ()=>clearTimeout(timer)
  },[])
  return visible && <span className="ship-reaction" role="status">{emote}</span>
}

export default function EmotePicker({send}) {
  const [open,setOpen] = useState(false)
  const [resting,setResting] = useState(false)
  const timer = useRef(0)
  useEffect(()=>()=>clearTimeout(timer.current),[])
  function pick(emote) {
    setOpen(false)
    setResting(true)
    timer.current = setTimeout(()=>setResting(false),1700)
    send(emote)
  }
  return <div className="ship-emotes" onKeyDown={e=>{if (e.key==='Escape') setOpen(false)}}
    onBlur={e=>{if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)}}>
    <button aria-label="Gửi biểu cảm" title="Gửi biểu cảm" aria-expanded={open} disabled={resting} onClick={()=>setOpen(!open)}>😊</button>
    {open && <div>{emotes.map(emote=><button key={emote} aria-label={'Gửi '+emote} onClick={()=>pick(emote)}>{emote}</button>)}</div>}
  </div>
}
