import React,{useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import ModeButton from '../../ModeButton'
import GameSelect from '../../ui/GameSelect'
import {post,errorText} from '../../site'
import {askUser} from '../../ask'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import miss from '../memory/audio/miss.mp3'
import win from '../memory/audio/win.mp3'
import {holdSeat,joinAny,startCode} from '../../rooms'
import StartScreen,{Choices} from '../../StartScreen'
import {Entering,FindRoom} from '../../RoomLobby'
import Invite from '../ship/Invite'
import {roles,once,least,lobby,deck,act,view,options,modes,labels,voters,isBot,tick} from './rules.mjs'
import Voice,{Narrator} from './Voice'
import {Campfire,PlayerAvatar,RoleArt,Scene} from './Art'
import {seats} from './seats.mjs'
import './wolves.css'

const soundFiles={flip,match,miss,win}

const title=c=>c==='mod'?'📜 Quản trò':(roles[c]||once[c])?.[0]
const roleName=c=>c==='mod'?'Quản trò':((roles[c]||once[c])?.[0]||'').replace(/^\S+\s+/,'')
const roleDesc=c=>c==='mod'?'Điều phối toàn bộ ván chơi.':(roles[c]||once[c])?.[1]||''
const switches={mayor:'Bầu trưởng làng · Phiếu x2',defense:'Biện hộ và phán quyết',runoff:'Bỏ phiếu lại khi hòa',reveal:'Lật vai người bị loại',majority:'Quá nửa làng đồng ý mới treo cổ',curse:'Già làng chết oan, phe làng mất phép'}

function isRoleAwake(c,phase){
 if(phase==='night')return ['wolf','alpha','white','seer','guard','cupid','girl','fox','robber','trouble'].includes(c)
 if(phase==='potion')return c==='witch'
 if(['talk','vote','defend','jury','runoff','elect','deal','end'].includes(phase))return true
 return false
}

function getDeckSafe(n,o){
 try{return deck(n,o)}catch{return []}
}

function WolfSelect({label,value,options,onChange}){
 const [open,setOpen]=useState(false)
 const ref=useRef(null)
 useEffect(()=>{
  if(!open)return
  const onDown=e=>{if(ref.current&&!ref.current.contains(e.target))setOpen(false)}
  const onKey=e=>{if(e.key==='Escape')setOpen(false)}
  document.addEventListener('pointerdown',onDown)
  document.addEventListener('keydown',onKey)
  return ()=>{document.removeEventListener('pointerdown',onDown);document.removeEventListener('keydown',onKey)}
 },[open])
 const current=options.find(([v])=>v===value)?.[1]??String(value)
 return <div className="wolfSelectWrap" ref={ref}>
  <span className="wolfSelectLabel">{label}</span>
  <button type="button" className="wolfSelectBtn" aria-haspopup="listbox" aria-expanded={open} onClick={()=>setOpen(!open)}>
   <span>{current}</span>
   <svg className="wolfSelectChevron" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
    <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
   </svg>
  </button>
  {open&&<div className="wolfSelectMenu" role="listbox" aria-label={label}>
   {options.map(([v,text])=><button key={v} type="button" role="option" aria-selected={v===value} onClick={()=>{onChange(v);setOpen(false)}}>{text}</button>)}
  </div>}
 </div>
}
function Composition({n,o}){
 try{
  const cards=deck(n,o)
  return <p className="wolfComp">{[...new Set(cards)].map(c=>title(c)+' ×'+cards.filter(x=>x===c).length).join(' · ')}</p>
 }catch(e){return <p className="wolfComp">{e.message}</p>}
}
const presets=[
 ['Cơ bản 6 người',{wolf:2,seer:1,guard:1,villager:2}],
 ['Kịch tính 9 người',{wolf:2,seer:1,guard:1,witch:1,hunter:1,villager:3}],
 ['Hỗn loạn 12 người',{wolf:2,alpha:1,seer:1,guard:1,witch:1,hunter:1,cupid:1,fool:1,villager:3}]
]
function Setup({o,change,solo}){
 return <>
 <div className="wolfGrid">{Object.entries(modes).filter(([k])=>!solo||k!=='manual').map(([k,label])=><button key={k} aria-pressed={o.mode===k} onClick={()=>change(options(k))}>{label}</button>)}</div>
 <p className="wolfModeDesc">{{once:'3–10 người, xong trong một đêm. Có ba lá để giữa bàn và bài có thể bị đổi lúc nửa đêm.',classic:'5 vai cơ bản · Sói thắng khi đủ nửa làng.',extended:'Tự thêm vai đặc biệt theo số người, đủ 15 vai từ 19 người.',fast:'30 giây thảo luận, tối đa 20 giây mỗi lượt online.',custom:'Chọn số lượng từng vai. Ghế trống tự thêm Dân làng. Mỗi vai đặc biệt tối đa một người.',manual:'Cần thêm một quản trò. Chủ phòng xem mọi vai và tự kết thúc từng lượt. Khi chuyền máy, trả máy cho quản trò sau mỗi vòng.'}[o.mode]}</p>
 {o.mode==='custom'&&<>
 <div className="wolfGrid">{presets.map(([label,counts])=><button key={label} type="button" onClick={()=>change({...o,counts:{...Object.fromEntries(Object.keys(roles).map(k=>[k,0])),...counts}})}>⚡ {label}</button>)}</div>
 <div className="wolfGrid">{Object.keys(roles).map(k=><GameSelect key={k} label={title(k)} value={o.counts[k]||0} options={Array.from({length:k==='wolf'?25:k==='villager'?51:2},(_,i)=>[i,String(i)])} onChange={v=>change({...o,counts:{...o.counts,[k]:+v}})}/>)}</div>
 </>}
 <details className="wolfRulesDetails"><summary>Luật phòng &amp; vai trò</summary>
 {o.mode!=='once'&&Object.entries(switches).map(([k,v])=><label key={k}><input type="checkbox" checked={o[k]} onChange={()=>change({...o,[k]:!o[k]})}/> {v}</label>)}
 {o.mode==='once'&&<p>Dân làng thắng nếu loại được một sói, hoặc không loại ai khi không ai cầm lá sói. Mỗi người một phiếu, hòa từ hai phiếu thì cùng bị loại. Sói lẻ được xem một lá giữa.</p>}
 {(o.mode==='once'?[roles.wolf,roles.fool,['🔮 Tiên tri','Xem bài của một người hoặc hai lá giữa.'],['🏹 Thợ săn','Nếu bị loại, người bạn bỏ phiếu cũng bị loại.'],...Object.values(once)]:Object.values(roles)).map(([t,d])=><p key={t}><b>{t}</b> · {d}</p>)}
 {o.mode!=='once'&&<p>❤️ Tình nhân khác phe thắng khi chỉ còn cả hai. Trưởng làng bị loại được truyền chức. Nếu vẫn hòa sau vòng hai, không ai bị loại.</p>}</details></>
}
function Settings({s,send}){
 const [o,change]=useState(s.o)
 const [talk,duration]=useState(s.talk===30?90:s.talk)
 return <details><summary>Chỉnh luật phòng</summary>
 <Setup o={o} change={change}/>
 {o.mode!=='fast'&&<WolfSelect label="Thảo luận" value={talk} options={[60,90,120,180].map(n=>[n,n+' giây'])} onChange={duration}/>}
 <button onClick={()=>send('configure',{o,talk})}>Lưu luật phòng</button></details>
}
function Chat({s,send}){
 const [msg,set]=useState('')
 const box=useRef()
 useEffect(()=>{if(box.current)box.current.scrollTop=box.current.scrollHeight},[s.messages.length])
 return <section className="wolfChatBox"><b>{{wolves:'Kênh riêng của bầy sói',dead:'Kênh người đã bị loại',public:'Trò chuyện trong làng'}[s.channel]}</b>
 {s.channel==='public'&&<Voice s={s}/>}
 <div className="wolfMessages" ref={box}>{s.messages.map(([i,t],j)=><div key={j}><b>{s.names[i]}</b> · {t}</div>)}</div>
 {(s.channel!=='public'||s.speak)&&<form onSubmit={async e=>{e.preventDefault();if(await send('chat',msg))set('')}}>
 <input required maxLength={180} placeholder="Viết tin nhắn…" value={msg} onChange={e=>set(e.target.value)}/><button>Gửi</button></form>}</section>
}
function Accuse({s,send}){
 const [seer,claim]=useState(false)
 return <div className="wolfAccuse"><p>Bạn muốn tố ai? Máy sẽ nghe và cân nhắc khi bỏ phiếu.</p>
 <label><input type="checkbox" checked={seer} onChange={()=>claim(!seer)}/> Nhận mình là Tiên tri</label>
 <div className="wolfGrid">{s.names.map((n,j)=>j!==s.me&&!s.out.includes(j)&&<button key={j} onClick={()=>send('accuse',{target:j,seer})}>{n}</button>)}</div></div>
}
function RolesModal({cards,phase,onClose}){
 const [picked,pick]=useState(null)
 useEffect(()=>{
  const onKey=e=>{if(e.key==='Escape')onClose()}
  window.addEventListener('keydown',onKey)
  return ()=>window.removeEventListener('keydown',onKey)
 },[onClose])
 const kinds=[...new Set(cards)]
 return <div className="wolfModalBackdrop" onClick={onClose}>
  <div className="wolfModal" role="dialog" aria-modal="true" aria-label="Các vai trò trong ván" onClick={e=>e.stopPropagation()}>
   <div className="wolfModalStitch" aria-hidden="true"/>
   <div className="wolfModalHead">
    <h3>Các vai trò trong ván</h3>
    <span className="wolfModalCount">{cards.length}</span>
   </div>
   <div className="wolfRoleCards">
    {kinds.map(c=>{
     const awake=isRoleAwake(c,phase)
     const selected=picked===c
     return <button key={c} type="button" className={'wolfRoleCard'+(awake?' is-awake':'')+(selected?' is-selected':'')} onClick={()=>pick(selected?null:c)}>
      <div className="wolfRoleFrame">
       <RoleArt role={c}/>
       {awake&&<span className="wolfAwakeBadge">Đang thức</span>}
      </div>
      <span className="wolfRoleLabel">{roleName(c)} ×{cards.filter(x=>x===c).length}</span>
     </button>
    })}
   </div>
   {picked&&<div className="wolfRoleDesc">
    <b>{title(picked)}</b> · {roleDesc(picked)}
   </div>}
   <button type="button" className="wolfModalClose" onClick={onClose}>Đóng</button>
  </div>
 </div>
}
function VillageCircle({s,game}){
 const ids=s.names.map((_,i)=>i).filter(i=>i||s.o.mode!=='manual')
 const phase=s.phase
 const isNight=['night','potion'].includes(phase)
 const centerTitle=labels[phase]+(s.day>0&&phase!=='end'&&s.o.mode!=='once'?' '+s.day:'')
 const lastSay={}
 if(s.says?.length){
  for(const [i,t] of s.says)lastSay[i]=t
 }
 // Ngồi quanh lửa trại, ghế của mình ở giữa cạnh dưới. Chuyền máy thì giữ nguyên chỗ.
 const mine=!game||s.bots.length===s.names.length-1?ids.indexOf(s.me):0
 const order=ids.map((_,j)=>ids[(j+Math.max(0,mine))%ids.length])
 const box=useRef(null),[size,setSize]=useState(null)
 useLayoutEffect(()=>{
  const read=()=>{const w=box.current.clientWidth,h=box.current.clientHeight;setSize(v=>v?.[0]===w&&v[1]===h?v:[w,h])}
  read()
  const watch=new ResizeObserver(read)
  watch.observe(box.current)
  return ()=>watch.disconnect()
 },[])
 const spot=useMemo(()=>size&&seats(ids.length,...size),[ids.length,size])
 const tiny=spot?.w<74,talky=spot&&(ids.length<=8||spot.w>=92&&ids.length<=16)
 return <section ref={box} className={'wolfArena'+(tiny?' is-tiny':'')} style={{'--tall':340+ids.length*6+'px'}}>
  {spot&&<><div className="wolfCenter" style={{left:spot.center[0],top:spot.center[1],width:spot.center[2],height:spot.center[3]}}>
   <Campfire/>
   <strong className="wolfCenterTitle">{centerTitle}</strong>
   {phase==='end'&&<h2 className="wolfWinBanner">🏆 {s.win} thắng!</h2>}
   {s.accused!==undefined&&<div className="wolfAccusedPill">Người bị nghi · {s.names[s.accused]}</div>}
   {s.log.length>0&&<details className="wolfCenterLog">
    <summary title={s.log.at(-1)}>{s.log.at(-1)}</summary>
    <div>{s.log.map((v,i)=><p key={i}>{v}</p>)}</div>
   </details>}
  </div>
  <div className="wolfSeats" style={{'--seat':spot.w+'px','--seat-h':spot.h+'px'}}>
   {order.map((i,j)=>{
    const [x,y]=spot.spots[j]
    const dead=s.out.includes(i)
    const isMe=i===s.me&&(!game||s.bots.length===s.names.length-1)
    const role=s.cards?.[i]||s.shown?.[i]
    const bot=s.bots?.includes(s.names[i])||/^🤖/.test(s.names[i])
    const speech=lastSay[i]
    const mayor=s.mayor===i
    const status=role?title(role):dead?'Đã loại':isNight?'zzz':mayor?'Trưởng làng':''
    const mark=role?title(role).split(' ')[0]:dead?'✖':''
    return <div key={i}
     className={'wolfSeat'+(dead?' is-dead':'')+(isMe?' is-me':'')+(j===0?' is-low':'')}
     style={{left:x,top:y}}
     title={s.names[i]+(status&&status!=='zzz'?' · '+status:'')}>
     {speech&&!dead&&talky&&<span className="wolfSpeech">{speech}</span>}
     <PlayerAvatar name={s.names[i]} index={i} isBot={bot} dead={dead}/>
     <span className="wolfSeatName">{mayor?'👑 ':''}{s.names[i].replace(/^🤖\s*/,'')}</span>
     {status&&!tiny&&<span className={'wolfSeatStatus'+(status==='zzz'?' is-zzz':'')}>{status}</span>}
     {mark&&tiny&&<span className="wolfSeatMark">{mark}</span>}
    </div>
   })}
  </div></>}
 </section>
}
function Turn({s,game,send}){
 const solo=!!game&&s.bots.length===s.names.length-1
 const [open,show]=useState(!game||solo)
 const [first,pair]=useState(null),[extra,hunt]=useState(-1),[convert,bite]=useState(false)
 const {phase,me,names,card}=s
 const shared=['talk','defend'].includes(phase)
 if(solo&&shared)return <section className="wolfPanel">
  <details><summary>Vai của bạn · {title(card)}</summary>{s.visions.map((v,i)=><p key={i}>{v}</p>)}</details>
  <b>Lời bàn trong làng</b>
  {s.says.length?<div className="wolfSays">{s.says.map(([i,t],j)=><div key={j} className="wolfSayLine"><b>{names[i]}</b> · {t}</div>)}</div>:<p>Chưa ai lên tiếng.</p>}
  {s.accuse&&<Accuse s={s} send={send}/>}
 </section>
 if(game&&shared&&!s.mod)return <section className="wolfPanel"><p>Cả làng cùng lắng nghe. Người đã bị loại giữ im lặng nhé!</p></section>
 if(!open)return <section className="wolfPanel"><p>Chuyền máy cho</p><h2>{names[me]}</h2><button className="moon" onClick={()=>show(true)}>Xem riêng</button></section>
 if(game&&s.mod)return <section className="wolfPanel"><p>Chế độ quản trò · Nhấn che vai trước khi chuyền máy.</p><button onClick={()=>show(false)}>Che vai</button></section>
 const pick=j=>{
  if(j>=0&&phase==='night'&&['cupid','trouble'].includes(card)&&first===null)return pair(j)
  send('pick',phase==='night'?{target:j,extra,convert:j>=0&&convert,second:first}:j)
 }
 const prompt={vote:'Bạn nghi ngờ ai?',runoff:'Chọn trong nhóm hòa phiếu',elect:'Bầu trưởng làng',inherit:'Truyền chức cho ai?',hunter:'Bắn ai?',jury:'Treo cổ hay tha?',potion:'Chọn bình cứu hoặc một người để đầu độc',night:{alpha:'Chọn con mồi',white:'Chọn con mồi của bầy',wolf:'Chọn con mồi',seer:'Soi ai?',girl:'Nhìn trộm ai?',fox:'Kiểm tra nhóm quanh ai?',guard:'Bảo vệ ai?',robber:'Đổi bài với ai?',trouble:first===null?'Chọn người thứ nhất':'Đổi bài '+names[first]+' với ai?',cupid:first===null?'Chọn người yêu thứ nhất':'Ghép '+names[first]+' với ai?'}[card]}
 return <>
 <section className="wolfPanel"><b>{names[me]} {s.out.includes(me)?'· Đã bị loại':''}</b>
 {!s.mod&&<details open={!!game||phase==='deal'||phase==='night'||s.visions.length>0&&shared}><summary>Vai của bạn</summary>
 <h2>{title(card)}</h2>{s.o.mode==='once'&&{wolf:'Trốn phiếu của làng. Nếu chỉ có một sói, bạn được xem một lá giữa.',seer:'Xem bài của một người hoặc hai lá giữa.',hunter:'Nếu bị loại, người bạn bỏ phiếu cũng bị loại.'}[card]||(roles[card]||once[card])[1]}
 {s.pack.length>0&&<p>Bầy sói · {s.pack.map(i=>names[i]).join(', ')}</p>}
 {s.visions.map((v,i)=><p key={i}>{v}</p>)}</details>}
 {s.shooter!==undefined&&!s.eligible&&<p>Đợi {names[s.shooter]} quyết định…</p>}
 {s.eligible&&(s.selected!==undefined?<p>Đã xác nhận {s.selected===-4?'lá giữa':names[s.selected]} · Đang đợi mọi người…</p>:<>
 {s.canConvert&&<label><input type="checkbox" checked={convert} onChange={()=>bite(!convert)}/> Dùng phép biến con mồi của bầy</label>}
 {s.canHunt&&<GameSelect label="Săn riêng" value={extra} options={[[-1,'Không săn'],...s.pack.filter(i=>i!==me).map(i=>[i,names[i]])]} onChange={v=>hunt(+v)}/>}
 {s.targets.length>0&&<><p>{prompt[phase]}</p>
 <div className="wolfGrid">{s.targets.filter(j=>j!==first).map(j=><button key={j} onClick={()=>pick(j)}>{j===-4?'🂠 Lá giữa':j===-2?'💚 Cứu '+names[s.heal]:j===-3?'Tha':phase==='jury'?'Treo cổ '+names[j]:phase==='potion'?'☠ '+names[j]:names[j]}</button>)}</div></>}
 <button className="moon" onClick={()=>pick(-1)}>{phase==='deal'?'Đã nhớ vai':phase==='report'?'Đã xem, che thông tin':extra>=0?'Chỉ săn riêng':['night','potion'].includes(phase)&&!s.targets.length?'Ngủ tiếp':'Bỏ qua'}</button></>)}
 </section>
 {!game&&s.accuse&&<section className="wolfPanel"><Accuse s={s} send={send}/></section>}
 {!game&&s.channel&&<Chat s={s} send={send}/>}
 </>
}
export default function Wolves({player}){
 const sound=useGameSounds('wolves:sound',soundFiles)
 const [invite]=useState(()=>startCode('wolves')),[page,go]=useState(invite?'enter':'menu')
 const [names,setNames]=useState(Array.from({length:5},(_,i)=>'Bạn '+(i+1)))
 const [talk,duration]=useState(90),[name,nick]=useState(player?.nick||''),[code,room]=useState(invite)
 const [mode,choose]=useState('local'),[s,set]=useState(null),[error,warn]=useState('')
 const [time,clock]=useState(Date.now())
 const [o,change]=useState(options),[secret,read]=useState('')
 const [showRoles,setShowRoles]=useState(false)
 const local=useRef(null),busy=useRef(false),seq=useRef(0),offset=useRef(0)
 function refresh(){
  const g=local.current
  const i=voters(g).find(j=>!isBot(g,j)&&!(j in g.choices))??0
  set(view(g,i))
 }
 function menu(){
  seq.current++;busy.current=false;local.current=null;offset.current=0;set(null);warn('');read('');room('');setShowRoles(false);go('menu');holdSeat('wolves','')
  history.replaceState(null,'','/ma-soi')
 }
 async function send(op,value){
  if(busy.current)return false
  const id=++seq.current
  busy.current=op!=='sync'
  try{
   if(op==='local'){
    const bots=mode==='solo'?Array.from({length:names.length-1},(_,i)=>'🤖 Máy '+(i+1)):[]
    const g=lobby(bots.length?[player?.nick?.slice(0,24)||'Bạn',...bots]:o.mode==='manual'?['Quản trò',...names]:names,talk,true,o,bots)
    act(g,0,'start');local.current=g;refresh()
   }else if(local.current){
    const g=local.current
    const before=g.notes[s.me].length
    act(g,s.me,op,value)
    if(op==='pick'&&s.phase==='night'&&g.notes[s.me].length>before&&(['girl','fox','seer','robber'].includes(s.card)||value.target===-4))read(g.notes[s.me].slice(before).join(' · '))
    else refresh()
   }else{
    const data={name,code,talk,o:['create','quick'].includes(op)?o:undefined,step:s?.step,value}
    const r=op==='quick'?await joinAny('wolves',data):await post('wolves/'+op,data)
    if(id!==seq.current)return false
    if(r.left){menu();return true}
    offset.current=r.now-Date.now()
    if(!s)holdSeat('wolves',r.code)
    if(!s)history.replaceState(null,'','/ma-soi?phong='+r.code)
    room(r.code);set(r)
   }
   clock(Date.now()+offset.current);warn('');return true
  }catch(e){
   if(id!==seq.current)return false
   if(op==='sync'&&[403,404].includes(e.status))menu()
   if(page==='enter'){holdSeat('wolves','');go('online')}
   warn(local.current||op==='local'?e.message:errorText(e));return false
  }
  finally{if(id===seq.current)busy.current=false}
 }
 useEffect(()=>{
  if(page==='enter')send('join')
 },[])
 useEffect(()=>{
  if(!s||secret)return
  const timer=setInterval(()=>{
   clock(Date.now()+offset.current)
   if(local.current&&tick(local.current))refresh()
  },300)
  let stopped=false,t
  async function poll(){
   await send('sync')
   if(!stopped)t=setTimeout(poll,1200)
  }
  if(s.code)t=setTimeout(poll,1200)
  return ()=>{stopped=true;clearInterval(timer);clearTimeout(t)}
 },[s?.code,s?.step,secret])
 useEffect(()=>{
  if(s&&local.current)document.querySelector('.wolfGame header')?.scrollIntoView({block:'start'})
 },[s?.step,s?.me,secret])
 const host=s?.me===0,phase=s?.phase
 const live=s&&s.names.length-Number(s.o.mode==='manual')
 const shared=['talk','defend'].includes(phase)
 const playing=s&&!['lobby','end'].includes(phase)
 const isNight=s&&['night','potion'].includes(phase)
 const rulesOn=s?Object.keys(switches).filter(k=>s.o[k]):[]
 // Màn hình đủ cao thì mở sẵn danh sách vai và luật ở phòng chờ.
 const roomy=innerHeight>=900&&innerWidth>=1180
 const deckCards=s?getDeckSafe(live,s.o):[]
 const alarm=error&&<p role="alert">{error}</p>
 const resize=n=>setNames(Array.from({length:n},(_,i)=>names[i]??'Bạn '+(i+1)))
 if(!s&&page==='enter')return <Entering/>
 if(!s&&page==='online')return <main className="wolfEntry"><h1>Ma sói online</h1>
  <FindRoom code={code} type={room} busy={busy.current} request={send} back={menu}>
   <label>Tên của bạn <input value={name} onChange={e=>nick(e.target.value)} placeholder="Tên của bạn" maxLength={24}/></label>
   <small>Phòng bạn mở theo luật {modes[o.mode]}. Chủ phòng còn chỉnh được trong phòng chờ.</small>
  </FindRoom>{alarm}
 </main>
 if(!s)return <StartScreen path="ma-soi" start={()=>{warn('');if(mode==='online')go('online');else send('local')}}>
  <Choices title="Chế độ" value={mode} onChange={v=>{choose(v);if(v==='solo'&&o.mode==='manual')change(options())}} options={[['local','Chuyền máy','Cả nhóm một máy'],['solo','Chơi với máy','Chỉ mình bạn'],['online','Online','Có thể thêm máy']]}/>
  <div className="wolfSetup"><Setup o={o} solo={mode==='solo'} change={v=>{change(v);const n=names.length,most=v.mode==='once'?10:50;if(n<least(v)||n>most)resize(Math.min(most,Math.max(n,least(v))))}}/>
  <div className="wolfSetupFields">
  {o.mode!=='fast'&&<WolfSelect label="Thảo luận mỗi ngày" value={talk} options={[60,90,120,180].map(n=>[n,n+' giây'])} onChange={duration}/>}
  {mode!=='online'&&<WolfSelect label={mode==='solo'?'Số người, gồm cả bạn':'Số người chơi'} value={names.length} options={Array.from({length:o.mode==='once'?8:46},(_,i)=>{const n=i+least(o);return [n,String(n)]})} onChange={resize}/>}
  </div>
  {mode!=='online'&&<>
   <Composition n={names.length} o={o}/>
   {mode==='local'&&<details className="wolfRulesDetails"><summary>Tên người chơi</summary>
   <div className="wolfGrid">{names.map((n,i)=><input key={i} aria-label={'Tên '+(i+1)} value={n} maxLength={24} onChange={e=>setNames(names.with(i,e.target.value))}/>)}</div></details>}</>}
  </div>{alarm}
 </StartScreen>
 return <main className={'wolfGame '+(['talk','vote','defend','jury','runoff','elect'].includes(phase)?'sun':'')}>
 <Scene/>
 <div className="wolfTopBar">
  {deckCards.length>0&&<button type="button" className="wolfDeckBtn" onClick={()=>setShowRoles(true)} title="Xem các vai trò trong ván">
   <span className="wolfDeckLabel">Đang thức</span>
   <span className="wolfDeckStrip">
    {deckCards.slice(0,6).map((c,i)=><span key={i} className="wolfDeckMini"><RoleArt role={c}/></span>)}
   </span>
  </button>}
  <header className="wolfBanner">
   <h1>Ma sói</h1>
   <h2>{labels[phase]} {s.day>0&&phase!=='end'&&s.o.mode!=='once'?'· '+s.day:''} {s.until>0&&' · '+Math.max(0,Math.ceil((s.until-time)/1000))+'s'}</h2>
   <p>{isNight?'Cả làng đang ngủ…':modes[s.o.mode]+(s.code?' · Phòng '+s.code+' · '+s.names[s.me]+(host?' · Chủ phòng':phase==='lobby'?' · Chủ phòng '+s.names[0]:''):'')}</p>
  </header>
  <div className="wolfTopTools">
   <Narrator s={s}/>
   <SoundButton sound={sound}/>
  </div>
 </div>
 {alarm}
 {secret?<section className="wolfPanel"><h2>{secret}</h2><button className="moon" onClick={()=>{read('');refresh()}}>Đã nhớ, che kết quả</button></section>:<>
 <div className={'wolfStage'+(phase==='lobby'?' is-lobby':'')}>
 <VillageCircle s={local.current&&phase!=='end'?{...s,cards:undefined}:s} game={local.current}/>
 {phase!=='end'&&<div className="wolfSide">
 {phase==='lobby'&&<section className="wolfPanel"><h2>Phòng chờ</h2>
 <p>{live}/50 người · {s.o.mode==='manual'?'Quản trò '+s.names[0]:'Thảo luận '+s.talk+'s'}{live<least(s.o)&&' · Chờ thêm '+(least(s.o)-live)+' người'}</p>
 {host&&s.o.mode!=='manual'&&<div className="wolfBots"><button disabled={live>=50} onClick={()=>send('bot',1)}>＋ Thêm máy</button><button disabled={!s.bots.length} onClick={()=>send('bot',-1)}>－ Bớt máy</button></div>}
 <Invite code={s.code} path="ma-soi"/>
 {live>=least(s.o)&&<details className="wolfFacts" open={roomy}><summary>Vai trong ván</summary><ul>{[...new Set(deckCards)].map(c=><li key={c}>{title(c)} <b>×{deckCards.filter(x=>x===c).length}</b></li>)}</ul></details>}
 {rulesOn.length>0&&<details className="wolfFacts" open={roomy}><summary>Luật đang bật</summary><ul>{rulesOn.map(k=><li key={k}>{switches[k]}</li>)}</ul></details>}
 {host&&<Settings key={s.step} s={s} send={send}/>}</section>}
 {playing&&<Turn key={s.step+'-'+s.me} s={s} send={send} game={local.current}/>}
 {playing&&s.total>0&&<p className="wolfCountText">{s.count}/{s.total} đã xác nhận</p>}
 </div>}
 </div>
 <div className="wolfBottomBar">
  {phase==='lobby'?<ModeButton onClick={()=>send('leave')}>Rời phòng</ModeButton>:<ModeButton onClick={async()=>{if(phase==='end'||await askUser('Thoát ván này?'))menu()}}>⚙ Đổi chế độ</ModeButton>}
  {playing&&host&&(shared||s.mod)&&<button className="moon wolfBarAction" onClick={async()=>{if(!s.mod||s.count===s.total||await askUser('Bỏ qua các lượt còn lại?'))send('next')}}>{phase==='talk'?'Bỏ phiếu ngay':'Kết thúc lượt'}</button>}
  {phase==='lobby'&&host&&<button className="moon wolfBarAction" disabled={live<least(s.o)} onClick={()=>send('start')}>Chia vai</button>}
  {phase==='end'&&host&&<button className="moon wolfBarAction" onClick={()=>send('start')}>{s.code?'Chơi lại cùng phòng':'Chơi lại'}</button>}
  {phase==='end'&&!host&&s.code&&<span className="wolfWaitText">Chờ chủ phòng mở ván mới…</span>}
  <button type="button" className="wolfEyeBtn" onClick={()=>setShowRoles(true)} title="Xem vai trò">👁 {live-s.out.length}/{live}</button>
 </div>
 </>}
 {showRoles&&<RolesModal cards={deckCards} phase={phase} onClose={()=>setShowRoles(false)}/>}
 </main>
}
