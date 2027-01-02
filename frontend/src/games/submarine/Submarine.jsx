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
import {stages,start,advance,control,colors,stations,icons,hazards} from './rules.mjs'
import {mount} from './scene'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import flip from '../memory/audio/flip.mp3'
import win from '../memory/audio/win.mp3'
import miss from '../memory/audio/miss.mp3'
import './submarine.css'
const sounds={flip,win,miss}

const path='tau-ngam-gap-nan-3d'
export default function Submarine({player}){
 const [mode,choose]=useState(0),[id,select]=useState(1),[code,type]=useState(()=>startCode('submarine'))
 const [screen,show]=useState(code?'online':'menu'),[room,set]=useState(null)
 const [error,warn]=useState(''),[busy,wait]=useState(false)
 const input=useRef({actions:[]}),[round,replay]=useState(0)
 const seq=useRef(0),request=useRef()
 const key='submarine:'+player.type+':'+player.name+':'
 function menu(){
  seq.current++;show('menu');set(null);type('');warn('');wait(false)
  holdSeat('submarine','');history.replaceState(null,'','/'+path)
 }
 async function send(op,patch={}){
  if(busy)return
  const token=++seq.current
  if(!['sync','move'].includes(op))wait(true)
  try{
   const data={mode:id,code,...patch}
   const r=op==='quick'?await joinAny('submarine',data):await post('submarine/'+op,data)
   if(seq.current!==token)return
   if(r.left)return menu()
   if(!room){
    holdSeat('submarine',r.me<0?'':r.code);type(r.code)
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
   if(live&&room.me>=0)await request.current('move',{...input.current.actions.shift(),match:room.game.match})
   else await request.current('sync')
   if(!stop)t=setTimeout(poll,live?75:850)
  }
  t=setTimeout(poll,50)
  return ()=>{stop=true;clearTimeout(t)}
 },[room?.code,room?.game?.phase,room?.game?.match])
 if(screen==='menu')return <StartScreen path={path} start={()=>show(mode===2?'online':'solo')}>
  <Choices title="Chế độ" value={mode} onChange={choose} options={[[0,'Cùng bot'],[2,'Online']]}/>
  <GameSelect label="Vùng biển" value={id} onChange={select} options={stages.map((name,i)=>[i+1,(i+1)+' · '+name+' '+(mode===0?'★'.repeat(+read(key+(i+1))||0):'')])}/>
  <p>{mode===0?'Máy hỗ trợ sửa tàu. Bạn chọn hướng an toàn khi sonar báo động.':'2–8 người · Máy bù cho đủ 3 thành viên.'}</p>
 </StartScreen>
 const alert=error&&<p role="alert">{error}</p>
 if(screen==='online'&&!room)return <main className="us3-game"><h2>Tàu ngầm gặp nạn 3D</h2><FindRoom {...{code,type,busy}} request={send} back={menu}>{alert}</FindRoom></main>
 const {me,host,names,game:g}=room||{}
 async function leave(){
  if((!room||me>=0)&&g?.phase!=='end'&&!await askUser(room?'Rời tàu?':'Dừng nhiệm vụ?'))return
  if(room&&me>=0)send('leave')
  else menu()
 }
 if(room&&!g)return <main className="us3-game"><h2>Phòng {code}</h2>{alert}
  <Invite code={code} path={path} people={names} host={host} me={me} size={8} busy={busy} change={me===host?v=>send('configure',v):undefined} rules={[[ 'Vùng biển',room.mode,stages.map((name,i)=>[i+1,name]),'mode' ]]}/>
  {me===host?<button className="primary" disabled={busy||names.length<2} onClick={()=>send('start')}>Bắt đầu trận</button>:<p>Chờ chủ phòng bắt đầu</p>}
  <ModeButton onClick={leave}>Rời phòng</ModeButton></main>
 return <main className="us3-game">{alert}
 <Game key={g?code+'-'+g.match:id+'-'+round} id={g?.id??id} server={g} me={me??0} input={input}
 names={names||[player.name]} bestKey={key+id} host={host===me} code={code} busy={busy}
 again={()=>g?send('start'):replay(round+1)} next={()=>select(id+1)} leave={leave}/>
 </main>
}

function Game({id,server,me,input,names,bestKey,host,code,busy,again,next,leave}){
 const canvas=useRef(),snapshot=useRef(server),local=useRef(),paused=useRef(false)
 const sound=useGameSounds('submarine:sound',sounds),audio=useRef(sound)
 audio.current=sound;snapshot.current=server
 const [pause,toggle]=useState(false),[hud,update]=useState({})
 const pad=input.current
 function act(cmd){if(!paused.current&&me>=0&&pad.actions.length<3)pad.actions.push(cmd)}
 function station(k){act({action:'station',k})}
 function turn(dir){act({action:'turn',dir,event:local.current?.hazard?.at})}
 function reset(){pad.actions.length=0}
 function pauseGame(){reset();paused.current=!paused.current;toggle(paused.current)}
 useEffect(()=>{
  reset()
  const game=server?structuredClone(server):start(id,1,0)

  local.current=game
  const stage=mount(canvas.current,game,me)
  function down(e){
   if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]')||game.phase==='end')return
   if(/^[1-8]$/.test(e.key))station(Number(e.key)-1)
   else if(e.key==='ArrowUp'||e.key==='ArrowDown')turn(e.key==='ArrowUp'?-1:1)
   else return
   e.preventDefault()
  }
  window.addEventListener('keydown',down)
  let frame,prev=performance.now(),seen=server,lastHud='',count=0,damage=0
  function loop(now){
   const elapsed=Math.min(90,Math.max(0,now-prev));prev=now

   if(server){
    if(seen!==snapshot.current){
     seen=snapshot.current
     Object.assign(game,structuredClone(seen))
    }
    if(game.phase==='play')advance(game,Math.min(game.time+elapsed,seen.time+145,game.until-1))
   }else if(!paused.current){
    control(game,0,{...pad.actions.shift(),match:game.match},game.time)
    advance(game,game.time+elapsed)
   }


   const p=game.people[me],alarm=game.hazard
   const end=server?seen.phase==='end':game.phase==='end'
   if(end)audio.current.play(game.stars?'win':'miss')
   else if(game.hits>damage)audio.current.play('miss')
   else if(game.fixed>count)audio.current.play('flip')
   count=game.fixed;damage=game.hits
   stage.draw(game)
   const h={end,stars:game.stars,reason:game.reason,seconds:Math.max(0,Math.ceil((game.until-game.time)/1000)),
    target:p?.target,work:p?.work,water:Math.ceil(game.water),air:Math.ceil(game.air),fixed:count,hits:damage,
    faults:game.faults.map(Math.ceil),crew:game.people.map(q=>q.target),distance:Math.floor(game.distance),goal:game.goal,
    note:game.noteUntil>game.time?game.notice:'',alarm:alarm&&{dir:alarm.dir,safe:game.faults[2]?0:alarm.safe,left:Math.ceil((alarm.at-game.time)/1000)}}
   const key=JSON.stringify(h)
   if(key!==lastHud){lastHud=key;update(h)}
   if(end){
    if(!server&&game.stars)save(bestKey,Math.max(+read(bestKey)||0,game.stars))
   }else frame=requestAnimationFrame(loop)
  }
  frame=requestAnimationFrame(loop)
  return ()=>{
   cancelAnimationFrame(frame);stage.dispose();reset()
   window.removeEventListener('keydown',down)
  }
 },[])

 const {end,stars,seconds,alarm,crew=[],faults=[],target,work}=hud
 const roster=[...names]
 while(roster.length<3)roster.push('Máy '+(roster.length+1))
 const priority=[4,1,0,2,5,6].find(k=>faults[k])
 return <>
 <div className="us3-head"><b>{stages[id-1]}</b><strong>{seconds??'…'} s</strong>
 {!server&&!end&&<button onClick={pauseGame} aria-label={pause?'Tiếp tục':'Tạm dừng'}>{pause?'▶':'Ⅱ'}</button>}
 <SoundButton sound={sound}/></div>
 <div className="us3-readings">
 <b className={hud.air<35?'us3-bad':''}>O₂ {hud.air}%</b>
 <b className={hud.water>55?'us3-bad':''}>💧 Ngập {hud.water}%</b>
 <b>⚓ {hud.distance}/{hud.goal} m</b>
 </div>
 <div className="us3-team">{server&&<b>#{code}</b>}{roster.map((n,i)=><span key={i} style={{borderColor:colors[i]}}>{i===me?'Bạn':n} {icons[crew[i]]}</span>)}</div>
 <div className="us3-scene">
 <canvas ref={canvas} aria-label="Khoang tàu ngầm 3D"/>
 {(pause||end)&&<div className="us3-end">
 <b>{pause?'Tạm dừng':hud.reason}</b>
 {pause?<button className="primary" onClick={pauseGame}>Tiếp tục</button>:<>
 <strong>{'★'.repeat(stars)}{'☆'.repeat(3-stars)}</strong>
 <span>{hud.fixed} lần sửa · {hud.hits} va chạm</span>
 <div>{!server&&stars>0&&id<stages.length&&<button className="primary" onClick={next}>Màn tiếp</button>}
 {(!server||host)?<button disabled={busy} onClick={again}>Chơi lại</button>:<span>Chờ chủ phòng</span>}</div>
 </>}
 </div>}
 </div>
 {!end&&me>=0&&<fieldset className="us3-console" disabled={pause}>
 {alarm?<div className="us3-alert">
 <b>{hazards[id-1]} · {alarm.left}s · {!alarm.safe?'Sửa sonar!':alarm.safe<0?'Hãy nổi lên':'Hãy lặn xuống'}</b>
 {[-1,1].map(d=><button key={d} aria-pressed={alarm.dir===d} onClick={()=>turn(d)}>{alarm.dir===d?'✓ ':''}{d<0?'↑ Nổi':'↓ Lặn'}</button>)}
 </div>:<div className="us3-message">{hud.note||(priority!==undefined?'Cần sửa '+stations[priority]:hud.air<55?'Cần bổ sung oxy':hud.water>20?'Hãy bơm nước':'Tăng tốc để về trạm sớm')}</div>}
 <div className="us3-grid">{stations.map((name,k)=><button key={k} className={faults[k]?'us3-fault':''} aria-pressed={target===k} onClick={()=>station(k)}>
 <b>{icons[k]} {name}</b><small>{k+1} · {faults[k]?'Hỏng '+faults[k]+'%':crew.includes(k)?crew.filter(j=>j===k).length+' người':'Sẵn sàng'}</small>
 </button>)}</div>
 <small>{target>=0?(target===work?'Đang ở ':'Đang đến ')+stations[target]:'Chọn trạm hoặc nhấn 1–8 để làm việc'} · {alarm?'Chọn hướng trước khi hết giờ':'Canh tín hiệu sonar'}</small>
 </fieldset>}
 <ModeButton disabled={busy} onClick={leave}>{server?'Rời phòng':'⚙ Đổi chế độ'}</ModeButton>
 </>
}
