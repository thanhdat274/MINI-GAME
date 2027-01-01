import React,{useEffect,useRef,useState} from 'react'
import StartScreen,{Choices} from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SegmentedControl from '../../ui/SegmentedControl'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import {goTo} from '../../navigation'
import {post,errorText} from '../../site'
import {askUser} from '../../ask'
import BusinessWallet from '../BusinessWallet'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import win from '../memory/audio/win.mp3'
import {businesses,buildings,stats,zone,titles,expansion,climate,festival,night,minute,demand} from './rules.mjs'
import TownMap from './Map'
import './town.css'
const path='thi-tran-hanh-phuc'
const tabs=['Xây dựng','Dân cư','Tiếp tế','Bạn bè']
const invite=()=>new URLSearchParams(location.search).get('pho')?.match(/^\d{6}$/)?.[0]||''
function Code({value,type}){
 return <input className="tw-code" inputMode="numeric" maxLength={6} aria-label="Mã thị trấn" placeholder="Mã 6 số" value={value} onChange={e=>type(e.target.value.replace(/\D/g,''))}/>
}
export default function Town(){
 const [s,set]=useState(null),[visit,mode]=useState(false),[code,type]=useState(''),[entering,enter]=useState(()=>!!invite())
 const [tab,show]=useState(0),[tool,pick]=useState(''),[from,move]=useState(null),[msg,tell]=useState(''),[error,warn]=useState(''),[busy,lock]=useState(false),[now,time]=useState(0)
 const current=useRef(null),pending=useRef(false),seq=useRef(0),offset=useRef(0)
 const sound=useGameSounds('town:sound',{flip,match,win})
 function change(t){show(t);pick('');move(null);tell('');warn('')}
 async function request(op='sync',data={},quiet=false){
  if(pending.current)return
  const id=++seq.current,prev=current.current
  if(!quiet){pending.current=true;lock(true);tell('');warn('')}
  try{
   const r=await post('town/'+op,{code:prev?.code,rev:prev?.g.rev,...data})
   if(id!==seq.current)return
   if(prev?.code!==r.code){
    history.replaceState(null,'','/'+path+(r.owner?'':'?pho='+r.code))
    change(r.owner?0:1);type('')
   }
   offset.current=r.now-Date.now();time(r.now);current.current=r;set(r)
   if(r.message){tell(r.message);sound.play(op==='collect'?'win':'match')}
   if(op==='move'){pick('');move(null)}
  }catch(e){
   if(id===seq.current)warn(errorText(e))
  }finally{if(id===seq.current){lock(false);pending.current=false;enter(false)}}
 }
 useEffect(()=>{
  const link=invite()
  if(link)request('sync',{code:link})
  let last=0
  function update(){
   if(document.hidden||!current.current)return
   const t=Date.now()+offset.current
   time(t)
   if(t-last>=6000||t-current.current.g.at>=minute&&t-last>=1000){
    last=t;request('sync',{},true)
   }
  }
  const timer=setInterval(update,1000)
  document.addEventListener('visibilitychange',update)
  return ()=>{seq.current++;pending.current=false;clearInterval(timer);document.removeEventListener('visibilitychange',update)}
 },[])
 async function menu(){
  if(!await askUser('Quay lại chọn thị trấn? Tiến độ đã được lưu.'))return
  seq.current++;current.current=null;pending.current=false;lock(false);set(null);mode(false);change(0);type('')
  history.replaceState(null,'','/'+path)
 }
 if(!s&&entering)return <main className="tw-game">Đang mở thị trấn…</main>
 if(!s)return <StartScreen path={path} start={()=>{sound.prepare();request('sync',{code:visit?code:''})}} disabled={busy||visit&&code.length!==6}>
 <Choices title="Chọn thị trấn" value={visit} onChange={mode} options={[[false,'Thị trấn của tôi'],[true,'Thăm bạn']]}/>
 {visit?<Code value={code} type={type}/>:<small>Thị trấn mới có 8 cư dân, 6 cơ sở kinh doanh và 180 xu vốn xây dựng.</small>}
 {error&&<p role="alert">{error}</p>}
 </StartScreen>
 const {g,owner}=s,m=stats(g),link=location.origin+'/'+path+'?pho='+s.code
 const left=Math.max(0,Math.ceil((g.at+minute-now)/1000))
 function select(k){warn('');tell('');pick(tool===k?'':k);move(null);sound.play('flip')}
 async function choose(p){
  if(busy)return
  const b=g.land[p],name=buildings[b]?.[0]||businesses[b]?.[0]
  warn('');tell('')
  if(!owner)return tell(name||'Đất trống')
  if(tool==='remove'){
   if(!buildings[b])return warn('Chọn đường hoặc công trình dân dụng.')
   if(await askUser('Dỡ '+name+'? Chi phí xây dựng không được hoàn lại.'))request('remove',{p})
  }else if(tool==='move'){
   if(from===null){
    if(!b||b==='road')return warn('Chọn một tòa nhà hoặc công viên.')
    move(p);tell('Đã chọn '+name+'. Chạm ô trống cạnh đường.')
   }else request('move',{p,from})
  }else if(tool)request('build',{kind:tool,p})
  else if(businesses[b])goTo('/'+businesses[b][1])
  else if(b)tell(name+' · '+buildings[b][3])
  else{change(0);tell('Chọn công trình rồi chạm ô đất sát đường.')}
 }
 const suggestion=g.food<m.food||g.goods<m.goods?'Cần giao thêm thực phẩm.':g.pop>=m.cap?'Đã hết chỗ ở. Hãy xây thêm nhà.':m.jobs<g.pop?'Cần thêm việc làm.':m.happy<55?'Hãy hạ thuế hoặc tăng dịch vụ.':'Đang thu hút thêm cư dân.'
 return <main className="tw-game">
 <ModeButton onClick={menu}>Đổi chế độ</ModeButton>
 <div className="tw-head">{owner?<BusinessWallet amount={g.coins} game="town"/>:<button onClick={()=>request('sync',{code:''})}>Về phố tôi</button>}
 <b>👥 {g.pop}/{m.cap}</b><b>😊 {m.happy}%</b><SoundButton sound={sound}/></div>
 <div className="tw-body">
 <div className="tw-scene">
 <div className="tw-row tw-sky"><b>{titles[zone(g.pop)]} · {g.name}</b><span>{night(g.tick)?'🌙':'☀️'} {climate(g.tick)} · {left}s</span></div>
 <TownMap g={g} tool={tool==='move'&&from===null?'':tool} choose={choose}/>
 <div className="tw-foot">{festival(g.tick)?'🎉 Lễ hội đèn lồng · Thuế ×2 · Hạnh phúc +15':tool?tool==='move'?from===null?'Chọn công trình cần dời':'Chạm ô trống mới':tool==='remove'?'Chọn công trình cần dỡ':buildings[tool][0]+' · '+buildings[tool][3]:owner?'Chạm biểu tượng trên mái để mở game · Kéo để xem':'Bạn đang thăm thị trấn'}</div>
 </div>
 <div className="tw-panel">
 <SegmentedControl className="tw-tabs" size="sm" fullWidth ariaLabel="Mục quản lý thị trấn" value={tab} onChange={change} options={tabs.flatMap((v,k)=>(owner||k===1||k===3)?[[k,v]]:[])}/>
 {(error||msg)&&<button className="tw-note" role="status" onClick={()=>{warn('');tell('')}}>{error||msg} ×</button>}
 <fieldset disabled={busy}>
 {owner&&tab===0&&<>
 <div className="tw-grid">{Object.entries(buildings).map(([k,[name,cost,icon]])=><button key={k} aria-pressed={tool===k} title={buildings[k][3]} onClick={()=>select(k)}>{icon} {name}<small>{cost} xu</small></button>)}
 <button aria-pressed={tool==='move'} onClick={()=>select('move')}>↔ Dời nhà</button>
 <button aria-pressed={tool==='remove'} onClick={()=>select('remove')}>⛏ Dỡ bỏ</button></div>
 <div className="tw-row"><button onClick={()=>select('')}>Dừng xây</button>
 <button disabled={!expansion(g.n)} onClick={()=>request('expand')}>{expansion(g.n)?'Mở đất '+(g.n+2)+'×'+(g.n+2)+' · '+expansion(g.n)+' xu':'Đất tối đa'}</button></div>
 </>}
 {tab===1&&<>
 <div className="tw-row"><b>Việc làm · {Math.min(g.pop,m.jobs)}/{m.jobs}</b><span>Thất nghiệp · {Math.max(0,g.pop-m.jobs)}</span></div>
 <small>🌳 {m.services[0]} chỗ vui chơi · 🏫 {m.services[1]} chỗ học · 🏥 {m.services[2]} chỗ khám</small>
 <b>{suggestion}</b>
 {owner&&<>
 <div className="tw-tabs">{['Thấp','Vừa','Cao'].map((v,i)=><button key={v} aria-pressed={g.rate===i+1} onClick={()=>request('rate',{rate:i+1})}>Thuế {v.toLowerCase()}</button>)}</div>
 <small>Tiền thuế {g.tax} xu · Tiền thuê nhà {g.rent} xu</small>
 <button className="primary" disabled={!g.tax&&!g.rent} onClick={()=>request('collect')}>Thu {g.tax+g.rent} xu vào ví</button>
 </>}
 </>}
 {owner&&tab===2&&<>
 <b>Kho khu dân cư · {g.delivered} món đã giao</b>
 <div className="tw-row"><span>🌾 Lương thực · {g.food}<small>Dùng {m.food} suất/phút</small></span><a href="/van-chuyen-hang-hoa?don=trai&to=town">Xe từ trại ↗</a></div>
 <div className="tw-row"><span>🏭 Chế biến · {g.goods}<small>Dùng {m.goods} suất/phút</small></span><a href="/van-chuyen-hang-hoa?don=factory&to=town">Xe từ nhà máy ↗</a></div>
 <div className="tw-row"><span>⚓ Hàng nhập khẩu<small>Dân càng đông, càng nhiều tàu ghé cảng</small></span><a href="/quan-ly-cang-bien?tab=kho">Kho cảng ↗</a></div>
 <div className="tw-row"><span>🧵 Quần áo mới<small>Mỗi món thành 12 suất hàng chế biến</small></span><a href="/xuong-may-hanh-phuc?tab=chuoi">Xưởng may ↗</a></div>
 <small>1 món = 6 suất. Giỏ hàng thêm tối đa {demand(g.pop)} món. Khách ghé quán mỗi {((8-demand(g.pop))*.55).toFixed(2)} giây nếu còn bàn.</small>
 </>}
 {tab===3&&<>
 <b>Mã thị trấn · {s.code}</b>
 <button onClick={async()=>{try{await navigator.clipboard.writeText(link);tell('Đã sao chép liên kết mời.')}catch{tell(link)}}}>Sao chép liên kết mời</button>
 <div className="tw-row"><Code value={code} type={type}/><button disabled={code.length!==6} onClick={()=>request('sync',{code})}>Ghé thăm</button></div>
 <small>Khách có thể xem bản đồ và dân cư. Chỉ chủ thị trấn được xây dựng và thu tiền.</small>
 </>}
 </fieldset>
 </div></div>
 </main>
}
