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
import {stages,start,advance,control,colors,notes,known} from './rules.mjs'
import {mount,track} from './scene'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import flip from '../memory/audio/flip.mp3'
import win from '../memory/audio/win.mp3'
import miss from '../memory/audio/miss.mp3'
import './rail.css'
const sounds={flip,win,miss}

// Vô tận giữ số 4 để không mất kỷ lục cũ, nhưng xếp cuối danh sách.
const shifts=[...stages.map((_,i)=>i+1).filter(v=>v!==4),4]
const path='dieu-phoi-duong-sat'
export default function Rail({player}){
 const [mode,choose]=useState(0),[id,select]=useState(1),[code,type]=useState(()=>startCode('rail'))
 const [screen,show]=useState(code?'online':'menu'),[room,set]=useState(null)
 const [error,warn]=useState(''),[busy,wait]=useState(false)
 const [round,replay]=useState(0)
 const seq=useRef(0),request=useRef()
 const key='rail:'+player.type+':'+player.name+':'
 function menu(){
  seq.current++;show('menu');set(null);type('');warn('');wait(false)
  holdSeat('rail','');history.replaceState(null,'','/'+path)
 }
 async function send(op,patch={}){
  if(busy)return
  const token=++seq.current
  if(op!=='sync')wait(true)
  try{
   const data={mode:id,code,...patch}
   const r=op==='quick'?await joinAny('rail',data):await post('rail/'+op,data)
   if(seq.current!==token)return
   if(r.left)return menu()
   if(!room){
    holdSeat('rail',r.me<0?'':r.code);type(r.code)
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
   await request.current('sync')
   if(!stop)t=setTimeout(poll,live?240:850)
  }
  t=setTimeout(poll,50)
  return ()=>{stop=true;clearTimeout(t)}
 },[room?.code,room?.game?.phase,room?.game?.match])
 if(screen==='menu')return <StartScreen path={path} start={()=>show(mode===2?'online':'solo')}>
  <Choices title="Chế độ" value={mode} onChange={choose} options={[[0,'Chơi đơn'],[2,'Online']]}/>
  <GameSelect label="Ca trực" value={id} onChange={select} options={shifts.map((v,i)=>[v,(i+1)+' · '+stages[v-1]+(mode===0&&read(key+v)?' · '+read(key+v)+' tàu':'')])}/>
  <p>{mode===0?'Điều khiển hai đèn và ba ghi. Đưa tàu về ga cùng chữ cái.':'2–4 người cùng trực. Một người giữ đèn, đồng đội chuyển ghi.'}{notes(id)&&<><br/>{notes(id)}</>}</p>
 </StartScreen>
 const alert=error&&<p role="alert">{error}</p>
 if(screen==='online'&&!room)return <main className="rr-game"><h2>Điều phối đường sắt 3D</h2><FindRoom {...{code,type,busy}} request={send} back={menu}>{alert}</FindRoom></main>
 const {me,host,names,game:g}=room||{}
 async function leave(){
  if((!room||me>=0)&&g?.phase!=='end'&&!await askUser(room?'Rời phòng trực?':'Dừng ca trực?'))return
  if(room&&me>=0)send('leave')
  else menu()
 }
 if(room&&!g)return <main className="rr-game"><h2>Phòng {code}</h2>{alert}
  <Invite code={code} path={path} people={names} host={host} me={me} size={4} busy={busy} rules={[[ 'Ca trực',stages[room.mode-1] ]]}/>
  {me===host?<button className="primary" disabled={busy||names.length<2} onClick={()=>send('start')}>Bắt đầu trận</button>:<p>Chờ chủ phòng bắt đầu</p>}
  <ModeButton onClick={leave}>Rời phòng</ModeButton></main>
 return <main className="rr-game">{alert}
 <Board key={g?code+'-'+g.match:id+'-'+round} id={g?.id??id} server={g} me={me??0}
 names={names||[player.name]} bestKey={key+(g?.id??id)} host={host===me} busy={busy} send={send}
 again={()=>g?send('start'):replay(round+1)} leave={leave}/>
 </main>
}

function pos(x,z,h=0){
 return {left:(50+x*100/26)+'%',top:(50+z*5-h*3.75)+'%'}
}
function Board({id,server,me,names,bestKey,host,busy,send,again,leave}){
 const canvas=useRef(),local=useRef(),view=useRef(),clock=useRef(performance.now())
 const sound=useGameSounds('rail:sound',sounds)
 const [paused,pause]=useState(false)
 const [g,setGame]=useState(()=>server||start(id,1,0))
 const previous=useRef(g)
 useEffect(()=>{
  view.current=mount(canvas.current,id)
  view.current.draw(g)
  return ()=>view.current.dispose()
 },[])
 useEffect(()=>{
  local.current=structuredClone(server||g)
  clock.current=performance.now()
  let frame,last=-100
  function tick(now){
   const state=local.current
   if(now-last>=33){
    if(!paused)advance(state,(server?.time??g.time)+Math.floor(Math.min(server?450:Infinity,now-clock.current)))
    view.current.draw(state)
    if(!server||state.phase!=='end'||server.phase==='end')setGame({...state})
    last=now
   }
   if(!paused&&state.phase==='play')frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick)
  return ()=>cancelAnimationFrame(frame)
 },[server,paused])
 useEffect(()=>{
  const prev=previous.current
  if(g.lives<prev.lives)sound.play('miss')
  else if(g.score>prev.score)sound.play('win')
  previous.current=g
  if(g.phase==='end'&&!server&&g.score>Number(read(bestKey)||0))save(bestKey,g.score)
 },[g.score,g.lives,g.phase])
 const labels=['Đèn trên','Đèn dưới','Ghi giữa','Ghi trên','Ghi dưới']
 const values=g.bits.map((v,k)=>k<2?v?'Dừng':'Đi':[['AB','CD'],['A','B'],['C','D']][k-2][v])
 const done=g.phase==='end'
 const allowed=k=>me>=0&&(g.owners[k]===me||g.owners[k]<0)&&!busy&&!done&&!paused
 function change(k){
  if(!allowed(k))return
  const d={k,match:g.match,was:g.bits[k]}
  sound.play('flip')
  if(server)send('move',d)
  else {control(local.current,0,d);setGame({...local.current})}
 }
 const seconds=Math.floor((g.time-g.begin)/1000)
 return <>
 <div className="rr-bar"><strong>{stages[id-1]}</strong><b>🚂 {g.score}{g.goal?' / '+g.goal:''}</b><span>❤️ {g.lives}</span>
 <b>◷ {g.limit?g.limit-seconds:seconds}s</b>
 {!server&&!done&&<button onClick={()=>pause(!paused)}>{paused?'Tiếp tục':'Tạm dừng'}</button>}
 <SoundButton sound={sound}/></div>
 <div className="rr-map">
 <canvas ref={canvas} aria-label="Đường sắt qua cầu tới bốn ga"/>
 {colors.map((c,i)=><b key={i} className="rr-badge" style={{...pos(11,[-5,-1,1,5][i],1.4),background:c}}>{'ABCD'[i]}</b>)}
 {g.trains.map(t=><b key={t.num} className="rr-badge rr-train" style={{...pos(t.x-.5,track(t.x-.5,t.lane,t.branch,t.dest),2),background:known(g,t)?colors[t.target]:'#5d6b78'}}>{known(g,t)?'ABCD'[t.target]:'?'}{t.glass!=null&&t.x<=-7?Math.ceil(t.glass/1000):''}</b>)}
 {[[-7,-3],[-7,3],[0,0],[5,-3],[5,3]].map(([x,z],k)=>
 <button key={k} className="rr-point" aria-label={labels[k]+' · '+values[k]} disabled={!allowed(k)} onClick={()=>change(k)}
 data-wait={g.wait?.[k]?'':undefined} style={{...pos(x,z),background:k<2?g.bits[k]?'#ba2438':'#008259':'#183450'}}>{k<2?g.bits[k]?'■':'▶':g.bits[k]?'↘':'↗'}</button>)}
 {g.until>g.time&&!done&&<strong className="rr-note">{g.notice}</strong>}
 {(done||paused)&&<div className="rr-end">
 <strong>{paused?'Tạm dừng':g.stars?'Hoàn thành '+'★'.repeat(g.stars):g.lives<=0?'Hết tim':'Hết giờ'} · {g.score} tàu</strong>
 {paused?<button className="primary" onClick={()=>pause(false)}>Tiếp tục</button>:!server||host?<button className="primary" disabled={busy} onClick={again}>Chơi lại</button>:<span>Chờ chủ phòng</span>}
 </div>}
 </div>
 <div className="rr-controls">{labels.map((l,k)=><button key={k} disabled={!allowed(k)} onClick={()=>change(k)}>
 {l}<strong style={{color:k<2?g.bits[k]?'#ff8890':'#6bf6c1':'#ffdb76'}}>{values[k]}</strong>
 {server&&<small>{g.owners[k]===me?'Bạn':names[g.owners[k]]||'Cả đội'}</small>}</button>)}</div>
 <div className="rr-bar"><span>{me<0?'Đang xem':g.time-g.begin<9000&&notes(id)?notes(id):g.time-g.begin<12000?'Tàu B → chọn AB rồi B. Chạm đèn để giữ tàu.':'Chờ tàu trước qua cầu rồi mở đèn cho tàu sau.'}</span>
 <ModeButton onClick={leave}>⚙ Đổi chế độ</ModeButton></div>
 </>
}
