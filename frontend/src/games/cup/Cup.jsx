import React,{useEffect,useState,useRef} from 'react'
import {read,save} from '../../storage'
import ModeButton from '../../ModeButton'
import {askUser} from '../../ask'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import match from '../memory/audio/match.mp3'
import miss from '../memory/audio/miss.mp3'
import win from '../memory/audio/win.mp3'
import {Challenge} from '../festival/Challenge'
import {games,ranking,singleTurn,input,view,duration} from '../festival/rules.mjs'
import {schedule,record} from './rules.mjs'
import '../festival/festival.css'
import './cup.css'

const sounds={match,miss,win}
const medals=['🥇','🥈','🥉']
function Turn({kind,seed,name,done,sound}){
 const [g]=useState(()=>singleTurn(kind,seed,Date.now()))
 const [now,time]=useState(()=>Date.now())
 const [paused,pause]=useState(false)
 const clock=useRef({delay:0,finished:false})
 function toggle(){
  const c=clock.current
  if(c.stop){c.delay+=Date.now()-c.stop;c.stop=null}
  else c.stop=Date.now()
  pause(Boolean(c.stop))
 }
 function hit(_,key){
  const c=clock.current,t=Date.now()-c.delay
  if(c.stop||c.finished)return
  if(input(g,0,{match:g.match,round:0,serial:g.players[0].serial,key},t)){
   sound.play(g.players[0].delta>0?'match':'miss')
   time(t)
  }
 }
 useEffect(()=>{
  const c=clock.current
  function tick(){
   if(c.stop||c.finished)return
   const t=Date.now()-c.delay
   if(t>=g.until){
    c.finished=true
    done(g.players[0].score)
   }else time(t)
  }
  function key(e){
   if(!e.repeat&&/^[1-4]$/.test(e.key))hit(0,Number(e.key)-1)
  }
  function hide(){if(document.hidden&&!c.stop)toggle()}
  const timer=setInterval(tick,kind===4?25:65)
  window.addEventListener('keydown',key)
  document.addEventListener('visibilitychange',hide)
  return ()=>{
   clearInterval(timer)
   window.removeEventListener('keydown',key)
   document.removeEventListener('visibilitychange',hide)
  }
 },[sound.enabled])
 const v=view(g,0,now)
 return <>
 <div className="festHead"><b>{games[kind][1]}</b><span>{Math.min(14,Math.ceil((g.until-now)/1000))}s</span>
 <button onClick={toggle}>{paused?'Tiếp tục':'Tạm dừng'}</button><SoundButton sound={sound}/></div>
 <div className="festArena">
 <div className="festClock"><i style={{width:Math.min(100,100*(g.until-now)/duration)+'%'}}/></div>
 {paused?<h2>Đã tạm dừng</h2>:now<g.begin?<><p>{games[kind][2]}</p><div className="festCountdown">{Math.ceil((g.begin-now)/1000)}</div></>:
 <Challenge v={v} label={name} now={now} hit={hit}/>}
 </div></>
}

export default function Cup(){
 const [n,size]=useState(2),[count,length]=useState(5)
 const [labels,edit]=useState(Array(8).fill(''))
 const [s,set]=useState(null)
 const [unlocked,unlock]=useState(()=>read('cup:sunset')==='yes')
 const [sunset,changeTheme]=useState(()=>read('cup:theme')==='sunset')
 const sound=useGameSounds('cup:sound',sounds)
 const names=labels.slice(0,n).map((v,i)=>v.trim()||'Người '+(i+1))
 const duplicate=new Set(names.map(v=>v.toLowerCase())).size<n
 function start(){
  set({order:schedule(count),round:0,turn:0,scores:Array(n).fill(0),totals:Array(n).fill(0),history:[],phase:'ready',seed:Math.floor(Math.random()*1e9)})
 }
 useEffect(()=>{window.scrollTo(0,0)},[s?.phase])
 if(!s)return <main className="cupSetup">
 <small>🏆 CHUYỀN MÁY · 2–8 NGƯỜI</small>
 <h1>Đại hội trò chơi</h1>
 <p>Mỗi người chơi 14 giây rồi chuyền máy. Đổi người đi trước sau mỗi vòng.</p>
 <fieldset><legend>Số người</legend>{[2,3,4,5,6,7,8].map(k=><button key={k} aria-pressed={n===k} onClick={()=>size(k)}>{k}</button>)}</fieldset>
 <fieldset><legend>Thể thức</legend>{[5,10].map(k=><button key={k} aria-pressed={count===k} onClick={()=>length(k)}>{k} vòng</button>)}</fieldset>
 <div className="cupNames">{names.map((_,i)=><label key={i}>{i+1}
 <input maxLength={16} placeholder={'Người '+(i+1)} aria-label={'Người '+(i+1)} value={labels[i]} onChange={e=>edit(labels.map((v,j)=>i===j?e.target.value:v))}/></label>)}</div>
 {duplicate&&<p role="alert">Hãy đặt tên khác nhau để phân biệt người chơi.</p>}
 {unlocked?<button className="cupTheme" aria-pressed={sunset} onClick={()=>{
  changeTheme(!sunset);save('cup:theme',sunset?'sea':'sunset')
 }}>🌅 Sân hoàng hôn · {sunset?'Bật':'Tắt'}</button>:<p>🌅 Hoàn thành một giải có người ghi điểm để mở sân Hoàng hôn.</p>}
 <button className="primary" disabled={duplicate} onClick={start}>Khai mạc</button>
 </main>
 const {round,turn,phase,order,totals}=s
 const kind=order[round],player=(round+turn)%n
 const [icon,title,rule]=games[kind]
 const end=phase==='end'
 const ranks=ranking(totals)
 function done(score){
  const next=record(s,score)
  if(next.phase==='end'&&Math.max(...next.totals)>0){
   sound.play('win')
   if(!unlocked){save('cup:sunset','yes');unlock(true);next.reward=true}
  }
  set(next)
 }
 return <main className={'festGame cupGame'+(sunset?' sunset':'')}>
 <ModeButton onClick={async()=>{if(end||await askUser('Rời giải và xóa điểm các vòng?'))set(null)}}>Đổi chế độ</ModeButton>
 {phase==='play'?<Turn kind={kind} seed={s.seed+round*1297+turn*7919} name={names[player]} done={done} sound={sound}/>:
 phase==='ready'?<section className="cupSetup">
 <small>VÒNG {round+1}/{count}　·　LƯỢT {turn+1}/{n}</small>
 <h2>{turn?'Chuyền máy cho ':'Mở màn · '}{names[player]}</h2>
 <div className="cupTrail">{order.map((k,i)=><span key={k} aria-current={i===round?'step':undefined}>{i<round?'✓':games[k][0]}</span>)}</div>
 <h2>{icon} {title}</h2><p>{rule}</p>
 <p>Chạm ô hoặc dùng phím 1–4. Sai mất 1 điểm, tối thiểu là 0.</p>
 <button className="primary" onClick={()=>{sound.prepare();set({...s,phase:'play'})}}>Sẵn sàng</button>
 </section>:<div className="festBoard">
 <h2>{end?'🏆 Chung cuộc':'Vòng '+(round+1)+' · '+title}</h2>
 {end&&<div className="festCrown">{Math.max(...totals)?'Vô địch · '+ranks.filter(r=>r.rank===1).map(r=>names[r.i]).join(' & '):'Chưa ai ghi điểm'}</div>}
 {s.reward&&<p>🌅 Đã mở sân Hoàng hôn! Vào Đổi chế độ để chọn sân.</p>}
 <div className="festTable"><div><b>Hạng</b><b>Đấu thủ</b><b>Lượt</b><b>Cộng</b><b>Tổng</b></div>
 {ranks.map(({i,rank})=><div key={i}><b>{totals[i]&&end?medals[rank-1]||rank:rank}</b><span>{names[i]}</span><span>{s.scores[i]}</span><span>+{s.points[i]}</span><b>{totals[i]}</b></div>)}</div>
 <button className="primary" onClick={end?start:()=>set({...s,round:round+1,turn:0,phase:'ready',scores:Array(n).fill(0)})}>{end?'Chơi lại':'Vòng tiếp theo'}</button>
 <details><summary>Điểm từng vòng</summary>{s.history.map(({points},j)=><p key={j}><b>{games[order[j]][1]}</b> · {points.map((v,i)=>names[i]+' +'+v).join(' · ')}</p>)}</details>
 </div>}
 </main>
}
