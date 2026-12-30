import React,{useRef,useState} from 'react'
import {cells,shapes,landing,place,tool,fits,commands,level} from './rules.mjs'
import {colors} from './Cover'

function Piece({k}){
 const m=shapes[k]
 return <svg viewBox="0 0 84 66" aria-hidden="true">{m?.map((r,y)=>r.map((v,x)=>v?
  <rect key={x} x={42+(x-r.length/2)*16} y={33+(y-m.length/2)*16} width="15" height="15" rx="3" fill={colors[k+1]} stroke="#302244"/>:null))}</svg>
}
const names=['Sang trái','Sang phải','Xoay','Hạ','Thả','Giữ']
export default function Board({g,i,title,send,update,enabled}){
 const b=g.boards[i],free=!!b.tray
 const grid=b.grid.map(r=>r.slice()),size=grid[0].length
 const [selected,select]=useState(null),[item,choose]=useState(null),[hover,over]=useState(null)
 const field=useRef(),drag=useRef()
 if(!free){
  const y=landing(b)
  cells(b.m,(x,j)=>{if(!grid[y+j][b.x+x])grid[y+j][b.x+x]=-b.k-1})
  cells(b.m,(x,j)=>grid[b.y+j][b.x+x]=b.k+1)
 }else if(selected!==null&&hover){
  const k=b.tray[selected],m=shapes[k]
  if(m&&fits(b,m,...hover))cells(m,(x,y)=>grid[y+hover[1]][x+hover[0]]=-k-1)
 }
 function point(e){
  const r=field.current.getBoundingClientRect()
  return [Math.floor((e.clientX-r.left)/r.width*size),Math.floor((e.clientY-r.top)/r.height*grid.length)]
 }
 function commit(x,y,index=selected){
  if(item){
   if(tool(g,item,x,y)){choose(null);update()}
  }else if(free&&index!==null&&place(g,index,x,y)){select(null);update()}
 }
 function down(e,index){
  if(!enabled||e.button!==0)return
  e.currentTarget.setPointerCapture(e.pointerId)
  drag.current={x:e.clientX,y:e.clientY,index}
  if(index!=null){select(index);choose(null)}
 }
 function up(e){
  const start=drag.current
  drag.current=null;over(null)
  if(!start||!enabled)return
  const dx=e.clientX-start.x,dy=e.clientY-start.y
  if(free||item){commit(...point(e),start.index??selected);return}
  if(Math.abs(dx)>Math.abs(dy)&&Math.abs(dx)>14){
    const n=Math.min(8,Math.round(Math.abs(dx)*size/field.current.clientWidth)||1)
    for(let j=0;j<n;j++)send(i,dx<0?'left':'right')
  }else send(i,dy>24?'drop':'turn')
 }
 const events={onPointerMove:e=>{if(free&&drag.current)over(point(e))},onPointerUp:up,onPointerCancel:()=>{drag.current=null;over(null)}}
 return <div className={'brickBoard '+(free?'freeBoard':'')}>
   <div className="brickStats"><b>{title}</b><strong>★ {b.score}</strong><span>{b.std?'Cấp '+level(b)+' · ':''}{b.lines} hàng</span></div>
   {!free&&<div className="brickPreview"><span>Giữ</span><Piece k={b.hold}/><span>Tiếp</span>{(b.std?b.queue.slice(0,3):[b.next]).map((k,j)=><Piece key={j} k={k}/>)}</div>}
   <div ref={field} className="brickGrid" style={{'--cols':size,'--ratio':size/grid.length}} aria-label={'Bàn '+title} onPointerDown={e=>down(e,null)} {...events}>
    {grid.flat().map((v,j)=><i key={j} className={v>0?'solid':v<0?'ghost':''} style={v?{'--tile':colors[Math.abs(v)]}:undefined}/>)}
    {b.flash>0&&b.burst&&<React.Fragment key={b.lines}>
      {b.burst.rows.map(j=><span key={'r'+j} className="brickBurst" style={{top:100*j/grid.length+'%',height:100/grid.length+'%',width:'100%'}}/>)}
      {b.burst.cols.map(i=><span key={'c'+i} className="brickBurst" style={{left:100*i/size+'%',width:100/size+'%',height:'100%'}}/>)}
      <strong className="brickPop">{b.combo>1?'Combo ×'+b.combo:'+'+(b.burst.rows.length+b.burst.cols.length)+' dòng'}</strong>
    </React.Fragment>}
   </div>
   {free?<div className="brickTray">{b.tray.map((k,j)=><button key={j} aria-label={'Khối '+(j+1)} aria-pressed={selected===j} disabled={k===null||!enabled} onPointerDown={e=>down(e,j)} {...events} onClick={e=>{if(!e.detail){select(j);choose(null)}}}><Piece k={k}/></button>)}</div>:
   enabled&&<div className="brickKeys">{commands.map((key,j)=><button key={key} disabled={key==='hold'&&b.used} aria-label={names[j]} onClick={()=>send(i,key)}>{['←','→','↻','↓','⤓','⇄'][j]}</button>)}</div>}
   {g.boards.length===1&&enabled&&!b.std&&<div className="brickTools">{Object.keys(b.items).map((k,j)=><button key={k} disabled={!b.items[k]} aria-pressed={item===k} onClick={()=>{
     select(null)
     if(k==='swap'){tool(g,k);choose(null);update()}
     else choose(k===item?null:k)
   }}>{['🔨 Búa','💣 Bom','🔄 Đổi'][j]}</button>)}</div>}
   {item&&<small>Chạm ô gạch cần phá</small>}
 </div>
}
