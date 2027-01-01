import React,{useState,useEffect} from 'react'
import {read,save} from '../../storage'
import {House,Station,line} from './Cover'
import {clock} from './Scene'
import {board,play,flow,judge,fee,limit,hints,quota,starsOf,sources} from './rules.mjs'

const draft='energy:draft',size=56
const arms=m=>[[1,0,-1],[2,1,0],[4,0,1],[8,-1,0]].filter(v=>m&v[0]).map(([,x,y])=>`M0 0L${x*28} ${y*28}`).join('')
function Wire({m,on}){
 return <g fill="none" strokeLinecap="round"><path d={arms(m)} stroke={line} strokeWidth="13"/><path d={arms(m)} stroke={on?'#ffcb3d':'#a5acc2'} strokeWidth="7.5"/>
 {on&&<path className="en-flow" d={arms(m)} stroke="#fff" strokeWidth="2.600" strokeDasharray="5 9"/>}<circle r="7" fill={on?'#ffe27a':'#c7cddd'} stroke={line} strokeWidth="2.5"/></g>
}
export default function Wiring({g,now,busy,finish,drop,hear}){
 const job=g.job,b=board(job),id=job.seed+':'+job.at
 const [{moves,used},set]=useState(()=>{
  try{const v=JSON.parse(read(draft));if(v.id===id&&Array.isArray(v.moves)&&v.moves.length<=400&&v.moves.every(i=>b.wires.includes(i)))return {moves:v.moves,used:Number(v.used)||0}}catch{}
  return {moves:[],used:0}
 })
 const [hint,point]=useState(-1)
 useEffect(()=>save(draft,JSON.stringify({id,moves,used})),[moves,used])
 const masks=play(b,moves),{on,wet,lit,won}=flow(b,masks),spins=moves.reduce((a,i)=>{a[i]=(a[i]||0)+1;return a},{})
 const rest=job.at+limit(job)-now,tips=hints(g)-used,source=sources[job.source],stars=starsOf(b,moves.length),next=quota(b)[3-stars]-moves.length
 function spin(i){
  if(won||busy||moves.length>=400)return
  const list=[...moves,i]
  hear(flow(b,play(b,list)).lit>lit?'match':'flip')
  if(i===hint)point(-1)
  set({moves:list,used})
 }
 // Chỉ ô sai gần trạm nhất theo lời giải mẫu.
 function help(){
  const i=[...flow(b,b.goal).on].find(i=>b.wires.includes(i)&&masks[i]!==b.goal[i])
  if(i===undefined)return
  hear('flip');point(i);set({moves,used:used+1})
 }
 const width=b.n*size
 function cell(i){
  const x=i%b.n*size+size/2,y=Math.floor(i/b.n)*size+size/2,wire=b.wires.includes(i),house=b.houses.indexOf(i),live=on.has(i),pond=b.water.includes(i)
  const name='hàng '+(Math.floor(i/b.n)+1)+' cột '+(i%b.n+1)
  const tile=<><rect x="-26" y="-21" width="52" height="50" rx="9" fill={pond?'#5d9fc4':wire?'#8a93b0':'#6ba65a'}/><rect x="-26" y="-26" width="52" height="50" rx="9" fill={pond?'#a7ddf5':wire?live?'#fff6d2':'#e9ecf6':'#a9dc90'} stroke={i===hint?'#ff7a00':'none'} strokeWidth="5"/></>
  if(wire)return <g key={i} role="button" tabIndex={won?-1:0} aria-label={'Xoay dây '+name+(live?', có điện':'')} className={'en-cell'+(i===hint?' en-hint':'')} transform={`translate(${x} ${y})`} onClick={()=>spin(i)} onKeyDown={e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();spin(i)}}}>
  <rect x="-28" y="-28" width="56" height="56" fill="transparent"/>{tile}<g className="en-spin" style={{transform:`rotate(${(spins[i]||0)*90}deg)`}}><Wire m={b.first[i]} on={live}/></g></g>
  return <g key={i} transform={`translate(${x} ${y})`}>{tile}
  {(i===b.start||house>=0)&&<Wire m={b.goal[i]} on={live}/>}
  {i===b.start&&<g transform="translate(-1 2)"><Station/></g>}
  {house>=0&&<g transform="translate(-1 3)" role="img" aria-label={'Nhà '+name+(live?' đã sáng đèn':' chưa có điện')}><House on={live} c={house}/></g>}
  {pond&&<><path d="M-18 2Q-14 -12 2 -11T19 2Q12 13 -2 12T-18 2Z" fill="#54b6e6"/><path d="M-9 -2q5 -4 10 0M0 6q5 -4 9 0" fill="none" stroke="#e6f8ff" strokeWidth="2.500" strokeLinecap="round"/>{wet.has(i)&&<text className="en-bob" y="9" textAnchor="middle" fontSize="28">💥</text>}</>}
  {!pond&&i!==b.start&&house<0&&<g stroke={line} strokeWidth="1.800">{i%3?<><path d="M-3 12V2H3V12Z" fill="#a9714d"/><circle cy="-5" r="12" fill="#5fae52"/></>:<><path d="M-9 8q-2 -9 5 -9q4 -8 10 0q8 0 5 9Z" fill="#c3cad6"/></>}</g>}
  </g>
 }
 const r=won&&judge(job,moves),fast=job.fast&&rest>0
 return <div className="en-wire">
 <div className="en-row"><div><b>{source[0]} Nối điện cho {source[1].toLowerCase()}</b><small>{lit}/{b.houses.length} nhà sáng · xoay {moves.length} lần</small></div>{!won&&<button disabled={busy} onClick={drop}>Để sau</button>}</div>
 {job.fast&&!won&&<div className="en-time"><progress value={Math.max(0,rest)} max={limit(job)}/><b>{rest>0?'⏱ '+clock(rest):'Hết giờ, vẫn làm tiếp được'}</b></div>}
 <svg className="en-board" viewBox={`-6 -6 ${width+12} ${width+16}`} role="group" aria-label={'Bảng dây '+b.n+' nhân '+b.n}>
 <rect x="-6" y="0" width={width+12} height={width+10} rx="16" fill="#3f7a3c"/><rect x="-6" y="-6" width={width+12} height={width+10} rx="16" fill="#7cc067"/>
 {masks.map((_,i)=>cell(i))}</svg>
 {won?<div className="en-result" role="status"><strong aria-label={r.stars+' sao'}>{'⭐'.repeat(r.stars)+'☆'.repeat(3-r.stars)}</strong><h2>Cả khu đã sáng đèn!</h2>
 <p>Xoay {r.count} lần. Được thêm {r.stars*3} số điện và {r.houses+r.stars} đốm sáng.{job.fast?fast?' Kịp giờ nên thêm 25% tiền.':' Quá giờ nên không có thưởng nhanh tay.':''}</p>
 <button className="primary" disabled={busy} onClick={()=>finish(moves)}>Nhận {fee(g,job,r,fast)} xu</button></div>
 :<><p className="en-note" role="status">{wet.size?'💥 Dây có điện đang chĩa vào vũng nước, hãy xoay đi hướng khác.':lit===0?'Chạm ô dây để xoay. Đưa điện từ trạm ⚡ tới mọi ngôi nhà.':'⭐'.repeat(stars)+(stars>1?' Còn '+next+' lần xoay để giữ '+stars+' sao.':' Cứ từ từ, nối xong là được.')}</p>
 <div className="en-tools"><button disabled={busy||!moves.length} onClick={()=>{hear('flip');set({moves:moves.slice(0,-1),used})}}>↩ Lùi</button><button disabled={busy||!moves.length} onClick={()=>{hear('flip');set({moves:[],used})}}>🔄 Làm lại</button><button disabled={busy||tips<=0} onClick={help}>⛑️ Gợi ý {Math.max(0,tips)}</button></div></>}
 </div>
}
