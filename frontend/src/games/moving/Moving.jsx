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
import {stages,start,advance,control,cargo,colors,nearest,lift,level,notes} from './rules.mjs'
import {mount} from './scene'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import flip from '../memory/audio/flip.mp3'
import win from '../memory/audio/win.mp3'
import miss from '../memory/audio/miss.mp3'
import './moving.css'
const sounds={flip,win,miss}

const path='chuyen-nha'
export default function Moving({player}){
 const [mode,choose]=useState(0),[id,select]=useState(1),[code,type]=useState(()=>startCode('moving'))
 const [screen,show]=useState(code?'online':'menu'),[room,set]=useState(null)
 const [error,warn]=useState(''),[busy,wait]=useState(false)
 const input=useRef({keys:new Set(),actions:[],x:0,z:0}),[round,replay]=useState(0)
 const seq=useRef(0),request=useRef()
 const key='moving:'+player.type+':'+player.name+':'
 function menu(){
  seq.current++;show('menu');set(null);type('');warn('');wait(false)
  holdSeat('moving','');history.replaceState(null,'','/'+path)
 }
 async function send(op,patch={}){
  if(busy)return
  const token=++seq.current
  if(!['sync','move'].includes(op))wait(true)
  try{
   const data={mode:id,code,...patch}
   const r=op==='quick'?await joinAny('moving',data):await post('moving/'+op,data)
   if(seq.current!==token)return
   if(r.left)return menu()
   if(!room){
    holdSeat('moving',r.me<0?'':r.code);type(r.code)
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
  <Choices title="Chế độ" value={mode} onChange={choose} options={[[0,'Chơi đơn'],[2,'Online']]}/>
  <GameSelect label="Địa điểm" value={id} onChange={select} options={stages.map((name,i)=>[i+1,(i+1)+' · '+name+' '+(mode===0?'★'.repeat(+read(key+(i+1))||0):'')])}/>
  <p>{mode===0?'Tự khiêng mọi món đồ, kể cả sofa.':'Cùng 2–4 người chuyển đồ lên xe. Chủ phòng chọn địa điểm.'}{notes(id)&&<><br/>{notes(id)}</>}</p>
 </StartScreen>
 const alert=error&&<p role="alert">{error}</p>
 if(screen==='online'&&!room)return <main className="mv3-game"><h2>Chuyển nhà siêu quậy 3D</h2><FindRoom {...{code,type,busy}} request={send} back={menu}>{alert}</FindRoom></main>
 const {me,host,names,game:g}=room||{}
 async function leave(){
  if((!room||me>=0)&&g?.phase!=='end'&&!await askUser(room?'Rời đội chuyển nhà?':'Dừng chuyến chuyển nhà?'))return
  if(room&&me>=0)send('leave')
  else menu()
 }
 if(room&&!g)return <main className="mv3-game"><h2>Phòng {code}</h2>{alert}
  <Invite code={code} path={path} people={names} host={host} me={me} size={4} busy={busy} rules={[[ 'Địa điểm',stages[room.mode-1] ]]}/>
  {me===host?<button className="primary" disabled={busy||names.length<2} onClick={()=>send('start')}>Bắt đầu trận</button>:<p>Chờ chủ phòng bắt đầu</p>}
  <ModeButton onClick={leave}>Rời phòng</ModeButton></main>
 return <main className="mv3-game">{alert}
 <Game key={g?code+'-'+g.match:id+'-'+round} id={g?.id??id} server={g} me={me??0} input={input}
 names={names||[player.name]} bestKey={key+id} host={host===me} code={code} busy={busy}
 again={()=>g?send('start'):replay(round+1)} next={()=>select(id+1)} leave={leave}/>
 </main>
}

function command(input){
 const {keys,x,z,actions}=input
 const on=(...list)=>Number(list.some(k=>keys.has(k)))
 const cmd={x:x+on('KeyD','ArrowRight')-on('KeyA','ArrowLeft'),
 z:z+on('KeyS','ArrowDown')-on('KeyW','ArrowUp'),r:on('KeyR')-on('KeyQ'),action:actions.shift()}
 return input.portrait?{...cmd,x:-cmd.z,z:cmd.x}:cmd
}
function Game({id,server,me,input,names,bestKey,host,code,busy,again,next,leave}){
 const canvas=useRef(),snapshot=useRef(server),local=useRef(),paused=useRef(false)
 const sound=useGameSounds('moving:sound',sounds),audio=useRef(sound)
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
  local.current=game
  const stage=mount(canvas.current,game,me)
  const keys=['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyQ','KeyR','KeyE','Space']
  function down(e){
   if(!keys.includes(e.code)||e.altKey||e.metaKey||e.ctrlKey||document.querySelector('[role="dialog"]'))return
   e.preventDefault()
   if(paused.current||e.repeat||me<0||game.phase==='end')return
   if(e.code==='KeyE')act('grab')
   else if(e.code==='Space')act('throw')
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
   const p=game.people[me],held=p?.hold??-1,near=p&&held<0?nearest(game,p):-1
   const loaded=game.items.filter(b=>b.loaded).length,broken=game.items.filter(b=>b.damage).length
   const end=server?seen.phase==='end':game.phase==='end'
   if(loaded>count||broken>damage||held!==hold)audio.current.play(broken>damage?'miss':loaded>count?'win':'flip')
   count=loaded;damage=broken;hold=held
   stage.draw(game)
   const h={pair:held>=0&&game.people.filter(q=>q.hold===held).length===2,portrait:pad.portrait,held,near,loaded,broken,end,stars:game.stars,seconds:Math.max(0,Math.ceil((game.until-game.time)/1000)),
    ready:level(id).map!==5||lift(game.time-game.begin)<.28,down:p?.down>game.time}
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
 function rotate(key){
  return {onPointerDown:e=>{e.currentTarget.setPointerCapture(e.pointerId);pad.keys.add(key)},onLostPointerCapture:()=>pad.keys.delete(key)}
 }
 const total=level(id).n,item=j=>cargo[(server||local.current).items[j].k]
 const {held,near,loaded,broken,end,stars,seconds}=hud
 return <>
 <div className="mv3-head"><b>{stages[id-1]}</b><span>📦 {loaded??0}/{total}</span>
 <span>Hỏng {broken??0}</span><strong>{seconds??'…'} s</strong>
 {!server&&!end&&<button onClick={pauseGame} aria-label={pause?'Tiếp tục':'Tạm dừng'}>{pause?'▶':'Ⅱ'}</button>}
 <SoundButton sound={sound}/></div>
 {server&&<div className="mv3-team"><b>#{code}</b>{names.map((n,i)=><span key={i} style={{borderColor:colors[i]}}>{n}{i===me?' (bạn)':''}</span>)}</div>}
 <div className="mv3-scene">
 <canvas ref={canvas} aria-label="Nhà và xe tải chuyển đồ"/>
 {(pause||end)&&<div className="mv3-end">
 <b>{pause?'Tạm dừng':stars?'Đã chuyển đủ đồ!':'Hết giờ'}</b>
 {pause?<button className="primary" onClick={pauseGame}>Tiếp tục</button>:<>
 <strong>{'★'.repeat(stars)}{'☆'.repeat(3-stars)}</strong>
 <span>{loaded}/{total} món · {broken} hỏng</span>
 <div>{!server&&stars>0&&id<stages.length&&<button className="primary" onClick={next}>Màn tiếp</button>}
 {(!server||host)?<button disabled={busy} onClick={again}>Chơi lại</button>:<span>Chờ chủ phòng</span>}</div>
 </>}
 </div>}
 </div>
 {!end&&me>=0&&<>
 <div className="mv3-status" role="status">{hud.down?'Choáng!':held>=0?(hud.pair?'Cùng khiêng ':'Đang khiêng ')+item(held).toLowerCase()+' · '+(hud.ready?(pad.portrait?'Đưa lên xe ↑':'Đưa tới xe bên phải →'):'Đợi sàn nâng hạ xuống'):near>=0?'Có thể nâng · '+item(near):'Đến gần đồ cần chuyển'}</div>
 <div className="mv3-controls" onContextMenu={e=>e.preventDefault()}>
 <div className="mv3-pad" aria-label="Cần di chuyển" onPointerDown={steer} onPointerMove={steer} onLostPointerCapture={release}><i ref={stick}/></div>
 <small>WASD / ↑↓←→<br/>Di chuyển</small>
 <div className="mv3-buttons">
 <button {...rotate('KeyQ')}>↶ Xoay<span className="keys-only"> Q</span></button><button {...rotate('KeyR')}>Xoay<span className="keys-only"> R</span> ↷</button>
 <button className="mv3-grab" onClick={()=>act('grab')}>{held>=0?'Thả':'Nâng'}<span className="keys-only"> · E</span></button>
 <button onClick={()=>act('throw')} disabled={held<0}>Ném<span className="keys-only"> · Space</span></button>
 </div>
 </div></>}
 <ModeButton disabled={busy} onClick={leave}>{server?'Rời phòng':'⚙ Đổi chế độ'}</ModeButton>
 </>
}
