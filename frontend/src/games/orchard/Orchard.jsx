import React,{useState,useEffect,useRef} from 'react'
import ModeButton from '../../ModeButton'
import {fruits,boxes,tools,drops,create,aim,step,drop,use,dt} from './rules.mjs'
import Field,{Icon} from './Field'
import Duel from './Duel'
import {startCode,holdSeat} from '../../rooms'
import {read,save} from '../../storage'
import {askUser} from '../../ask'
import StartScreen,{Choices} from '../../StartScreen'
import useGameSounds from '../../useGameSounds'
import SoundButton from '../../SoundButton'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import miss from '../memory/audio/miss.mp3'
import win from '../memory/audio/win.mp3'
import './orchard.css'
const files={flip,match,miss,win}
export default function Orchard({player}){
 const key='orchard:v1:'+player.type+':'+player.name
 const [mode,pickMode]=useState('free'),[box,pickBox]=useState(0)
 const [today]=useState(()=>new Date().toLocaleDateString('sv'))
 const slotOf=g=>key+(g.daily?':ngay:'+g.daily:g.box?':hop'+g.box:'')
 const [bests,note]=useState({})
 const [game,setGame]=useState(()=>{
   try{
     const g=JSON.parse(read(key+':game'))
     if(g&&!g.end&&Array.isArray(g.balls)&&g.balls.length<250&&fruits[g.current]&&fruits[g.next]&&g.balls.every(b=>fruits[b.k])&&boxes[g.box]&&g.tools)return g
   }catch{}
   return null
 })
 const [invited]=useState(()=>startCode('orchard'))
 const [phase,set]=useState(invited?'online':'menu'),[notice,warn]=useState('')
 const [saved,choose]=useState('go')
 const sound=useGameSounds('orchard:sound',files)
 const audio=useRef(sound),pointer=useRef(null),effects=useRef([])
 audio.current=sound
 const [,paint]=useState(0)
 const g=game
 const bestOf=v=>bests[slotOf(v)]??(Number(read(slotOf(v)))||0)
 const slot=g?slotOf(g):key,best=g?bestOf(g):0,record=n=>note(v=>({...v,[slot]:n}))
 function start(){
   const fresh=create({box,daily:mode==='daily'?today:''})
   effects.current=[]
   save(key+':game',JSON.stringify(fresh))
   setGame(fresh);set('play')
 }
 function release(){
   if(drop(g))audio.current.play('flip')
 }
 function tool(name){
   if(phase==='play'&&use(g,name))audio.current.play('match')
 }
 useEffect(()=>{
   if(phase!=='play')return
   effects.current=[]
   let frame,last=performance.now(),elapsed=0,stored=last,serial=0,high=best
   const persist=()=>save(key+':game',g.end?'':JSON.stringify(g))
   const pause=()=>set('pause')
   const hidden=()=>{if(document.hidden){persist();pause()}}
   const onModal=e=>{if(e.detail?.open){persist();pause()}}
   function merge(e){
     effects.current.push({...e,life:.8,id:++serial})
     audio.current.play(e.k>=10?'win':'match')
     if(g.score>high){high=g.score;record(high);save(slot,String(high))}
   }
   function tick(now){
     const delta=Math.min(.08,Math.max(0,now-last)/1000)
     elapsed+=delta;last=now
     effects.current=effects.current.filter(e=>(e.life-=delta)>0)
     while(elapsed>=dt){step(g,merge);elapsed-=dt}
     paint(n=>n+1)
     if(g.end){audio.current.play('miss');set('end');return}
     if(now-stored>1500){persist();stored=now}
     frame=requestAnimationFrame(tick)
   }
   function keyboard(e){
     if(e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]'))return
     if(e.key==='Escape'||e.code==='KeyP')pause()
     else if(e.key==='ArrowLeft'||e.key==='ArrowRight'||e.code==='KeyA'||e.code==='KeyD'){e.preventDefault();aim(g,g.aim+(e.key==='ArrowLeft'||e.code==='KeyA'?-10:10))}
     else if(e.code==='Space'&&!e.repeat){e.preventDefault();release()}
     else if(e.code==='Digit1'&&!e.repeat){e.preventDefault();tool('shake')}
     else if(e.code==='Digit2'&&!e.repeat){e.preventDefault();tool('clear')}
   }
   window.addEventListener('keydown',keyboard)
   window.addEventListener('blur',pause)
   window.addEventListener('pagehide',persist)
   document.addEventListener('visibilitychange',hidden)
   window.addEventListener('choivui:modal',onModal)
   frame=requestAnimationFrame(tick)
   return ()=>{
     cancelAnimationFrame(frame);persist();pointer.current=null
     window.removeEventListener('keydown',keyboard)
     window.removeEventListener('blur',pause)
     window.removeEventListener('pagehide',persist)
     document.removeEventListener('visibilitychange',hidden)
     window.removeEventListener('choivui:modal',onModal)
   }
 },[phase,g])
 function move(e){
   if(phase!=='play'||(pointer.current!==e.pointerId&&(pointer.current!==null||e.pointerType!=='mouse')))return
   const rect=e.currentTarget.getBoundingClientRect()
   aim(g,(e.clientX-rect.left)*360/rect.width)
 }
 const kept=g&&!g.end
 async function begin(){
   sound.prepare();warn('')
   if(mode==='online'&&(!kept||saved==='new'))return set('online')
   if(kept&&saved==='go'){pickMode(g.daily?'daily':'free');pickBox(g.box);return set('play')}
   if(!kept||await askUser('Bỏ ván đang lưu và chơi ván mới?'))start()
 }
 if(phase==='online')return <Duel invited={mode==='online'?'':invited} box={box} sound={sound} back={text=>{
   holdSeat('orchard','');history.replaceState(null,'','/tha-trai-cay')
   pickMode('online');if(kept)choose('new');warn(text||'');set('menu')
 }}/>
 if(phase==='menu')return <StartScreen path="tha-trai-cay" start={begin}>
   {kept&&<Choices title="Ván chơi" options={[['go','Chơi tiếp',g.score+' điểm'],['new','Ván mới']]} value={saved} onChange={choose}/>}
   {(!kept||saved==='new')&&<>
     <Choices title="Chế độ" options={[['free','Tự do','Chơi tới khi tràn'],['daily','Thử thách ngày',drops+' lần thả'],['online','Online','1 đấu 1']]} value={mode} onChange={pickMode}/>
     {mode!=='daily'&&<Choices title={mode==='online'?'Hộp khi bạn mở phòng':'Hộp'} options={boxes.map(([n,text],i)=>[i,n,text])} value={box} onChange={pickBox}/>}
   </>}
   {notice&&<span role="status">{notice}</span>}
   {(mode!=='online'||kept&&saved==='go')&&<p><b>★ Kỷ lục trên máy · {bestOf(kept&&saved==='go'?g:{box:mode==='daily'?0:box,daily:mode==='daily'?today:''})}</b></p>}
 </StartScreen>
 return <main className="orchard orchardActive" onClickCapture={()=>sound.prepare()}>
     <div className="orchardBar">
       <b><small>Điểm</small>{g.score}</b><b><small>Kỷ lục</small>{best}</b>
       <span><small>Tiếp</small><Icon k={g.next}/></span>
       <SoundButton sound={sound}/>
       <ModeButton onClick={()=>{choose('go');set('menu')}}>⚙ Đổi chế độ</ModeButton>
       <button aria-label="Tạm dừng" disabled={phase!=='play'} onClick={()=>set('pause')}>Ⅱ</button>
     </div>
     <div className="orchardBox">
       <svg viewBox="0 0 360 510" aria-label="Hộp thả trái cây"
         onPointerDown={e=>{if(phase!=='play'||pointer.current!==null||e.button!==0)return;pointer.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);move(e)}}
         onPointerMove={move}
         onPointerUp={e=>{if(pointer.current===e.pointerId&&phase==='play'){move(e);pointer.current=null;release()}}}
         onLostPointerCapture={e=>{if(pointer.current===e.pointerId)pointer.current=null}}>
         <Field g={g} effects={effects.current}/>
       </svg>
       {phase!=='play'&&<div className="orchardOverlay">
         <div><h2>{!g.end?'Tạm dừng':g.left===0?'Xong thử thách ngày!':'Hộp đã đầy!'}</h2>
         <b>{g.score} điểm · Combo ×{g.peak}</b>
         {g.end?<button className="orchardGo" onClick={start}>Chơi lại</button>:<button className="orchardGo" onClick={()=>set('play')}>Tiếp tục</button>}</div>
       </div>}
     </div>
   <div className="orchardTools">{Object.entries(tools).map(([id,[icon,label]],idx)=><button key={id} disabled={phase!=='play'||!g.tools[id]} onClick={()=>tool(id)}>{icon} {label} ×{g.tools[id]} <kbd>{idx+1}</kbd></button>)}</div>
   <div className="orchardChain" aria-label="Thứ tự ghép quả">{fruits.map((_,k)=><Icon key={k} k={k}/>)}</div>
   <small>{g.daily?'Còn '+g.left+' lần thả':boxes[g.box][0]} · Kéo rồi thả<span className="keys-only"> · Phím ←→/AD, Space, 1–2</span></small>
 </main>
}
