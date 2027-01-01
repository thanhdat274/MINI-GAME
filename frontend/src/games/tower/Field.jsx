import React from 'react'
import {maps,routes,range,types} from './rules.mjs'
import {Tower,Castle} from './Cover'
const Ground=React.memo(function Ground({id}){
 const m=maps[id],paths=routes(id).map(r=>r.map(p=>p.join(',')).join(' '))
 return <>
  <rect width="800" height="460" fill={m.ground}/>
  {Array.from({length:110},(_,i)=><ellipse key={i} cx={i*119%800} cy={i*i*41%460} rx={5+i%8} ry="4" fill={m.shade} opacity=".45"/>)}
  {Array.from({length:40},(_,i)=>{
    const x=18+i*123%763,y=22+i*71%429
    if(m.pads.some(([a,b])=>Math.hypot(a-x,b-y)<47))return null
    return <g key={i} transform={'translate('+x+' '+y+')'}>
     <ellipse cy="6" rx="16" ry="7" fill="#152b4533"/>
     <path d="M0 6V-18" stroke="#6c4140" strokeWidth="6"/>
     {id===1?<path d="M-12-23V-12H11V-27M0 0V-33" fill="none" stroke="#338762" strokeWidth="8" strokeLinejoin="round"/>:<>
      <path d="M-19-4 0-45 19-4Z" fill={id===4?'#3d2430':'#20785b'}/>
      <path d="M-15-17 0-48 15-17Z" fill={id===2?'#fff':id===4?'#ff7a3d':'#38a869'}/>
     </>}
    </g>
  })}
  <g strokeLinejoin="round" fill="none">
   {[['#544336',60],[m.road,51],['#d9b98c',4]].map(([color,width],i)=>paths.map((path,j)=><polyline key={i+'-'+j} points={path} stroke={color} strokeWidth={width} strokeDasharray={i===2?'11 17':undefined}/>))}
  </g>
  {routes(id).map((r,j)=><path key={j} d={'M11 '+(r[0][1]-13)+'l16 13-16 13'} fill="none" stroke="#af402c" strokeWidth="7"/>)}
  <g transform={'translate(756 '+routes(id)[0].at(-1)[1]+')'}><Castle/></g>
 </>
})
function Mob({e}){
 const tint=e.freeze>0||e.slow>0?'#67e7ff':['#94c349','#e89452','#a6a3c6','#bd4c85','#8d6bd1','#f4f1ff','#49cfa0','#7fe6c3','#5d6b8c','#f2653a'][e.kind]
 return <g transform={'translate('+e.x+' '+e.y+') scale('+[1,.88,1.2,1.65,.85,1,1.25,.75,1.6,1.7][e.kind]+')'}>
  <ellipse cy="14" rx="16" ry="6" fill="#37253966"/>
  <g stroke="#342134" strokeWidth="2.7" fill={tint} strokeLinejoin="round">
   <path d="M-10 7V16M10 7V16" strokeWidth="6"/>
   {e.kind===4&&<path d="M-12-4-36-20-30-2-36 8-12 6M12-4 36-20 30-2 36 8 12 6"/>}
   <rect x="-15" y="-17" width="30" height="30" rx="10"/>
   {e.kind===9&&<path d="M-12-6-38-26-32-4-38 8-13 8M12-6 38-26 32-4 38 8 13 8" fill="#a5281f"/>}
   {e.kind===9&&<path d="M-11-15-15-30-3-17M11-15 15-30 3-17" fill="#ffcb32"/>}
   {e.kind===8&&<><path d="M-14-10-22-28-2-16M14-10 22-28 2-16"/><path d="M-8-17-9-27-3-22 0-29 3-22 9-27 8-17Z" fill="#ffcb32"/></>}
   {e.kind===1&&<path d="M-14-10-20-24-3-16M14-10 20-24 3-16"/>}
   {e.kind===2&&<path d="M-18-5Q-15-30 0-21 15-30 18-5Z" fill="#585e80"/>}
   {e.kind===3&&<path d="M-14-12-19-27-7-21 0-30 7-21 19-27 14-12Z" fill="#ffcb32"/>}
   {e.kind===5&&<path d="M-4-27h8v5h5v8h-5v5h-8v-5h-5v-8h5Z" fill="#ff5a6e"/>}
   {e.curse>0&&<circle r="20" cy="-2" fill="none" stroke="#ff82bc" strokeDasharray="5 5"/>}
   <path d="M-11-5-3-2M11-5 3-2M-5 7H5" fill="none"/>
  </g>
  <path d="M-16-34H16" stroke="#342134" strokeWidth="6"/>
  <path d={'M-15-34h'+30*e.hp/e.max} stroke="#ff4862" strokeWidth="4"/>
 </g>
}
export default function Field({g,index,select,kind}){
 const m=maps[g.map],pad=m.pads[index],t=g.towers[index]
 return <svg className="towerField" viewBox="0 0 800 460" aria-label="Bản đồ phòng thủ">
  <Ground id={g.map}/>
  {pad&&<circle cx={pad[0]} cy={pad[1]} r={t?range(t):types[kind][2]} fill="#fffbe533" stroke="#fff" strokeWidth="3" strokeDasharray="10 6"/>}
  {m.pads.map(([x,y],i)=><g key={i} role="button" tabIndex={0} aria-label={'Ô xây '+(i+1)} transform={'translate('+x+' '+y+')'} onClick={()=>select(i)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(i)}}}>
   <circle r="35" fill="transparent"/>
   <circle cy="3" r="27" fill={index===i?'#ffdc54':'#fff0c6'} stroke={i===index?'#fff':'#69533b'} strokeWidth="4"/>
   {g.towers[i]?<g opacity={g.towers[i].stun>0?.45:1}><Tower t={g.towers[i]}/>{g.towers[i].stun>0&&<text y="-20" textAnchor="middle" fontSize="26">🔥</text>}</g>:<path d="M-12 3H12M0-9V15" stroke="#754735" strokeWidth="7" strokeLinecap="round"/>}
  </g>)}
  <g pointerEvents="none">
   {g.mobs.map(e=><Mob key={e.id} e={e}/>)}
   {g.fx.map((f,i)=>f.kind===5?<circle key={i} cx={f.x} cy={f.y} r={30-f.life*65} fill="none" stroke="#fff239" strokeWidth="5" opacity={f.life*3}/>:<g key={i} opacity={Math.min(1,f.life*7)}>
    <line x1={f.x} y1={f.y} x2={f.u} y2={f.v} stroke={types[f.kind][5]} strokeWidth="8"/>
    <line x1={f.x} y1={f.y} x2={f.u} y2={f.v} stroke="#fff" strokeWidth="3"/>
    <circle cx={f.u} cy={f.v} r={f.kind===1?38:f.kind===2?30:9} fill={types[f.kind][5]} opacity=".8"/>
   </g>)}
  </g>
 </svg>
}
