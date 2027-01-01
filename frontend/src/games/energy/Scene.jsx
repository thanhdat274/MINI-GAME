import React from 'react'
import {Plant,House,Battery,line} from './Cover'
import {plants,plots,lamps,skies,openPlots,charge,room,power,output,dusty,sky,night,price,level} from './rules.mjs'

// Chạm được bằng chuột, tay và bàn phím.
export const tap=(label,go)=>({role:'button',tabIndex:0,'aria-label':label,className:'en-tap',onClick:go,onKeyDown:e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();go()}}})
export const clock=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function Sky({h,dark,kind=0}){
 return <><rect width="600" height={h} fill={dark?'#33437c':['#c9ecff','#d5e3ef','#b9cbdc','#cdeef0'][kind]}/>
 {dark?<><path d="M542 26a24 24 0 1 0 18 40a20 20 0 0 1 -18 -40Z" fill="#ffe9a3"/>{[[40,40],[120,22],[210,54],[330,24],[420,48],[480,18],[585,90]].map(([x,y])=><circle key={x} className="en-glow" cx={x} cy={y} r="2.4" fill="#fff"/>)}</>
  :kind===0&&<circle cx="552" cy="42" r="25" fill="#ffdc5a"/>}
 <g fill={dark?'#6576ad':kind===2?'#93a5b9':'#fff'}><path className="en-cloud" d="M70 46q10 -20 30 -10q20 -18 34 6q24 2 14 20H74q-18 -4 -4 -16Z"/>{kind>0&&<path className="en-cloud" d="M300 30q10 -20 30 -10q20 -18 34 6q24 2 14 20H304q-18 -4 -4 -16Z"/>}</g>
 {kind===2&&<path className="en-rain" d="M60 76l-7 18M112 80l-7 18M180 70l-7 18M250 88l-7 18M310 62l-7 18M372 72l-7 18M440 90l-7 18M510 70l-7 18M570 92l-7 18" stroke="#5aa9dc" strokeWidth="4" strokeLinecap="round"/>}
 {kind===3&&<path className="en-cloud" d="M170 84h70q14 0 12 -12t-15 -6M210 102h120q16 0 14 -13t-17 -6" fill="none" stroke={dark?'#a9b8e6':'#7fb9c4'} strokeWidth="5" strokeLinecap="round"/>}</>
}
const place=k=>{const c=k%3,r=Math.floor(k/3);return [232+(c-r)*78,172+(c+r)*41]}
export default function Scene({g,now,at,pick,total,wire,sell}){
 const dark=night(now),kind=sky(now),full=charge(g)>=room(g)
 return <svg className="en-scene" viewBox="0 0 600 400" role="group" aria-label="Công viên năng lượng">
 <Sky h={400} dark={dark} kind={kind}/>
 <path d="M0 140Q130 84 290 126T600 104V400H0Z" fill={dark?'#4f7f7c':'#b3e39b'}/><path d="M0 196Q300 168 600 190V400H0Z" fill={dark?'#41706a':'#93d47b'}/>
 {[[20,140,2],[62,126,1],[104,118,3],[330,118,4],[372,116,0],[414,112,5],[456,110,1]].map(([x,y,c],k)=><g key={x} transform={`translate(${x} ${y}) scale(.9)`}><House c={c} on={k<Math.min(7,1+Math.ceil(g.lit/2))}/></g>)}
 {/* Dây từ các ô đất tới pin */}
 <path d="M330 300Q440 340 520 306" fill="none" stroke={line} strokeWidth="8"/><path className="en-flow" d="M330 300Q440 340 520 306" fill="none" stroke="#ffcb3d" strokeWidth="4" strokeDasharray="9 6"/>
 {Array.from({length:plots},(_,k)=>{
  const [x,y]=place(k),p=g.plants[k],open=k<openPlots(g),dust=p&&dusty(g,p,now),run=p&&!full&&output(g,p,now)>0
  const label=p?plants[p.kind][1]+' cấp '+p.lv+' ô '+(k+1)+(dust?', bám bụi':''):open?'Đất trống ô '+(k+1):'Ô '+(k+1)+' mở ở cấp '+(k-2)
  return <g key={k} {...tap(label,()=>pick(k))} transform={`translate(${x} ${y})`}>
  <path d="M-72 0L0 36V48L-72 12Z" fill="#a9794f"/><path d="M72 0L0 36V48L72 12Z" fill="#8a5d3b"/>
  <path d="M0 -36L72 0L0 36L-72 0Z" fill={open?dark?'#6fa98a':'#c9efa6':dark?'#61757a':'#d9d7c6'} stroke={at===k?'#ff9f1c':line} strokeWidth={at===k?5:1.8} strokeLinejoin="round"/>
  {p?<g transform="translate(-2 12)"><Plant {...p} run={run} dust={dust}/></g>:<text y="9" textAnchor="middle" fontSize={open?30:20} fontWeight="800" fill={open?'#4f8f3a':dark?'#e3e8f0':'#66645a'}>{open?'+':'🔒'+(k-2)}</text>}
  </g>
 })}
 {/* Số cấp và dấu cần lau nằm trên cùng để không bị trạm khác che */}
 {g.plants.map((p,k)=>p&&<g key={k} transform={`translate(${place(k)})`} pointerEvents="none"><g transform="translate(0 30)"><circle r="12" fill="#fff" stroke={line} strokeWidth="2"/><text y="5" textAnchor="middle" fontSize="14" fontWeight="800" fill={line}>{p.lv}</text></g>{dusty(g,p,now)&&<text className="en-bob" x="-36" y="-18" textAnchor="middle" fontSize="25">🧽</text>}</g>)}
 {/* Pin và bảng giá */}
 <g {...tap('Bán điện, pin có '+charge(g)+' trên '+room(g)+' số điện',sell)}><rect x="468" y="150" width="130" height="172" fill="transparent"/><g transform="translate(528 302)"><Battery v={charge(g)/room(g)}/></g>
 <rect x="478" y="152" width="106" height="30" rx="15" fill="#fff" stroke={line} strokeWidth="2.5"/><text x="531" y="173" textAnchor="middle" fontSize="17" fontWeight="800" fill={line}>⚡ {charge(g)}/{room(g)}</text></g>
 <g {...tap(total?'Nối điện, '+total+' khu đang chờ':'Nối điện cho khu phố',wire)} transform="translate(70 372)"><rect x="-66" y="-74" width="134" height="96" fill="transparent"/>
 <g className="en-bob" stroke={line} strokeWidth="2.2" strokeLinejoin="round"><path d="M-58 -46L-50 -54H22L14 -46Z" fill="#fff1b0"/><path d="M-58 -46H14V-2H-58Z" fill="#ffcb3d"/><path d="M14 -36H38Q50 -34 54 -18H60V-2H14Z" fill="#7cc4e8"/><path d="M20 -31H36Q44 -29 46 -19H20Z" fill="#e5f7ff"/><path d="M-20 -40L-31 -23H-22L-26 -9L-11 -28H-20Z" fill="#fff"/><path d="M-54 -58H30" stroke="#a9714d" strokeWidth="5"/></g>
 {[-38,36].map(x=><g key={x}><circle cx={x} cy="0" r="11" fill="#4a4a5c"/><circle cx={x} r="4.5" fill="#fff"/></g>)}
 {total>0&&<g transform="translate(-50 -66)"><rect x="-17" y="-13" width="34" height="25" rx="12" fill="#e2483b" stroke="#fff" strokeWidth="2"/><text y="5" textAnchor="middle" fontSize="15" fontWeight="800" fill="#fff">{total}</text></g>}</g>
 <g><rect x="160" y="8" width="252" height="30" rx="15" fill="#ffffffee" stroke={line} strokeWidth="2"/><text x="286" y="29" textAnchor="middle" fontSize="16" fontWeight="800" fill={line}>{dark?'🌙':skies[kind][0]} {skies[kind][1]}{dark?' đêm':''} · +{full?0:power(g,now)}/10 phút · {price(now)} xu</text></g>
 {g.lamps.slice(0,5).map((k,i)=><text key={k} x={392+i*38} y="384" textAnchor="middle" fontSize="27">{lamps[k][0]}</text>)}
 </svg>
}
// Đèn trang trí, chân đặt ở gốc tọa độ.
function Lamp({k}){
 const glow=['#ffcb3d','#ff8fb0','#7cd0f5','#8ed36b']
 return <g stroke={line} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
 {k!==7&&<ellipse cx="3" rx="28" ry="7" fill="#ffe27a66" stroke="none"/>}
 {k===0&&<><path d="M-34 0V-50M34 0V-50" strokeWidth="4"/><path d="M-34 -50Q0 -28 34 -50" fill="none"/>{[-20,0,20].map((x,i)=><g key={x} className="en-glow"><ellipse cx={x} cy={-32+(x?-3:3)} rx="8" ry="10" fill={['#ff7d6b','#ffcb3d','#ff8fb0'][i]}/></g>)}</>}
 {k===1&&<><path d="M-5 0L-3 -36H3L5 0Z" fill="#fff3d9"/><path className="en-glow" d="M-22 -34Q-18 -62 0 -62T22 -34Z" fill="#ff8a72"/><circle cx="-8" cy="-47" r="4" fill="#fff" stroke="none"/><circle cx="8" cy="-50" r="5" fill="#fff" stroke="none"/></>}
 {k===2&&<><path className="en-glow" d="M0 -26Q-22 -66 -28 -24M0 -26Q22 -66 28 -24M0 -26V-60" fill="none" stroke="#6fcdf5" strokeWidth="5"/><path d="M-34 -16H34L24 0H-24Z" fill="#dfe6f2"/><ellipse cy="-16" rx="34" ry="8" fill="#8be0ff"/></>}
 {k===3&&<><path d="M-4 0V-12H4V0Z" fill="#a9714d"/><path d="M-26 -10L0 -44L26 -10ZM-20 -30L0 -60L20 -30Z" fill="#4fae63"/>{[[-12,-17],[10,-16],[0,-29],[-7,-40],[8,-38]].map(([x,y],i)=><circle key={x} className="en-glow" cx={x} cy={y} r="4" fill={glow[i%4]}/>)}<path d="M0 -70l3 7h7l-6 5l2 7l-6 -4l-6 4l2 -7l-6 -5h7Z" fill="#ffcb3d" strokeWidth="1.5"/></>}
 {k===4&&<><path d="M-30 -4H30V4H-30Z" fill="#ffcb3d"/><path d="M0 -4V-46" strokeWidth="4"/><path d="M-34 -42L0 -66L34 -42Z" fill="#ff8fb0"/>{[-18,18].map(x=><g key={x}><path d={`M${x} -42V-4`} stroke="#d99a2b"/><path d={`M${x-10} -18q3 -10 12 -8l5 -6l4 8l-5 3v8h-16Z`} fill="#fff"/></g>)}</>}
 {k===5&&<><path d="M-20 0L0 -42L20 0" fill="none" strokeWidth="4"/><g transform="translate(0 -42)"><g className="en-turn"><circle r="28" fill="none" stroke="#7c6bd6" strokeWidth="4"/>{[0,60,120,180,240,300].map(a=><g key={a} transform={`rotate(${a})`}><path d="M0 0V-28" strokeWidth="1.5"/><circle cy="-28" r="6" fill={glow[a/60%4]}/></g>)}</g></g></>}
 {k===6&&<><path d="M-16 0L-6 -60H6L16 0Z" fill="#8fa3d9"/><path d="M-13 -18H13M-10 -36H10" strokeWidth="1.800"/><circle className="en-glow" cy="-66" r="9" fill="#ffe27a"/><path d="M12 -70L44 -82V-56L12 -62Z" fill="#ffe27a99" stroke="none"/></>}
 {k===7&&<g className="en-glow" strokeWidth="5">{[0,45,90,135,180,225,270,315].map(a=><path key={a} transform={`rotate(${a})`} d="M0 -12V-34" stroke={glow[a/45%4]}/>)}</g>}
 </g>
}
// Phố đèn, món chưa có hiện mờ.
export function Street({g}){
 const spot=[[78,176],[172,228],[284,176],[392,232],[500,182],[66,246],[552,246],[300,62]]
 return <svg className="en-street" viewBox="0 0 600 264" role="img" aria-label={'Phố đèn có '+g.lamps.length+' trên '+lamps.length+' món'}>
 <Sky h={264} dark/><path d="M0 120Q150 88 300 112T600 100V264H0Z" fill="#4f7f7c"/><path d="M0 166Q300 140 600 162V264H0Z" fill="#41706a"/><path d="M0 204Q300 178 600 200V222Q300 200 0 226Z" fill="#77809c"/>
 {[[128,140,0],[224,132,1],[344,132,2],[444,136,3]].map(([x,y,c])=><g key={x} transform={`translate(${x} ${y}) scale(1.3)`}><House on c={c}/></g>)}
 {[7,0,1,2,3,4,5,6].map(k=><g key={k} transform={`translate(${spot[k]}) scale(${k===7?1.3:1})`} opacity={g.lamps.includes(k)?1:.2}><Lamp k={k}/></g>)}
 </svg>
}
