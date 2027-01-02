import {visitNote} from '../airport/visit.mjs'
import {decorNote} from '../furniture/decor.mjs'
import BusinessWallet from '../BusinessWallet'
import Pantry from './Pantry'
import React,{useEffect,useRef,useState} from 'react'
import StartScreen,{Choices} from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SegmentedControl from '../../ui/SegmentedControl'
import {post,errorText} from '../../site'
import {askUser} from '../../ask'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import {level,rank,ranks,dishes,decor,hires,recruit,expandCost,advance,stepMs} from './rules.mjs'
import Room from './Room'
import './bistro.css'

const path='nha-hang-hanh-phuc'
const tabs=['Phục vụ','Bài trí','Nhân sự','Món ăn','Bạn bè']
const actions={ask:'Nhận đơn',ready:'Mang món',dirty:'Dọn bàn',bill:'Thu tiền'}
const icons={pot:'🪴',lamp:'🐰',cake:'🍰',table:'🪑'}
const invite=new URLSearchParams(location.search).get('quan')?.match(/^\d{6}$/)?.[0]
function Code({value,set}){
 return <input className="bs-code" aria-label="Mã quán" placeholder="Mã quán 6 số" inputMode="numeric" maxLength={6} value={value} onChange={e=>set(e.target.value.replace(/\D/g,''))}/>
}
export default function Bistro(){
 const [s,set]=useState(null),[visit,mode]=useState(false),[code,type]=useState('')
 const [tab,select]=useState(0),[tool,pick]=useState(null),[page,turn]=useState(0)
 const [busy,wait]=useState(false),[msg,say]=useState(''),[loading,enter]=useState(!!invite)
 const sound=useGameSounds('bistro:sound',{flip,match})
 const ref=useRef(null),seq=useRef(0),offset=useRef(0),lock=useRef(false)
 function change(i){select(i);pick(null);turn(0);say('')}
 async function request(op,data={},target=ref.current?.code,quiet=false){
  if(lock.current)return
  const id=++seq.current
  if(!quiet){wait(true);lock.current=true;say('')}
  try{
   const r=await post('bistro/'+op,{...data,code:target,rev:ref.current?.f.rev})
   if(seq.current!==id)return
   offset.current=r.now-Date.now()
   if(ref.current?.code!==r.code){
    const fromFarm=!ref.current&&r.owner&&new URLSearchParams(location.search).get('tu')==='trai'
    change(fromFarm?3:0);type('')
    if(fromFarm){turn(-1);history.replaceState(null,'','/'+path)}
   }
   ref.current=r;set(r)
   if(op!=='sync'){sound.play(op==='help'?'match':'flip');pick(null)}
  }catch(e){
   if(seq.current!==id)return
   say(errorText(e))
   if(e.status===409)setTimeout(()=>{if(ref.current)request('sync',{},ref.current.code,true)},50)
  }finally{
   if(seq.current===id){lock.current=false;wait(false);enter(false)}
  }
 }
 useEffect(()=>{
  if(invite)request('sync',{},invite)
  const t=setInterval(()=>{
   const cur=ref.current
   if(!cur||document.hidden||cur.f.at+stepMs>Date.now()+offset.current)return
   const before=cur.f.cash
   advance(cur.f,Date.now()+offset.current)
   if(cur.f.cash!==before)sync()
   set({...cur})
  },100)
  const sync=()=>{if(ref.current&&!document.hidden)request('sync',{},ref.current.code,true)}
  const poll=setInterval(sync,5000)
  document.addEventListener('visibilitychange',sync)
  return ()=>{clearInterval(t);clearInterval(poll);document.removeEventListener('visibilitychange',sync)}
 },[])
 async function menu(){
  if(!await askUser('Quay về màn hình chọn quán? Tiến độ được tự lưu.'))return
  seq.current++;ref.current=null;set(null);lock.current=false;wait(false);change(0);mode(false);type('')
  if(location.search.includes('quan='))history.replaceState(null,'','/'+path)
 }
 if(!s&&loading)return <main className="bs-game">Đang mở quán…</main>
 if(!s)return <StartScreen path={path} disabled={busy||visit&&code.length!==6} start={()=>{sound.prepare();request('sync',{},visit?code:'')}}>
 <Choices title="Chọn quán" value={visit} onChange={mode} options={[[false,'Quán của tôi'],[true,'Thăm bạn']]}/>
 {visit?<Code value={code} set={type}/>:<small>Quán tự lưu theo trình duyệt và vẫn kiếm xu khi bạn rời đi.</small>}
 {msg&&<p role="alert">{msg}</p>}
 </StartScreen>
 const {owner,f}=s,lv=level(f),edit=tab===1
 const todo=f.orders.filter(o=>actions[o.stage])
 const next=ranks.find(([i])=>i>lv)
 function choose(i){
  say('')
  if(!edit){
   const o=todo.find(o=>o.seat===i)
   if(o)request('help',{i})
   else say('Chờ bong bóng hiện lên để phụ bàn nhé!')
  }else if(f.items[i]||i===f.stove||i===f.door)pick(i===tool?null:i)
  else if(typeof tool==='string')request('place',{kind:tool,to:i})
  else if(tool!==null)request('move',{i:tool,to:i})
  else say('Chọn đồ trong quán hoặc mua đồ mới trước.')
 }
 const link=location.origin+'/'+path+'?quan='+s.code
 return <main className="bs-game">
 <ModeButton onClick={menu}>⚙ Đổi chế độ</ModeButton>
 <div className="bs-top">
 <div><b>Quán của {f.name}</b><small>{rank(f)}</small></div>
 <div><b>⭐ Cấp {lv}</b><small>{lv===50?'Tối đa':f.xp%50+'/50 KN'}</small></div>
 <BusinessWallet game="bistro" amount={f.cash} limited={!owner}/><SoundButton sound={sound}/>
 </div>
 <div className="bs-body">
 <Room f={f} edit={edit} selected={tool} choose={choose}/>
 <div className="bs-panel">
 <SegmentedControl className="bs-tabs" size="sm" fullWidth ariaLabel="Mục quản lý quán" value={tab} onChange={change} options={tabs.flatMap((label,i)=>(owner||i===0||i===4)?[[i,label]]:[])}/>
 {msg&&<button className="bs-note" role="status" onClick={()=>say('')}>{msg} ×</button>}
 <fieldset disabled={busy}>
 {tab===0&&<>
 {owner&&f.bonus>0&&<button className="bs-note" onClick={()=>request('collect')}>Đã cộng {f.bonus} xu khi bạn vắng mặt ✓</button>}
  {f.uniform>0&&<small>👗 Đồng phục mới · {f.uniform} khách tới trả thêm 6 xu</small>}
  {f.green>0&&<small>🏺 Lọ thủy tinh tái chế · {f.green} khách tới trả thêm 4 xu</small>}
  {f.power>0&&<small>⚡ Đèn lung linh · {f.power} khách tới trả thêm 3 xu</small>}
  {f.care>f.at&&<small>🔧 Xe phở vừa bảo dưỡng · mỗi khách trả thêm 2 xu</small>}
  {visitNote(f,'bistro')&&<small>{visitNote(f,'bistro')}</small>}{decorNote(f,'bistro')&&<small>{decorNote(f,'bistro')}</small>}
  {f.wing>0&&<small>🏗️ Hiên ăn tầng {f.wing} · mỗi khách trả thêm {f.wing} xu</small>}
  {f.residents>0&&<small>🏡 {f.residents} cư dân · Khách ghé thường xuyên hơn</small>}
 <h3>{owner?'Sổ phục vụ':'Phụ quán bạn'}</h3>
 <div className="bs-line"><span>😊 {f.served} khách</span><span>🪙 {f.tips} boa</span><span>😠 {f.lost} bỏ đi</span></div>
 <p>{todo.length?'Chạm bong bóng hoặc chọn việc bên dưới.':'Nhân viên đang trực. Chờ khách gọi món nhé!'}</p>
 <div className="bs-row">{todo.slice(0,3).map(o=><button key={o.id} onClick={()=>choose(o.seat)}>{dishes[o.dish][0]} {actions[o.stage]}</button>)}</div>
 <small>{next?'Cấp '+next[0]+' · '+next[1]:'Chi nhánh đang mở · '+f.branches}</small>
 {owner&&lv>=41&&f.branches<5&&<button onClick={()=>request('branch')}>Mở chi nhánh · 5.000 xu (+85 xu/33s)</button>}
 </>}
 {edit&&<>
 <p>{tool===null?'Chọn đồ để mua hoặc chạm bàn, cửa, bếp để di chuyển.':'Chạm ô trống để đặt · chạm lại để hủy'}</p>
 <div className="bs-grid">{Object.entries(decor).map(([k,[name,price]])=><button key={k} aria-pressed={tool===k} onClick={()=>pick(tool===k?null:k)}>{icons[k]} {name} · {price}</button>)}</div>
 {typeof tool==='number'&&f.items[tool]&&f.items[tool]!=='table'&&<button onClick={()=>request('sell',{i:tool})}>Bán lại · {Math.floor(decor[f.items[tool]][1]/2)} xu</button>}
 {f.n<9&&<button onClick={()=>request('expand')}>Mở rộng {f.n+1} × {f.n+1} · {expandCost(f)} xu</button>}
 </>}
 {tab===2&&<>
 <div className="bs-row">{Object.entries(hires).map(([role,name])=><button key={role} disabled={f.staff.filter(a=>a.role===role).length>=3} onClick={()=>request('hire',{kind:role})}>+ {name} · {recruit(f,role)}</button>)}</div>
 <div className="bs-grid">{f.staff.map((a,i)=><button key={i} disabled={a.lv===3} onClick={()=>request('train',{i})}>{a.role==='cook'?'👨‍🍳':'🙋'} {hires[a.role]} {i+1}<small>Cấp {a.lv} · {a.lv===3?'Tối đa':'Đào tạo '+120*a.lv}</small></button>)}</div>
 <small>Đào tạo giúp nấu nhanh hơn hoặc đi nhanh hơn.</small>
 </>}
 {tab===3&&<>
 <button onClick={()=>turn(page<0?0:-1)}>{page<0?'‹ Thực đơn thường':'🌾 Bếp nông trại & nhà máy · '+Object.values(f.pantry||{}).reduce((a,b)=>a+b,0)}</button>
 {page<0?<Pantry f={f} request={request}/>:<>
 <div className="bs-line"><button disabled={!page} onClick={()=>turn(page-1)}>‹ Trước</button>
 <b>{f.study?'Nghiên cứu '+dishes[f.study.i][0]+' '+Math.ceil((f.study.until-f.t)*.55)+'s':f.known.length+'/10 món'}</b>
 <button disabled={page===2} onClick={()=>turn(page+1)}>Sau ›</button></div>
 <div className="bs-grid">{dishes.slice(page*4,Math.min(10,page*4+4)).map(([icon,name,price,min,sell],j)=>{
 const i=j+page*4
 return <button key={i} disabled={lv<min||!!f.study||f.known.includes(i)} onClick={()=>request('study',{i})}>{icon} {name}<small>{f.known.includes(i)?'✓ Bán '+sell+' xu':lv<min?'🔒 Cấp '+min:'Học · '+price+' xu'}</small></button>
 })}</div>
 </>}</>}
 {tab===4&&<>
 <h3>Mã quán · {s.code}</h3>
 <button onClick={async()=>{try{await navigator.clipboard.writeText(link);say('Đã sao chép liên kết mời.')}catch{say(link)}}}>Sao chép lời mời</button>
 <div className="bs-row"><Code value={code} set={type}/><button disabled={code.length!==6} onClick={()=>request('sync',{},code)}>Ghé thăm</button></div>
 <small>{f.helper?'Vừa giúp quán · '+f.helper:'Bạn bè có thể phụ phục vụ bằng mã quán.'}</small>
 </>}
 </fieldset>
 <div className="bs-row">{!owner&&<button onClick={()=>request('sync',{},'')}>Về quán tôi</button>}
 <button className="mode-switch" onClick={menu}>⚙ Đổi chế độ</button></div>
 </div></div>
 </main>
}
