import React,{useState,useEffect} from 'react'
import {read,save} from '../../storage'
import {Box,Tree,line} from './Cover'
import {clock,siteName} from './Scene'
import {plan,views,fits,quota,starsOf,limit,fee,hints,sources} from './rules.mjs'

const draft='build:draft',unit=56,edge=46
const tones=[['#ffd98a','#f3b952','#d1922f'],['#ffbe8f','#f08f55','#c96a32'],['#ff9f9f','#e86f6f','#bf4b4b'],['#d3b6f7','#ab86e0','#8360bb'],['#a6d8f7','#6db3e2','#4787b8']]
// Hình khối 2.5D. Hai bức tường phía sau in hình cần đạt khi nhìn từ trước và từ bên phải.
function Model({p,cells,now}){
 const {n,top}=p,w=26,f=20,at=(x,y)=>[(x-y)*w,(x+y+1)*w/2],high=top*f
 const wall=(goal,own,front)=>goal.map((h,k)=>{
  const [a,b]=front?[[k*w,k*w/2],[(k+1)*w,(k+1)*w/2]]:[[-k*w,k*w/2],[-(k+1)*w,(k+1)*w/2]],good=own[k]===h,box=t=>`M${a}L${b}L${b[0]} ${b[1]-t}L${a[0]} ${a[1]-t}Z`
  return <g key={front+':'+k}><path d={box(high)} fill={front?'#34609f':'#2b5390'} stroke="#7ea6dd" strokeWidth=".8"/><path d={box(h*f)} fill={good?'#7fd66b':own[k]>h?'#ff8a72':'#bcd8fb'} stroke="#fff" strokeWidth="1.500"/></g>
 })
 return <svg className="cx-model" viewBox={`${-n*w-8} ${-high-8} ${n*w*2+16} ${high+n*w+20}`} role="img" aria-label="Hình khối nhà đang dựng">
 {wall(p.side,now.side,false)}{wall(p.front,now.front,true)}
 <path d={`M0 0L${n*w} ${n*w/2}L0 ${n*w}L${-n*w} ${n*w/2}Z`} fill="#f4dcae" stroke={line} strokeWidth="1.800"/>
 {cells.map((h,i)=>{const x=i%n,y=Math.floor(i/n),[a,b]=at(x,y)
  return <g key={i}><path d={`M${a-w} ${b}L${a} ${b+w/2}L${a+w} ${b}L${a} ${b-w/2}Z`} fill="none" stroke="#c9a86c"/>{p.trees.includes(i)?<Tree x={a} y={b} s={.8}/>:Array.from({length:h},(_,k)=><Box key={k} x={a} y={b-k*f} w={w-1.500} h={f} c={tones[k]}/>)}</g>})}</svg>
}
export default function Blueprint({g,now,busy,finish,later,hear}){
 const site=g.sites.find(s=>s.id===g.open.id),p=plan(site.draft),{n,top}=p,id=site.id+':'+site.draft.seed
 const [{cells,used,past},set]=useState(()=>{
  try{const v=JSON.parse(read(draft));if(v.id===id&&v.cells?.length===n*n&&v.cells.every((h,i)=>Number.isInteger(h)&&h>=0&&h<=top&&!(h&&p.trees.includes(i))))return {cells:v.cells,used:Number(v.used)||0,past:[]}}catch{}
  return {cells:Array(n*n).fill(0),used:0,past:[]}
 })
 const [add,brush]=useState(true),[hint,point]=useState(-1)
 useEffect(()=>save(draft,JSON.stringify({id,cells,used})),[cells,used])
 const own=views(n,cells),won=fits(p,cells),count=cells.reduce((a,h)=>a+h,0),stars=starsOf(p,count),[three,two]=quota(p)
 const time=limit(p),rest=g.open.at+time-now,fast=g.open.fast&&rest>0,tips=hints(g)-used
 const swap=(list,keep)=>set({cells:list,used,past:keep||[...past,cells].slice(-60)})
 function tap(i,more=add){
  const h=cells[i]+(more?1:-1)
  if(busy||h<0||h>top)return
  const list=cells.map((v,k)=>k===i?h:v)
  hear(fits(p,list)?'match':'flip')
  if(i===hint&&h===p.best[i])point(-1)
  swap(list)
 }
 // Chỉ một ô theo lời giải mẫu, ưu tiên ô cần có khối.
 function help(){
  const wrong=cells.flatMap((h,i)=>h!==p.best[i]?[i]:[]),i=wrong.find(i=>p.best[i])??wrong[0]
  if(i===undefined)return
  hear('flip');point(i);set({cells,used:used+1,past})
 }
 const width=n*unit,goal=(h,mine)=>mine===h?['#3f9a3a','#e2f7d9','✓']:mine>h?['#c43c2e','#ffe3de','↓']:['#27457f','#e6effd','']
 const mark=(k,h,mine,front)=>{const [ink,back,sign]=goal(h,mine);return <g key={front+':'+k} role="img" aria-label={(front?'Cột '+(k+1)+' nhìn từ trước cao ':'Hàng '+(k+1)+' nhìn từ bên cao ')+h+(mine===h?', đã đúng':mine>h?', đang cao quá':'')} transform={front?`translate(${k*unit+unit/2} ${width+edge/2})`:`translate(${width+edge/2} ${k*unit+unit/2})`}>
  <rect x="-21" y="-21" width="42" height="42" rx="11" fill={back} stroke={ink} strokeWidth="2.500"/><text x={sign?-6:0} y="8" textAnchor="middle" fontSize="23" fontWeight="800" fill={ink}>{h}</text>{sign&&<text x="10" y="7" textAnchor="middle" fontSize="16" fontWeight="800" fill={ink}>{sign}</text>}</g>}
 return <div className="cx-plan">
 <div className="cx-row"><div><b>{sources[site.source][0]} {siteName(site)}</b><small>{count} khối · 3 sao tối đa {three} khối, 2 sao tối đa {two}</small></div><button disabled={busy} onClick={later}>Để sau</button></div>
 {g.open.fast&&<div className="cx-time"><progress value={Math.max(0,rest)} max={time}/><b>{rest>0?'⏱ '+clock(rest):'Hết giờ, vẫn làm tiếp được'}</b></div>}
 <div className="cx-desk"><Model {...{p,cells,now:own}}/>
 <div className="cx-side"><svg className="cx-board" viewBox={`-4 -4 ${width+edge+6} ${width+edge+6}`} role="group" aria-label={'Mặt bằng '+n+' nhân '+n}>
 <rect x="-4" y="-4" width={width+6} height={width+6} rx="12" fill="#c99b5c"/>
 {cells.map((h,i)=>{
  const x=i%n,y=Math.floor(i/n),name='hàng '+(y+1)+' cột '+(x+1),spot=`translate(${x*unit} ${y*unit})`
  if(p.trees.includes(i))return <g key={i} transform={spot} role="img" aria-label={'Cây ở '+name}><rect x="2" y="2" width={unit-4} height={unit-4} rx="9" fill="#a9dc90"/><Tree x={unit/2} y={unit-14}/></g>
  return <g key={i} role="button" tabIndex="0" aria-label={'Ô '+name+', '+h+' khối'} className={'cx-cell'+(i===hint?' cx-hint':'')} transform={spot} onClick={()=>tap(i)} onContextMenu={e=>{e.preventDefault();tap(i,false)}}
   onKeyDown={e=>{if(['Enter',' ','+'].includes(e.key)){e.preventDefault();tap(i,e.key==='+'||add)}if(['-','Backspace'].includes(e.key)){e.preventDefault();tap(i,false)}}}>
  <rect width={unit} height={unit} fill="transparent"/><rect className="cx-face" x="2" y="2" width={unit-4} height={unit-4} rx="9" fill={h?tones[h-1][0]:'#fff4dc'} stroke={i===hint?'#ff5a00':h?tones[h-1][2]:'#e3c48f'} strokeWidth={i===hint?5:2}/>
  {h>0&&<text x={unit/2} y={unit/2+9} textAnchor="middle" fontSize="26" fontWeight="800" fill={line}>{h}</text>}
  {i===hint&&<text x={unit-7} y="18" textAnchor="end" fontSize="14" fontWeight="800" fill="#b53c00">→{p.best[i]}</text>}</g>
 })}
 {p.front.map((h,k)=>mark(k,h,own.front[k],true))}{p.side.map((h,k)=>mark(k,h,own.side[k],false))}
 <text x={width+edge/2} y={width+edge/2+8} textAnchor="middle" fontSize="22">📐</text></svg>
 <div className="cx-tools"><button className={add?'primary':''} aria-pressed={add} onClick={()=>brush(true)}>➕ Thêm</button><button className={add?'':'primary'} aria-pressed={!add} onClick={()=>brush(false)}>➖ Bớt</button>
 <button aria-label="Lùi một bước" disabled={busy||!past.length} onClick={()=>{hear('flip');swap(past.at(-1),past.slice(0,-1))}}>↩</button><button aria-label="Xóa hết khối" disabled={busy||!count} onClick={()=>{hear('flip');swap(cells.map(()=>0))}}>🔄</button>
 <button aria-label={'Gợi ý, còn '+Math.max(0,tips)+' lần'} disabled={busy||tips<=0} onClick={help}>⛑️ {Math.max(0,tips)}</button></div>
 {won?<button className="primary" disabled={busy} onClick={()=>finish(cells)}>{'⭐'.repeat(stars)} Dựng nhà · bàn giao được {fee(g,site,stars,fast)} xu</button>
 :<p className="cx-note" role="status">{hint>=0?(p.best[hint]?'Ô viền cam nên cao '+p.best[hint]+' khối.':'Ô viền cam nên để trống.'):count?'Số bên cạnh là độ cao lớn nhất của hàng hoặc cột đó.':'Chạm ô để xếp khối. Mỗi hàng, mỗi cột phải cao đúng bằng số ở mép.'}</p>}
 {won&&stars<3&&<small>Đã khớp bản vẽ. Bớt khối thừa để được nhiều sao hơn.</small>}</div></div></div>
}
