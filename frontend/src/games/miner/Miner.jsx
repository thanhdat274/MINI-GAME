import React,{useEffect,useRef,useState} from 'react'
import ModeButton from '../../ModeButton'
import {read,save} from '../../storage'
import {askUser} from '../../ask'
import StartScreen,{Choices} from '../../StartScreen'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import miss from '../memory/audio/miss.mp3'
import win from '../memory/audio/win.mp3'
import Cover,{Ore,Hook} from './Cover'
import {create,buy,fire,destroy,skip,loot,shop,start,tick,tip,total,goal,region,regions} from './rules.mjs'
import './miner.css'
const soil=[['#552b42','#68323f','#372137'],['#2b4a72','#3c6c96','#1c3254'],['#4a1d22','#8a2f22','#2a1116']]

const files={flip,match,miss,win}
const Rocks=React.memo(function Rocks({items}){
 return items.filter(o=>!o.vx).map(o=><Ore key={o.id} {...o}/>)
})
function Mine({g,cast}){
 const {x,y}=tip(g),[dirt,vein,deep]=soil[region(g)]
 return <div className="layers"><svg viewBox="0 0 480 480" aria-hidden="true">
   <path fill={dirt} d="M0 0H480V480H0Z"/>
   <path fill={vein} d="M0 106 150 191 90 228 234 294 0 246ZM480 128 385 208 428 229 271 300 480 278ZM0 395 106 371 219 440 480 327V480H0Z"/>
   <path fill={deep} d="M0 460 95 437 150 466 265 447 349 462 422 432 480 459V480H0Z"/>
   <path fill="#ffcc71" d="M0 0H480V61H0Z"/>
   <circle cx="399" cy="33" r="24" fill="#fff5b4"/>
   <path fill="#ce7050" d="M0 42 60 16 117 44 148 30 223 62H0ZM278 62 351 29 414 55 480 19V62Z"/>
   <path fill="#874338" stroke="#371e2f" strokeWidth="4" d="M-4 52H192V70L85 89 0 79ZM288 52H484V83L398 91 288 70Z"/>
   <path d="M151 53H329" stroke="#482338" strokeWidth="13"/>
   <path d="M151 50H329" stroke="#d78843" strokeWidth="5"/>
   <rect x="203" y="10" width="74" height="54" rx="15" fill="#f59e37" stroke="#382037" strokeWidth="4"/>
   <rect x="212" y="20" width="56" height="30" rx="10" fill="#33203e"/>
   <path d="M228 31v7m24-7v7" stroke="#87ffec" strokeWidth="6" strokeLinecap="round"/>
   <Rocks items={g.items}/>
  </svg>
  <svg viewBox="0 0 480 480" role="button" tabIndex={0} aria-label="Thả móc" onPointerDown={e=>{if(e.button===0)cast()}} onClick={e=>{if(e.detail===0)cast()}}>
   {g.items.filter(o=>o.vx).map(o=><g key={o.id} transform={o.vx<0?'translate('+2*o.x+' 0) scale(-1 1)':undefined}><Ore kind={o.kind} x={o.x} y={o.y}/></g>)}
   <path d={'M240 62L'+x+' '+y} stroke="#2a1826" strokeWidth="7"/>
   <path d={'M240 62L'+x+' '+y} stroke="#ffd487" strokeWidth="3"/>
   {g.held&&<Ore kind={g.held.kind} x={x} y={y}/>}
   <g transform={'translate('+x+' '+y+') rotate('+(-g.angle*180/Math.PI)+')'}><Hook/></g>
   {g.notice?.life>0&&<text x={Math.max(60,Math.min(420,g.notice.x))} y={g.notice.y-48*(1-g.notice.life)} textAnchor="middle" fontSize="29" fontWeight="900" stroke="#311b35" strokeWidth="5" paintOrder="stroke" fill="#fff397">{g.notice.text}</text>}
 </svg></div>
}
export default function Miner({player}){
 const key='miner:best:'+player.type+':'+player.name
 const [mode,choose]=useState('story'),endless=mode==='endless',slot=key+(endless?':vo-tan':'')
 const [bests,note]=useState(()=>({[key]:Number(read(key))||0,[key+':vo-tan']:Number(read(key+':vo-tan'))||0}))
 const best=bests[slot],record=n=>note(v=>({...v,[slot]:n}))
 const [page,set]=useState('menu')
 const [,refresh]=useState(0)
 const ref=useRef(null),sound=useGameSounds('miner:sound',files),audio=useRef(sound)
 audio.current=sound
 const g=ref.current
 function begin(fresh){
   if(fresh)ref.current=create(endless)
   start(ref.current);set('play')
 }
 function cast(){if(page==='play'&&fire(g))audio.current.play('flip')}
 function blast(){if(page==='play'&&destroy(g))audio.current.play('miss')}
 useEffect(()=>{
   if(page!=='play')return
   let frame,previous=performance.now(),high=best
   function render(now){
     let delta=Math.min(.1,(now-previous)/1000)
     previous=now
     while(delta>0){
       const dt=Math.min(delta,1/120)
       const cue=tick(g,dt)
       if(cue)audio.current.play(cue)
       delta-=dt
     }
     if(g.total>high){high=g.total;record(high);save(slot,String(high))}
     refresh(n=>n+1)
     if(g.phase!=='play')set(g.phase)
     else frame=requestAnimationFrame(render)
   }
   const pause=()=>{if(g.phase==='play')set('pause')}
   const hide=()=>{if(document.hidden)pause()}
   const onModal=e=>{if(e.detail?.open)pause()}
   function keys(e){
     if(e.repeat||e.altKey||e.ctrlKey||document.querySelector('dialog[open]'))return
     if(['Space','ArrowDown','ArrowUp'].includes(e.code)){
       e.preventDefault()
       if(e.code==='ArrowUp')blast()
       else cast()
     }else if(e.key==='Escape'||e.code==='KeyP'){e.preventDefault();pause()}
     else if(e.key==='Enter'&&g.earned>=g.target){e.preventDefault();if(skip(g)){audio.current.play('win');set(g.phase)}}
   }
   frame=requestAnimationFrame(render)
   window.addEventListener('blur',pause)
   document.addEventListener('visibilitychange',hide)
   window.addEventListener('choivui:modal',onModal)
   window.addEventListener('keydown',keys)
   return ()=>{
     cancelAnimationFrame(frame)
     window.removeEventListener('blur',pause)
     document.removeEventListener('visibilitychange',hide)
     window.removeEventListener('choivui:modal',onModal)
     window.removeEventListener('keydown',keys)
   }
 },[page,g])
 useEffect(()=>{
   if(page!=='pause'&&page!=='shop')return
   const onKey=e=>{
     if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]'))return
     if(page==='pause'&&(e.key==='Escape'||e.code==='KeyP')){e.preventDefault();set('play')}
     else if(page==='shop'&&e.key==='Enter'){e.preventDefault();begin(false)}
   }
   window.addEventListener('keydown',onKey)
   return()=>window.removeEventListener('keydown',onKey)
 },[page])
 async function leave(){
   if(page==='play')set('pause')
   if(await askUser('Bỏ ván đang chơi?'))set('menu')
 }
 if(page==='menu')return <StartScreen path="dao-vang" start={()=>{sound.prepare();begin(true)}}>
   <Choices title="Chế độ" value={mode} onChange={choose} options={[['story','Phiêu lưu','8 màn'],['endless','Vô tận','Đào tới khi trượt mục tiêu']]}/>
   <div className="mineLoot">{Object.entries(loot).map(([kind,[name,r,n]])=><div key={kind}><svg viewBox="-36 -36 72 72" aria-label={name}><Ore kind={kind} scale={28/r}/></svg>{kind==='tnt'?'Nổ!':n||'50–350'}</div>)}</div>
   <p><b>★ Kỷ lục trên máy · {best}</b></p>
 </StartScreen>
 const active=page==='play'||page==='pause'
 return <main className={'minerGame '+(active?'mining':'')} onClickCapture={()=>sound.prepare()}>
   <div className="mineBar">
     {active?<><b>Màn {g.level}{g.endless?'':'/'+total}</b><strong>{g.earned} / {g.target}</strong><b className={g.left<=10?'late':''}>{Math.ceil(g.left)}s</b></>:<h2>Đào vàng</h2>}
     <SoundButton sound={sound}/>
     {(active||page==='shop')&&<ModeButton onClick={leave}>⚙ Đổi chế độ</ModeButton>}
     {active&&<button aria-label="Tạm dừng" disabled={page==='pause'} onClick={()=>set('pause')}>Ⅱ</button>}
   </div>
   {active&&<>
     <div className={'mineStage'+(g.shake>0?' mineShake':'')}>
       <Mine g={g} cast={cast}/>
       {page==='pause'&&<div className="minePause"><h2>Tạm dừng</h2><button className="mineGo" onClick={()=>set('play')}>Tiếp tục</button></div>}
     </div>
     <div className="mineControls">
       <button className="mineGo" disabled={page!=='play'||g.hook!=='swing'} onClick={cast}>{g.held?'Kéo '+loot[g.held.kind][0].toLowerCase():g.hook==='swing'?'Thả móc ↓':'Đang kéo…'}</button>
       <button disabled={page!=='play'||!g.held||!g.bomb} onClick={blast}>🧨 Phá ×{g.bomb}</button>
     </div>
     {g.earned>=g.target&&<button className="mineGo" disabled={page!=='play'} onClick={()=>{if(skip(g))audio.current.play('win')}}>✓ Đủ mục tiêu · Qua màn</button>}
     <small>{regions[region(g)]}<span className="keys-only"> · Space/↓ thả móc · ↑ phá vật · P tạm dừng{g.earned>=g.target?' · Enter qua màn':''}</span></small>
   </>}
   {page==='shop'&&<>
     <h2>Qua màn {g.level} · +{g.earned}</h2>
     <b>Cửa hàng · Còn {g.cash} xu</b>
     {Object.entries(shop).map(([k,[title,price,desc]])=><button className="mineItem" key={k} disabled={g.cash<price||(k!=='bomb'&&g[k])} onClick={()=>{if(buy(g,k)){refresh(n=>n+1);sound.play('flip')}}}>
       <span>{title}{k==='bomb'?' ×'+g.bomb:''}<small>{desc}</small></span><b>{k!=='bomb'&&g[k]?'Đã mua':price+' xu'}</b>
     </button>)}
     <button className="mineGo" onClick={()=>begin(false)}>Màn {g.level+1} · Mục tiêu {goal(g.level+1)}</button>
   </>}
   {['won','loss'].includes(page)&&<>
     <Cover/><h2>{page==='won'?'🏆 Hoàn thành 8 màn!':'Hết giờ!'}</h2>
     <b>Màn {g.level} · {g.earned}/{g.target}</b>
     <p>Tổng điểm {g.total} · Kỷ lục {best}</p>
     <button className="mineGo" onClick={()=>begin(true)}>Chơi lại</button>
     <ModeButton onClick={()=>set('menu')}>⚙ Đổi chế độ</ModeButton>
   </>}
 </main>
}
