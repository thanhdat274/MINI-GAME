import React from 'react'
import {Person,Window,Pot} from './Cover'
import {dishes,decor} from './rules.mjs'

function Wall({n}){
 return <g transform="matrix(1 .5 0 1 0 0)">
 {Array.from({length:n},(_,i)=><g key={i} transform={'translate('+i*50+' 0)'}>
 <rect y="-105" width="51" height="106" fill={i%2?'#ffdc99':'#ffdfaa'}/>
 <rect y="-27" width="51" height="28" fill="#be7349"/>
 <path d="M0 -103H51M0 -27H51M0 -3H51" stroke="#854832" strokeWidth="6"/>
 <path d="M0 -107H51M0 -29H51" stroke="#ffe2aa" strokeWidth="3"/>
 <path d="M10 -23V-6M30 -23V-6" stroke="#a45b3c" strokeWidth="3"/>
 {i%2===1&&<g transform="translate(0 -12)"><Window/></g>}
 </g>)}
 </g>
}
function Table({o}){
 return <g stroke="#87442e" strokeWidth="1.8">
 <ellipse rx="35" ry="13" fill="#83411f33" stroke="none"/>
 <rect x="-30" y="-50" width="32" height="34" rx="8" fill="#bc643d"/>
 <rect x="-26" y="-46" width="24" height="21" rx="6" fill="#ef9670"/>
 {o&&o.stage!=='walk'&&o.stage!=='dirty'&&<g transform="translate(-13 -20) scale(.94)"><Person id={o.id>>3}/></g>}
 <path fill="#985036" d="M-21 -16V3L-15 5V-12M24 -12V5L30 2V-16M2 -11V9L9 11V-10"/>
 <ellipse cx="5" cy="-16" rx="33" ry="15" fill="#bf653c"/>
 <ellipse cx="5" cy="-22" rx="34" ry="15" fill="#ffedc2"/>
 <path d="M-25 -28Q-2 -22 13 -8L26 -11Q14 -25 -9 -35Z" fill="#e77963" stroke="none"/>
 <ellipse cx="5" cy="-23" rx="15" ry="7" fill="#fff" stroke="#bf947b"/>
 {o?.stage==='eat'&&<text x="5" y="-22" stroke="none" fontSize="22" textAnchor="middle">{dishes[o.dish][0]}</text>}
 {o?.stage==='dirty'&&<path d="M-2 -24l4 2m3 -4l2 3m3 0l4 2" stroke="#ad642c" strokeWidth="3"/>}
 </g>
}
function Counter({cake}){
 return <g stroke="#713d32" strokeWidth="2" strokeLinejoin="round">
 <path d="M-40 -27L0 -47L40 -27V-8L0 12L-40 -8Z" fill="#a9583a"/>
 <path d="M-40 -27L0 -7V12L-40 -8Z" fill="#df945b"/>
 <path d="M-41 -30L0 -50L41 -30L0 -10Z" fill="#fff0c7"/>
 {cake?<><path d="M-34 -30V-58L0 -74L34 -58V-30L0 -14Z" fill="#c4f5ff" opacity=".8"/><text y="-33" x="-19" fontSize="32" stroke="none">🍰</text></>:<>
 <ellipse cy="-31" rx="23" ry="11" fill="#fb643e"/>
 <path d="M-20 -49V-34Q0 -18 20 -34V-49" fill="#8ab1b5"/>
 <ellipse cy="-49" rx="21" ry="9" fill="#e3f5ef"/>
 <ellipse cy="-49" rx="17" ry="6" fill="#ef9039"/>
 <path className="bs-steam" d="M-7 -58q-6 -7 0 -15M6 -58q-6 -9 0 -17" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round"/>
 </>}
 </g>
}
const words={ask:'Gọi món',queue:'Chờ bếp',cook:'Đang nấu',ready:'Mang món',eat:'Đang ăn',bill:'Thu tiền',dirty:'Dọn đĩa'}
function Bubble({o}){
 const icon={ask:dishes[o.dish][0],ready:'🛎️',bill:'🪙',dirty:'🧽'}[o.stage]
 if(!icon)return null
 return <g transform="translate(-12 -97)">
 <path d="M-21 -13Q-21 -22 -12 -22H12Q21 -22 21 -13V9Q21 17 12 17H5L0 24L-5 17H-12Q-21 17 -21 9Z" fill="#fffdf3" stroke="#9c5034" strokeWidth="2.5"/>
 <text textAnchor="middle" y="7" fontSize="24">{icon}</text>
 </g>
}
const pos=(i,n)=>[(i%n-Math.floor(i/n))*50,(i%n+Math.floor(i/n)+1)*25]
const transform=(i,n)=>'translate('+pos(i,n).join(' ')+')'
export default function Room({f,edit,selected,choose}){
 const {n,items,orders,staff}=f,w=n*50
 const tiles=Array.from({length:n*n},(_,i)=>i)
 const at=i=>orders.find(o=>o.seat===i)
 const item=i=>i===f.door?'door':i===f.stove?'stove':items[i]
 const action=i=>edit?choose(i):choose(at(i)?.seat)
 const interactive=(i,title)=>({role:'button',tabIndex:0,'aria-label':title,onClick:()=>action(i),onKeyDown:e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();action(i)}}})
 const actors=[...orders.filter(o=>o.stage==='walk'),...f.exits,...staff]
 return <svg className="bs-room" viewBox={[-w-34,-137,2*w+68,w+197].join(' ')} aria-label="Bên trong nhà hàng">
 <rect x={-w-34} y="-137" width={2*w+68} height={w+197} fill="#ffedc5"/>
 <path fill="#cceba0" d={'M'+(-w-34)+' 25 Q-150 -66 0 10 T'+(w+34)+' 12V'+(w+60)+'H'+(-w-34)+'Z'}/>
 {Array.from({length:36},(_,i)=><g key={i} transform={'translate('+((83*i)%(2*w)-w)+' '+(32+137*i%w)+')'}>
 <path d="M-5 0l-3 -7L0 -2L3 -10L6 0" fill="#9acf71"/>
 <circle cy="-5" r="4" fill={i%2?'#fff':'#ffbc67'}/>
 </g>)}
 <path d={'M0 0L'+w+' '+w/2+'v18L0 '+(w+18)+'L'+(-w)+' '+(w/2+18)+'v-18Z'} fill="#a75a3a" stroke="#753c31" strokeWidth="3"/>
 <Wall n={n}/><g transform="scale(-1 1)"><Wall n={n}/></g>
 {tiles.map(i=><g key={i} transform={transform(i,n)} {...(edit?interactive(i,'Ô '+(i+1)): {})}>
 <path d="M0 -25L50 0L0 25L-50 0Z" fill={selected===i?'#91dfae':(i%n+Math.floor(i/n))%2?'#ffd59b':'#ffedc4'} stroke={edit?'#c17846':'#e4a86c'} strokeWidth={edit?2:1}/>
 {edit&&!item(i)&&<circle r="5" fill="#cb8749"/>}
 </g>)}
 <g transform={transform(f.door,n)} pointerEvents="none"><path d="M-38 0L0 -19L38 0L0 19Z" fill="#c8564c" stroke="#fff6c8" strokeWidth="4"/><text y="6" textAnchor="middle" fill="white" fontWeight="900" fontSize="15">VÀO</text></g>
 {tiles.filter(item).sort((a,b)=>pos(a,n)[1]-pos(b,n)[1]).map(i=>{
  const k=item(i),o=at(i)
  const name=decor[k]?.[0]||(k==='door'?'Cửa':'Bếp')
  return <g key={i} transform={transform(i,n)} {...(edit||k==='table'?interactive(i,name+' '+(i+1)+(o&&words[o.stage]?' · '+words[o.stage]:'')):{})}>
  {k==='door'?<ellipse rx="35" ry="16" fill="transparent"/>:k==='table'?<Table o={o}/>:k==='pot'?<Pot/>:k==='lamp'?<g stroke="#b56542" strokeWidth="2"><ellipse rx="15" ry="6" fill="#e98d56"/><path d="M0 0V-36" strokeWidth="5"/><circle cy="-37" r="29" fill="#ffea6c" opacity=".4" stroke="none"/><path d="M-13 -44Q-24 -74 -9 -70L-2 -51H2L9 -70Q24 -74 13 -44Q29 -20 0 -19Q-29 -20 -13 -44" fill="#fff6c2"/><path d="M-7 -36v4M7 -36v4M-2 -30h4" strokeWidth="3"/></g>:<Counter cake={k==='cake'}/>}
  {o&&['ask','queue','cook','ready'].includes(o.stage)&&<g transform="translate(-21 13)"><rect width="44" height="7" rx="3" fill="#894935"/><rect width={Math.min(44,o.patience*.65)} height="6" rx="3" fill={o.patience<18?'#ff4841':'#80db66'}/></g>}
  </g>
 })}
 <g pointerEvents="none">
 {actors.map(a=>{
  const [x,y]=pos(a.pos,n),task=orders.find(o=>o.id===a.id),chef=a.role==='cook'
  const idx=staff.indexOf(a),offset=chef?[-24,24,0][staff.filter(v=>v.role===a.role).indexOf(a)]:a.role?22:0
  return <g className="bs-walk" key={a.role?'staff'+idx:'guest'+a.id} style={{transform:'translate('+(x+offset)+'px,'+(y+(chef?(offset?-25:-42):a.role?10:0))+'px)'}}>
   <Person role={a.role} id={a.role?idx+2:a.id>>3} working={!a.role||!!task}/>
   {a.role&&task&&(chef||task.stage==='ready')&&<text x="-30" y="-8" fontSize="23">{dishes[task.dish][0]}</text>}
  </g>
 })}
 </g>
 {!edit&&orders.map(o=><g key={o.id} transform={transform(o.seat,n)} onClick={()=>choose(o.seat)}><Bubble o={o}/></g>)}
 <g pointerEvents="none">{f.events.map((e,i)=><g key={e.t+'-'+i} transform={transform(e.p,n)}><text className="bs-pop" textAnchor="middle" y="-72" fontWeight="900" fontSize="23" fill="#a63c1e" stroke="#fffbd3" strokeWidth="6" paintOrder="stroke">{e.text}</text></g>)}</g>
 </svg>
}
