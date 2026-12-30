import React,{useEffect,useRef,useState} from 'react'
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
import {roles,once,least,lobby,deck,act,alive,tick,view,options,modes,labels,voters,isBot} from './rules.mjs'
import Voice,{Narrator} from './Voice'
import './wolves.css'

const soundFiles={flip,match,miss,win}

const title=c=>c==='mod'?'📜 Quản trò':(roles[c]||once[c])?.[0]
const switches={mayor:'Bầu trưởng làng · Phiếu x2',defense:'Biện hộ và phán quyết',runoff:'Bỏ phiếu lại khi hòa',reveal:'Lật vai người bị loại',majority:'Quá nửa làng đồng ý mới treo cổ',curse:'Già làng chết oan, phe làng mất phép'}
function Composition({n,o}){
 try{
  const cards=deck(n,o)
  return <p>{[...new Set(cards)].map(c=>title(c)+' ×'+cards.filter(x=>x===c).length).join(' · ')}</p>
 }catch(e){return <p>{e.message}</p>}
}
function Setup({o,change,solo}){
 return <>
 <div className="wolfGrid">{Object.entries(modes).filter(([k])=>!solo||k!=='manual').map(([k,label])=><button key={k} aria-pressed={o.mode===k} onClick={()=>change(options(k))}>{label}</button>)}</div>
 <p>{{once:'3–10 người, xong trong một đêm. Có ba lá để giữa bàn và bài có thể bị đổi lúc nửa đêm.',classic:'5 vai cơ bản · Sói thắng khi đủ nửa làng.',extended:'Tự thêm vai đặc biệt theo số người, đủ 15 vai từ 19 người.',fast:'30 giây thảo luận, tối đa 20 giây mỗi lượt online.',custom:'Chọn số lượng từng vai. Ghế trống tự thêm Dân làng. Mỗi vai đặc biệt tối đa một người.',manual:'Cần thêm một quản trò. Chủ phòng xem mọi vai và tự kết thúc từng lượt. Khi chuyền máy, trả máy cho quản trò sau mỗi vòng.'}[o.mode]}</p>
 {o.mode==='custom'&&<div className="wolfGrid">{Object.keys(roles).map(k=><label key={k}>{title(k)} <select value={o.counts[k]||0} onChange={e=>change({...o,counts:{...o.counts,[k]:+e.target.value}})}>
 {Array.from({length:k==='wolf'?25:k==='villager'?51:2},(_,i)=><option key={i}>{i}</option>)}</select></label>)}</div>}
 <details><summary>Luật phòng &amp; vai trò</summary>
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
 {o.mode!=='fast'&&<label>Thảo luận <select value={talk} onChange={e=>duration(+e.target.value)}>{[60,90,120,180].map(n=><option key={n} value={n}>{n} giây</option>)}</select></label>}
 <button onClick={()=>send('configure',{o,talk})}>Lưu luật phòng</button></details>
}
function Chat({s,send}){
 const [msg,set]=useState('')
 const box=useRef()
 useEffect(()=>{box.current.scrollTop=box.current.scrollHeight},[s.messages.length])
 return <section><b>{{wolves:'Kênh riêng của bầy sói',dead:'Kênh người đã bị loại',public:'Trò chuyện trong làng'}[s.channel]}</b>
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
function Seats({s}){
 const [focus,select]=useState(0)
 const ids=s.names.map((_,i)=>i).filter(i=>i||s.o.mode!=='manual')
 const name=i=><>{s.out.includes(i)?'💀 ':s.mayor===i?'👑 ':''}{s.names[i]} {title(s.cards?.[i]||s.shown[i])}</>
 return <section><b>Còn lại {ids.length-s.out.length}/{ids.length} người</b>
 <details><summary>Sơ đồ chỗ ngồi</summary>
 <div className="wolfRing"><strong>{name(ids[focus]??ids[0])}</strong>
 {ids.map((i,j)=>{
  const a=2*Math.PI*j/ids.length,r=ids.length>24&&j%2?34:45
  return <button key={i} aria-label={s.names[i]} aria-pressed={focus===j} style={{left:50+r*Math.sin(a)+'%',top:50-r*Math.cos(a)+'%'}} onClick={()=>select(j)}>{s.out.includes(i)?'×':j+1}</button>
 })}</div></details>
 <div className="wolfGrid">{ids.map((i,j)=><span key={i}>{j+1}. {name(i)}</span>)}</div></section>
}
function Turn({s,game,send}){
 const solo=!!game&&s.bots.length===s.names.length-1
 const [open,show]=useState(!game||solo)
 const [first,pair]=useState(null),[extra,hunt]=useState(-1),[convert,bite]=useState(false)
 const {phase,me,names,card}=s
 const shared=['talk','defend'].includes(phase)
 if(solo&&shared)return <section>
  <details><summary>Vai của bạn · {title(card)}</summary>{s.visions.map((v,i)=><p key={i}>{v}</p>)}</details>
  <b>Lời bàn trong làng</b>
  {s.says.length?s.says.map(([i,t],j)=><div key={j}><b>{names[i]}</b> · {t}</div>):<p>Chưa ai lên tiếng.</p>}
  {s.accuse&&<Accuse s={s} send={send}/>}
 </section>
 if(game&&shared&&!s.mod)return <p>Cả làng cùng lắng nghe. Người đã bị loại giữ im lặng nhé!</p>
 if(!open)return <section><p>Chuyền máy cho</p><h2>{names[me]}</h2><button className="moon" onClick={()=>show(true)}>Xem riêng</button></section>
 if(game&&s.mod)return <section><Seats s={s}/><button onClick={()=>show(false)}>Che vai</button></section>
 const pick=j=>{
  if(j>=0&&phase==='night'&&['cupid','trouble'].includes(card)&&first===null)return pair(j)
  send('pick',phase==='night'?{target:j,extra,convert:j>=0&&convert,second:first}:j)
 }
 const prompt={vote:'Bạn nghi ngờ ai?',runoff:'Chọn trong nhóm hòa phiếu',elect:'Bầu trưởng làng',inherit:'Truyền chức cho ai?',hunter:'Bắn ai?',jury:'Treo cổ hay tha?',potion:'Chọn bình cứu hoặc một người để đầu độc',night:{alpha:'Chọn con mồi',white:'Chọn con mồi của bầy',wolf:'Chọn con mồi',seer:'Soi ai?',girl:'Nhìn trộm ai?',fox:'Kiểm tra nhóm quanh ai?',guard:'Bảo vệ ai?',robber:'Đổi bài với ai?',trouble:first===null?'Chọn người thứ nhất':'Đổi bài '+names[first]+' với ai?',cupid:first===null?'Chọn người yêu thứ nhất':'Ghép '+names[first]+' với ai?'}[card]}
 return <>
 <section><b>{names[me]} {s.out.includes(me)?'· Đã bị loại':''}</b>
 {!s.mod&&<details open={!!game||phase==='deal'||phase==='night'||s.visions.length>0&&shared}><summary>Vai của bạn</summary>
 <h2>{title(card)}</h2>{s.o.mode==='once'&&{wolf:'Trốn phiếu của làng. Nếu chỉ có một sói, bạn được xem một lá giữa.',seer:'Xem bài của một người hoặc hai lá giữa.',hunter:'Nếu bị loại, người bạn bỏ phiếu cũng bị loại.'}[card]||(roles[card]||once[card])[1]}
 {s.pack.length>0&&<p>Bầy sói · {s.pack.map(i=>names[i]).join(', ')}</p>}
 {s.visions.map((v,i)=><p key={i}>{v}</p>)}</details>}
 {s.shooter!==undefined&&!s.eligible&&<p>Đợi {names[s.shooter]} quyết định…</p>}
 {s.eligible&&(s.selected!==undefined?<p>Đã xác nhận {s.selected===-4?'lá giữa':names[s.selected]} · Đang đợi mọi người…</p>:<>
 {s.canConvert&&<label><input type="checkbox" checked={convert} onChange={()=>bite(!convert)}/> Dùng phép biến con mồi của bầy</label>}
 {s.canHunt&&<label>Săn riêng <select value={extra} onChange={e=>hunt(+e.target.value)}><option value="-1">Không săn</option>{s.pack.filter(i=>i!==me).map(i=><option key={i} value={i}>{names[i]}</option>)}</select></label>}
 {s.targets.length>0&&<><p>{prompt[phase]}</p>
 <div className="wolfGrid">{s.targets.filter(j=>j!==first).map(j=><button key={j} onClick={()=>pick(j)}>{j===-4?'🂠 Lá giữa':j===-2?'💚 Cứu '+names[s.heal]:j===-3?'Tha':phase==='jury'?'Treo cổ '+names[j]:phase==='potion'?'☠ '+names[j]:names[j]}</button>)}</div></>}
 <button className="moon" onClick={()=>pick(-1)}>{phase==='deal'?'Đã nhớ vai':phase==='report'?'Đã xem, che thông tin':extra>=0?'Chỉ săn riêng':['night','potion'].includes(phase)&&!s.targets.length?'Ngủ tiếp':'Bỏ qua'}</button></>)}
 </section>
 {!game&&s.accuse&&<section><Accuse s={s} send={send}/></section>}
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
 const local=useRef(null),busy=useRef(false),seq=useRef(0),offset=useRef(0)
 function refresh(){
  const g=local.current
  const i=voters(g).find(j=>!isBot(g,j)&&!(j in g.choices))??0
  set(view(g,i))
 }
 function menu(){
  seq.current++;busy.current=false;local.current=null;offset.current=0;set(null);warn('');read('');room('');go('menu');holdSeat('wolves','')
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
 const resize=n=>setNames(Array.from({length:n},(_,i)=>names[i]??'Bạn '+(i+1)))
 const shared=['talk','defend'].includes(phase)
 const playing=s&&!['lobby','end'].includes(phase)
 const alarm=error&&<p role="alert">{error}</p>
 if(!s&&page==='enter')return <Entering/>
 if(!s&&page==='online')return <main className="wolfEntry"><h1>Ma sói online</h1>
  <FindRoom code={code} type={room} busy={busy.current} request={send} back={menu}>
   <label>Tên của bạn <input value={name} onChange={e=>nick(e.target.value)} placeholder="Tên của bạn" maxLength={24}/></label>
   <small>Phòng bạn mở theo luật {modes[o.mode]}. Chủ phòng còn chỉnh được trong phòng chờ.</small>
  </FindRoom>{alarm}
 </main>
 if(!s)return <StartScreen path="ma-soi" start={()=>{warn('');if(mode==='online')go('online');else send('local')}}>
  <Choices title="Chế độ" value={mode} onChange={v=>{choose(v);if(v==='solo'){if(o.mode==='manual')change(options());if(names.length>16)resize(16)}}} options={[['local','Chuyền máy','Cả nhóm một máy'],['solo','Chơi với máy','Chỉ mình bạn'],['online','Online','Có thể thêm máy']]}/>
  <div className="wolfSetup"><Setup o={o} solo={mode==='solo'} change={v=>{change(v);const n=names.length,most=v.mode==='once'?10:mode==='solo'?16:50;if(n<least(v)||n>most)resize(Math.min(most,Math.max(n,least(v))))}}/>
  {o.mode!=='fast'&&<label>Thảo luận mỗi ngày <select value={talk} onChange={e=>duration(+e.target.value)}>{[60,90,120,180].map(n=><option key={n} value={n}>{n} giây</option>)}</select></label>}
  {mode!=='online'&&<>
   <label>{mode==='solo'?'Số người, gồm cả bạn':'Số người chơi'} <select value={names.length} onChange={e=>resize(+e.target.value)}>{Array.from({length:o.mode==='once'?8:mode==='solo'?12:46},(_,i)=><option key={i}>{i+least(o)}</option>)}</select></label>
   <Composition n={names.length} o={o}/>
   {mode==='local'&&<details><summary>Tên người chơi</summary>
   <div className="wolfGrid">{names.map((n,i)=><input key={i} aria-label={'Tên '+(i+1)} value={n} maxLength={24} onChange={e=>setNames(names.with(i,e.target.value))}/>)}</div></details>}</>}
  </div>{alarm}
 </StartScreen>
 return <main className={'wolfGame '+(['talk','vote','defend','jury','runoff','elect'].includes(phase)?'sun':'')}>
 <header><h1>Ma sói</h1>
 <h2>{labels[phase]} {s.day>0&&phase!=='end'&&s.o.mode!=='once'?'· '+s.day:''} {s.until>0&&' · '+Math.max(0,Math.ceil((s.until-time)/1000))+'s'}</h2>
 <p>{modes[s.o.mode]} {s.code&&' · Phòng '+s.code+' · '+s.names[s.me]+(host?' · Chủ phòng':'')}</p>
 <Narrator s={s}/><SoundButton sound={sound}/></header>
 {alarm}
 {secret?<section><h2>{secret}</h2><button onClick={()=>{read('');refresh()}}>Đã nhớ, che kết quả</button></section>:<>
 {phase==='lobby'&&<section><h2>Phòng chờ</h2>
 <Invite code={s.code} path="ma-soi"/>
 <p>{live}/50 người · {s.o.mode==='manual'?'Quản trò '+s.names[0]:'Thảo luận '+s.talk+'s'}</p>
 <p>{Object.keys(switches).filter(k=>s.o[k]).map(k=>switches[k]).join(' · ')}</p>
 {host&&<Settings key={s.step} s={s} send={send}/>}
 {live>=least(s.o)?<Composition n={live} o={s.o}/>:<p>Chờ thêm {least(s.o)-live} người</p>}
 {host&&s.o.mode!=='manual'&&<div className="wolfBots"><button disabled={live>=50} onClick={()=>send('bot',1)}>＋ Thêm máy</button><button disabled={!s.bots.length} onClick={()=>send('bot',-1)}>－ Bớt máy</button></div>}
 {host&&<button className="moon" disabled={live<least(s.o)} onClick={()=>send('start')}>Chia vai</button>}</section>}
 {phase==='end'&&<h2>🏆 {s.win} thắng!</h2>}
 {s.log.length>0&&<section><b>{s.log.at(-1)}</b>{s.log.length>1&&<details><summary>Nhật ký làng</summary>{s.log.slice(0,-1).map((v,i)=><p key={i}>{v}</p>)}</details>}</section>}
 {s.accused!==undefined&&<h2>Người bị nghi · {s.names[s.accused]}</h2>}
 {playing&&<Turn key={s.step+'-'+s.me} s={s} send={send} game={local.current}/>}
 {playing&&s.total>0&&<p>{s.count}/{s.total} đã xác nhận</p>}
 {playing&&host&&(shared||s.mod)&&<button className="moon" onClick={async()=>{if(!s.mod||s.count===s.total||await askUser('Bỏ qua các lượt còn lại?'))send('next')}}>{phase==='talk'?'Bỏ phiếu ngay':'Kết thúc lượt'}</button>}
 <Seats s={local.current&&phase!=='end'?{...s,cards:undefined}:s}/>
 {phase==='end'&&host&&<button className="moon" onClick={()=>send('start')}>{s.code?'Chơi lại cùng phòng':'Chơi lại'}</button>}
 {phase==='end'&&!host&&s.code&&<p>Chờ chủ phòng mở ván mới…</p>}
 {phase==='lobby'?<button onClick={()=>send('leave')}>Rời phòng</button>:<button className="mode-switch" onClick={async()=>{if(phase==='end'||await askUser('Thoát ván này?'))menu()}}>⚙ Đổi chế độ</button>}
 </>}
 </main>
}

