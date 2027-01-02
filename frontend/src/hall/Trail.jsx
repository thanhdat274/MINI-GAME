import React,{useEffect,useState} from 'react'
import {stages} from '../trails.mjs'
import {getPlayer} from '../site'
import {read,save} from '../storage'
import './trail.css'

function clock(seconds){
 return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
}
export function useTrail(id,cover){
 const p=getPlayer()
 const key=JSON.stringify(['trail',p.type,p.name,id])
 const [snapshot,set]=useState(null)
 const [now,time]=useState(Date.now)
 const levels=stages(cover)
 let data=snapshot?.key===key?snapshot.data:null
 if(!data){
  try{data=JSON.parse(read(key))}catch{}
  if(!Array.isArray(data?.best))data={best:[]}
 }
 const active=levels[data.index]
 useEffect(()=>{
  if(!active)return
  const timer=setInterval(()=>time(Date.now()),500)
  return ()=>clearInterval(timer)
 },[key,data.start,!!active])
 function change(next){
  save(key,JSON.stringify(next))
  set({key,data:next})
  time(Date.now())
 }
 const remaining=active?Math.max(0,active.seconds-Math.floor((now-data.start)/1000)):0
 return {active,remaining,data,change,levels}
}

export function Trail({trail,close}){
 const {active,remaining,data,change,levels}=trail
 const {best,index}=data
 const [timed,limit]=useState(true)
 function finish(){
  const seconds=Math.max(1,Math.ceil((Date.now()-data.start)/1000))
  if(data.timed&&seconds>active.seconds)return
  const scores=best.slice()
  scores[index]=Math.min(scores[index]||Infinity,seconds)
  change({best:scores})
 }
 return <details className="trail" open={!!active}>
 <summary>🏅 Thử thách cá nhân · {best.filter(Boolean).length}/3</summary>
 {active?<div className="trailNow">
 <b>{active.level} · {active.goal}</b>
 <p>{data.timed?remaining?'Còn '+clock(remaining):'Hết giờ':'Đã chơi '+clock(Math.max(0,Math.floor((Date.now()-data.start)/1000)))}</p>
 {(!data.timed||remaining>0)&&<button className="primary" onClick={finish}>Tôi đã hoàn thành</button>}
 <button onClick={()=>change({best})}>Kết thúc lượt</button>
 </div>:<>
 <label><input type="checkbox" checked={timed} onChange={e=>limit(e.target.checked)}/> Giới hạn {levels[0].seconds/60} phút</label>
 {levels.map(({goal,level},i)=><button className="trailStep" key={level} onClick={()=>{
  change({best,index:i,start:Date.now(),timed});close()
 }}>
 <strong>{level}</strong><span>{goal}{!!best[i]&&<small>★ Kỷ lục {clock(best[i])}</small>}</span><b aria-hidden="true">▶</b>
 </button>)}
 </>}
 <p>Chọn mục tiêu để bắt đầu tính giờ, kể cả khi mở hướng dẫn hoặc rời trang. Vào lại đây để tự xác nhận. Kỷ lục chỉ lưu trên máy, không cộng điểm online.</p>
 </details>
}
