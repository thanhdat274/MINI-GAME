import React from 'react'

const fur='#fff3d0',gold='#ffc83f',ink='#521d29'
export const coats=['#df3037','#ed8b13','#079787']
export function Mask({coat=coats[0],mouth=0}){
 return <g stroke={ink} strokeWidth="3" strokeLinejoin="round">
 <path d="M-62 2Q-94-18-75-63Q-32-68-25-38L45-38Q64-70 82-50L65 7" fill={coat}/>
 <path d="M-67-50Q-49-51-34-27L-66-12Z" fill={gold}/>
 <path d="M-12-52Q7-70 42-79L29-42Z" fill={fur}/>
 <path d="M-66 9Q-76-53 1-59Q60-64 69 5L58 45Q9 77-58 41Z" fill={coat}/>
 <path d="M-51-5Q-39-47-8-40L23-13 48-44 63-16" fill="none" stroke={gold} strokeWidth="9"/>
 <g transform={'translate(0 '+mouth+')'}>
 {[-24,-12,0,12,24,36,48].map((a,i)=><path key={i} transform={'translate('+a+' 48)'} d="M-6 0Q-4 27 10 40Q11 18 6 0" stroke="#ffd98e" strokeWidth="2" fill={fur}/>)}
 <path d="M-41 27Q12 53 69 22L64 53Q22 77-29 52Z" fill={coat}/>
 <path d="M-26 41Q18 61 60 37L56 48Q21 68-22 49Z" fill={fur}/>
 </g>
 <path d="M-38 23Q8 3 70 21L66 36Q24 63-39 37Z" fill="#441321"/>
 <path d="M-30 27Q20 40 66 22L63 34Q16 50-26 34Z" fill="white"/>
 {[-22,47].map((cx,i)=><g key={cx} transform={'translate('+cx+' -5) scale('+(i ? .78 : 1)+')'}>
 <circle r="34" fill={fur}/><circle r="27" fill={gold}/><circle r="21" fill="#172137"/>
 <circle r="15" fill="none" stroke="#59d1ca" strokeWidth="4"/>
 <circle cx="7" cy="-7" r="7" stroke="none" fill="white"/><circle cx="-5" cy="7" r="3" stroke="none" fill="white"/>
 <path d="M-36-19Q-45-42-22-38Q-10-55 6-43Q27-44 31-18Q0-38-36-19" fill={fur}/>
 </g>)}
 <circle cx="15" cy="-38" r="15" fill={gold}/><circle cx="15" cy="-38" r="9" fill="#68e8d2"/>
 <path d="M-2 21Q15 0 41 16Q63 2 73 23Q60 40 31 28Q5 42-2 21" fill="#ff7453"/>
 <path d="M9 21q6-7 14 1m23-2q8-8 15-1" fill="none" strokeWidth="5" strokeLinecap="round"/>
 <path d="M-56 24Q-86 14-83 48L-70 40-64 61-50 49-34 65-35 38Z" fill={fur}/>
 </g>
}
function Blossom({x,y}){
 return <g transform={'translate('+x+' '+y+')'}>{[0,72,144,216,288].map(r=><ellipse key={r} transform={'rotate('+r+')'} cy="-6" rx="5" ry="6" fill="#ffda54"/>)}<circle r="3.6" fill="#e87426"/></g>
}
function Lantern({x,y}){
 return <g transform={'translate('+x+' '+y+')'}>
 <path stroke="#842334" strokeWidth="3" d="M0-120V0"/>
 <ellipse fill="#dc2539" rx="23" ry="26"/><ellipse fill="#ff5241" stroke="#ffbf48" rx="14" ry="25"/>
 <path stroke="#ffdc67" strokeWidth="2" d="M0-25V25M0 29v21m-4-18v17m8-17v17"/>
 <path stroke="#91352a" strokeWidth="7" d="M-10-25h20M-10 25h20"/>
 </g>
}
const Town=React.memo(function Town(){
 return <>
 <rect width="800" height="380" fill="#ffcf87"/>
 <circle cx="610" cy="116" r="87" fill="#fff3bc"/>
 <path d="M0 144Q58 89 141 133T347 133T585 168T800 129V380H0" fill="#efa269"/>
 {[0,1,2,3,4].map(i=><g key={i} transform={'translate('+i*178+' '+(151+i%2*28)+')'}>
 <rect x="-50" width="188" height="168" fill={i%2?'#e38a54':'#f1ad59'}/>
 {[0,1,2,3].map(j=><g key={j}><rect x={-35+j*44} y="18" width="31" height="80" rx="5" fill="#9c4d40"/><path stroke="#ffbf66" strokeWidth="3" d={'M'+(-20+j*44)+' 19v78'}/></g>)}
 <path d="M-57 6Q-18-7 0-46H86Q96-18 145 6Z" fill="#965149"/>
 <path d="M-65-5Q30 10 151-5L143 12H-56Z" fill="#713841"/>
 <path d="M-50 12H140M-4-45H91" stroke="#ffdb83" strokeWidth="5"/>
 </g>)}
 <rect y="275" width="800" height="105" fill="#d16b47"/>
 {Array.from({length:32},(_,i)=><g key={i} transform={'translate('+i*26+' '+(248+i*17%24)+')'}>
 <rect x="-13" y="8" width="26" height="34" rx="12" fill={['#32616b','#b53738','#faaf32','#823c51'][i%4]}/>
 <circle r="12" fill="#ffc38b"/><path d="M-13 2Q-13-20 5-13Q15-12 13 1L4-6Q-2 1-13 2" fill="#4c2832"/>
 <path d="M-5 2h2m7 0h2" stroke="#3d2833" strokeWidth="3"/>
 </g>)}
 <path d="M0 294H800V380H0" fill="#c24737"/><path d="M0 301H800M0 358H800" stroke="#ffad5a" strokeWidth="5"/>
 <path d="M0 0Q200 64 400 0Q600 64 800 0" fill="none" stroke="#79372c" strokeWidth="3"/>
 {[62,185,315,481,611,745].map((x,i)=><Lantern key={x} x={x} y={i%3===1?62:48}/>)}
 <path d="M-10 184Q47 143 100 83M808 167Q739 136 693 78" fill="none" stroke="#79352e" strokeWidth="9"/>
 {[0,1,2,3,4,5,6].map(i=><React.Fragment key={i}><Blossom x={i*15} y={164-i*12+i%2*16}/><Blossom x={793-i*16} y={155-i*12+i%2*16}/></React.Fragment>)}
 </>
})
function Pole({at,y,active}){
 return <g transform={'translate('+at+' '+y+')'}>
 <rect x="-14" width="28" height="190" fill="#702335"/><rect x="-9" width="10" height="190" fill="#b53732"/>
 <rect x="-20" y="26" width="40" height="11" rx="3" fill={gold}/>
 <rect x="-45" width="90" height="14" rx="6" fill="#601d2b"/>
 <ellipse rx="46" ry="9" fill={active?'#fffaca':'#ffb547'} stroke="#8b352b" strokeWidth="3"/>
 </g>
}
const top=i=>[282,256,273,234,255,269,241,261][(i+80)%8]
const clamp=t=>Math.min(1,Math.max(0,t))
function pose(i,phase,height,scroll){
 const u=clamp(phase),lift=4*u*(1-u)
 return {x:440+(i+u-scroll)*150,y:top(i)*(1-u)+top(i+1)*u-lift*height}
}
export default function Parade({team,t,kind,progress,reduced}){
 const coat=coats[team]
 const u=reduced?1:clamp(progress),step=t.steps-(u<1?1:0)
 const offset=u<1?u*u*(3-2*u):0
 const front=pose(step,u<1?u*1.18:0,kind===1?60:36,step+offset)
 const rear=pose(step-1,u<1?(u-.15)*1.18:0,kind===1?58:40,step+offset)
 const bob=reduced?0:Math.sin(t.clock*Math.PI/250)
 const crouch=kind===0&&u<1?18*Math.sin(Math.PI*u):0
 const headY=front.y-104+bob*4+crouch
 const stretch=kind===2&&u<1?22*Math.sin(Math.PI*u):0
 const rumpY=rear.y-70-bob*4
 return <svg className="ln-art" viewBox="0 0 800 380" aria-label="Lân nhảy trên mai hoa thung">
 <Town/>
 {[-3,-2,-1,0,1,2,3].map(i=><Pole key={i} at={440+(i-offset)*150} y={top(step+i)} active={i===1}/>)}
 <g stroke={ink} strokeWidth="3">
 <path transform={'translate('+rear.x+' '+rumpY+')'} d="M-9 12Q-70 8-54-33Q-37-5-13-21L4 9" fill={fur}/>
 {[rear,front].map(({x,y},i)=><g key={i}>
 {[-1,1].map(j=><g key={j} transform={'translate('+(x+20*j)+' '+y+')'}>
 <path d="M-14-74H16L12-9H-11Z" fill={coat}/>
 <path d="M-16-40L-6-30 5-42 15-34 14-17H-14Z" fill={gold}/>
 <path d="M-14 0V-13Q0-19 9-12Q25-11 19 0Z" fill={fur}/>
 </g>)}</g>)}
 {Array.from({length:7},(_,i)=>{
  const f=i/6,px=rear.x+(front.x-rear.x)*f,py=rumpY+(headY-rumpY)*f-20*Math.sin(f*Math.PI)
  return <g key={i} transform={'translate('+px+' '+py+') rotate('+(i*4-12)+')'}>
  <path d="M-27 15Q-45-40 0-40Q31-40 28 18L15 42 0 31-20 46Z" fill={i%2?gold:coat}/>
  <path d="M-30 3Q-8 18 21-6L26 10Q-1 35-26 17Z" fill={fur} stroke="none"/>
  <circle cx="-9" cy="-18" r="7" fill={i%2?coat:gold}/></g>
 })}
 </g>
 <g transform={'translate('+(front.x+35+stretch)+' '+headY+') rotate('+(bob*3+crouch-5)+') scale(.97)'}>
 <Mask coat={coat} mouth={6+5*bob}/>
 </g>
 {u<1&&Array.from({length:16},(_,i)=><rect key={i} x={410+(i%2?1:-1)*u*(i*18+50)} y={210-i%5*98*u+110*u*u} width="8" height="14" fill={i%2?'#ffef8c':'#f22f42'} opacity={1-u}/>)}
 </svg>
}
