import React from 'react'
import {Palm,Explorer} from './Cover'
import {active,land,night,weather,names} from './rules.mjs'

const terrain=[]
for(let y=-16;y<=16;y++)for(let x=-16;x<=16;x++){
 const i=(y+16)*33+x+16,r=Math.hypot(x,y)
 if(land(x,y)&&i%3===1)terrain.push(<path key={i} d={'M'+(x*40-7)+' '+(y*40+6)+'l4 5 2-9m4 7 5-4'} stroke={r>13?'#dfaf55':'#65ad53'} opacity=".65" fill="none" strokeWidth="2.5"/>)
}
function ObjectArt({o,t}){
 switch(o.kind){
 case 'tree':return <Palm/>
 case 'rock':return <g stroke="#535972" strokeWidth="1.4" strokeLinejoin="round">
 <path fill="#8595ad" d="M-16 8-11-8 0-14 12-10 17 7 8 13-9 13Z"/>
 <path fill="#c5d3d9" d="M-11-8 0-14 12-10 5-3-9 0Z"/>
 <path fill="#61718f" d="M5-3 12-10 17 7 8 13Z"/></g>
 case 'spring':return <g><ellipse rx="19" ry="13" fill="#ffdd8b"/><ellipse rx="16" ry="10" fill="#1ca6cf"/><path d="M-11 1h8M1-4h8M0 4h6" stroke="#c3fbff" strokeWidth="2"/></g>
 case 'bush':return <g><circle r="15" fill="#217847"/><circle cy="-5" cx="-4" r="12" fill="#369849"/>{[-8,1,8].map((x,i)=><ellipse key={i} cx={x} cy={i===1?-8:2} rx="4" ry="5" fill="#ffb02f"/>)}</g>
 default:return <text textAnchor="middle" y="10" fontSize="29">{{field:o.ready?o.ready<=t?'🌽':'🌱':'🟫',fire:o.burn>t?'🔥':'🪵'}[o.kind]||names[o.kind].split(' ')[0]}</text>
 }
}
export default function MapView({g,full,send}){
 const p=g.people[g.me],t=g.t,dark=night(t)
 const width=full?1380:440
 const left=(full?0:p.x*40)-width/2,top=(full?0:p.y*40)-width/2
 function point(e){
  const svg=e.currentTarget
  const pos=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
  const x=Math.round(pos.x/40),y=Math.round(pos.y/40)
  if(!land(x,y))return
  for(const group of ['mobs','build','nodes']){
   const index=g[group].findIndex(o=>o.x===x&&o.y===y&&active(o,t)&&(o.kind!=='wolf'||dark))
   if(index!==-1)return send('go',{x,y,group,index})
  }
  send('go',{x,y})
 }
 return <svg className="isMap" viewBox={[left,top,width,width].join(' ')} onClick={point} aria-label="Bản đồ đảo">
 <defs>
 <pattern id="isWave" width="82" height="62" patternUnits="userSpaceOnUse"><path d="M12 14q6 6 12 0 6 6 12 0M50 47q6 6 12 0" stroke="#7de6ff" opacity=".55" strokeWidth="3" fill="none" strokeLinecap="round"/></pattern>
 <radialGradient id="isGlow"><stop stopColor="#ffbf3c" stopOpacity=".55"/><stop offset="1" stopColor="#ffbf3c" stopOpacity="0"/></radialGradient>
 </defs>
 <rect x="-900" y="-900" width="1800" height="1800" fill="#168aba"/>
 <circle r="672" fill="#2acaca"/><rect x="-900" y="-900" width="1800" height="1800" fill="url(#isWave)"/>
 <circle r="631" fill="#ffe199" stroke="#fff3be" strokeWidth="8"/>
 <circle r="539" fill="#acd961" stroke="#e8c771" strokeWidth="8"/>
 <circle r="487" fill="#93cf65"/>
 {terrain}
 {p.target&&<g stroke="#fff" strokeWidth="3"><path d={'M'+p.x*40+' '+p.y*40+'L'+p.target.x*40+' '+p.target.y*40} strokeDasharray="6 5"/><circle cx={p.target.x*40} cy={p.target.y*40} r="18" fill="none"/></g>}
 {['nodes','build','mobs'].map(k=>g[k].map((o,i)=>{
  if(!active(o,t)||o.kind==='wolf'&&!dark||!full&&(Math.abs(o.x-p.x)>6||Math.abs(o.y-p.y)>6))return null
  return <g key={k+i} transform={'translate('+o.x*40+' '+o.y*40+')'}>
   <title>{names[o.kind]}</title>
   <ellipse cy="12" rx="16" ry="6" fill="#27634055"/>
   <ObjectArt o={o} t={t}/>
   {k==='mobs'&&<rect x="-13" y="-20" width={o.hp*5} height="4" fill="#eb3438"/>}
  </g>
 }))}
 {dark&&<rect x="-900" y="-900" width="1800" height="1800" fill="#0d115c" opacity=".47"/>}
 {g.build.filter(o=>o.burn>t).map((o,i)=><circle key={i} cx={o.x*40} cy={o.y*40} r="112" fill="url(#isGlow)"/>)}
 {weather(t).includes('Mưa')&&<g className="isRain">{Array.from({length:75},(_,i)=><path key={i} d={'M'+(left+i*137%width)+' '+(top+i*191%width)+'l-6 16'} stroke="#d1f5ff" opacity=".73" strokeWidth="2"/>)}</g>}
 {[...g.people.keys()].sort((a,b)=>Number(a===g.me)-Number(b===g.me)).map(i=>{
  const b=g.people[i],mine=i===g.me
  return <g key={i} transform={'translate('+b.x*40+' '+b.y*40+')'}>
   <circle r="19" stroke={mine?'#fff':'#8adfff'} strokeWidth="3" fill={mine?'#ffd141':'#2989c8'}/>
   <Explorer shirt={mine?'#ff623c':'#2b91ed'}/>
   {!full&&<text textAnchor="middle" fontWeight="800" fill="#fff" fontSize="12" stroke="#214635" strokeWidth="3" paintOrder="stroke" y="-23">{mine?'Bạn':b.name.slice(0,12)}</text>}
  </g>
 })}
 </svg>
}
