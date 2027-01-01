import React,{useRef,useState} from 'react'
import {businesses,buildings,around,night,climate,festival,tile} from './rules.mjs'
import {Tree,Building} from './Cover'

const xy=p=>[(p%11-Math.floor(p/11))*52,(p%11+Math.floor(p/11))*26]
const shift=p=>'translate('+xy(p).join(' ')+')'
const diamond='M0 -26L52 0L0 26L-52 0Z'
function Road({g,p}){
 const [x,y]=xy(p)
 return <g>
 <path d={diamond} fill="#cbd0be"/>
 <circle r="16" fill="#767d89"/>
 {around(p,g.n).filter(q=>g.land[q]==='road').map(q=>{
  const [a,b]=xy(q),d='M0 0L'+(a-x)/2+' '+(b-y)/2
  return <g key={q}><path d={d} stroke="#767d89" strokeWidth="32"/><path d={d} stroke="#fff1b9" strokeWidth="2" strokeDasharray="8 7"/></g>
 })}
 </g>
}
function Traffic({g}){
 const streets=Object.keys(g.land).map(Number).filter(p=>g.land[p]==='road')
 const paths=[]
 for(const step of [1,11])for(const p of streets){
  if(streets.includes(p-step)&&around(p,g.n).includes(p-step))continue
  let q=p
  while(streets.includes(q+step)&&around(q,g.n).includes(q+step))q+=step
  if(p!==q)paths.push([p,q])
 }
 return <g pointerEvents="none">{paths.map(([a,b],k)=>{
  const [x,y]=xy(a),[u,v]=xy(b),flip=u<x?-1:1
  return <g key={a+'-'+b}>
  {['car','walk','walk'].map((role,i)=>{
   const dx=(i===0?0:i===1?12:-12),dy=-dx*flip*.5
   return <g key={i} transform={'translate('+dx+' '+dy+')'}>
   <g transform={'translate('+x+' '+y+')'}>
   <animateTransform attributeName="transform" type="translate" dur={(i===0?6:14)+k+i+'s'} begin={-k*2-i*4+'s'} repeatCount="indefinite" values={x+' '+y+';'+u+' '+v+';'+x+' '+y}/>
   {role==='car'?<g transform={'scale('+flip+' 1)'} stroke="#413e41" strokeWidth="1.5">
    <path d="M-15 -6L-6 -12L16 -2V5L7 10L-15 0Z" fill={k%2?'#ffd255':'#f67348'}/>
    <path d="M-11 -7L-6 -16L5 -11L10 -2Z" fill="#a5e3fa"/>
    <circle cx="-9" r="3" fill="#393242"/><circle cx="3" cy="6" r="3" fill="#393242"/>
   </g>:<g stroke="#5a4231" strokeWidth="1.2">
    <path d="M-2 -4v6M2 -4v6" strokeWidth="2.5"/>
    <rect x="-5" y="-11" width="10" height="10" rx="4" fill={['#ff7a60','#ffcb48','#54c7cb'][(k+i)%3]}/>
    <circle cy="-14" r="7" fill="#ffcb9a"/><path d="M-7 -14Q-8 -25 3 -21Q8 -20 7 -13L1 -17Z" fill="#6b4333"/>
    <path d="M-2 -14v1M3 -14v1" strokeWidth="2"/>
   </g>}
   </g></g>
  })}</g>
 })}</g>
}
const clamp=(x,m)=>Math.max(-m,Math.min(m,x))
export default function TownMap({g,tool,choose}){
 const [view,change]=useState({x:0,y:0,z:1}),drag=useRef(null)
 const w=g.n*52,h=w+143,dark=night(g.tick),rain=climate(g.tick)==='Mưa',fest=festival(g.tick)
 const tiles=Array.from({length:g.n*g.n},(_,k)=>tile(k%g.n,Math.floor(k/g.n))).sort((a,b)=>xy(a)[1]-xy(b)[1])
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 function zoom(step){
  change(v=>({...v,z:Math.min(3,Math.max(.85,v.z+step))}))
 }
 function down(e){
  if(e.button!==0)return
  const svg=e.currentTarget,point=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
  drag.current={id:e.pointerId,point,view,p:e.target.closest('[data-p]')?.dataset.p,moved:false}
  svg.setPointerCapture(e.pointerId)
 }
 function move(e){
  const d=drag.current
  if(d?.id!==e.pointerId)return
  const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(e.currentTarget.getScreenCTM().inverse())
  const dx=pt.x-d.point.x,dy=pt.y-d.point.y
  if(Math.hypot(dx,dy)<8&&!d.moved)return
  d.moved=true
  change({...d.view,x:clamp(d.view.x+dx,w*view.z*.83),y:clamp(d.view.y+dy,h*view.z*.44)})
 }
 function up(e){
  const d=drag.current
  if(d?.id===e.pointerId&&!d.moved&&d.p!==undefined)choose(Number(d.p))
  drag.current=null
 }
 const center=w/2-46
 return <div className={'tw-map'+(dark?' tw-dark':'')}>
 <svg viewBox={[-w-25,-115,2*w+50,h].join(' ')} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={()=>drag.current=null} aria-label="Bản đồ thị trấn">
 {climate(g.tick)==='Mây'&&<g fill="#fff" opacity=".65" pointerEvents="none">
 {[-1,1].map(side=><path key={side} transform={'translate('+side*w*.64+' -44)'} d="M-50 0q-10-22 20-22q14-40 50-10q27-5 30 15q23 0 17 17Z"/>)}
 </g>}
 <g transform={'translate('+view.x+' '+(center+view.y)+') scale('+view.z+') translate(0 '+(-center)+')'}>
 <path d={'M'+(-w)+' '+(w/2-26)+'l'+w+' '+w/2+' '+w+' '+(-w/2)+'v17l-'+w+' '+w/2+' '+(-w)+' '+(-w/2)+'Z'} fill="#9f663f" stroke="#714832" strokeWidth="2"/>
 {tiles.map(p=>{
  const b=g.land[p],free=!b&&tool&&tool!=='remove'&&around(p,g.n).some(q=>g.land[q]==='road')
  return <g key={p} transform={shift(p)} data-p={p} role="button" tabIndex="0" aria-label={(businesses[b]?.[0]||buildings[b]?.[0]||'Đất')+' ô '+p}
   onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(p)}}}>
   <path className="tw-tile" d={diamond} fill={b==='road'?'#cbd0be':free?'#ffee93':p%2?'#acd65e':'#a0d15e'} stroke={free?'#ba8735':'#87bf51'} strokeWidth="1.6"/>
   {b==='road'?<Road p={p} g={g}/>:free?<path d="M-8 0h16M0 -8V8" stroke="#9c7224" strokeWidth="4"/>:!b&&<path d="M-9 1l-3 -7 9 6 7 -10 2 10 9 -4 -4 8Z" fill="#72af4b"/>}
  </g>
 })}
 {tiles.map(p=>{
  const b=g.land[p]
  if(b==='road')return null
  if(!b)return !tool&&p%3===0?<g key={p} transform={shift(p)} pointerEvents="none"><Tree s={.65+p%5*.1} pink={p%4===0}/></g>:null
  return <g key={p} transform={shift(p)} data-p={p} className="tw-building" pointerEvents={tool&&tool!=='remove'?'none':'auto'}><Building type={b} night={dark}/></g>
 })}
 {!reduced&&<Traffic g={g}/>}
 {fest&&<g pointerEvents="none">{tiles.filter(p=>p%4===0).map(p=><g transform={shift(p)} key={p}><path d="M0 -20v-60" stroke="#88594a" strokeWidth="2"/><ellipse cy="-83" rx="10" ry="14" fill={p%8?'#fa6b57':'#ffd446'}/></g>)}</g>}
 </g>
 {dark&&<rect x={-w-25} y="-115" width={w*2+50} height={h} fill="#24206344" pointerEvents="none"/>}
 {rain&&<g className="tw-rain" stroke="#f5ffff" strokeWidth="2" pointerEvents="none">{Array.from({length:65},(_,k)=><path key={k} d={'M'+(k*139%(2*w)-w)+' '+(k*83%h-115)+'l-6 15'}/>)}</g>}
 </svg>
 <div className="tw-zoom">
 <button aria-label="Thu nhỏ" onClick={()=>zoom(-.3)}>−</button>
 <button aria-label="Căn giữa" onClick={()=>change({x:0,y:0,z:1})}>◎</button>
 <button aria-label="Phóng to" onClick={()=>zoom(.3)}>+</button>
 </div>
 </div>
}
