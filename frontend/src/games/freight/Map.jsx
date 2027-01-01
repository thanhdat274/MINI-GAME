import React from 'react'
import {Truck,Pine} from './Cover'
import {roads,layout,stops,labels,adjacent,start} from './rules.mjs'

const xy=i=>[71+i%5*113,69+Math.floor(i/5)*116]
const line=path=>path.map(p=>xy(p).join(',')).join(' ')
function position(job,now){
 if(!job)return [...xy(start),1]
 let elapsed=Math.max(0,now-job.at)
 for(let j=1;j<job.path.length;j++){
  if(elapsed<job.times[j]){
   const [x,y]=xy(job.path[j-1]),[u,v]=xy(job.path[j]),p=elapsed/job.times[j]
   return [x+(u-x)*p,y+(v-y)*p,x>u?-1:1]
  }
  elapsed-=job.times[j]
 }
 return [...xy(job.path.at(-1)),1]
}
function House({x,y,color}){
 return <g transform={'translate('+x+' '+y+')'} stroke="#925938" strokeWidth="2" strokeLinejoin="round">
 <rect x="-17" y="-19" width="34" height="25" fill="#ffe6ac" rx="3"/>
 <path d="M-22 -16L-12 -32H12L22 -16Z" fill={color}/>
 <rect x="-12" y="-10" width="11" height="9" fill="#90d8ed"/>
 <path d="M6 6V-10H13V6" fill="#b77844"/>
 </g>
}
export default function Map({g,path,target,now,choose}){
 const {stars,slow,blocked}=layout(g.done)
 const [x,y,dir]=position(g.job,now)
 const end=stops[target]
 return <svg className="ft-board" viewBox="0 0 600 382" aria-label="Bản đồ giao hàng">
 <rect width="600" height="382" fill="#b6de78"/>
 <path fill="#9bd169" d="M0 0H300Q256 61 153 105T0 221ZM357 382Q490 193 600 261V382Z"/>
 {Array.from({length:90},(_,i)=><path key={i} d={'M'+(i*97%600)+' '+(i*47%382)+'l-5 -5 6 3 3 -6 1 8'} fill="#76b64c" opacity=".6"/>)}
 <path d="M344 -10Q322 110 345 190T341 400" stroke="#ffe7ab" strokeWidth="56" fill="none"/>
 <path d="M344 -10Q322 110 345 190T341 400" stroke="#60c6e2" strokeWidth="43" fill="none"/>
 <path d="M333 104h14m-17 6h8m2 154h18M336 241h9" stroke="white" strokeWidth="3"/>
 {[132,245,459].map((a,k)=><g key={a}>
 <House x={a} y={140} color={['#f38a52','#589ed5','#f16e67'][k]}/>
 <Pine x={a-21} y={267} s={1.2}/><Pine x={a+7} y={273} s={.8}/>
 <Pine x={a+19} y={39} s={.75}/>
 </g>)}
 {[19,580].map(a=><g key={a}><Pine x={a} y={132}/><Pine x={a} y={248}/></g>)}
 {[['#e9d19a',35],['#777f83',27],['#fff4d5',2]].map(([color,width])=><g key={color} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={width===2?'10 9':undefined}>
 {roads.map(r=><polyline key={r.join()} points={line(r)}/>)}</g>)}
 <polyline points={line(path)} stroke="#ffdc56" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
 {Array.from({length:15},(_,i)=>{
  const [a,b]=xy(i),stop=Object.keys(stops).find(k=>stops[k]===i)
  const title=stop?labels[stop]:i===start?'Kho xe':'Nút '+(i+1)
  const allowed=!g.job&&i!==blocked&&(path.includes(i)||adjacent(path.at(-1),i))
  const mark=i===blocked?'×':stars.includes(i)?'★':i===slow?'!':i===end?'⚑':path.includes(i)?'✓':''
  return <g key={i} transform={'translate('+a+' '+b+')'} role="button" tabIndex={allowed?0:-1} aria-label={title} aria-disabled={!allowed}
   onClick={()=>!g.job&&choose(i)} onKeyDown={e=>{if(allowed&&['Enter',' '].includes(e.key)){e.preventDefault();choose(i)}}}>
   {i===end&&<circle r="34" fill="#fff4ab" stroke="#218455" strokeWidth="5"/>}
   <circle r="23" stroke={allowed?'#1a624d':'#63574c'} strokeWidth="4" fill={i===blocked?'#cf4535':i===slow?'#ff9436':stars.includes(i)?'#ffdc56':path.includes(i)?'#258767':allowed?'#f2fff2':'#eee9d7'}/>
   <text y="10" textAnchor="middle" fontWeight="900" fontSize="32" fill={i===blocked||path.includes(i)&&!stars.includes(i)?'#fff':'#754127'}>{mark}</text>
   {(stop||i===start)&&<g transform="translate(0 43)">
    <rect x="-55" width="110" y="-15" height="28" rx="12" fill={i===end?'#185b47':'#394451'}/>
    <text textAnchor="middle" y="5" fontSize="17" fontWeight="bold" fill="white">{title}</text></g>}
   <circle r="39" fill="transparent"/>
  </g>
 })}
 <g transform={'translate('+x+' '+y+') scale('+dir+' 1)'} pointerEvents="none"><Truck/></g>
 </svg>
}
