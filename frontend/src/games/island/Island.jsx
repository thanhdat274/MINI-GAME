import React,{useEffect,useRef,useState} from 'react'
import { later } from '../../later'
import ModeButton from '../../ModeButton'
import StartScreen,{Choices} from '../../StartScreen'
import {post,errorText} from '../../site'
import {askUser} from '../../ask'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import miss from '../memory/audio/miss.mp3'
import win from '../memory/audio/win.mp3'
import {active,distance,items,land,names,near,night,recipes,weather} from './rules.mjs'
import MapView from './MapView'
import SegmentedControl from '../../ui/SegmentedControl'
import './island.css'

const soundFiles={flip,match,miss,win}

const path='/sinh-ton-dao-hoang'
const tabs=['Sinh tồn','Chế tạo','Xây dựng','Bạn bè']
function Friends({g,join}){
 const [code,type]=useState(''),[label,change]=useState('Chép liên kết')
 const link=location.origin+path+'?dao='+g.code
 return <>
 <h3>Mã đảo · {g.code}</h3>
 <input aria-label="Liên kết đảo" value={link} readOnly onClick={e=>e.target.select()}/>
 <button onClick={async()=>{try{await navigator.clipboard.writeText(link);change('Đã chép liên kết')}catch{change('Hãy sao chép dòng trên')}}}>{label}</button>
 <p>Ai có mã đều có thể vào đảo, khai thác và xây chung. Mỗi người có túi đồ riêng.</p>
 <b>Đang ở đảo · {g.people.length}/10</b>
 {g.people.map((p,i)=><div className="isRow" key={i}>{p.name} {i===g.me?'(bạn)':''}<span>❤️ {p.hp}</span></div>)}
 <form onSubmit={e=>{e.preventDefault();join(code)}}>
 <input aria-label="Mã đảo" inputMode="numeric" maxLength={6} placeholder="Mã đảo bạn bè" value={code} onChange={e=>type(e.target.value.replace(/\D/g,''))}/>
 <button disabled={code.length!==6}>Vào đảo</button></form>
 {!g.owner&&<button onClick={()=>join('')}>Về đảo của tôi</button>}
 <p>Đảo tự lưu theo cookie trình duyệt. Lưu liên kết để quay lại đảo bạn bè.</p>
 </>
}
function Actions({g,p,send}){
 const choices=[]
 for(const group of ['mobs','build','nodes'])g[group].forEach((o,index)=>{
  if(!active(o,g.t)||o.kind==='wolf'&&!night(g.t)||distance(o,p)>(group==='mobs'&&p.tools.includes('bow')?5:1.5))return
  let label=names[o.kind]
  if(o.kind==='field'&&!o.ready)label='🌱 Gieo lại · 1 hạt + 1 nước'
  if(o.ready>g.t)label='🌱 Còn '+Math.ceil(o.ready-g.t)+'s'
  if(o.kind==='fire')label='🔥 +90s · 1 gỗ ('+Math.max(0,Math.ceil(o.burn-g.t))+'s)'
  choices.push(<button key={group+index} disabled={o.ready>g.t} onClick={()=>send('use',{group,index})}>{label}</button>)
 })
 return <>
 <div className="isActions">
 {['water','fruit','corn','meal'].map(key=><button key={key} disabled={!p.bag[key]} onClick={()=>send('eat',{key})}>{items[key]} ×{p.bag[key]}</button>)}
 </div>
 {choices.length>0&&<h3>Trong tầm tay</h3>}
 {choices}
 {near(g,p,'fire')&&<button disabled={!p.bag.raw} onClick={()=>send('cook')}>🍗 Nướng thịt</button>}
 {near(g,p,'house')&&<details><summary>📦 Kho chung của đảo</summary>
 <p>Mỗi lần chuyển tối đa 5 món. Mọi người ở gần nhà gỗ đều có thể lấy đồ.</p>
 {Object.keys(items).map(key=><div key={key} className="isRow">
 <span>{items[key]} · {g.store?.[key]||0}</span>
 <div><button disabled={!p.bag[key]} onClick={()=>send('deposit',{key})}>Góp</button>
 <button disabled={!g.store?.[key]} onClick={()=>send('take',{key})}>Lấy</button></div>
 </div>)}</details>}
 <h3>Túi đồ</h3>
 <div className="isBag">{['wood','stone','seed','raw','gem'].map(k=><span key={k}>{items[k]} ×{p.bag[k]}</span>)}</div>
 <p>{p.tools.map(k=>recipes[k][0]).join(' · ')}</p>
 <p>Nhà gỗ có kho chung để cả nhóm góp tài nguyên.</p>
 <p>Chạm cây, đá, suối hoặc thú để đi tới và tương tác.<span className="keys-only"> Phím: WASD/mũi tên đi, E/Space tương tác, 1–4 ăn uống, M toàn đảo.</span></p>
 </>
}
function Workshop({p,send,build}){
 return <>
 {build&&<p>Chọn ô đất trống và đợi nhân vật dừng lại. Công trình được đặt ngay dưới chân bạn.</p>}
 {Object.entries(recipes).filter(([,r])=>!!r[3]===build).map(([key,[label,cost,desc]])=><div key={key} className="isRecipe">
 <div className="isRow"><b>{label}</b><button disabled={p.tools.includes(key)||!!p.target&&build||Object.entries(cost).some(([k,n])=>p.bag[k]<n)} onClick={()=>send('craft',{key})}>{p.tools.includes(key)?'Đã có':build?'Xây':'Chế tạo'}</button></div>
 <small>{Object.entries(cost).map(([k,n])=><span key={k} style={{color:p.bag[k]<n?'#a33627':'#14724e'}}>{items[k]} {p.bag[k]}/{n} </span>)}</small>
 <p>{desc}</p></div>)}
 </>
}
export default function Island(){
 const sound=useGameSounds('island:sound',soundFiles)
 const [invited]=useState(()=>new URLSearchParams(location.search).get('dao')||'')
 const [entering,enter]=useState(!!invited),[mode,choose]=useState('mine'),[text,write]=useState('')
 const [g,set]=useState(null),[error,warn]=useState(''),[tab,select]=useState(0),[full,zoom]=useState(false)
 const state=useRef(null),ticket=useRef(0),busy=useRef(false),polling=useRef(false),audio=useRef(sound)
 audio.current=sound
 async function send(op,data={}){
  const prev=state.current,joining=op==='join',sync=op==='sync'
  if(!prev&&!joining)return
  if(busy.current||sync&&polling.current)return
  if(sync)polling.current=true
  else busy.current=true
  const id=++ticket.current
  try{
   const r=await post('island/'+(joining?'sync':op),{code:prev?.code,...data})
   if(id!==ticket.current)return
   if(joining){
    if(prev&&prev.code!==r.code)post('island/leave',{code:prev.code}).catch(()=>{})
    select(0);zoom(false)
    history.replaceState(null,'',path+(r.owner?'':'?dao='+r.code))
   }
   state.current=r;set(r)
   if(!sync){
    warn('')
    if(!prev?.rescued&&r.rescued)audio.current.play('win')
    else if(['craft','cook','deposit','take'].includes(op))audio.current.play('match')
    else if(op!=='join'&&op!=='stop')audio.current.play('flip')
   }
  }catch(e){if(id===ticket.current){warn(errorText(e));if(!sync)audio.current.play('miss')}}
  finally{if(sync)polling.current=false;else if(id===ticket.current){busy.current=false;if(joining)enter(false)}}
 }
 const join=code=>{if(!state.current)enter(true);return send('join',{code})}
 async function menu(){
  if(state.current&&!await askUser('Rời đảo hiện tại và quay ra màn hình bắt đầu?'))return
  const r=state.current
  ticket.current++;busy.current=false;state.current=null
  if(r)post('island/leave',{code:r.code}).catch(()=>{})
  history.replaceState(null,'',path);set(null);warn('');write('')
 }
 useEffect(()=>{
  if(invited)join(invited)
  let timer
  function poll(){
   const r=state.current
   if(r&&!document.hidden)send('sync')
   timer=later(poll,r?.people[r.me].target?240:650)
  }
  poll()
  function press(e){
   if(e.target.closest('input,dialog,textarea')||document.querySelector('dialog[open]'))return
   const r=state.current
   if(!r)return
   const p=r.people[r.me]
   if(!e.repeat&&e.code==='KeyM'){e.preventDefault();zoom(z=>!z);return}
   if(!e.repeat&&e.key==='Escape'&&p.target){e.preventDefault();send('stop');return}
   if(!e.repeat&&['Digit1','Digit2','Digit3','Digit4'].includes(e.code)){
    const key=['water','fruit','corn','meal'][Number(e.code[5])-1]
    if(p.bag[key]){e.preventDefault();send('eat',{key})}
    return
   }
   if(!e.repeat&&(e.code==='KeyE'||e.code==='Space')){
    e.preventDefault()
    let best=null,bestD=Infinity
    for(const group of ['mobs','build','nodes'])r[group].forEach((o,index)=>{
     if(!active(o,r.t)||o.kind==='wolf'&&!night(r.t)||(o.ready&&o.ready>r.t))return
     const d=distance(o,p),lim=group==='mobs'&&p.tools.includes('bow')?5:1.5
     if(d<=lim&&d<bestD){bestD=d;best={group,index}}
    })
    if(best)send('use',best)
    return
   }
   const v={a:[-1,0],d:[1,0],w:[0,-1],s:[0,1],arrowup:[0,-1],arrowdown:[0,1],arrowleft:[-1,0],arrowright:[1,0]}[e.key.toLowerCase()]
   if(!Array.isArray(v))return
   e.preventDefault()
   const x=p.x+v[0],y=p.y+v[1]
   if(land(x,y)&&(!e.repeat||!p.target))send('go',{x,y})
  }
  window.addEventListener('keydown',press)
  return ()=>{
   timer?.();ticket.current++;busy.current=false
   window.removeEventListener('keydown',press)
   const r=state.current
   if(r)post('island/leave',{code:r.code},{keepalive:true}).catch(()=>{})
  }
 },[])
 useEffect(()=>{
  if(!error||!g)return
  const timer=setTimeout(()=>warn(''),3500)
  return ()=>clearTimeout(timer)
 },[error,!!g])
 if(!g&&entering)return <main className="isGame"><h2>Đang cập bến…</h2></main>
 if(!g)return <StartScreen path={path.slice(1)} start={()=>join(mode==='visit'?text:'')} disabled={mode==='visit'&&text.length!==6}>
 <Choices title="Lên đảo" value={mode} onChange={v=>{choose(v);write('')}} options={[['mine','Đảo của tôi'],['visit','Đảo bạn bè']]}/>
 {mode==='visit'&&<input className="isCode" aria-label="Mã đảo" placeholder="Mã đảo 6 số" inputMode="numeric" maxLength={6} value={text} onChange={e=>write(e.target.value.replace(/\D/g,''))}/>}
 {error&&<p role="alert">{error}</p>}
 </StartScreen>
 const p=g.people[g.me],t=g.t
 return <main className="isGame">
 <header><b>{night(t)?'🌙 Đêm':'🌞 Ngày'} {Math.floor(t/240)+1} · {weather(t)}</b><div style={{display:'flex',gap:6,alignItems:'center'}}><SoundButton sound={sound}/><button onClick={()=>select(3)}>👥 {g.people.length}/10 · {g.code}</button></div></header>
 <div className="isLayout">
 <section>
 <div className="isVitals">{[['❤️',p.hp],['🍗',p.food],['💧',p.drink]].map(([icon,v])=><div key={icon}>{icon} {Math.ceil(v)}<progress max="100" value={v}/></div>)}</div>
 <div className="isStage"><MapView {...{g,full,send}}/>
 <button className="isZoom" onClick={()=>zoom(!full)}>{full?'🔍 Xem gần':'🗺️ Toàn đảo'}</button>
 {p.target&&<button className="isStop" onClick={()=>send('stop')}>Dừng</button>}
 {(error||p.note&&t-p.noteAt<2.5)&&<div className="isNote" role="status">{error||p.note}</div>}</div>
 <div className="isGoal">{g.rescued?'🎉 Đã gọi cứu hộ! Bạn có thể tiếp tục xây đảo.':'🗼 Tháp cứu hộ · 🪵 '+p.bag.wood+'/18 · 🪨 '+p.bag.stone+'/16 · 💎 '+p.bag.gem+'/6'}</div>
 </section>
 <section key={g.code}>
 <SegmentedControl className="isTabs" size="sm" fullWidth ariaLabel="Mục đảo hoang" value={tab} onChange={select} options={tabs.map((v,i)=>[i,v])}/>
 {tab===0?<Actions {...{g,p,send}}/>:tab===3?<Friends {...{g,join}}/>:<Workshop {...{p,send}} build={tab===2}/>}
 </section>
 </div>
 <ModeButton onClick={menu}>⚙ Đổi đảo</ModeButton>
 </main>
}
