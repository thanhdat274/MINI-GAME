import React,{useState,useEffect,useRef} from 'react'
import StartScreen,{Choices} from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SegmentedControl from '../../ui/SegmentedControl'
import {post,errorText} from '../../site'
import {askUser} from '../../ask'
import useGameSounds from '../../useGameSounds'
import SoundButton from '../../SoundButton'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import win from '../memory/audio/win.mp3'
import BusinessWallet from '../BusinessWallet'
import {wares} from '../tailor/clothes.mjs'
import {visitNote} from '../airport/visit.mjs'
import Scene,{clock,jobName,steps} from './Scene'
import Board from './Board'
import {Item,coats} from './Cover'
import {praise} from './decor.mjs'
import {mats,sources,sizes,rooms,decorNeed,rentMax,swaps,upgrades,clients,models,paints,decals,glueNeed,paintNeed,level,nextXp,room,bays,callCount,slot,slotTime,price,cost,need,enough,pending,praised,rate,rent,phase,span,fee,callNeed,shown} from './rules.mjs'
import './furniture.css'

const tabs=['Xưởng','Đơn hàng','Vật liệu','Bày biện','Mẫu đẹp','Nâng cấp']
// Danh sách vật liệu cần, loại còn thiếu được tô đỏ.
const Needs=({g,list})=><span className="fu-needs">{list.some(n=>n)?list.map((n,k)=>n>0&&<span key={k} className={g.bag[k]<n?'fu-miss':''} title={mats[k][1]}>{mats[k][0]} <i className="fu-sr">{mats[k][1]}</i>{n}{g.bag[k]<n&&' (có '+g.bag[k]+')'}</span>):'Khách mang gỗ cũ tới, không tốn vật liệu'}</span>

function Bench({g,now,work,take,due,collect}){
 return <div className="fu-panel"><div className="fu-row"><h2>🪚 Việc trên bàn mộc</h2><b>{g.jobs.length}/{bays(g)} bàn</b></div>
 {g.jobs.map(c=>{const at=phase(c,now)
 return <div key={c.id} className="fu-line"><span>{sources[c.source][0]}</span><div><b>{jobName(c)}</b><small>{steps[at]}{at==='dry'?' · '+clock(c.until-now):''}{c.stars?' · '+'⭐'.repeat(c.stars):''}{c.who!==undefined?' · '+clients[c.who]+' đặt riêng':''}</small>{at==='dry'&&<progress aria-label={steps[at]} value={Math.max(0,now-c.at)} max={c.until-c.at}/>}</div>
 {at!=='dry'&&<button className="primary" onClick={()=>work(c,at)}>{at==='saw'?'🪚 Xẻ gỗ':'Nhận '+fee(g,c,c.stars,c.fast)+' xu'}</button>}</div>})}
 {g.jobs.length<bays(g)&&<button onClick={take}>➕ Nhận đơn mới</button>}
 {due>0&&<button className="primary" onClick={collect}>🪑 Thu {due} xu tiền thuê nội thất</button>}
 {g.care>now&&<small>🔧 Gara vừa bảo dưỡng máy cưa · khô nhanh hơn 12%, còn {clock(g.care-now)}</small>}
 {g.wing>0&&<small>🏗️ Nhà xưởng cao tầng {g.wing} · khô nhanh hơn {g.wing*4}%</small>}
 {visitNote(g,'furniture')&&<small>{visitNote(g,'furniture')}</small>}
 {shown(g)>0&&<small>🖼️ {shown(g)} mẫu đẹp · tiền công thêm {shown(g)*3}%</small>}
 <small>Đã giao {g.crafted} bộ, xẻ {g.sawn} miếng gỗ, kiếm {g.earned} xu.</small>
 {g.history.length>0&&<div className="fu-last">{g.history.slice(0,3).map((v,k)=><span key={k}>{sources[v.source][0]} {'⭐'.repeat(v.stars)} +{v.gain} xu</span>)}</div>}</div>
}
function Jobs({s,now,send}){
 const {g,counts,open}=s,lv=level(g),full=g.jobs.length>=bays(g),[from,pick]=useState('home'),[icon]=sources[from],left=pending(g,counts,from)
 return <div className="fu-two"><section><h2>📋 Ai đang cần đồ gỗ?</h2>
 <div className="fu-places">{Object.entries(sources).map(([k,[icon,name,path]])=>{const n=pending(g,counts,k)
 return k!=='home'&&!open.includes(k)?<a key={k} href={'/'+path}><span>{icon}</span><b>{name}</b><small>Mở trò này ↗</small></a>
 :<button key={k} disabled={!n} aria-pressed={k===from} onClick={()=>pick(k)}><span>{icon}</span><b>{name}</b><small>{k==='home'?'Luôn có việc':n?n+' đơn':'Chưa có đơn'}</small></button>})}</div>
 <small>Các trò làm việc càng nhiều thì càng có đơn đặt đồ gỗ.</small></section>
 <section><div className="fu-row"><h2>{icon} {sources[from][4]}</h2><svg className="fu-mini" viewBox="-64 -84 128 114" aria-hidden="true"><Item kind={sources[from][6]} c={coats[from]}/></svg></div>
 {sizes.slice(0,from==='home'?1:3).map(([label,at],size)=>{const list=need(from,size),ok=enough(g,list)
 return <div key={size} className="fu-line fu-order"><div><b>Bộ {label.toLowerCase()} · khoảng {fee(g,{source:from,size})} xu</b><Needs {...{g,list}}/><small>Khô sơn {clock(span(g,size,now))}</small></div>
 <button className="primary" disabled={at>lv||full||!ok||!left} aria-label={'Nhận bộ '+label.toLowerCase()} onClick={()=>send('start',{source:from,size})}>{at>lv?'Cấp '+at:full?'Hết bàn':ok?'Nhận đơn':'Thiếu đồ'}</button></div>})}
 <h2>💌 Khách đặt riêng</h2>
 {g.orders.slice(0,callCount(s.pop)).map(o=>{const list=callNeed(o),ok=enough(g,list)
 return <div key={o.seed} className="fu-line fu-order"><div><b>{clients[o.who]} · khoảng {fee(g,{...o,used:list})} xu</b><small>{sources[o.source][4]} · bộ {sizes[o.size][0].toLowerCase()}</small><Needs {...{g,list}}/></div>
 <div className="fu-pair"><button className="primary" disabled={!ok||full} aria-label={'Nhận đơn riêng của '+clients[o.who]} onClick={()=>send('order',{order:o.seed})}>{full?'Hết bàn':ok?'Nhận':'Thiếu đồ'}</button><button disabled={now<g.skip} aria-label={'Đổi lời đặt của '+clients[o.who]} onClick={()=>send('skip',{order:o.seed})}>🔄</button></div></div>})}
 <small>{s.pop<30?<a href="/thi-tran-hanh-phuc">Thị trấn đông dân hơn sẽ có thêm lời đặt ↗</a>:'Khách hỏi mua cả ngày.'}</small></section></div>
}
function Decor({s,send}){
 const {g,counts,open}=s,due=rent(g,counts),total=Object.values(g.decor).reduce((a,v)=>a+v.n,0)
 const [at,pick]=useState(()=>Object.keys(rooms).find(k=>open.includes(k))||'farm')
 const [icon,name,path]=sources[at],list=rooms[at],n=g.decor[at]?.n||0,next=list[n],cost=decorNeed[n]
 return <><div className="fu-till"><div><b>🪑 {total}/39 món đang cho thuê</b><small>Trò đó làm việc thật thì có tiền thuê.</small></div><button className="primary" disabled={!due} onClick={()=>send('collect')}>{due?'Thu '+due+' xu':'Chưa có'}</button></div>
 <div className="fu-two"><section><h2>📍 Bày ở đâu?</h2><div className="fu-places fu-many">{Object.keys(rooms).map(k=>{const [icon,name]=sources[k],m=g.decor[k]?.n||0,money=praised(g,counts,k)*rate(g,k)
 return <button key={k} aria-pressed={k===at} onClick={()=>pick(k)}><span>{icon}</span><b>{name}</b><small>{m}/3 món{money>0?' · 🪙'+money:''}</small></button>})}</div></section>
 <section><div className="fu-row"><h2>{icon} {name}</h2><b>{n}/3 món</b></div>
 <svg className="fu-room" viewBox="0 0 300 150" role="img" aria-label={n?'Đang bày '+list.slice(0,n).map(v=>v[0].toLowerCase()).join(', '):'Phòng còn trống'}><rect width="300" height="150" fill={coats[at][0]}/><path d="M0 24H300M0 48H300M0 72H300" stroke="#fff" strokeWidth="2" opacity=".35"/><path d="M0 100L150 76L300 100V150H0Z" fill="#dba765"/><path d="M0 128L170 79M60 150L240 90M0 100L120 150M90 86L250 150" stroke="#c48d4c" strokeWidth="1.500"/>{list.map(([,kind],i)=><g key={i} transform={`translate(${52+i*98} ${i===1?126:116}) scale(.96)`} opacity={i<n?1:.3}><Item kind={kind} c={coats[at]} bare={i>=n}/></g>)}</svg>
 <small>{n?'Cứ '+praise[at][1]+' được '+rate(g,at)+' xu. Đang chờ thu '+praised(g,counts,at)+'/'+rentMax+' lượt, đầy thì ngừng đếm.':'Chưa bày món nào. Món đầu tiên cho 4 xu mỗi '+praise[at][1]+'.'}</small>
 {next?<div className="fu-line fu-order"><div><b>{next[0]}</b><Needs {...{g,list:cost}}/></div>{open.includes(at)?<button className="primary" disabled={!enough(g,cost)} aria-label={'Bày '+next[0].toLowerCase()+' ở '+name} onClick={()=>send('decor',{target:at})}>{enough(g,cost)?'🪑 Đóng và bày':'Thiếu đồ'}</button>:<a href={'/'+path}>Mở trò này ↗</a>}</div>:<p>🎉 Đã bày đủ bộ.</p>}</section></div></>
}
function Models({g,now,send}){
 const lv=level(g),[at,pick]=useState(-1),v=g.models[at],[paint,color]=useState(0),[decal,stick]=useState(0)
 const openPaint=k=>{pick(k);color(g.models[k].paint);stick(g.models[k].decal)}
 return <><div className="fu-row"><p>Mở mẫu, xẻ gỗ, dán keo rồi sơn theo ý bạn. Mỗi mẫu trưng bày tăng tiền công 3% mãi mãi.</p><b>{shown(g)}/{models.length} · +{shown(g)*3}%</b></div>
 {v&&<section className="fu-studio"><svg viewBox="-90 -92 180 126" role="img" aria-label={models[at][1]+' sơn '+paints[paint][0].toLowerCase()}><Item kind={models[at][4]} c={paints[paint].slice(1)} mark={decals[decal][0]}/></svg>
 <div><h2>🎨 Sơn {models[at][1]}</h2><div className="fu-swatch" role="group" aria-label="Màu sơn">{paints.map(([name,,c,dark],k)=><button key={k} aria-label={name} title={name} aria-pressed={paint===k} style={{background:c,borderColor:dark}} onClick={()=>color(k)}>{paint===k?'✓':''}</button>)}</div>
 <div className="fu-swatch" role="group" aria-label="Hình dán">{decals.map(([icon,name],k)=><button key={k} aria-label={name} aria-pressed={decal===k} onClick={()=>stick(k)}>{icon||'—'}</button>)}</div><Needs {...{g,list:paintNeed}}/>
 <div className="fu-pair"><button className="primary" disabled={!enough(g,paintNeed)} onClick={async()=>{if(await send('paint',{k:at,paint,decal}))pick(-1)}}>{enough(g,paintNeed)?'🎨 Sơn và trưng bày':'Thiếu sơn bóng'}</button><button onClick={()=>pick(-1)}>Thôi</button></div></div></section>}
 <div className="fu-album">{models.map(([icon,name,cost,at,kind],k)=>{const c=g.models[k],ready=c?.step===2&&now>=c.until,list=glueNeed(k)
 return <section key={k} className={c?.step===3?'fu-card':''}><svg viewBox="-80 -88 160 120" aria-hidden="true"><g opacity={c?1:.45}><Item kind={kind} c={c?paints[c.paint].slice(1):undefined} mark={c?.step===3?decals[c.decal][0]:''} bare={c?.step!==3}/></g></svg>
 <b>{icon} {name}</b>
 {!c&&<button className="primary" disabled={lv<at||g.coins<cost} aria-label={'Mở mẫu '+name} onClick={()=>send('learn',{k})}>{lv<at?'Cấp '+at:cost+' xu'}</button>}
 {c?.step===0&&<button className="primary" aria-label={'Xẻ gỗ '+name} onClick={()=>send('saw',{k})}>🪚 Xẻ gỗ</button>}
 {c?.step===1&&<><Needs {...{g,list}}/><button className="primary" disabled={!enough(g,list)} aria-label={'Dán keo '+name} onClick={()=>send('glue',{k})}>{enough(g,list)?'🧴 Dán keo':'Thiếu đồ'}</button></>}
 {c?.step===2&&!ready&&<small>🧴 Chờ keo khô · {clock(c.until-now)}</small>}
 {(ready||c?.step===3)&&<button className={ready?'primary':''} aria-label={'Sơn '+name} onClick={()=>openPaint(k)}>🎨 {ready?'Chọn màu':'Sơn lại'}</button>}</section>})}</div></>
}
function Shop({s,now,send}){
 const {g,green,open}=s,[count,many]=useState(5)
 return <div className="fu-two"><section><div className="fu-row"><h2>🪵 Mua vật liệu</h2><b>Mỗi loại chứa {room(g)}</b></div>
 <SegmentedControl size="sm" fullWidth ariaLabel="Số lượng mua" value={count} onChange={many} options={[5,10,20].map(n=>[n,n+' phần'])}/>
 {mats.map(([icon,name,base],k)=>{const p=price(k,now),c=cost(g,k,count,now),fit=g.bag[k]+count<=room(g)
 return <div key={k} className="fu-line"><span>{icon}</span><div><b>{name} · {g.bag[k]}</b><small>{p} xu một phần{p<base?' · ▼ đang rẻ':p>base?' · ▲ đang đắt':''}</small></div><button className="primary" disabled={!fit||g.coins<c} aria-label={'Mua '+count+' '+name.toLowerCase()} onClick={()=>send('buy',{k,count})}>{fit?c+' xu':'Hết chỗ'}</button></div>})}
 <small>Giá đổi sau {clock((slot(now)+1)*slotTime-now)}.</small></section>
 <section><h2>♻️ Đổi hàng tái chế</h2><p>Hàng xanh trong kho Nhà máy tái chế đổi được thành vật liệu, không tốn xu.</p>
 {swaps.map(([i,to,n],k)=>{const fit=g.bag[to]+n<=room(g);return <div key={k} className="fu-line"><span>{wares[i][0]}</span><div><b>{wares[i][1]} · {green[k]}</b><small>1 món đổi {n} {mats[to][1].toLowerCase()} {mats[to][0]}</small></div><button className="primary" disabled={!green[k]||!fit} aria-label={'Đổi '+wares[i][1].toLowerCase()} onClick={()=>send('swap',{k,count:1})}>{fit?'Đổi 1':'Hết chỗ'}</button></div>})}
 {!open.includes('recycle')&&<a href="/nha-may-tai-che">Mở Nhà máy tái chế ↗</a>}</section></div>
}
export default function Furniture(){
 const sound=useGameSounds('furniture:sound',{flip,match,win})
 const [s,set]=useState(null),[busy,lock]=useState(false),[error,warn]=useState(''),[notice,tell]=useState('')
 const [mode,choose]=useState('calm'),[tab,show]=useState({donhang:1,vatlieu:2,baybien:3,maudep:4}[new URLSearchParams(location.search).get('tab')]||0),[now,time]=useState(0)
 const offset=useRef(0),seq=useRef(0),sending=useRef(false),state=useRef(null)
 async function send(op,data={},silent=false){
  if(sending.current)return false
  const id=++seq.current
  if(!silent){sending.current=true;lock(true);warn('');tell('')}
  try{
   const r=await post('furniture/'+op,{...data,rev:state.current?.g.rev})
   if(seq.current!==id)return false
   const up=state.current&&level(r.g)>level(state.current.g)
   offset.current=r.now-Date.now();time(r.now);state.current=r;set(r)
   if(r.message)tell(r.message+(up?' · 🎉 Lên cấp '+level(r.g):''))
   if(op!=='sync')sound.play(up||['deliver','paint','collect','decor'].includes(op)?'win':['cut','start','order','swap','glue'].includes(op)?'match':'flip')
   return true
  }catch(e){
   if(seq.current===id){
    warn(errorText(e))
    if(e.status===409){sending.current=false;send('sync',{},true)}
   }
   return false
  }finally{if(seq.current===id||!silent){sending.current=false;lock(false)}}
 }
 useEffect(()=>{
  if(!s)return
  const sync=()=>{if(!document.hidden)send('sync',{},true)}
  const poll=setInterval(sync,8000),tick=setInterval(()=>time(Date.now()+offset.current),500)
  document.addEventListener('visibilitychange',sync)
  return ()=>{clearInterval(poll);clearInterval(tick);document.removeEventListener('visibilitychange',sync)}
 },[!!s])
 async function menu(){
  if(!await askUser(s.g.open?.fast?'Quay về màn hình bắt đầu? Các miếng đã xẻ được giữ lại nhưng đồng hồ vẫn chạy.':'Quay về màn hình bắt đầu? Các đơn đang làm vẫn được giữ lại.'))return
  seq.current++;state.current=null;set(null);warn('');tell('');lock(false);sending.current=false
 }
 if(!s)return <StartScreen path="xuong-noi-that" disabled={busy} start={()=>{sound.prepare();send('sync')}}>
 <Choices title="Nhịp xẻ gỗ" value={mode} onChange={choose} columns={2} options={[['calm','🍃 Thong thả'],['fast','⚡ Nhanh tay']]}/>
 <small>{mode==='fast'?'Mỗi đơn có đồng hồ. Kịp giờ được thêm 25% tiền, trễ giờ không bị phạt.':'Không tính giờ, cứ từ từ đếm ô rồi xẻ.'}</small>
 {error&&<p role="alert">{error}</p>}
 </StartScreen>
 const {g}=s,lv=level(g),go=k=>{show(k);warn('');tell('')}
 const alert=(error||notice)&&<div className="fu-alert" role="status">{error||notice}</div>
 const top=<><ModeButton onClick={menu}>⚙ Đổi chế độ · {mode==='fast'?'Nhanh tay':'Thong thả'}</ModeButton>
 <div className="fu-top"><BusinessWallet amount={g.coins} game="furniture"/><b>🪑 Cấp {lv}<small>{g.xp}/{nextXp(lv)} kinh nghiệm</small></b><SoundButton sound={sound}/></div></>
 if(g.open)return <main className="fu-game">{top}{error&&alert}<Board key={(g.open.id??'model'+g.open.model)+':'+g.open.at} {...{g,now,busy}} hear={k=>sound.play(k)} finish={cuts=>{show(g.open.model===undefined?0:4);send('cut',{cuts})}} later={()=>send('later')}/></main>
 const work=(v,at)=>at==='saw'?send('saw',{id:v.id,fast:mode==='fast'}):at==='done'?send('deliver',{id:v.id}):tell(steps[at]+', còn '+clock(v.until-now)+'.')
 return <main className="fu-game">{top}
 <SegmentedControl className="fu-tabs" size="sm" fullWidth ariaLabel="Mục xưởng nội thất" value={tab} onChange={go} options={tabs.map((t,k)=>[k,t])}/>
 {alert}
 <fieldset className="fu-body" disabled={busy}>
 {tab===0&&<div className="fu-home"><Scene {...{g,now,work}} take={()=>go(1)}/><Bench {...{g,now,work}} due={rent(g,s.counts)} collect={()=>send('collect')} take={()=>go(1)}/></div>}
 {tab===1&&<Jobs {...{s,now,send}}/>}
 {tab===2&&<Shop {...{s,now,send}}/>}
 {tab===3&&<Decor {...{s,send}}/>}
 {tab===4&&<Models {...{g,now,send}}/>}
 {tab===5&&<div className="fu-two">{Object.entries(upgrades).map(([key,[icon,name,text,costs]])=>{const c=costs[g.up[key]]
 return <div key={key} className="fu-line"><span>{icon}</span><div><b>{name} · {g.up[key]}/{costs.length}</b><small>{text}</small></div><button className="primary" disabled={!c||g.coins<c} onClick={()=>send('upgrade',{key})}>{c?c+' xu':'Tối đa'}</button></div>})}</div>}
 </fieldset></main>
}
