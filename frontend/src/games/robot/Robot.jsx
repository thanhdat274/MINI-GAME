import React,{useEffect,useRef,useState} from 'react'
import ModeButton from '../../ModeButton'
import StartScreen,{Choices} from '../../StartScreen'
import GameSelect from '../../ui/GameSelect.jsx'
import {post,errorText} from '../../site'
import {holdSeat,joinAny,startCode} from '../../rooms'
import {FindRoom} from '../../RoomLobby'
import Invite from '../ship/Invite'
import {askUser} from '../../ask'

import {stages,start,advance,control,colors,frames,guns,hp,speed} from './rules.mjs'
import {mount} from './scene'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import flip from '../memory/audio/flip.mp3'
import win from '../memory/audio/win.mp3'
import miss from '../memory/audio/miss.mp3'
import './robot.css'
const sounds={flip,win,miss}

const path='dau-truong-robot-3d'
const sizes=[2,3,4,5,6,7,8].map(n=>[n,n+' robot'])
function Equipment({value,change,disabled}){
 const body=Math.floor(value/3),weapon=value%3
 return <fieldset className="rb3-equip" disabled={disabled}>
 <Choices title="Khung robot" options={frames.map((x,i)=>[i,x])} value={body} onChange={i=>change(i*3+weapon)}/>
 <Choices title="Vũ khí" options={guns.map((x,i)=>[i,x])} value={weapon} onChange={i=>change(body*3+i)}/>
 <small>🛡 {hp[body]} giáp · Tốc độ {speed[body]} · {['Bắn nhanh','Sát thương cao','Ba tia tầm gần'][weapon]}</small>
 </fieldset>
}
export default function Robot({player}){
 const [mode,choose]=useState(0),[id,select]=useState(1),[code,type]=useState(()=>startCode('robot'))
 const [screen,show]=useState(code?'online':'menu'),[room,set]=useState(null)
 const [error,warn]=useState(''),[busy,wait]=useState(false)
 const input=useRef({keys:new Set(),actions:[],x:0,z:0}),[round,replay]=useState(0)
 const seq=useRef(0),request=useRef()
 const [kit,equip]=useState(0),[size,count]=useState(2)
 function menu(){
  seq.current++;show('menu');set(null);type('');warn('');wait(false)
  holdSeat('robot','');history.replaceState(null,'','/'+path)
 }
 async function send(op,patch={}){
  if(busy)return
  const token=++seq.current
  if(!['sync','move'].includes(op))wait(true)
  try{
   const data={mode:id,kit,size,code,...patch}
   const r=op==='quick'?await joinAny('robot',data):await post('robot/'+op,data)
   if(seq.current!==token)return
   if(r.left)return menu()
   if(!room){
    holdSeat('robot',r.me<0?'':r.code);type(r.code)
    history.replaceState(null,'','/'+path+'?phong='+r.code)
   }
   set(r);warn('')
  }catch(e){
   if(token!==seq.current)return
   if([403,404].includes(e.status)){menu();show('online')}
   warn(errorText(e))
  }finally{if(token===seq.current)wait(false)}
 }
 request.current=send
 useEffect(()=>{if(code)send('join');return ()=>{seq.current++}},[])
 useEffect(()=>{
  if(!room)return
  let stop=false,t
  async function poll(){
   const live=room.game?.phase==='play'
   if(live&&room.me>=0)await request.current('move',{...command(input.current),match:room.game.match})
   else await request.current('sync')
   if(!stop)t=setTimeout(poll,live?75:850)
  }
  t=setTimeout(poll,50)
  return ()=>{stop=true;clearTimeout(t)}
 },[room?.code,room?.game?.phase,room?.game?.match])
 if(screen==='menu')return <StartScreen path={path} start={()=>show(mode===2?'online':'solo')}>
  <Choices title="Chế độ" value={mode} onChange={choose} options={[[0,'Cùng bot'],[2,'Online']]}/>
  <GameSelect label="Đấu trường" value={id} onChange={select} options={stages.map((name,i)=>[i+1,name])}/>
  <Equipment value={kit} change={equip}/>
  <Choices title="Quân số · Máy bù chỗ" options={sizes} value={size} onChange={count}/>
  <p>Hạ 5 đối thủ hoặc dẫn đầu sau 90 giây. Online 2–8 người.</p>
 </StartScreen>
 const alert=error&&<p role="alert">{error}</p>
 if(screen==='online'&&!room)return <main className="rb3-game"><h2>Đấu trường robot 3D</h2><FindRoom {...{code,type,busy}} request={send} back={menu}>{alert}</FindRoom></main>
 const {me,host,names,game:g}=room||{}
 async function leave(){
  if((!room||me>=0)&&g?.phase!=='end'&&!await askUser(room?'Rời đấu trường?':'Dừng trận đấu?'))return
  if(room&&me>=0)send('leave')
  else menu()
 }
 if(room&&!g)return <main className="rb3-game"><h2>Phòng {code}</h2>{alert}
  <Invite code={code} path={path} people={names} host={host} me={me} size={8} busy={busy} change={host===me?v=>send('configure',v):undefined} rules={[['Đấu trường',room.mode,stages.map((v,i)=>[i+1,v]),'mode'],['Quân số',room.size,sizes,'size']]} note="Máy bù chỗ trống. Mỗi người tự chọn robot."/>
  {me>=0&&<Equipment value={room.kit} disabled={busy} change={v=>send('equip',{kit:v})}/>}
  {me===host?<button className="primary" disabled={busy||names.length<2} onClick={()=>send('start')}>Bắt đầu trận</button>:<p>Chờ chủ phòng bắt đầu</p>}
  <ModeButton onClick={leave}>Rời phòng</ModeButton></main>
 return <main className="rb3-game">{alert}
 <Game key={g?code+'-'+g.match:id+'-'+round} id={g?.id??id} server={g} me={me??0} input={input}
 names={names||[player.name]} size={size} kit={kit} host={host===me} code={code} busy={busy}
 again={()=>g?send('start'):replay(round+1)} leave={leave}/>
 </main>
}

function command(input){
 const {keys,x,z,actions}=input
 const on=(...list)=>Number(list.some(k=>keys.has(k)))
 const cmd={x:x+on('KeyD','ArrowRight')-on('KeyA','ArrowLeft'),
 z:z+on('KeyS','ArrowDown')-on('KeyW','ArrowUp'),fire:keys.has('Space'),action:actions.shift()}
 return input.portrait?{...cmd,x:-cmd.z,z:cmd.x}:cmd
}
function Game({id,server,me,input,names,size,kit,host,code,busy,again,leave}){
 const canvas=useRef(),snapshot=useRef(server),paused=useRef(false)
 const sound=useGameSounds('robot:sound',sounds),audio=useRef(sound)
 audio.current=sound;snapshot.current=server
 const [pause,toggle]=useState(false),[hud,update]=useState({})
 const stick=useRef()
 const pad=input.current
 function act(action){if(!paused.current&&pad.actions.length<3)pad.actions.push(action)}
 function reset(){
  pad.actions.length=0;pad.keys.clear();pad.x=pad.z=0
  if(stick.current)stick.current.style.transform=''
 }
 function pauseGame(){reset();paused.current=!paused.current;toggle(paused.current)}
 useEffect(()=>{
  reset()
  const game=server?structuredClone(server):start(id,1,0,1,size,[kit])

  const stage=mount(canvas.current,game,me)
  const keys=['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyE','Space']
  function down(e){
   if(!keys.includes(e.code)||e.altKey||e.metaKey||e.ctrlKey||document.querySelector('[role="dialog"]'))return
   e.preventDefault()
   if(paused.current||e.repeat||me<0||game.phase==='end')return
   if(e.code==='KeyE')act('guard')

   else {pad.keys.add(e.code);if(e.code==='Space')act('fire')}
  }
  const up=e=>pad.keys.delete(e.code)
  window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',reset)
  let frame,prev=performance.now(),seen=server,lastHud='',count=0,damage=0
  function loop(now){
   if(!canvas.current)return
   const elapsed=Math.min(90,Math.max(0,now-prev));prev=now
   pad.portrait=canvas.current.clientHeight>canvas.current.clientWidth
   if(server){
    if(seen!==snapshot.current){
     seen=snapshot.current
     Object.assign(game,structuredClone(seen))
    }
    if(game.phase==='play')advance(game,Math.min(game.time+elapsed,seen.time+145,game.until-1))
   }else if(!paused.current){
    control(game,0,{...command(pad),match:game.match},game.time)
    advance(game,game.time+elapsed)
   }


   const p=game.people[me]
   const end=server?seen.phase==='end':game.phase==='end'
   if(end&&game.winner===me)audio.current.play('win')
   else if(p?.score>count)audio.current.play('flip')
   else if(p?.down&&!damage)audio.current.play('miss')
   count=p?.score;damage=p?.down
   stage.draw(game)
   const seconds=t=>Math.max(0,Math.ceil((t-game.time)/1000))
   const h={end,winner:game.winner,seconds:seconds(game.until),scores:game.people.map(q=>q.score),
    hp:p?.hp,guard:seconds(p?.guard),shield:p?.shield>game.time,down:seconds(p?.down),gun:p?.gun,blocked:p?.blocked}
   const key=JSON.stringify(h)
   if(key!==lastHud){lastHud=key;update(h)}
   if(!end)frame=requestAnimationFrame(loop)
  }
  frame=requestAnimationFrame(loop)
  return ()=>{
   cancelAnimationFrame(frame);stage.dispose();reset()
   window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',reset)
  }
 },[])
 function steer(e){
  const el=e.currentTarget
  if(e.type==='pointerdown')el.setPointerCapture(e.pointerId)
  if(!el.hasPointerCapture(e.pointerId))return
  const r=el.getBoundingClientRect(),x=e.clientX-r.x-r.width/2,z=e.clientY-r.y-r.height/2
  const k=Math.max(1,Math.hypot(x,z)/(r.width*.31))
  pad.x=x/k/(r.width*.31);pad.z=z/k/(r.width*.31)
  stick.current.style.transform='translate('+x/k+'px,'+z/k+'px)'
 }
 function release(){pad.x=pad.z=0;stick.current.style.transform=''}
 function press(key){
  return {onPointerDown:e=>{e.currentTarget.setPointerCapture(e.pointerId);pad.keys.add(key);act('fire')},onLostPointerCapture:()=>pad.keys.delete(key)}
 }

 const {end,winner,seconds,scores=[],guard,shield,down}=hud
 const roster=[...names]
 while(roster.length<scores.length)roster.push('Máy '+(roster.length+1))
 return <>
 <div className="rb3-head"><b>{stages[id-1]}</b><span>🎯 5</span>
 <strong>{seconds??'…'} s</strong>
 {!server&&!end&&<button onClick={pauseGame} aria-label={pause?'Tiếp tục':'Tạm dừng'}>{pause?'▶':'Ⅱ'}</button>}
 <SoundButton sound={sound}/></div>
 <div className="rb3-team">{server&&<b>#{code}</b>}{roster.map((n,i)=><span key={i} title={n} style={{borderColor:colors[i]}}>{i===me?'Bạn':n} · {scores[i]??0}</span>)}</div>
 <div className="rb3-scene">
 <canvas ref={canvas} aria-label="Đấu trường robot 3D"/>
 {(pause||end)&&<div className="rb3-end">
 <b>{pause?'Tạm dừng':winner<0?'Hòa trận':winner===me?'🏆 Bạn thắng!':'🏆 '+roster[winner]+' thắng!'}</b>
 {pause?<button className="primary" onClick={pauseGame}>Tiếp tục</button>:<>
 <span>{Math.max(...scores)} điểm dẫn đầu</span>
 {(!server||host)?<button disabled={busy} onClick={again}>Chơi lại</button>:<span>Chờ chủ phòng</span>}
 </>}
 </div>}
 </div>
 {!end&&me>=0&&<>
 <div className="rb3-status" role="status">{down?'Hồi sinh sau '+down+'s':'❤️ '+(hud.hp??'…')+' · '+(guns[hud.gun]||'')+(shield?' · 🛡 Đang chắn':hud.blocked?' · Trụ chắn, đổi góc':' · Tự ngắm')}</div>

<div className="rb3-controls" onContextMenu={e=>e.preventDefault()}>
 <div className="rb3-pad" aria-label="Cần di chuyển" onPointerDown={steer} onPointerMove={steer} onLostPointerCapture={release}><i ref={stick}/></div>
 <small>WASD / ↑↓←→<br/>Di chuyển</small>
 <div className="rb3-buttons">

 <button onClick={()=>act('guard')} disabled={!!guard||!!down}>🛡 Khiên · {guard?guard+'s':'E'}</button>
 <button className="rb3-grab" {...press('Space')}>Giữ bắn · Space</button>
 </div>
 </div></>}
 <ModeButton disabled={busy} onClick={leave}>{server?'Rời phòng':'⚙ Đổi chế độ'}</ModeButton>
 </>
}
