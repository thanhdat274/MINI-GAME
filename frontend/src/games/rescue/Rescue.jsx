import React,{useEffect,useRef,useState} from 'react'
import ModeButton from '../../ModeButton'
import StartScreen,{Choices} from '../../StartScreen'
import GameSelect from '../../ui/GameSelect.jsx'
import {post,errorText} from '../../site'
import {holdSeat,joinAny,startCode} from '../../rooms'
import {FindRoom} from '../../RoomLobby'
import Invite from '../ship/Invite'
import {askUser} from '../../ask'
import {read,save} from '../../storage'
import {stages,start,advance,control,colors,near} from './rules.mjs'
import {mount} from './scene'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import flip from '../memory/audio/flip.mp3'
import win from '../memory/audio/win.mp3'
import miss from '../memory/audio/miss.mp3'
import './rescue.css'
const sounds={flip,win,miss}

const path='biet-doi-cuu-hoa-3d'
export default function Rescue({player}){
 const [mode,choose]=useState(0),[id,select]=useState(1),[code,type]=useState(()=>startCode('rescue'))
 const [screen,show]=useState(code?'online':'menu'),[room,set]=useState(null)
 const [error,warn]=useState(''),[busy,wait]=useState(false)
 const input=useRef({keys:new Set(),actions:[],x:0,z:0}),[round,replay]=useState(0)
 const seq=useRef(0),request=useRef()
 const key='rescue:'+player.type+':'+player.name+':'
 function menu(){
  seq.current++;show('menu');set(null);type('');warn('');wait(false)
  holdSeat('rescue','');history.replaceState(null,'','/'+path)
 }
 async function send(op,patch={}){
  if(busy)return
  const token=++seq.current
  if(!['sync','move'].includes(op))wait(true)
  try{
   const data={mode:id,code,...patch}
   const r=op==='quick'?await joinAny('rescue',data):await post('rescue/'+op,data)
   if(seq.current!==token)return
   if(r.left)return menu()
   if(!room){
    holdSeat('rescue',r.me<0?'':r.code);type(r.code)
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
  <GameSelect label="Địa điểm" value={id} onChange={select} options={stages.map((name,i)=>[i+1,(i+1)+' · '+name+' '+(mode===0?'★'.repeat(+read(key+(i+1))||0):'')])}/>
  <p>{mode===0?'Cùng hai bot dập lửa và đưa người về trạm xanh.':'2–8 người · Máy bù cho đủ 3 thành viên.'}</p>
 </StartScreen>
 const alert=error&&<p role="alert">{error}</p>
 if(screen==='online'&&!room)return <main className="fr3-game"><h2>Biệt đội cứu hỏa 3D</h2><FindRoom {...{code,type,busy}} request={send} back={menu}>{alert}</FindRoom></main>
 const {me,host,names,game:g}=room||{}
 async function leave(){
  if((!room||me>=0)&&g?.phase!=='end'&&!await askUser(room?'Rời đội cứu hỏa?':'Dừng nhiệm vụ?'))return
  if(room&&me>=0)send('leave')
  else menu()
 }
 if(room&&!g)return <main className="fr3-game"><h2>Phòng {code}</h2>{alert}
  <Invite code={code} path={path} people={names} host={host} me={me} size={8} busy={busy} rules={[[ 'Địa điểm',stages[room.mode-1] ]]}/>
  {me===host?<button className="primary" disabled={busy||names.length<2} onClick={()=>send('start')}>Bắt đầu trận</button>:<p>Chờ chủ phòng bắt đầu</p>}
  <ModeButton onClick={leave}>Rời phòng</ModeButton></main>
 return <main className="fr3-game">{alert}
 <Game key={g?code+'-'+g.match:id+'-'+round} id={g?.id??id} server={g} me={me??0} input={input}
 names={names||[player.name]} bestKey={key+id} host={host===me} code={code} busy={busy}
 again={()=>g?send('start'):replay(round+1)} next={()=>select(id+1)} leave={leave}/>
 </main>
}

function command(input){
 const {keys,x,z,actions}=input
 const on=(...list)=>Number(list.some(k=>keys.has(k)))
 const cmd={x:x+on('KeyD','ArrowRight')-on('KeyA','ArrowLeft'),
 z:z+on('KeyS','ArrowDown')-on('KeyW','ArrowUp'),spray:keys.has('Space'),action:actions.shift()}
 return input.portrait?{...cmd,x:-cmd.z,z:cmd.x}:cmd
}
function Game({id,server,me,input,names,bestKey,host,code,busy,again,next,leave}){
 const canvas=useRef(),snapshot=useRef(server),paused=useRef(false)
 const sound=useGameSounds('rescue:sound',sounds),audio=useRef(sound)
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
  const game=server?structuredClone(server):start(id,1,0)

  const stage=mount(canvas.current,game,me)
  const keys=['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyE','Space']
  function down(e){
   if(!keys.includes(e.code)||e.altKey||e.metaKey||e.ctrlKey||document.querySelector('[role="dialog"]'))return
   e.preventDefault()
   if(paused.current||e.repeat||me<0||game.phase==='end')return
   if(e.code==='KeyE')act('grab')

   else pad.keys.add(e.code)
  }
  const up=e=>pad.keys.delete(e.code)
  window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',reset)
  let frame,prev=performance.now(),seen=server,lastHud='',count=0,damage=0,hold=-1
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

   const p=game.people[me],held=p?.hold??-1
   const loaded=game.victims.filter(v=>v.by===-2).length,broken=game.hits
   const end=server?seen.phase==='end':game.phase==='end'
   if(loaded>count||broken>damage||held!==hold)audio.current.play(broken>damage?'miss':loaded>count?'win':'flip')
   count=loaded;damage=broken;hold=held
   stage.draw(game)
   const h={held,near:p?near(game,p):-1,loaded,broken,end,stars:game.stars,seconds:Math.max(0,Math.ceil((game.until-game.time)/1000)),
    fires:Object.keys(game.fire).length,total:game.victims.length,water:Math.ceil(p?.water||0),heat:Math.ceil(p?.heat||0),spraying:p?.spray,jet:p?.jet}
   const key=JSON.stringify(h)
   if(key!==lastHud){lastHud=key;update(h)}
   if(end){
    if(!server&&game.stars)save(bestKey,Math.max(+read(bestKey)||0,game.stars))
   }else frame=requestAnimationFrame(loop)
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
  return {onPointerDown:e=>{e.currentTarget.setPointerCapture(e.pointerId);pad.keys.add(key)},onLostPointerCapture:()=>pad.keys.delete(key)}
 }

 const {held=-1,loaded=0,broken,end,stars,seconds,total,water,heat}=hud
 const roster=[...names]
 while(roster.length<3)roster.push('Máy '+(roster.length+1))
 return <>
 <div className="fr3-head"><b>{stages[id-1]}</b><span>🔥 {hud.fires}</span><span>🛟 {loaded}/{total}</span>
 <strong>{seconds??'…'} s</strong>
 {!server&&!end&&<button onClick={pauseGame} aria-label={pause?'Tiếp tục':'Tạm dừng'}>{pause?'▶':'Ⅱ'}</button>}
 <SoundButton sound={sound}/></div>
 <div className="fr3-team">{server&&<b>#{code}</b>}{roster.map((n,i)=><span key={i} style={{borderColor:colors[i]}}>{n}{i===me?' (bạn)':''}</span>)}</div>
 <div className="fr3-scene">
 <canvas ref={canvas} aria-label="Hiện trường cứu hỏa 3D"/>
 {(pause||end)&&<div className="fr3-end">
 <b>{pause?'Tạm dừng':stars?'Đã giải cứu tất cả!':'Hết giờ'}</b>
 {pause?<button className="primary" onClick={pauseGame}>Tiếp tục</button>:<>
 <strong>{'★'.repeat(stars)}{'☆'.repeat(3-stars)}</strong>
 <span>{loaded}/{total} người · {broken} lần quá nhiệt</span>
 <div>{!server&&stars>0&&id<stages.length&&<button className="primary" onClick={next}>Màn tiếp</button>}
 {(!server||host)?<button disabled={busy} onClick={again}>Chơi lại</button>:<span>Chờ chủ phòng</span>}</div>
 </>}
 </div>}
 </div>
 {!end&&me>=0&&<>
 <div className="fr3-status" role="status">💧 {water}% · {heat>0?'🌡 '+heat+'% · ':''}{held>=0?'Đưa người về dấu + xanh':hud.near>=0?'Nhấn E để cứu người':water<10?'Về dấu + xanh nạp nước':hud.jet>=0?'Đang dập lửa':hud.spraying?'Đến gần lửa hơn':hud.fires?'Giữ phun gần lửa · E cứu người':'Tìm người có dấu !'}</div>
 <div className="fr3-controls" onContextMenu={e=>e.preventDefault()}>
 <div className="fr3-pad" aria-label="Cần di chuyển" onPointerDown={steer} onPointerMove={steer} onLostPointerCapture={release}><i ref={stick}/></div>
 <small>WASD / ↑↓←→<br/>Di chuyển</small>
 <div className="fr3-buttons">

 <button className="fr3-grab" onClick={()=>act('grab')}>{held>=0?'Đặt xuống':'Cứu người'} · E</button>
 <button {...press('Space')} disabled={held>=0}>💧 Giữ phun · Space</button>
 </div>
 </div></>}
 <ModeButton disabled={busy} onClick={leave}>{server?'Rời phòng':'⚙ Đổi chế độ'}</ModeButton>
 </>
}
