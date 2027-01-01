import React,{useState} from 'react'
import {styles,happening,season,crops} from './rules.mjs'

function Cottage(){
 return <g stroke="#88462f" strokeWidth="2.3" strokeLinejoin="round">
 <path d="M-34 -42L-8 -74L33 -51V-8L-2 10L-34 -7Z" fill="#ffdd95"/>
 <path d="M-2 -30L33 -51V-8L-2 10Z" fill="#e89e60"/>
 <path d="M-41 -40L-20 -81L17 -65L40 -40L1 -21L-20 -72L-35 -36Z" fill="#d85339"/>
 <path d="M-20 -80L17 -64L40 -38L2 -21Z" fill="#ff8058"/>
 <path d="M-12 -64L24 -49M-6 -50L32 -41" stroke="#b43c33" fill="none"/>
 <path d="M-41 -39L-20 -81L2 -21" stroke="#fff0b4" strokeWidth="6" fill="none"/>
 <path d="M-26 -2V-29Q-19 -39 -12 -25V5Z" fill="#4c9f99"/>
 <circle cx="-16" cy="-13" r="2" fill="#ffe075" stroke="none"/>
 <path d="M8 -21L25 -29V-14L8 -6Z" fill="#92deed" stroke="#fff1d3" strokeWidth="3"/>
 <circle cx="-19" cy="-46" r="6" fill="#82c3df" stroke="#fff5ca"/>
 </g>
}
function Tile({id}){
 switch(id){
 case 0:return <Cottage/>
 case 1:return <path d="M0 -24L48 0L0 24L-48 0Z" fill="#efc789" stroke="#dca35e" strokeDasharray="6 6"/>
 case 2:return <g stroke="#965430" strokeWidth="2"><path d="M-26 -12L27 14V5L-26 -21Z" fill="#e99a54"/>{[-20,0,20].map(x=><path key={x} transform={'translate('+x+' '+x*.5+')'} fill="#fff3ce" d="M-4 2V-25L0 -29L4 -25V2Z"/>)}</g>
 case 3:return <g><ellipse rx="39" ry="17" fill="#47c8e2" stroke="#ffe3a0" strokeWidth="5"/><path d="M-21 -3h14M5 7h12" stroke="white" strokeWidth="3"/><circle cx="20" cy="-6" r="6" fill="#72bc49"/></g>
 case 4:return <g>{[-17,0,17].map((x,i)=><g key={x} transform={'translate('+x+' '+(i===1?-10:1)+')'}><path d="M0 3V-19M0 0L-9 -8M0 -3L10 -13" stroke="#42873a" strokeWidth="5"/><circle cy="-21" r="11" fill={i?'#ffb02d':'#fff6d7'}/><circle cy="-21" r="5" fill="#ce623e"/></g>)}</g>
 case 5:return <g><rect x="-5" y="-23" width="10" height="25" fill="#895334"/><path d="M0 -70L-22 -32H-13L-29 -16Q0 -2 29 -16L13 -32H22Z" fill="#31975b" stroke="#227546" strokeWidth="2"/><path d="M0 -69L-19 -35L1 -41L14 -39Z" fill="#8aca4d"/></g>
 default:return null
 }
}
function Mill(){
 return <g transform="translate(418 104)" stroke="#895037" strokeWidth="2">
 <path fill="#ffedbc" d="M-16 -58H16L25 -3Q0 10 -25 -3Z"/>
 <path fill="#e76242" d="M-23 -54L-13 -72L0 -82L13 -72L23 -54Z"/>
 <path fill="#a56243" d="M-7 1V-15Q0 -24 7 -15V1Z"/>
 <g transform="translate(0 -47)"><g className="farmBlades">
 {[0,90,180,270].map(i=><g transform={'rotate('+i+')'} key={i}><path d="M0 0V-49H-12L-7 -11H0" fill="#fff7d4"/><path d="M-9 -38H0M-8 -28H0M-7 -18H0" stroke="#dfa86a"/></g>)}
 <circle r="6" fill="#ffcb50"/></g></g></g>
}
function Row({plot,now}){
 const ripe=plot.ready<=now
 return <g>
 <path d="M0 -21L43 0L0 21L-43 0Z" fill={plot.wet?'#875035':'#b76b3a'} stroke="#d68b47" strokeWidth="2"/>
 {[-18,0,18].map(x=><g key={x} transform={'translate('+x+' '+(x===0?6:-2)+')'}>
 <path d="M0 2Q-17 -1 -11 -11Q-3 -11 0 -3Q3 -15 12 -12Q14 -4 0 2" fill="#7ace36" stroke="#4a8021" strokeWidth="1.6"/>
 {ripe&&<text y="-6" textAnchor="middle" fontSize="21">{crops[plot.seed][0]}</text>}</g>)}
 </g>
}
function Chick({x,y}){
 return <g transform={'translate('+x+' '+y+')'} stroke="#904a25" strokeWidth="2">
 <ellipse rx="17" ry="5" fill="#38733055" stroke="none"/>
 <g className="fv-peck">
 <path fill="#ff6146" d="M-6 -26Q-9 -47 0 -36Q8 -45 7 -28"/>
 <path fill="#fff8dc" d="M-17 -15Q-18 -34 2 -32Q15 -32 16 -19Q26 -29 19 -12Q17 1 0 0Q-17 -1 -17 -15"/>
 <circle cx="-8" cy="-20" r="2" fill="#4b2f2b"/><path d="M-10 -14L-19 -16L-11 -19Z" fill="#ffaf30"/>
 <path d="M2 -13Q16 -20 10 -9Q4 -4 2 -13Z" fill="#ffe4b6"/>
 </g></g>
}
export function Village({f,edit=false,send,now}){
 const [tool,pick]=useState(0)
 const rain=happening(now)===2
 const planted=f.plots.filter(Boolean)
 let field=0
 return <div className={'fv-scene'+(edit?' fv-editor':'')}>
 <svg viewBox="0 0 560 325" aria-label="Sân vườn nông trại">
 <rect width="560" height="325" fill={rain?'#b4d7df':'#94e2ff'}/>
 <circle cx="445" cy="39" r="26" fill="#ffdf71" stroke="#ffefad" strokeWidth="6"/>
 <path d="M7 30Q14 13 27 17Q43 -9 61 18Q88 12 96 30ZM218 26Q221 9 241 13Q254 -5 269 15Q284 13 289 26Z" fill="#fff9ea"/>
 <path d="M0 70Q66 10 140 58Q240 0 362 66Q438 24 560 58V325H0Z" fill="#6ebc88"/>
 <path d="M0 90Q130 28 270 80T560 63V325H0Z" fill={['#a6da58','#a2d650','#e6c062','#c3e5e2'][season(now)]}/>
 <path d="M-25 168Q120 96 190 240T409 270T590 223" stroke="#ffda93" strokeWidth="26" fill="none"/>
 {[17,52,89,465,512,557].map((x,i)=><g key={x} transform={'translate('+x+' '+(105-i%2*16)+')'}><Tile id={5}/></g>)}
 <Mill/>
 {Array.from({length:46},(_,i)=><g key={i} transform={'translate('+(9+137*i%547)+' '+(115+83*i%200)+')'}>
 <path d="M-4 0l-3 -6L0 -2L2 -9L4 0" fill="#679c4255"/>
 {i%2===0&&<circle cy="-6" r="3.5" fill={i%4?'#fff6c4':'#ff9370'}/>}</g>)}
 <g transform="translate(105 116) scale(1.16)"><Cottage/></g>
 <ellipse cx="470" cy="257" rx="78" ry="36" fill="#56c6db" stroke="#fee3a2" strokeWidth="8"/>
 <path stroke="#cefbff" strokeWidth="4" strokeLinecap="round" d="M428 254h26m23 21h34m-55 -12h11"/>
 {f.pens[5]&&<text x="480" y="262" fontSize="30">🐠</text>}
 <path d="M277 56L517 176L325 272L37 176Z" fill="#76a843"/>
 {Array.from({length:20},(_,i)=>{
 const a=i%5,b=Math.floor(i/5),k=f.yard[i]
 const plot=k===undefined&&!edit?planted[field++]:null

 return <g key={i} transform={'translate('+(277+(a-b)*48)+' '+(75+(a+b)*24)+')'}>
 <path d="M0 -24L48 0L0 24L-48 0Z" fill={(a+b)%2?'#b6e666':'#a8dd5e'} stroke={edit?'#72ab38':'#9bd356'}/>
 {k!==undefined?<><ellipse rx="25" ry="9" fill="#50763140"/><g transform={edit?'translate(0 10) scale(.46)':undefined}><Tile id={k}/></g></>:plot?<Row plot={plot} now={now}/>:edit?<text textAnchor="middle" y="7" fontSize="25" fill="#589628">+</text>:<path d="M-7 2l-4 -6L0 0L2 -8L5 3Z" fill="#8ac64d"/>}
 </g>
 })}
 <g pointerEvents="none">
 <Chick x={107} y={248}/><Chick x={61} y={226}/>
 {f.pens.slice(0,5).map((v,i)=>v&&<text key={i} x={[20,120,235,309,54][i]} y={[278,290,299,288,157][i]} fontSize="34">{['🐔','🐄','🐷','🐑','🐝'][i]}</text>)}
 {f.built[3]&&<text x="155" y="291" fontSize="52">🚜</text>}
 {f.trees.map((t,i)=>t>0&&<g key={i} transform={'translate('+(i?526:37)+' 169)'}><path d="M0 0V-40" stroke="#94582b" strokeWidth="10"/><circle cy="-43" r="29" fill="#458c4f"/><circle cy="-50" r="26" fill="#6cb643"/>{t<=now&&<text x="-16" y="-34" fontSize="30">{i?'🍊':'🍎'}</text>}</g>)}
 {rain&&Array.from({length:40},(_,i)=><path className="fv-rain" key={i} d={'M'+i*14+' '+(i*79%280)+'l-6 12'} stroke="#e4faff" strokeWidth="2"/>)}
 </g>
 {edit&&Array.from({length:20},(_,i)=>{
  const a=i%5,b=Math.floor(i/5),place=()=>send('decorate',i,tool)
  return <g key={i} role="button" tabIndex={0} aria-label={'Sân '+(i+1)+' '+(styles[f.yard[i]]?.[1]||'trống')} transform={'translate('+(277+(a-b)*48)+' '+(75+(a+b)*24)+')'} onClick={place} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();place()}}}>
   <path d="M0 -24L48 0L0 24L-48 0Z" fill="transparent"/>
  </g>
 })}
 </svg>
 {edit&&<div className="fv-tools">{[...styles.map((v,i)=>i),-1].map(i=><button key={i} aria-pressed={tool===i} onClick={()=>pick(i)}>{i<0?'Dỡ bỏ':styles[i][0]+' '+styles[i][1]+' · '+styles[i][2]}</button>)}</div>}
 </div>
}
