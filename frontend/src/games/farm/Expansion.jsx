import React,{useState} from 'react'
import GameSelect from '../../ui/GameSelect'
import {buildings,products,recipes,route,fruit,day} from './rules.mjs'
const item=i=>products[i][0]+' '+products[i][1]
const list=parts=>parts.map(([k,n])=>n+' '+item(k)).join(' + ')
const countdown=(t,now)=>Math.ceil((t-now)/1000)+' giây'
function Buy({i,send}){
 return <button onClick={()=>send('build',i)}>Xây · {buildings[i][2]} xu</button>
}
export function Orchard({f,now,send}){
 return <div className="fv-orchard">{fruit.map(([id,cost,time],i)=><div key={i} className="farmRow"><div><b>{item(id)}</b><small>2 quả mỗi {time} giây</small></div>
 <button disabled={f.trees[i]>now} onClick={()=>send('tree',i)}>{!f.trees[i]?'Trồng · '+cost:f.trees[i]>now?countdown(f.trees[i],now):'Hái quả'}</button></div>)}</div>
}
export function Mill({f,now,send}){
 return <>
 <p>🌾 Lúa mì → 🥣 Bột mì → 🍞 Bánh mì → 🍔 Hamburger</p>
 {[5,6,7,8].map(b=>{
 const job=f.jobs[b]
 return <div className="fv-mill" key={b}>
 <div className="fv-heading"><b>{buildings[b][0]} {buildings[b][1]}</b>{!f.built[b]&&<Buy i={b} send={send}/>}</div>
 {job?<div className="farmRow"><b>{item(job.id)}</b><button disabled={job.ready>now} onClick={()=>send('take',b)}>{job.ready>now?countdown(job.ready,now):'Cất vào kho'}</button></div>:
 recipes.map(([k,id,time,parts],i)=>k===b&&<div key={i} className="farmRow"><div><b>{item(id)} · {time}s</b><small>{parts.map(([v,n])=>item(v)+' '+f.bag[v]+'/'+n).join(' + ')}</small></div>
 <button onClick={()=>send('make',i)} disabled={!f.built[b]||parts.some(([v,n])=>f.bag[v]<n)}>Sản xuất</button></div>)}
 </div>
 })}
 </>
}
export function Shipping({f,send,now}){
 return <div className="fv-orchard">{[9,10].map(i=>{
 const {load,seconds,reward}=route(f,i),t=f.trips[i]?.ready
 return <article className="fv-mill" key={i}>
 <div className={'fv-route'+(i===10?' sea':'')}><span style={{left:(t?Math.min(86,Math.max(0,86*(1-(t-now)/1000/seconds))):0)+'%'}}>{i===9?'🚚':'🚢'}</span></div>
 <h3>{buildings[i][1]} · {f.trips[i]?.count||0} chuyến</h3>
 <p>{list(load)}</p><p>+{reward} xu · {seconds}s</p>
 {!f.built[i]?<Buy i={i} send={send}/>:<button disabled={t?t>now:load.some(([v,n])=>f.bag[v]<n)} onClick={()=>send('ship',i)}>{t?t>now?countdown(t,now):'Nhận tiền':i===9?'Giao hàng':'Xuất khẩu'}</button>}
 </article>
 })}</div>
}
function Goods({f,value,onChange}){
 return <GameSelect ariaLabel="Nông sản" value={value} options={products.flatMap((_,i)=>f.bag[i]>0?[[i,item(i)+' × '+f.bag[i]]]:[])} onChange={onChange}/>
}
export function Community({s,send,now,club}){
 const {farm:f,market,coop}=s
 const [id,pick]=useState(-1),[cost,price]=useState(''),[code,type]=useState('')
 const selected=f.bag[id]?id:f.bag.findIndex(n=>n>0)
 const goods=selected<0?<small>Kho đang trống.</small>:<Goods f={f} value={selected} onChange={i=>{pick(i);price('')}}/>
 if(!club)return <>
 <h3>Chợ nông dân</h3>
 {f.offer?<div className="farmRow"><b>Đang bán {item(f.offer.i)} · {f.offer.cost} xu</b><button onClick={()=>send('cancel',0)}>Hủy tin</button></div>:<>
 <p>Đăng bán từng món. Xu tự về trại khi có người mua.</p>
 <div className="fv-tools">{goods}{selected>=0&&<><input aria-label="Giá bán" type="number" min="1" max={5*products[selected][2]} placeholder={'1–'+5*products[selected][2]+' xu'} value={cost} onChange={e=>price(e.target.value)}/>
 <button disabled={!cost} onClick={()=>send('offer',selected,Number(cost))}>Đăng bán</button></>}</div></>}
 {market.length===0&&<p>Chưa có trại khác rao bán.</p>}
 {market.map(({offer:o,name,code})=><div className="farmRow" key={code}><div><b>{item(o.i)}</b><small>Trại {name}</small></div>
 <button disabled={f.coins<o.cost} onClick={()=>send('trade',code,o.token)}>Mua · {o.cost} xu</button></div>)}
 </>
 const total=coop.reduce((a,v)=>a+v.n,0),given=f.donation?.day===day(now)?f.donation.n:0
 return <>
 <h3>Hợp tác xã {f.club||''}</h3>
 <p>Cùng góp 10 món mỗi ngày. Mỗi trại góp 1–6 món nhận 120 xu và 20 KN khi đủ mục tiêu.</p>
 {!f.club?<><button onClick={()=>send('club',s.code)}>Lập hội · {s.code}</button>
 <form onSubmit={e=>{e.preventDefault();send('club',code)}}><input aria-label="Mã hội" placeholder="Mã hội 6 số" inputMode="numeric" maxLength={6} value={code} onChange={e=>type(e.target.value.replace(/\D/g,''))}/><button disabled={code.length!==6}>Gia nhập</button></form></>:<>
 <b>{total}/10 món · Bạn góp {given}/6</b>
 <div className="fv-tools">{goods}<button disabled={selected<0||given>=6} onClick={()=>send('donate',selected)}>Góp 1 món</button>
 <button disabled={!given||total<10||f.claim===day(now)} onClick={()=>send('claim',0)}>{f.claim===day(now)?'Đã nhận':'Nhận thưởng'}</button></div>
 {coop.map(c=><div key={c.code} className="farmRow"><b>{c.name}</b><span>{c.n} món</span></div>)}
 <button disabled={!!given} onClick={()=>send('club','')}>Rời hội</button></>}
 </>
}
