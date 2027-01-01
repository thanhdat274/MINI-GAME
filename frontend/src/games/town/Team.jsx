import React,{useEffect,useRef,useState} from 'react'
import {post,errorText} from '../../site'
import {businesses} from './rules.mjs'
import {crops} from '../farm/rules.mjs'
import {crew,prices,pace,keeps,shift} from './crew.mjs'
const xu=n=>n.toLocaleString('vi')
const signed=n=>(n>0?'+':n<0?'−':'')+xu(Math.abs(n))
const site=k=>businesses[k]||['Thị trấn','','🏡']
// Mục Nhân viên: danh sách mọi người, chạm một người để thuê, nâng cấp, cho nghỉ và xem việc hôm nay.
export default function Team({refresh,play}){
 const [s,set]=useState(null),[on,pick]=useState(''),[msg,tell]=useState(''),[busy,lock]=useState(false),[now,time]=useState(0)
 const live=useRef(true),offset=useRef(0),pending=useRef(false)
 async function request(op='sync',data={}){
  if(pending.current)return
  pending.current=true
  if(op!=='sync'){lock(true);tell('')}
  try{
   const r=await post('staff/'+op,{rev:s?.c.rev,...data})
   if(!live.current)return
   offset.current=r.now-Date.now();time(r.now);set(r)
   if(r.message){tell(r.message);play('match');refresh()}
  }catch(e){if(live.current)tell(errorText(e))}
  finally{pending.current=false;if(live.current)lock(false)}
 }
 const ask=useRef();ask.current=request
 useEffect(()=>{
  live.current=true;ask.current()
  let last=Date.now()
  const timer=setInterval(()=>{
   if(document.hidden)return
   time(Date.now()+offset.current)
   if(Date.now()-last>20000){last=Date.now();ask.current()}
  },1000)
  return ()=>{live.current=false;clearInterval(timer)}
 },[])
 if(!s)return <p>{msg||'Đang gọi nhân viên…'}</p>
 const {c,money,open}=s,team=Object.entries(c.staff),active=team.filter(v=>v[1].on).length
 const left=Math.max(0,Math.ceil((c.at+shift-now)/1000)),net=Object.values(c.log).reduce((a,v)=>a+v.net,0)
 const me=on||'farm',v=c.staff[me],log=c.log[me],[job,face,skills]=crew[me],cost=prices[v?.lv||0]
 return <div className={'tw-item tw-crew'+(on?' tw-open':'')}>
 {msg&&<button className="tw-note" role="status" onClick={()=>tell('')}>{msg} ×</button>}
 <div className="tw-sum"><span>Đang làm<b>{active}/{Object.keys(crew).length}</b></span><span>Ca tới<b>{active?Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):'–'}</b></span><span>Thu chi hôm nay<b>{signed(net)}</b></span></div>
 <div className="tw-crew-body">
 <section className="tw-crew-list">
 <ul>{Object.entries(crew).map(([k,[name,icon]])=>{
  const w=c.staff[k]
  return <li key={k}><button aria-pressed={me===k} onClick={()=>{pick(k);tell('')}}><i>{icon}</i><span><b>{name}</b><small>{site(k)[2]} {site(k)[0]}</small></span><em>{w?w.on?'Cấp '+w.lv:'Đang nghỉ':open.includes(k)?'Chưa thuê':'Chưa mở'}</em></button></li>
 })}</ul>
 <label className="tw-row"><span>Luôn chừa lại trong ví</span><select disabled={busy} value={c.keep} onChange={e=>request('keep',{value:Number(e.target.value)})}>{keeps.map(n=><option key={n} value={n}>{n?xu(n)+' xu':'Không chừa'}</option>)}</select></label>
 </section>
 <section className="tw-crew-one">
 <div className="tw-row"><b>{face} {job} · {site(me)[0]}</b><button className="tw-back" onClick={()=>pick('')}>← Danh sách</button></div>
 <ol>{skills.map((text,k)=><li key={k} className={v?.lv>k?'tw-have':''}><b>{v?.lv>k?'✓':'Cấp '+(k+1)}</b><span>{text}</span></li>)}</ol>
 {me==='farm'&&v?.lv>1&&<label className="tw-row"><span>Gieo cây</span><select disabled={busy} value={c.crop} onChange={e=>request('crop',{value:Number(e.target.value)})}><option value={-1}>Món đang ít nhất</option>{crops.map((p,i)=><option key={i} value={i}>{p[0]} {p[1]}</option>)}</select></label>}
 {me==='tailor'&&!s.pattern&&<p className="tw-warn">Bạn cần tự may một mẫu đạt 3 sao để thợ cả chạy máy theo.</p>}
 {open.includes(me)?<div className="tw-row">
  {cost&&<button className="primary" disabled={busy||money<cost} onClick={()=>request('hire',{key:me})}>{v?'⬆ Lên cấp '+(v.lv+1):'Thuê'} · {cost} xu</button>}
  {v&&<button disabled={busy} onClick={()=>request('toggle',{key:me})}>{v.on?'Cho nghỉ':'Vào ca'}</button>}
 </div>:<a href={'/'+site(me)[1]}>Mở {site(me)[0]} lần đầu để thuê</a>}
 {v&&<div className="tw-did"><b>Hôm nay{log?' · '+log.jobs+' việc · '+signed(log.net)+' xu':''}</b><span>{log?.jobs?Object.entries(log.did).map(([k,n])=>k+' ×'+n).join(' · '):v.on?'Chưa có việc nào xong.':'Đang nghỉ ca.'}</span></div>}
 <small>Mỗi ca 5 phút, tối đa {pace[(v?.lv||1)-1]} việc. Lương 1 xu mỗi việc. Khi bạn vắng, nhân viên làm bù tối đa 8 giờ.</small>
 </section>
 </div></div>
}
