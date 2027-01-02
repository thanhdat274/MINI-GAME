import React,{useEffect,useMemo,useRef,useState} from 'react'
import {businesses,buildings,beauty,around,night,climate,festive,tile,spot,area,zones,home,drive} from './rules.mjs'
import {season} from '../farm/rules.mjs'
import {Tree,Building} from './Cover'

const iso=(x,y)=>[(x-y)*52,(x+y)*26]
const xy=p=>iso(...spot(p))
const at=([x,y])=>'translate('+x+' '+y+')'
const shift=p=>at(xy(p))
const shape=points=>'M'+points.map(v=>iso(...v).join(' ')).join('L')+'Z'
const diamond='M0 -26L52 0L0 26L-52 0Z'
const ROAD='#767d89'
const named=(g,p)=>businesses[g.land[p]]?.[0]||home(g,p)?.[0]||buildings[g.land[p]]?.[0]||'Đất'
function Road({g,p}){
 const [x,y]=xy(p),near=around(p,g.n).filter(q=>g.land[q]==='road')
 const links=near.map(q=>{const [a,b]=xy(q);return 'M0 0L'+(a-x)/2+' '+(b-y)/2})
 const cross=near.length>2
 return <g>
 <path d={diamond} fill="#cbd0be"/>
 <circle r="16" fill={ROAD}/>
 {links.map(d=><path key={d} d={d} stroke={ROAD} strokeWidth="32"/>)}
 {!cross&&links.map(d=><path key={d} d={d} stroke="#fff1b9" strokeWidth="2" strokeDasharray="8 7"/>)}
 {cross&&near.map(q=>{
  // Vạch qua đường ở mỗi nhánh của ngã ba, ngã tư.
  const [a,b]=xy(q),dx=(a-x)/104,dy=(b-y)/52
  return <path key={q} d={[-2,-1,0,1,2].map(k=>'M'+(dx*39+k*-dx*5.4)+' '+(dy*19.5+k*dy*2.7)+'l'+dx*8+' '+dy*4).join('')} stroke="#fff" strokeWidth="2.6"/>
 })}
 </g>
}
// Khối hộp nghiêng, dài theo hướng xuống phải. Xe đi hướng khác thì lật hình.
function Box({x=0,l,w,h,y=0,top,left,right}){
 const u=v=>[v*.9,v*.45],v=k=>[-k*.9,k*.45]
 const pt=(a,b,z)=>(u(a)[0]+v(b)[0])+' '+(u(a)[1]+v(b)[1]-z)
 const [a,b,c]=[x-l/2,x+l/2,w/2]
 return <g>
 <path d={'M'+pt(a,c,y)+'L'+pt(b,c,y)+'L'+pt(b,c,y+h)+'L'+pt(a,c,y+h)+'Z'} fill={left}/>
 <path d={'M'+pt(b,c,y)+'L'+pt(b,-c,y)+'L'+pt(b,-c,y+h)+'L'+pt(b,c,y+h)+'Z'} fill={right}/>
 <path d={'M'+pt(a,c,y+h)+'L'+pt(b,c,y+h)+'L'+pt(b,-c,y+h)+'L'+pt(a,-c,y+h)+'Z'} fill={top}/>
 </g>
}
const Wheels=({at})=>at.map(x=><ellipse key={x} cx={x*.9-7} cy={x*.45+4} rx="3.4" ry="4" fill="#332e3c" stroke="#d9dce2"/>)
function Car({color,back}){
 return <g stroke="#413e41" strokeWidth="1.1" strokeLinejoin="round">
 <Box l={30} w={14} h={7} y={2} top={color[0]} left={color[1]} right={color[0]}/>
 <Box x={back?2:-2} l={15} w={12} h={6} y={9} top={color[0]} left="#9adcf2" right="#c6f0fb"/>
 <Wheels at={[-8,9]}/>
 </g>
}
function Truck({color,back}){
 const cab=<Box x={back?-17:17} l={11} w={16} h={15} y={3} top={color[0]} left={color[1]} right={back?color[1]:'#b9ecfa'}/>
 return <g stroke="#413e41" strokeWidth="1.2" strokeLinejoin="round">
 {back&&cab}<Box x={back?6:-6} l={30} w={17} h={20} y={3} top="#fffdf2" left="#f0e6cf" right="#d8cbb0"/>{!back&&cab}
 <Wheels at={[-14,0,15]}/>
 </g>
}
const shirts=['#ff7a60','#ffcb48','#54c7cb','#9d8df1','#6fbf5d']
// Mũ và khăn theo lễ hội mùa.
const hats=[
 <g key="0" stroke="none">{[[-6,-20],[-2,-23],[3,-23],[7,-20]].map(([x,y],k)=><circle key={k} cx={x} cy={y} r="3" fill={k%2?'#ffd34f':'#ff86ab'}/>)}</g>,
 <g key="1" fill="#f3cf73"><ellipse cy="-19" rx="12" ry="3.6"/><path d="M-6 -19Q-5 -28 0 -28T6 -19Z"/></g>,
 <g key="2" fill="#e5383b"><path d="M-6 -9Q0 -5 6 -9V-5Q0 -2 -6 -5Z"/><path d="M3 -5l4 7h-5Z"/></g>,
 <g key="3"><path d="M-8 -17Q-8 -28 0 -28T8 -17Z" fill="#3f9fd0"/><path d="M-8 -18H8" stroke="#fff" strokeWidth="4"/><circle cy="-29" r="3.4" fill="#fff"/></g>
]
function Person({k,hat}){
 return <g stroke="#5a4231" strokeWidth="1.2">
 <path d="M-2 -4v6M2 -4v6" strokeWidth="2.5"/>
 <rect x="-5" y="-11" width="10" height="10" rx="4" fill={shirts[k%5]}/>
 <circle cy="-14" r="7" fill="#ffcb9a"/><path d="M-7 -14Q-8 -25 3 -21Q8 -20 7 -13L1 -17Z" fill={k%3?'#6b4333':'#2f2b35'}/>
 <path d="M-2 -14v1M3 -14v1" strokeWidth="2"/>
 {hats[hat]}
 </g>
}
const hulls=[['#ff8a5c','#c95a3b'],['#3f9fd0','#2a6c97'],['#5661b8','#383f86']]
function Ship({cls}){
 const [a,b]=hulls[cls]||hulls[0],s=[.8,1,1.18][cls]||1
 return <g transform={'scale('+s+')'} stroke="#3d3a4c" strokeWidth="1.5" strokeLinejoin="round">
 <ellipse cy="13" rx="45" ry="13" fill="#ffffff55" stroke="none"/>
 <path d="M-40 -4L20 -30L44 -24L36 -6L-12 17Q-34 14 -40 -4Z" fill={b}/>
 <path d="M-40 -4L20 -30L44 -24L-10 3Z" fill="#f4e5c6"/><path d="M-40 -4L-10 3L-12 17Q-34 14 -40 -4Z" fill={a}/>
 {[['#ffcd4f','#d79a2c'],['#58c4a4','#338c76'],['#f4718b','#bb445f']].slice(0,cls+1).map(([c,d],k)=><g key={k} transform={at([-14+k*13,-6-k*5.5])}>
 <path d="M-8 -3L4 -8L12 -6V-16L0 -18L-8 -13Z" fill={c}/><path d="M0 -1L12 -6V-16L0 -11Z" fill={d}/></g>)}
 <g transform="translate(26 -25)"><path d="M-8 2L2 6L11 1V-17L1 -21L-8 -16Z" fill="#fffaf0"/><path d="M2 6L11 1V-17L2 -12Z" fill="#dcd6c8"/><path d="M-6 -11L0 -9" stroke="#4c9ebd" strokeWidth="4"/><path d="M1 -21V-32" strokeWidth="4" stroke={a}/></g>
 </g>
}
function Signal(){
 return <g transform="translate(-40 -3)" pointerEvents="none">
 <path d="M0 2V-26" stroke="#4a5160" strokeWidth="3.5" strokeLinecap="round"/>
 <rect x="-5" y="-44" width="10" height="20" rx="4" fill="#3a404d"/>
 <circle className="tw-red" cy="-39" r="3.2" fill="#ff5a4e"/><circle className="tw-green" cy="-29" r="3.2" fill="#5bea79"/>
 </g>
}
// Cảnh quanh thị trấn: sông và cầu phía trên, bến cảng bên trái. Không bấm được.
function Country({n,tone}){
 const a=-.5,b=n-.5
 return <g pointerEvents="none">
 <path d={shape([[a,-3.4],[b+.6,-3.4],[b+.6,-1.5],[a,-1.5]])} fill="#8fc95a" stroke="#6fa845" strokeWidth="2"/>
 <path d={shape([[a,-1.5],[b+.6,-1.5],[b+.6,-.5],[a,-.5]])} fill="#49bfe2"/>
 <path d={shape([[a,-1.5],[b+.6,-1.5],[b+.6,-1.42],[a,-1.42]])} fill="#f3e0a4"/>
 {Array.from({length:n},(_,k)=>k!==3&&<path key={k} className="tw-wave" transform={at(iso(k,-1+(k%2)*.25))} d="M-16 -4q8 -5 16 0t16 0" fill="none" stroke="#dff8ff" strokeWidth="2.5" strokeLinecap="round"/>)}
 {Array.from({length:n},(_,k)=>k!==3&&<Tree key={k} x={iso(k+.2,-2)[0]} y={iso(k+.2,-2)[1]} s={.7+k%3*.12} pink={k%4===2} tone={tone}/>)}
 <path d={shape([[2.69,-3.4],[3.31,-3.4],[3.31,-.5],[2.69,-.5]])} fill={ROAD}/>
 <path d={'M'+iso(2.62,-1.6).join(' ')+'L'+iso(2.62,-.45).join(' ')+'M'+iso(3.38,-1.6).join(' ')+'L'+iso(3.38,-.45).join(' ')} stroke="#a86a42" strokeWidth="5" transform="translate(0 -11)"/>
 {[2.62,3.38].flatMap(x=>[-1.6,-1.2,-.8,-.45].map(y=><path key={x+'.'+y} d={'M'+iso(x,y).join(' ')+'v-13'} stroke="#7e4b2d" strokeWidth="4" strokeLinecap="round"/>))}
 <path d={'M'+iso(3,-3.3).join(' ')+'L'+iso(3,-.5).join(' ')} stroke="#fff1b9" strokeWidth="2" strokeDasharray="8 7"/>
 </g>
}
const Pier=({n})=><g pointerEvents="none" stroke="#7b5336" strokeWidth="1.5">
 {[.9,2.5,4.1].filter(x=>x<n-1).map(x=><g key={x}><path d={shape([[x,n-.5],[x+.4,n-.5],[x+.4,n+.25],[x,n+.25]])} fill="#c98d57"/>
 <path d={'M'+iso(x,n+.25).join(' ')+'v11M'+iso(x+.4,n+.25).join(' ')+'v11'} strokeWidth="4"/></g>)}
 </g>
const hash=(a,b)=>((a*7919+b*104729+a*b*31)>>>0)%9973
const cars=[['#ffd255','#d9a72f'],['#f67348','#c34f2b'],['#6ec3ea','#3e8fb8'],['#a9d86a','#74a53d']]
// Chỗ của từng người và xe tính thẳng từ giờ máy chủ, nên mở trên máy nào cũng giống nhau.
function plan(g){
 const spots=Object.entries(g.land).map(([p,b])=>[Number(p),b]).filter(([,b])=>b!=='road'&&!beauty[b])
 const pick=list=>spots.filter(([,b])=>list.includes(b)).map(v=>v[0])
 const houses=pick(['house','flat']),all=spots.map(v=>v[0])
 const goals=[[pick(['farm','factory','freight','port','tailor','recycle','energy','build','garage','airport','furniture','office','school']),'💼'],[pick(['bistro']),'🍜'],[pick(['market']),'🛒'],[pick(['park','school','clinic']),'🌳']]
 const cache=new Map()
 function road(a,b){
  const key=a+'-'+b
  if(!cache.has(key))cache.set(key,drive(g.land,g.n,a,b)?.map(xy)||null)
  return cache.get(key)
 }
 const day=t=>{const k=(g.tick+Math.floor((t-g.at)/60000))%6;return k<2?0:k===2?1:k===3?2:3}
 const people=!houses.length?[]:Array.from({length:Math.min(14,Math.ceil(g.pop/3))},(_,k)=>{
  const span=26000+k*1700,from=houses[k%houses.length]
  return t=>{
   const c=Math.floor(t/span),part=t/span-c,back=c%2,start=(c-back)*span
   const [list,icon]=goals[day(start)],to=list[hash(k,c-back)%list.length]
   if(!to&&to!==0)return null
   const path=road(from,to)
   return path&&along(path,back?1-part:part,back?-1:1,back?'🏠':icon)
  }
 })
 const traffic=Array.from({length:Math.min(8,2+Math.floor(g.pop/12))},(_,k)=>{
  const span=13000+k*900,stop=c=>all[hash(k+3,c)%all.length]
  return t=>{
   const c=Math.floor(t/span),path=road(stop(c),stop(c+1))
   return path?.length>1?along(path,t/span-c,1):null
  }
 })
 return {people,traffic,road,find:kind=>spots.find(v=>v[1]===kind)?.[0]??houses[0]??all[0]}
}
function along(path,part,sign=1,icon){
 const last=path.length-1,v=Math.max(0,Math.min(last,part*last)),k=Math.min(last-1,Math.floor(v))
 if(last<1)return {x:path[0][0],y:path[0][1],dx:1,dy:1,icon}
 const [a,b]=path[k],[c,d]=path[k+1],f=v-k
 return {x:a+(c-a)*f,y:b+(d-b)*f,dx:(c-a)*sign,dy:(d-b)*sign,icon,edge:v<.35||v>last-.35}
}
const clock=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return s>=60?Math.floor(s/60)+'p'+String(s%60).padStart(2,'0'):s+'s'}
function Bubble({text,ok,big=1}){
 const w=text.length*6.6+16
 return <g transform={'scale('+big+')'}><rect x={-w/2} y="-13" width={w} height="20" rx="10" fill={ok?'#d8f7d4':'#fffdf3'} stroke="#4c5a66" strokeWidth="1.4"/><text textAnchor="middle" y="1.5" fontSize="11.5" fontWeight="700" fill="#22323c">{text}</text></g>
}
const clamp=(x,m)=>Math.max(-m,Math.min(m,x))
export default function TownMap({g,tool,choose,chain,now,code}){
 const start={x:0,y:0,z:Math.max(1,g.n/10)}
 const [view,change]=useState(start),drag=useRef(null),pressed=useRef(choose),movers=useRef(null),labels=useRef(null)
 pressed.current=choose
 const w=g.n*52,h=w+168,dark=night(g.tick),rain=climate(g.tick)==='Mưa',fest=festive(g),tone=season(now)
 const frame=useRef(null),[wide,fit]=useState(700)
 // Chữ trên bản đồ giữ cỡ đọc được khi bản đồ bị thu nhỏ trên điện thoại.
 const big=Math.max(1,Math.min(2.4,.9*(2*w+50)/wide/view.z)),brief=big>1.3
 const [reduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
 const building=tool&&tool!=='remove'
 const tiles=useMemo(()=>Array.from({length:g.n*g.n},(_,k)=>tile(k%g.n,Math.floor(k/g.n))).sort((a,b)=>xy(a)[1]-xy(b)[1]),[g.n])
 const life=useMemo(()=>plan(g),[code,g.rev,g.pop,g.tick,g.at])
 const trucks=(chain?.trucks||[]).map(v=>{
  const path=life.road(life.find(v.from),life.find(v.to))
  return path&&{...v,path}
 }).filter(Boolean)
 const ships=(chain?.ships||[]).slice(0,g.n).map((v,k)=>({...v,slot:[(1.85+k*1.6)%(g.n-.5),g.n+.35]}))
 const clockOffset=useRef(0)
 clockOffset.current=now-Date.now()
 // Vẽ lại vị trí mọi thứ đang chạy. Chỉ đổi thuộc tính transform nên bản đồ không phải dựng lại.
 const place=useRef(null)
 place.current=t=>{
  const marks=movers.current?.children,tags=labels.current?.children
  if(!marks)return
  let k=0
  function put(v,tag){
   const el=marks[k++]
   if(!el)return
   el.style.display=v?'':'none'
   if(!v)return
   el.setAttribute('transform','translate('+v.x.toFixed(1)+' '+v.y.toFixed(1)+')')
   const art=el.firstElementChild
   if(v.dx!==undefined){
    art.setAttribute('transform','scale('+(v.dx<0!==v.dy<0?-1:1)+' 1)')
    if(art.children.length>1){art.children[0].style.display=v.dy<0?'none':'';art.children[1].style.display=v.dy<0?'':'none'}
   }
   const text=el.children[1]
   if(text&&v.icon!==undefined&&text.textContent!==v.icon)text.textContent=v.icon
   if(tag!==undefined)tags?.[tag]?.setAttribute('transform','translate('+v.x.toFixed(1)+' '+(v.y-(tag<trucks.length?44:54)).toFixed(1)+')')
  }
  trucks.forEach((v,i)=>put(along(v.path,(t-v.at)/Math.max(1,v.until-v.at)*.94),i))
  ships.forEach((v,i)=>{
   const part=v.state==='away'?Math.max(0,Math.min(1,(t-v.at)/Math.max(1,v.until-v.at))):0
   // Rời bến về phía trái, tới nửa đường thì vòng lại từ phía dưới, mũi tàu luôn hướng về trước.
   const sea=part>0&&part<1,far=sea?(part<.5?-part:1-part)*2*(g.n+3):0
   const [x,y]=iso(v.slot[0]+far,v.slot[1]+Math.min(1,Math.abs(far))*1.1)
   put({x,y:y+(reduced?0:Math.sin(t/700+i)*2),dx:1,dy:sea?-1:1},trucks.length+i)
  })
  if(reduced)return
  for(const f of life.traffic){const v=f(t);put(v&&!v.edge?{...v,y:v.y+(v.dx>0?6:-6)}:null)}
  for(const f of life.people){const v=f(t);put(v&&!v.edge?{...v,y:v.y+14,dx:undefined}:null)}
 }
 useEffect(()=>{
  place.current(Date.now()+clockOffset.current)
  if(reduced)return
  let id,last=0
  function step(t){
   id=requestAnimationFrame(step)
   if(t-last<30)return
   last=t;place.current(Date.now()+clockOffset.current)
  }
  id=requestAnimationFrame(step)
  return ()=>cancelAnimationFrame(id)
 },[reduced])
 useEffect(()=>{place.current(now)})
 useEffect(()=>{
  const watch=new ResizeObserver(([e])=>fit(e.contentRect.width||700))
  watch.observe(frame.current)
  return ()=>watch.disconnect()
 },[])
 const notes=chain?.alerts||{}
 const noteKey=Object.entries(notes).map(v=>v.join()).join('|')
 const ground=useMemo(()=>tiles.map(p=>{
  const b=g.land[p],[x,y]=spot(p),k=area(p)
  const free=!b&&building&&around(p,g.n).some(q=>g.land[q]==='road'),right=free&&(tool==='road'||beauty[tool]||zones[k][2].includes(tool))
  return <g key={p} transform={shift(p)} data-p={p} role="button" tabIndex="0" aria-label={named(g,p)+' ô '+p+(notes[b]?' · '+notes[b].join(', '):'')}>
   <path className="tw-tile" d={diamond} fill={b==='road'?'#cbd0be':free?right?'#ffe55c':'#fff3bd':zones[k][3]} fillOpacity={free||b==='road'||(x+y)%2?1:.86} stroke={free?'#ba8735':'#7fae55'} strokeWidth="1.4"/>
   {b==='road'?<Road p={p} g={g}/>:free?<path d="M-8 0h16M0 -8V8" stroke="#9c7224" strokeWidth="4"/>:!b&&<path d="M-9 1l-3 -7 9 6 7 -10 2 10 9 -4 -4 8Z" fill="#6ba548"/>}
  </g>
 }),[tiles,g.rev,code,tool,noteKey])
 const blocks=useMemo(()=>tiles.map(p=>{
  const b=g.land[p],[x,y]=spot(p)
  if(b==='road')return around(p,g.n).filter(q=>g.land[q]==='road').length>2?<g key={p} transform={shift(p)}><Signal/></g>:null
  if(!b)return !tool&&hash(x+1,y+2)%7<2?<g key={p} transform={shift(p)} pointerEvents="none"><Tree s={.65+(x+y)%5*.1} pink={(x*3+y)%4===0} tone={tone}/></g>:null
  return <g key={p} transform={shift(p)} data-p={p} className="tw-building" pointerEvents={building?'none':'auto'}><Building type={b} night={dark} lv={g.lv?.[p]||0}/></g>
 }),[tiles,g.rev,code,tool,dark,tone])
 function zoom(step){
  change(v=>({...v,z:Math.min(4,Math.max(.85,v.z+step))}))
 }
 const point=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(e.currentTarget.getScreenCTM().inverse())
 function down(e){
  if(e.button!==0)return
  drag.current={id:e.pointerId,point:point(e),view,p:e.target.closest('[data-p]')?.dataset.p,moved:false}
  e.currentTarget.setPointerCapture(e.pointerId)
 }
 function move(e){
  const d=drag.current
  if(d?.id!==e.pointerId)return
  const pt=point(e),dx=pt.x-d.point.x,dy=pt.y-d.point.y
  if(Math.hypot(dx,dy)<8&&!d.moved)return
  d.moved=true
  change({...d.view,x:clamp(d.view.x+dx,w*view.z*.83),y:clamp(d.view.y+dy,h*view.z*.44)})
 }
 function up(e){
  const d=drag.current
  if(d?.id===e.pointerId&&!d.moved&&d.p!==undefined)choose(Number(d.p))
  drag.current=null
 }
 function key(e){
  const p=e.target.closest?.('[data-p]')?.dataset.p
  if(p!==undefined&&(e.key==='Enter'||e.key===' ')){e.preventDefault();pressed.current(Number(p))}
 }
 const center=w/2-54
 return <div ref={frame} className={'tw-map'+(dark?' tw-dark':'')}>
 <svg viewBox={[-w-25,-138,2*w+50,h].join(' ')} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={()=>drag.current=null} onKeyDown={key} aria-label="Bản đồ thị trấn">
 <g transform={'translate('+view.x+' '+(center+view.y)+') scale('+view.z+') translate(0 '+(-center)+')'}>
 <Country n={g.n} tone={tone}/>
 <path d={'M'+(-w)+' '+(w/2-26)+'l'+w+' '+w/2+' '+w+' '+(-w/2)+'v17l-'+w+' '+w/2+' '+(-w)+' '+(-w/2)+'Z'} fill="#9f663f" stroke="#714832" strokeWidth="2"/>
 <Pier n={g.n}/>
 {ground}
 <g ref={movers} pointerEvents="none">
 {trucks.map(v=><g key={'t'+v.id}><g>{[false,true].map(back=><g key={back}><Truck back={back} color={v.id==='job'?['#ffbe44','#d4812f']:['#ff7a5e','#c34a35']}/></g>)}</g></g>)}
 {ships.map(v=><g key={'s'+v.id}><g><Ship cls={v.cls}/></g></g>)}
 {!reduced&&life.traffic.map((_,k)=><g key={'c'+k}><g>{[false,true].map(back=><g key={back}><Car back={back} color={cars[k%4]}/></g>)}</g></g>)}
 {!reduced&&life.people.map((_,k)=><g key={'p'+k}><g><Person k={k} hat={g.hat}/></g><text textAnchor="middle" y="-25" fontSize="11"/></g>)}
 </g>
 {blocks}
 {fest&&<g pointerEvents="none">{tiles.filter(p=>p%4===0).map(p=><g transform={shift(p)} key={p}><path d="M0 -20v-60" stroke="#88594a" strokeWidth="2"/><ellipse cy="-83" rx="10" ry="14" fill={p%8?'#fa6b57':'#ffd446'}/></g>)}</g>}
 <g pointerEvents="none">{Object.keys(notes).map(k=>{
  const p=tiles.find(v=>g.land[v]===k)
  return p!==undefined&&<g key={k} transform={at([xy(p)[0]+24,xy(p)[1]-(k==='farm'?98:82)])}><g transform={'scale('+Math.min(1.5,big)+')'}><g className="tw-alert"><circle r="11" fill="#e5383b" stroke="#fff" strokeWidth="2.5"/><text textAnchor="middle" y="5" fontSize="14" fontWeight="800" fill="#fff">{notes[k].length>1?notes[k].length:'!'}</text></g></g></g>
 })}</g>
 <g ref={labels} pointerEvents="none">
 {trucks.map(v=><g key={v.id}><Bubble big={big} ok={v.until<=now} text={v.until<=now?'✓ Đã tới':(brief?v.cargo.split(' ')[0]+' ':v.cargo+' · ')+clock(v.until-now)}/></g>)}
 {ships.map(v=><g key={v.id}><Bubble big={big} ok={v.until<=now} text={v.state==='dock'?brief?'📦 Chờ':'📦 '+v.place:v.until<=now?'💰 Đã về':(brief?'🌊 ':v.place+' · ')+clock(v.until-now)}/></g>)}
 </g>
 {building&&<g pointerEvents="none">{[[1,1],[g.n-2,1],[1,g.n-2],[g.n-2,g.n-2]].map(([x,y],k)=><g key={k} transform={at(iso(x,y))}><Bubble big={Math.max(1,big*.72)} text={zones[k][1]+' '+zones[k][0]}/></g>)}</g>}
 </g>
 {climate(g.tick)==='Mây'&&<g fill="#fff" opacity=".65" pointerEvents="none">
 {[-1,1].map(side=><path key={side} transform={'translate('+side*w*.64+' -60)'} d="M-50 0q-10-22 20-22q14-40 50-10q27-5 30 15q23 0 17 17Z"/>)}
 </g>}
 {dark&&<rect x={-3*w} y={-2*h} width={w*6} height={h*5} fill="#24206344" pointerEvents="none"/>}
 {!rain&&(tone===0||tone===3)&&<g className="tw-fall" pointerEvents="none">{Array.from({length:26},(_,k)=><ellipse key={k} cx={k*167%(2*w)-w} cy={k*97%h-138} rx={tone?3:4} ry={tone?3:2.4} fill={tone?'#fff':'#ff9dbb'} opacity=".85"/>)}</g>}
 {rain&&<g className="tw-rain" stroke="#f5ffff" strokeWidth="2" pointerEvents="none">{Array.from({length:65},(_,k)=><path key={k} d={'M'+(k*139%(2*w)-w)+' '+(k*83%h-138)+'l-6 15'}/>)}</g>}
 </svg>
 <div className="tw-zoom">
 <button aria-label="Thu nhỏ" onClick={()=>zoom(-.3)}>−</button>
 <button aria-label="Căn giữa" onClick={()=>change(start)}>◎</button>
 <button aria-label="Phóng to" onClick={()=>zoom(.3)}>+</button>
 </div>
 </div>
}
