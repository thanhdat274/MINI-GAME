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
import {materials,level,spans,point,xy,deck,cost,valid,simulate,sample} from './rules.mjs'
import {mount} from './scene'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import flip from '../memory/audio/flip.mp3'
import win from '../memory/audio/win.mp3'
import miss from '../memory/audio/miss.mp3'
import './bridge.css'
const sounds={flip,win,miss}

const path='xay-cau'
export default function Bridge({player}){
 const [mode,choose]=useState(0),[id,select]=useState(1),[code,type]=useState(()=>startCode('bridge'))
 const [screen,show]=useState(code?'online':'menu'),[room,set]=useState(null)
 const [error,warn]=useState(''),[busy,wait]=useState(false)
 const seq=useRef(0),request=useRef()
 const key='bridge:'+player.type+':'+player.name+':'
 function menu(){
  seq.current++;show('menu');set(null);type('');warn('');wait(false)
  holdSeat('bridge','');history.replaceState(null,'','/'+path)
 }
 async function send(op,patch={}){
  if(busy)return
  const token=++seq.current
  if(op!=='sync')wait(true)
  try{
   const data={mode:id,code,...patch}
   const r=op==='quick'?await joinAny('bridge',data):await post('bridge/'+op,data)
   if(seq.current!==token)return
   if(r.left)return menu()
   if(!room){
    holdSeat('bridge',r.me<0?'':r.code);type(r.code)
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
  async function poll(){await request.current('sync');if(!stop)t=setTimeout(poll,950)}
  t=setTimeout(poll,950)
  return ()=>{stop=true;clearTimeout(t)}
 },[room?.code])
 if(screen==='menu')return <StartScreen path={path} start={()=>show(mode===2?'online':'solo')}>
  <Choices title="Chế độ" value={mode} onChange={choose} options={[[0,'Chơi đơn'],[1,'Tự do'],[2,'Online']]}/>
  <GameSelect label="Công trình" value={id} onChange={select} options={Array.from({length:50},(_,i)=>[i+1,(read(key+(i+1))?'✓ ':'')+(i+1)+' · '+spans[level(i+1).theme]+' · '+level(i+1).n+' nhịp'])}/>
  <p>{['Hoàn thành 50 màn trong ngân sách.','Thử nghiệm không giới hạn chi phí.','2–4 người · 5 phút · Chủ phòng chọn màn.'][mode]}</p>
 </StartScreen>
 const alert=error&&<p role="alert">{error}</p>
 if(screen==='online'&&!room)return <main className="br-game"><h2>Kỹ sư xây cầu 3D</h2><FindRoom {...{code,type,busy}} request={send} back={menu}>{alert}</FindRoom></main>
 const {me,host,names,game:g}=room||{}
 async function leave(){
  if((!room||me>=0)&&g?.phase!=='end'&&!await askUser(room?'Rời phòng xây cầu?':'Bỏ thiết kế hiện tại?'))return
  if(room&&me>=0)send('leave')
  else menu()
 }
 if(room&&!g)return <main className="br-game"><h2>Phòng {code}</h2>{alert}
  <Invite code={code} path={path} people={names} host={host} me={me} size={4} busy={busy} rules={[[ 'Công trình','Màn '+room.mode+' · 5 phút' ]]}/>
  {me===host?<button className="primary" disabled={busy||names.length<2} onClick={()=>send('start')}>Bắt đầu trận</button>:<p>Chờ chủ phòng bắt đầu</p>}
  <ModeButton onClick={leave}>Rời phòng</ModeButton></main>
 const l=level(room?.mode??id)
 return <main className="br-game">{alert}
 {g&&<div className="br-row"><b>{code} · {g.phase==='play'?Math.max(0,Math.ceil((g.until-room.now)/1000))+' giây':g.winner<0?'Hòa':names[g.winner]+' thắng'}</b>
 {names.map((n,i)=><span key={i}>{n}{i===me?' (bạn)':''} · {g.scores[i]===-1?'Đã rời':g.scores[i]??'…'}</span>)}</div>}
 {g&&(g.phase==='end'||me<0||g.scores[me]!==null)?<>
 <h2>{g.phase==='end'?'Kết thúc trận':me<0?'Đang xem trận':'Đã nộp cầu · Chờ đối thủ'}</h2>
 {g.phase==='end'&&me===host&&<button className="primary" disabled={busy} onClick={()=>send('start')}>Chơi lại</button>}
 </>:<Workshop key={l.id+'-'+g?.match} {...{l,busy}} free={!room&&mode===1} bestKey={key+l.id}
 submit={room?edges=>send('move',{edges,match:g.match}):null} next={()=>select(id+1)}/>}
 <ModeButton disabled={busy} onClick={leave}>{room?'Rời phòng':'⚙ Đổi chế độ'}</ModeButton>
 </main>
}

function Workshop({l,free,submit,next,bestKey,busy}){
 const sound=useGameSounds("bridge:sound",sounds),audio=useRef(sound)
 audio.current=sound
 const {n}=l
 const [edges,build]=useState(()=>deck(l)),[history,remember]=useState([])
 const [tool,pick]=useState(1),[from,start]=useState(null),[cursor,move]=useState(null)
 const [message,say]=useState('Nối các chốt thành tam giác để đỡ mặt đường.')
 const [result,test]=useState(null),[done,finish]=useState(false)
 const canvas=useRef(),drag=useRef(),stage=useRef()
 const total=cost(edges),over=!free&&total>l.budget
 useEffect(()=>{
  const scene=stage.current=mount(canvas.current,l)
  return ()=>scene.dispose()
 },[])
 useEffect(()=>{
  let frame,angle=0,raf
  const draw=()=>stage.current.draw(edges,frame,angle)
  const observer=new ResizeObserver(draw);observer.observe(canvas.current)
  if(result){
   const t=performance.now()
   function tick(now){
    const i=Math.floor((now-t)/25)
    frame=result.frames[Math.min(i,result.frames.length-1)]
    angle=matchMedia('(prefers-reduced-motion: reduce)').matches?0:Math.min(1,i/28)
    draw()
    if(i<result.frames.length-1)raf=requestAnimationFrame(tick)
    else{
     finish(true);audio.current.play(result.fail?'miss':'win')
     if(!result.fail&&!free&&!submit)save(bestKey,Math.min(+read(bestKey)||Infinity,total))
    }
   }
   raf=requestAnimationFrame(tick)
  }else draw()
  return ()=>{observer.disconnect();cancelAnimationFrame(raf)}
 },[result,edges])
 function update(list){
  sound.play("flip")
  remember(h=>[...h.slice(-79),edges]);build(list);start(null);say('Chọn hai chốt để nối thanh tiếp theo.')
 }
 function connect(a,b){
  start(null)
  if(a===b)return
  const e=[Math.min(a,b),Math.max(a,b),tool]
  if(!valid(l,e))return say(tool?'Chọn chốt gần hơn. Trên tuyến xe chỉ dùng mặt đường.':'Nối hai chốt liền nhau trên tuyến xe.')
  const list=edges.filter(([u,v])=>u!==e[0]||v!==e[1])
  if(list.length>=80)return say('Tối đa 80 thanh.')
  update([...list,e])
 }
 const coords=e=>{
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(e.currentTarget.getScreenCTM().inverse())
  return [p.x,-p.y]
 }
 function snap([x,y]){
  const a=Math.round(x),b=Math.round(y)
  return a>=0&&a<=n&&b>=-l.depth&&b<=3?point(a,b):null
 }
 function down(e){
  const p=coords(e),a=snap(p)
  if(tool===4){
   let best=.28,index=-1
   edges.forEach(([i,j],k)=>{
    const [x,y]=xy(i),[u,v]=xy(j),dx=u-x,dy=v-y
    const t=Math.min(1,Math.max(0,((p[0]-x)*dx+(p[1]-y)*dy)/(dx*dx+dy*dy)))
    const d=Math.hypot(p[0]-x-t*dx,p[1]-y-t*dy)
    if(d<best){best=d;index=k}
   })
   if(index>=0)update(edges.filter((_,i)=>i!==index))
   return
  }
  if(a===null)return start(null)
  e.currentTarget.setPointerCapture(e.pointerId)
  drag.current=a;start(from??a);move(p)
 }
 function up(e){
  if(drag.current===null||drag.current===undefined)return
  const b=snap(coords(e))
  move(null);drag.current=null
  if(b!==null&&b!==from&&from!=null)connect(from,b)
 }
 const nodes=Array.from({length:n+1},(_,x)=>Array.from({length:4+l.depth},(_,i)=>[x,i-l.depth])).flat()
 function run(){
  sound.prepare()
  const r=simulate(l,edges,true)
  if(!r)return say('Lát đủ mặt đường giữa hai bờ trước khi thử.')
  start(null);finish(false);test(r)
 }
 return <>
 <div className="br-row"><SoundButton sound={sound}/><b>{l.id} · {spans[l.theme]}</b><span>Xe {l.load} t</span>
 <strong style={{color:over?'#e65536':undefined}}>₫ {total} / {free?'∞':l.budget}</strong>
 {!submit&&!free&&read(bestKey)&&<span>🏆 {read(bestKey)}</span>}</div>
 <section className="br-stage">
 <canvas ref={canvas} aria-label="Cầu qua thung lũng"/>
 {!result&&<svg viewBox={[-1,-3.8,n+2,7.6].join(' ')} onPointerDown={down} onPointerMove={e=>{if(drag.current!=null)move(coords(e))}} onPointerUp={up} onPointerCancel={()=>{drag.current=null;move(null);start(null)}}>
 {nodes.map(([x,y])=><path key={point(x,y)} d={'M'+x+' '+(-y)+(x<n?'h1':'')+'M'+x+' '+(-y)+(y<3?'v-1':'')} stroke="#103853" strokeOpacity=".32" strokeDasharray=".06 .08" strokeWidth=".018"/>)}
 {from!=null&&cursor&&<line x1={xy(from)[0]} y1={-xy(from)[1]} x2={cursor[0]} y2={-cursor[1]} stroke="#fff" strokeWidth=".06"/>}
 {nodes.map(([x,y])=>{
  const i=point(x,y),fixed=!y&&(!x||x===n)
  return <circle key={i} cx={x} cy={-y} r={from===i?.19:fixed?.15:.085} fill={from===i?'#06ffac':fixed?'#ffc52b':'white'} stroke="#193952" strokeWidth=".032"/>
 })}
 </svg>}
 </section>
 {!result?<><div className="br-row br-tools">
 {[...materials,'Xóa'].map((m,i)=><button key={m} aria-pressed={tool===i} onClick={()=>{pick(i);start(null);say(['Lát từng nhịp giữa hai bờ.','Gỗ · 18 ₫/ô · Dùng cho giàn nhẹ.','Thép · 39 ₫/ô · Chịu tải cao.','Cáp · 12 ₫/ô · Chỉ chịu kéo.','Chạm giữa thanh cần tháo.'][i])}}>{m}</button>)}
 </div><div role="status">{over?'Vượt ngân sách '+(total-l.budget)+' ₫':message}</div>
 <div className="br-row">
 <button disabled={!history.length} onClick={()=>{build(history.at(-1));remember(history.slice(0,-1));start(null)}}>↶ Hoàn tác</button>
 {!submit&&<button onClick={async()=>{if(!history.length||await askUser('Thay thiết kế bằng giàn mẫu?'))update(sample(l,1))}}>Cầu mẫu</button>}
 <button className="primary" disabled={over} onClick={run}>▶ Thử tải</button>
 </div></>:<>
 <div role="status">{!done?'Đang thử tải · Cam trên 60% · Đỏ trên 85%':result.fail||'✓ Xe qua an toàn · Tải đỉnh '+Math.round(result.peak*100)+'%'}</div>
 <div className="br-row"><button disabled={busy} onClick={()=>test(null)}>Sửa cầu</button>
 {done&&!result.fail&&(submit?<button className="primary" disabled={busy} onClick={()=>submit(edges)}>Nộp cầu</button>:l.id<50?<button className="primary" onClick={next}>Màn tiếp →</button>:<b>Đã qua màn 50!</b>)}</div></>}
 </>
}
