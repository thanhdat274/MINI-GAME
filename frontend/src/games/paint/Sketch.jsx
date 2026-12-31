import React,{useEffect,useRef,useState} from 'react'
import './sketch.css'

const colors=['#25213c','#8554e8','#2475df','#139d70','#ffbe24','#fb752a','#e5355a','#ffffff']
const labels=['Mực đen','Tím','Xanh dương','Xanh lá','Vàng','Cam','Đỏ','Tẩy']
const widths=[2,5,10]
// Điểm dùng mã 1–65025 của Gameshow. Mã 0 là bút cũ, mã cao hơn lưu màu và cỡ nét.
function lines(data){
  const paths=[]
  for(const n of data){
    if(!n||n>65025){
      const pen=n?n-65026:8
      paths.push({stroke:colors[pen%8],strokeWidth:widths[Math.floor(pen/8)],d:''})
    }else if(paths.length){
      const line=paths.at(-1)
      const xy=Math.floor((n-1)/255)+' '+(n-1)%255
      line.d+=line.d?'L'+xy:'M'+xy+'L'+xy
    }
  }
  return paths
}
const MAX_POINTS=4000
export default function Sketch({artist,shared,busy,send,live=false,onEdit}){
  const [path,set]=useState(()=>artist&&shared?shared:[])
  const [redo,setRedo]=useState([])
  const [ink,color]=useState(0),[size,resize]=useState(1)
  const drawing=useRef(null),dirty=useRef(false),latest=useRef()
  function edit(next,clearRedo=true){
    dirty.current=true
    set(next)
    if(clearRedo)setRedo([])
  }
  function doUndo(){
    set(cur=>{
      if(!cur.length)return cur
      const idx=cur.findLastIndex(n=>!n||n>65025)
      const cutAt=idx>=0?idx:0
      const removed=cur.slice(cutAt)
      setRedo(r=>[...r,removed])
      dirty.current=true
      return cur.slice(0,cutAt)
    })
  }
  function doRedo(){
    setRedo(r=>{
      if(!r.length)return r
      const chunk=r.at(-1)
      set(cur=>{dirty.current=true;return [...cur,...chunk]})
      return r.slice(0,-1)
    })
  }
  useEffect(()=>{onEdit?.(path)},[path,onEdit])
  useEffect(()=>{
    if(!artist)return
    const onKey=e=>{
      if(e.target.closest('input,textarea'))return
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){
        e.preventDefault()
        if(e.shiftKey)doRedo()
        else doUndo()
      }else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'){
        e.preventDefault();doRedo()
      }
    }
    window.addEventListener('keydown',onKey)
    return()=>window.removeEventListener('keydown',onKey)
  },[artist])
  async function flush(){
    if(busy||!dirty.current)return
    dirty.current=false
    if(!await send(path))dirty.current=true
  }
  latest.current=flush
  useEffect(()=>{
    if(!artist||!live)return
    const timer=setInterval(()=>latest.current(),550)
    return()=>clearInterval(timer)
  },[artist,live])
  function point(e,start){
    if(!artist||drawing.current!==e.pointerId)return
    const rect=e.currentTarget.getBoundingClientRect()
    const clamp=n=>Math.max(0,Math.min(254,Math.round(n*254)))
    const x=clamp((e.clientX-rect.left)/rect.width),y=clamp((e.clientY-rect.top)/rect.height)
    const n=1+x*255+y,last=path.at(-1)-1
    if(path.length+(start?2:1)>MAX_POINTS||(!start&&Math.hypot(Math.floor(last/255)-x,last%255-y)<2))return
    edit(a=>a.length+(start?2:1)>MAX_POINTS?a:start?[...a,65026+size*8+ink,n]:[...a,n])
  }
  return <div className="paintPad">
    {artist&&<div className="inks">{colors.map((c,i)=><button key={c} title={labels[i]} aria-label={labels[i]} aria-pressed={i===ink} style={{background:c}} onClick={()=>color(i)}>{i===7?'🧹':''}</button>)}</div>}
    <svg viewBox="0 0 255 255" aria-label="Bảng vẽ" className="gs-sketch" style={{touchAction:artist?'none':'auto'}}
      onPointerDown={e=>{if(!artist||drawing.current!==null)return;e.currentTarget.setPointerCapture(e.pointerId);drawing.current=e.pointerId;point(e,true)}}
      onPointerMove={e=>point(e,false)} onLostPointerCapture={e=>{if(drawing.current===e.pointerId)drawing.current=null}}>
      {lines(artist?path:shared||[]).map((p,i)=><path key={i} {...p} fill="none" strokeLinecap="round" strokeLinejoin="round"/>)}
    </svg>
    {artist&&<>
      <div className="pens">
        {widths.map((w,i)=><button key={w} aria-label={['Nét mảnh','Nét vừa','Nét đậm'][i]} aria-pressed={size===i} onClick={()=>resize(i)}><i style={{width:w+4,height:w+4}}/></button>)}
        <button disabled={!path.length} title="Hoàn tác (Ctrl+Z)" onClick={doUndo}>Hoàn tác</button>
        <button disabled={!redo.length} title="Làm lại (Ctrl+Y)" onClick={doRedo}>Làm lại</button>
        <button disabled={!path.length} onClick={()=>edit([])}>Xóa</button>
        {send&&!live&&<button disabled={busy||!path.length} onClick={()=>send(path)}>Gửi hình</button>}
      </div>
      <small>{path.length>=MAX_POINTS-1?'Đã đầy bảng, hãy hoàn tác hoặc xóa bớt.':live?'Tự động gửi nét vẽ · 🧹 là tẩy · Ctrl+Z hoàn tác':'🧹 là tẩy · Ctrl+Z hoàn tác'}</small>
    </>}
  </div>
}
