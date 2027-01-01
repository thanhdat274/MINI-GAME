import React,{useEffect,useRef,useState} from 'react'
import ModeButton from '../../ModeButton'
import {post,errorText} from '../../site'
import {pace} from '../../pace'
import {read,save} from '../../storage'
import {askUser} from '../../ask'
import {finishGame} from '../../results'
import {holdSeat,joinAny,startCode} from '../../rooms'
import StartScreen,{Choices} from '../../StartScreen'
import {Entering,FindRoom} from '../../RoomLobby'
import Invite from '../ship/Invite'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import win from '../memory/audio/win.mp3'
import miss from '../memory/audio/miss.mp3'
import {create,modes,quests,labels,commands,advance,action} from './rules.mjs'
import Board from './Board'
import './blocks.css'

const files={flip,match,win,miss}
const kits=['rush','duo','bot']
const arrows=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','KeyC']
const letters=['KeyA','KeyD','KeyW','KeyS','KeyF','KeyQ']
export default function Blocks({player}){
 const [invite]=useState(()=>startCode('blocks'))
 const key='blocks:1:'+player.type+':'+player.name
 const [page,set]=useState(invite?'enter':'menu'),[mode,choose]=useState('classic'),[skill,difficulty]=useState(2),[std,kit]=useState(true)
 const [stage,climb]=useState(()=>Number(read(key+':quest'))||1),[resume,keep]=useState(true)
 const [code,type]=useState(invite),[room,show]=useState(null),[error,warn]=useState(''),[rows,rank]=useState([])
 const [busy,lock]=useState(false)
 const ref=useRef(),queue=useRef([]),seq=useRef(0),prev=useRef(0),done=useRef()
 const [,render]=useState(0)
 const sound=useGameSounds('blocks:sound',files),audio=useRef(sound)
 audio.current=sound
 const g=ref.current,online=!!room,seat=room?.seat??0
 const best=(m,s=['classic','sprint'].includes(m)||std&&kits.includes(m))=>Number(read(key+':best:'+m+(s?':chuan':'')))||0
 const unlocked=()=>Number(read(key+':quest'))||1
 const snapshot=()=>{try{return JSON.parse(read(key))}catch{return null}}
 function menu(){
   ref.current=null;show(null);set('menu');warn('');type('');keep(true);climb(unlocked());holdSeat('blocks','')
   if(location.search)history.replaceState(null,'','/xep-gach')
 }
 function start(mode,level=1,resume=false,same=std){
   const game=resume?snapshot():create(mode,level,['classic','sprint'].includes(mode)||same&&kits.includes(mode))
   if(!game)return
   ref.current=game;prev.current=game.boards[0].lines
   save(key,JSON.stringify(game));set('play')
 }
 function update(){
   const game=ref.current
   if(!game||done.current===game)return
   const a=game.boards[0]
   if(game.end)done.current=game
   if(a.lines>prev.current)audio.current.play('match')
   prev.current=a.lines
   if(game.mode!=='online'){
     if(a.score>best(game.mode,!!a.std))save(key+':best:'+game.mode+(a.std?':chuan':''),String(a.score))
     if(game.end){
       if(game.mode==='quest'&&game.winner===0)save(key+':quest',String(Math.max(unlocked(),Math.min(8,game.level+1))))
       save(key,'')
       if(game.mode!=='duo')finishGame('blocks',game.mode==='rush'?game.time>=120?1:-1:['bot','quest'].includes(game.mode)?game.winner===0?1:game.winner===null&&game.mode==='bot'?0:-1:0)
     }
   }
   if(game.end){
     set('result');audio.current.play(game.winner===seat||game.mode==='rush'?'win':'miss')
   }
   render(n=>n+1)
 }
 function send(i,k){
   if(page!=='play'||!g||g.end)return
   if(online){
     if(queue.current.length>=40)return
     queue.current.push(k)
   }
   action(g,i,k)
   if(k==='drop')audio.current.play('flip')
   if(!online)update()
   else render(n=>n+1)
 }
 async function request(op){
   if(busy)return
   lock(true);warn('')
   try{
     const r=op==='quick'?await joinAny('blocks'):await post('blocks/'+op,{code})
     if(op==='rank'){rank(r.rows);return}
     if(op==='leave'){menu();return}
     if(r.closed&&!r.game){menu();warn('Phòng đã đóng.');return}
     holdSeat('blocks',r.code);show(r);type(r.code);queue.current=[];seq.current=r.seq
     history.replaceState(null,'','/xep-gach?phong='+r.code)
     ref.current=r.game;prev.current=0
     set(!r.game?'wait':r.game.end?'result':'play')
   }catch(e){if(page==='enter')menu();warn(errorText(e))}
   finally{lock(false)}
 }
 useEffect(()=>{if(page==='enter')request('join')},[])
 useEffect(()=>{
   if(!online||!['play','wait'].includes(page)||busy)return
   let timer,stop=false,batch=null,failures=0
   async function sync(){
     try{
       if(!batch&&queue.current.length)batch={seq:seq.current+1,keys:queue.current.slice(0,20)}
       const r=await post('blocks/sync',{code,...batch})
       if(stop)return
       if(batch&&r.seq>=batch.seq){queue.current.splice(0,batch.keys.length);batch=null}
       seq.current=r.seq
       if(r.game){
         ref.current=r.game
         show(r)
         if(page==='wait')set('play')
         if(r.game.end)update()
         else{
           for(const k of queue.current)action(r.game,r.seat,k)
           render(n=>n+1)
         }
       }
       failures=0
       warn(old=>old.startsWith('Đang kết nối lại')?'':old)
     }catch(e){
       if(stop)return
       if([403,404].includes(e.status)){menu();warn(errorText(e));return}
       failures++
       warn('Đang kết nối lại… '+errorText(e))
     }
     if(!stop)timer=failures?pace(sync,Math.min(4000,400*failures)):page==='wait'?pace(sync,1000):pace(sync,120,450,()=>queue.current.length)
   }
   sync()
   return()=>{stop=true;timer?.()}
 },[online,page,busy,code])
 useEffect(()=>{
   if(page!=='play'||!online)return
   let last=performance.now(),raf=0
   function tick(now){
     raf=requestAnimationFrame(tick)
     // Gạch vẫn rơi đều giữa hai lần đồng bộ, máy chủ quyết định kết quả.
     if(ref.current&&!ref.current.end)advance(ref.current,Math.min(.5,(now-last)/1000))
     last=now;render(n=>n+1)
   }
   raf=requestAnimationFrame(tick)
   return()=>cancelAnimationFrame(raf)
 },[page,online])
 useEffect(()=>{
   if(page!=='play'||online)return
   let last=performance.now(),saved=last,raf=0
   function persist(){save(key,g.end?'':JSON.stringify(g))}
   function frame(now){
     raf=requestAnimationFrame(frame)
     advance(g,Math.min(.5,(now-last)/1000));last=now
     if(now-saved>1200){persist();saved=now}
     update()
   }
   const pause=()=>{if(!g.end)set('pause')}
   const hide=()=>{if(document.hidden)pause()}
   const onModal=e=>{if(e.detail?.open)pause()}
   raf=requestAnimationFrame(frame)
   window.addEventListener('blur',pause)
   window.addEventListener('pagehide',persist)
   document.addEventListener('visibilitychange',hide)
   window.addEventListener('choivui:modal',onModal)
   return()=>{cancelAnimationFrame(raf);persist();window.removeEventListener('blur',pause);window.removeEventListener('pagehide',persist);document.removeEventListener('visibilitychange',hide);window.removeEventListener('choivui:modal',onModal)}
 },[page,online,g])
 useEffect(()=>{
   if(!['play','pause','result'].includes(page))return
   function keys(e){
     if(e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]'))return
     if(!online&&!e.repeat&&e.code==='KeyR'&&g){e.preventDefault();start(g.mode,g.level,false,!!g.boards[0].std);return}
     if(!online&&!e.repeat&&(e.code==='Escape'||e.code==='KeyP')&&page!=='result'){e.preventDefault();set(page==='pause'?'play':'pause');return}
     if(page!=='play'||g.mode==='free')return
     if(e.code==='KeyZ'&&!e.repeat){e.preventDefault();send(seat,'turnCCW');return}
     const j=arrows.indexOf(e.code),k=letters.indexOf(e.code)
     if(j<0&&k<0)return
     e.preventDefault()
     const cmd=commands[j>=0?j:k]
     if(!e.repeat||['left','down','right'].includes(cmd))send(g.mode==='duo'&&j>=0?1:seat,cmd)
   }
   window.addEventListener('keydown',keys)
   return()=>window.removeEventListener('keydown',keys)
 },[page,g,seat,online])
 const a=g?.boards[0],quest=g?.mode==='quest'?quests[g.level-1]:null
 const names=room?.names||['Bạn 1',g?.mode==='bot'?'Máy':'Bạn 2']
 const saved=page==='menu'&&snapshot()
 const playing=page==='play'
 const status=error&&<span role="status">{error}</span>
 if(page==='enter')return <Entering/>
 if(page==='menu')return <StartScreen path="xep-gach" start={()=>{
   sound.prepare();warn('')
   if(saved&&resume)start(null,1,true)
   else if(mode==='online')set('online')
   else start(mode,mode==='bot'?skill:mode==='quest'?stage:1)
 }}>
   {saved&&<Choices title="Ván đang lưu" value={resume} onChange={keep} options={[[true,'Chơi tiếp',modes[saved.mode][0]+' · '+saved.boards[0].score+' điểm'],[false,'Ván mới','Chọn lại chế độ']]}/>}
   {(!saved||!resume)&&<Choices title="Chế độ" value={mode} onChange={choose} columns={2} options={Object.entries(modes).map(([m,[name,note]])=>[m,name,best(m)?'★ '+best(m):note])}/>}
   {(!saved||!resume)&&kits.includes(mode)&&<Choices title="Bộ gạch" value={std} onChange={kit} options={[[true,'Tiêu chuẩn','10×20 · 7 khối'],[false,'Biến tấu','9×16 · Khối lạ']]}/>}
   {(!saved||!resume)&&mode==='bot'&&<Choices title="Độ khó" value={skill} onChange={difficulty} options={[[1,'Dễ'],[2,'Vừa'],[3,'Khó']]}/>}
   {(!saved||!resume)&&mode==='quest'&&<Choices title={'Ải · đã mở '+unlocked()+'/8'} value={stage} onChange={climb} columns={4} options={quests.slice(0,unlocked()).map(([k,n],i)=>[i+1,'Ải '+(i+1),labels[k]+' '+n])}/>}
   <div className="entry-choices"><button type="button" onClick={()=>{set('rank');request('rank')}}>🏆 Top 10 online</button></div>
   {status}
 </StartScreen>
 return <main className={'blocksGame '+(playing?'blocksPlay ':'')+(g?.boards.length===2?'blocksPair':'')} onClickCapture={()=>sound.prepare()}>
   <div className="blocksBar">
     <b>{playing?modes[g.mode][0]:'Xếp gạch'}</b>
     {playing&&g.mode==='rush'&&<strong>{Math.max(0,Math.ceil(120-g.time))}s</strong>}
     {playing&&g.mode==='sprint'&&<strong>{a.lines}/40 · {g.time.toFixed(1)}s</strong>}
     {playing&&quest&&<small>Ải {g.level} · {labels[quest[0]]} {a[quest[0]]}/{quest[1]}</small>}
     <SoundButton sound={sound}/>
     {playing&&online&&<ModeButton disabled={busy} onClick={async()=>{if(await askUser('Rời trận sẽ tính thua. Bạn vẫn rời?'))request('leave')}}>Rời phòng</ModeButton>}
     {(playing&&!online||page==='pause')&&<ModeButton onClick={menu}>⚙ Đổi chế độ</ModeButton>}
     {playing&&!online&&<button aria-label="Tạm dừng" onClick={()=>set('pause')}>Ⅱ</button>}
   </div>
   {page==='online'&&<FindRoom code={code} type={type} busy={busy} request={request} back={menu}>
     <h2>Đấu online 1v1</h2><small>Trận bắt đầu khi có người thứ hai. Rời trận đang chơi sẽ tính thua.</small>
   </FindRoom>}
   {page==='wait'&&<>
     <h2>Phòng chờ</h2><p>Trận bắt đầu ngay khi đối thủ vào.</p>
     <Invite code={code} path="xep-gach" people={room?.names||[]} me={0} size={2} rules={[['Thể thức','Đấu 1v1'],['Cách thắng','Trụ lại sau cùng']]}/>
     <ModeButton disabled={busy} onClick={()=>request('leave')}>Rời phòng</ModeButton>
   </>}
   {page==='rank'&&<><h2>Top 10 online</h2>{rows.length?rows.map((r,i)=><b key={i}>{i+1}. {r.name} · {r.wins} trận thắng</b>):!busy&&'Chưa có người thắng.'}</>}
   {playing&&<>
     <div className="blocksBoards">{g.boards.map((b,i)=><Board key={i} {...{g,i,send,update}} title={g.boards.length===1?'Bạn':names[i]+(i===seat&&online?' (bạn)':'')} enabled={g.mode==='duo'||i===seat}/>)}</div>
     <small>{g.mode==='free'?'Kéo khối hoặc chọn rồi chạm ô góc trên trái':g.mode==='duo'?<span className="keys-only">P1 · A D W S F Q  /  P2 · ← → ↑ ↓ Space C</span>:<span className="keys-only">←→ di chuyển · ↑ xoay · Z xoay ngược · Space thả · C giữ · P dừng · R chơi lại</span>}</small>
   </>}
   {page==='pause'&&<><h2>Tạm dừng · {modes[g.mode][0]}</h2><button className="primary" onClick={()=>set('play')}>Tiếp tục</button><small>Ván được lưu, lần sau chọn Chơi tiếp.</small></>}
   {page==='result'&&<>
     <h2>{g.boards.length===2?g.winner===null?'Hòa':names[g.winner]+' thắng!':g.mode==='sprint'&&g.winner===0?'⚡ Xong 40 hàng trong '+g.time.toFixed(2)+'s!':quest&&g.winner===0?g.level===8?'Hoàn thành 8 ải!':'Qua ải!':g.mode==='rush'&&g.time>=120?'Hết giờ!':'Hết chỗ đặt gạch'}</h2>
     {g.boards.map((b,i)=><b key={i}>{g.boards.length===2?names[i]+' · ':''}{b.score} điểm · {b.lines} hàng</b>)}
     {quest&&g.winner===0&&g.level<8&&<button className="primary" onClick={()=>start('quest',g.level+1)}>Ải tiếp theo</button>}
     {!online&&<button onClick={()=>start(g.mode,g.level,false,!!a.std)}>Chơi lại</button>}
     {online&&<button className="primary" disabled={busy} onClick={()=>request('again')}>Đấu lại cùng phòng</button>}
     <ModeButton onClick={menu}>⚙ Đổi chế độ</ModeButton>
   </>}
   {status}
   {page==='rank'&&<button disabled={busy} onClick={menu}>Quay lại</button>}
 </main>
}
