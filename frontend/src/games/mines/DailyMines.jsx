import React,{useRef,useState} from 'react'
import {DAILY_MINES as level} from '../../progress.mjs'
import {around} from './game.mjs'
import {Icon} from './Mines'
import './mines.css'

// Bàn chung mỗi ngày. Máy chủ giữ vị trí mìn, ở đây chỉ có số của các ô đã mở.
export default function DailyMines({run,act,busy}) {
  const [flags,setFlags]=useState([])
  const [mark,setMark]=useState(false)
  const hold=useRef(), held=useRef(false)
  const isOpen=i=>i in run.open
  const toggle=i=>{ if(!isOpen(i)&&!run.over) setFlags(list=>list.includes(i)?list.filter(j=>j!==i):[...list,i]) }
  function open(i) {
    if(busy||run.over) return
    if(!isOpen(i)) return flags.includes(i)?undefined:act({open:[i]})
    const near=around(level,i).filter(j=>!isOpen(j)), rest=near.filter(j=>!flags.includes(j))
    if(rest.length&&near.length-rest.length===run.open[i]) act({open:rest})
  }
  return <div className="xpMine xpDaily" style={{'--cols':level.cols,'--rows':level.rows}}>
    <div className="xpMenu"><span role="status">Còn {level.mines-flags.length} mìn · đã mở {Object.keys(run.open).length}/90 ô</span>
      {!run.over&&<button aria-pressed={mark} onClick={()=>setMark(!mark)}><Icon flag/>Cờ</button>}</div>
    <div className="xpPanel"><div className="xpScroll"><div className="xpGrid" onContextMenu={e=>e.preventDefault()}>
      {Array.from({length:level.cols*level.rows},(_,i)=>{
        const count=run.open[i], mine=run.mines?.includes(i), flag=!isOpen(i)&&flags.includes(i)
        return <button key={i} className={run.hit===i?'hit':isOpen(i)||mine&&!flag?'opened':''}
          aria-label={Math.floor(i/level.cols)+1+', '+(i%level.cols+1)+' · '+(isOpen(i)?count:flag?'Cờ':mine?'Mìn':'Chưa mở')}
          style={{color:['','blue','green','red','navy','maroon','teal','black','gray'][count]}}
          onPointerDown={e=>{
            clearTimeout(hold.current)
            held.current=false
            if(e.pointerType!=='mouse') hold.current=setTimeout(()=>{held.current=true;toggle(i)},450)
          }}
          onPointerUp={()=>clearTimeout(hold.current)} onPointerCancel={()=>clearTimeout(hold.current)} onPointerLeave={()=>clearTimeout(hold.current)}
          onContextMenu={e=>{if(!held.current&&e.nativeEvent.pointerType!=='touch') toggle(i)}}
          onClick={e=>{if(held.current&&e.detail) return;if(mark&&!isOpen(i)) toggle(i);else open(i)}}>
          {flag?<Icon flag/>:mine?<Icon/>:count||''}</button>
      })}
    </div></div></div>
    <div className="xpFoot">{run.over?run.hit===null?'Bạn đã dò sạch bàn!':'Trúng mìn, hết lượt hôm nay.':'Bàn này luôn suy luận ra được, không cần đoán. Đủ cờ quanh một số thì bấm số đó để mở nhanh.'}</div>
  </div>
}
