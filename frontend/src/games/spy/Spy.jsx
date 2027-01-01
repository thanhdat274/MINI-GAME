import React,{useEffect,useRef,useState} from 'react'
import ModeButton from '../../ModeButton'
import StartScreen,{Choices} from '../../StartScreen'
import GameSelect from '../../ui/GameSelect'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import {askUser} from '../../ask'
import {act,lobby,defaults,packs,roles,view} from './rules.mjs'
import Cover from './Cover'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import miss from '../memory/audio/miss.mp3'
import victory from '../caro/audio/victory.mp3'
import loss from '../caro/audio/loss.mp3'
import './spy.css'

const soundFiles={flip,match,miss,victory,loss}

const modes={local:['Chuyền điện thoại','Một máy cho cả nhóm'],voice:['Chơi trực tiếp','Mỗi người một máy, nói ngoài đời'],chat:['Chat online','Mô tả và thảo luận bằng tin nhắn']}
const phases={wait:'Phòng chờ',deal:'Nhận mật thư',clue:'Mô tả từ khóa',talk:'Thảo luận',vote:'Bỏ phiếu kín',guess:'Cơ hội cuối',end:'Lật mặt'}
const path='/ai-la-gian-diep'
const room=new URLSearchParams(location.search).get('phong')||''
function Editor({send,label}){
  const [text,set]=useState('')
  return <form onSubmit={async e=>{e.preventDefault();if(await send(text))set('')}}>
    <input aria-label={label} placeholder={label} required maxLength={160} value={text} onChange={e=>set(e.target.value)}/>
    <button className="gold">Gửi</button>
  </form>
}
function Options({o,set}){
  const change=(key,v)=>set({...o,[key]:v})
  function select(label,key,choices){
    return <GameSelect label={label} value={o[key]} options={choices.map(x=>[x,x+(['seconds','talk'].includes(key)?' giây':'')])} onChange={v=>change(key,v)}/>
  }
  return <>
    <div className="spyGrid">
      {select('Chủ đề','topic',['Ngẫu nhiên',...Object.keys(packs),'Tự tạo'])}
      {select('Gián điệp','spies',[1,2,3,4])}
      {select('Mỗi lượt mô tả','seconds',[15,30,45,60])}
      {select('Thảo luận','talk',[30,60,90,120])}
    </div>
    {o.topic==='Tự tạo'&&<label>Mỗi dòng một cặp từ, ngăn bằng dấu /
      <textarea rows="4" maxLength={1200} placeholder={'Cam/Chanh\nMưa/Tuyết'} value={o.custom} onChange={e=>change('custom',e.target.value)}/>
    </label>}
    <label><input type="checkbox" checked={o.white} onChange={e=>change('white',e.target.checked)}/> Thêm Kẻ trắng · Tối thiểu {2*(o.spies+Number(o.white))+1} người</label>
  </>
}
function LocalCard({name,card,next}){
  const [open,set]=useState(false)
  useEffect(()=>{const hide=()=>set(false);document.addEventListener('visibilitychange',hide);return()=>document.removeEventListener('visibilitychange',hide)},[])
  return <div className="secret"><h2>Đưa máy cho {name}</h2>
    {open?<><h2>{card}</h2><button onClick={next}>Đã nhớ • Che bài</button></>:<button className="gold" onClick={()=>set(true)}>Xem từ của tôi</button>}
  </div>
}
function Ballot({s,me,send,local}){
  const [show,set]=useState(!local)
  if(!show)return <><h2>Đưa máy cho {s.names[me]}</h2><button onClick={()=>set(true)}>Mở phiếu của tôi</button></>
  return <><b>{s.names[me]}, bạn nghi ai?</b><div className="spyGrid">{s.order.filter(i=>i!==me).map(i=><button key={i} onClick={()=>send('vote',i)}>{s.names[i]}</button>)}</div></>
}
export default function Spy({player}){
  const [o,set]=useState(defaults),[page,go]=useState(room?'join':'home')
  const [code,setCode]=useState(room),[name,rename]=useState(player.nick)
  const [names,list]=useState(['An','Bình','Chi','Dũng','Lan'])
  const [s,show]=useState(null),[error,warn]=useState(''),[now,clock]=useState(Date.now)
  const game=useRef(),lock=useRef(false),version=useRef(0),offset=useRef(0)
  const sound=useGameSounds('spy:sound',soundFiles)
  const local=s?.mode==='local',p=s?.phase
  function resetHome(){
    version.current++;lock.current=false;game.current=null;offset.current=0
    show(null);warn('');setCode('');go('home')
    if(location.search.includes('phong='))history.replaceState(null,'',path)
    window.scrollTo(0,0)
  }
  function refresh(){
    const g=game.current
    const i=g.phase==='deal'?g.ready.length:g.phase==='vote'?g.order.find(j=>!(j in g.votes)):g.phase==='guess'?g.report.i:0
    show(view(g,i))
  }
  async function send(action,value){
    const poll=action==='poll'
    if(!poll&&lock.current)return false
    if(!poll){lock.current=true;warn('')}
    const id=++version.current
    try{
      if(local){
        act(game.current,s.me,action,value)
        refresh()
      }else if(action==='create'&&o.mode==='local'){
        const g=lobby(names,o)
        act(g,0,'start')
        game.current=g
        refresh()
      }else{
        const data={code:s?.code||code,step:s?.step,value}
        if(action==='create')data.options={...o,custom:o.topic==='Tự tạo'?o.custom:''}
        if(['create','join'].includes(action))data.name=name
        const res=await fetch('/api/spy/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(8000)})
        const next=await res.json()
        if(id!==version.current)return false
        if(!res.ok)throw Error(next.error||'Không thể vào phòng.')
        if(next.left){resetHome();return true}
        offset.current=next.now-Date.now()
        show(next)
        if(poll)warn(old=>old.startsWith('Mất kết nối')?'':old)
        if(!s)history.replaceState(null,'',path+'?phong='+next.code)
      }
      if(!poll)sound.play('flip')
      return true
    }catch(e){if(id===version.current)warn(poll?'Mất kết nối, đang thử lại…':e.message)}
    finally{if(!poll)lock.current=false}
    return false
  }
  useEffect(()=>{
    if(!s)return
    let polling=false
    const timer=setInterval(()=>{
      clock(Date.now()+offset.current)
      if(local&&s.until&&Date.now()>=s.until)send('tick')
    },300)
    const sync=!local&&setInterval(async()=>{
      if(!lock.current&&!polling){polling=true;await send('poll');polling=false}
    },1200)
    return()=>{clearInterval(timer);clearInterval(sync)}
  },[local,s?.step,s?.code])
  useEffect(()=>{
    if(!p)return
    if(p==='end')sound.play('victory',.25)
    else if(p==='vote'||p==='guess')sound.play('match',.2)
  },[p])
  const setup=page==='setup'
  const me=s?.me,host=me===0,alive=s&&!s.out?.includes(me)
  const field=<label>Tên của bạn<input value={name} maxLength={24} onChange={e=>rename(e.target.value)}/></label>
  const report=s?.report
  if(!s&&page==='home')return <StartScreen path="/ai-la-gian-diep" start={()=>{go(o.mode==='join'?'join':'setup');warn('')}}>
    <Choices title="Chế độ chơi" value={o.mode||'local'} onChange={m=>set({...o,mode:m})} options={[
      ...Object.entries(modes).map(([id,[title,sub]])=>[id,title,sub]),
      ['join','Vào phòng','Nhập mã phòng 6 số'],
    ]}/>
  </StartScreen>
  return <main className="spyGame" onClickCapture={sound.enabled?sound.prepare:undefined}>
    <div className="spyBanner"><Cover/><div className="spyHeadText"><small>{s?modes[s.mode][0]:'3–15 NGƯỜI • SUY LUẬN'}</small><h1>Ai là gián điệp?</h1></div><SoundButton sound={sound}/></div>
    <section>
    {!s&&page!=='home'&&<>
      <h2>{setup?modes[o.mode][0]:'Vào phòng'}</h2>
      {setup&&o.mode==='local'?<>
        <b>Người chơi ({names.length}/15)</b>
        <div className="spyGrid">{names.map((n,i)=><input key={i} aria-label={'Tên người '+(i+1)} value={n} maxLength={24} onChange={e=>list(names.with(i,e.target.value))}/>)}</div>
        <div className="spyGrid"><button disabled={names.length<=3} onClick={()=>list(names.slice(0,-1))}>− Bớt người</button><button disabled={names.length>=15} onClick={()=>list([...names,'Bạn '+(names.length+1)])}>+ Thêm người</button></div>
      </>:field}
      {setup?<Options o={o} set={set}/>:<label>Mã phòng<input inputMode="numeric" maxLength={6} value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,''))}/></label>}
      <button className="gold" onClick={()=>send(setup?'create':'join')}>{setup?o.mode==='local'?'Chia bài':'Tạo phòng':'Vào phòng'}</button>
      <button onClick={()=>{go('home');warn('')}}>Quay lại</button>
    </>}
    {s&&<>
      <div className="spyRow"><b>{s.round>0?'Vòng '+s.round+' · ':''}{phases[p]}</b>{!!s.until&&<strong>⏱ {Math.max(0,Math.ceil((s.until-now)/1000))}s</strong>}</div>
      {p==='wait'&&<>
        <div className="secret"><small>MÃ PHÒNG</small><h2>{s.code}</h2><button onClick={async()=>{try{await navigator.clipboard.writeText(location.href);warn('Đã sao chép liên kết mời.')}catch{warn('Hãy chia sẻ mã '+s.code)}}}>Sao chép link mời</button></div>
        <b>{s.topic} · {s.spies} gián điệp {s.white&&' + Kẻ trắng'}</b>
        <small>Mô tả {s.seconds}s · Thảo luận {s.talk}s · Cần ít nhất {2*(s.spies+Number(s.white))+1} người</small>
        {host?<button className="gold" onClick={()=>send('start')}>Bắt đầu chơi</button>:'Đang chờ chủ phòng bắt đầu…'}
      </>}
      {report&&<div className="spyReport">Vòng {report.number} · {report.tie?'Hòa phiếu, không ai bị loại':s.names[report.i]+' bị loại • '+roles[s.roles[report.i]]}
        <small>{report.scores.map((v,i)=>v?s.names[i]+' ('+v+')':'').filter(Boolean).join(' · ')}</small></div>}
      {p==='deal'&&(local?<LocalCard key={me} name={s.names[me]} card={s.card} next={()=>send('ready')}/>:<>
        {!s.ready.includes(me)&&<div className="secret"><h2>{s.card}</h2><button onClick={()=>send('ready')}>Đã ghi nhớ</button></div>}
        Đã sẵn sàng {s.ready.length}/{s.names.length}
      </>)}
      {!local&&alive&&['clue','talk','vote'].includes(p)&&<details><summary>Xem lại từ bí mật</summary><b>{s.card}</b></details>}
      {p==='clue'&&<>
        <h2>Lượt của {s.names[s.turn]}</h2>
        {s.mode==='chat'?s.turn===me?<Editor key={s.step} label="Mô tả từ của bạn" send={v=>send('clue',v)}/>:'Chờ lời gợi ý…':
        <><small>Mô tả bằng lời, đừng nói ra từ khóa!</small>{(local||s.turn===me)&&<button className="gold" onClick={()=>send('clue')}>Đã mô tả xong</button>}</>}
      </>}
      {p==='talk'&&<>
        <b>Cùng thảo luận xem ai đáng nghi nhất!</b>
        {s.mode==='chat'&&alive&&<Editor label="Nhập tin nhắn" send={v=>send('chat',v)}/>}
        {host&&<button onClick={()=>send('next')}>Bỏ phiếu ngay</button>}
      </>}
      {p==='vote'&&<>
        <small>Đã bỏ phiếu {s.voted.length}/{s.order.length}</small>
        {alive&&!s.voted.includes(me)?<Ballot key={me} {...{s,me,send,local}}/>:'Đang chờ kết quả…'}
      </>}
      {p==='guess'&&<><b>{s.names[report.i]} được đoán từ của dân thường một lần!</b>
        {me===report.i&&<Editor label="Nhập từ của dân thường (không cần dấu)" send={v=>send('guess',v)}/>}</>}
      {p==='end'&&<>
        <div className="secret"><h2>🏆 {s.win} thắng!</h2>Dân thường · {s.words[0]}<br/>Gián điệp · {s.words[1]}</div>
        {host?<button className="gold" onClick={()=>send('start')}>Chơi lại</button>:'Chờ chủ phòng chia lại bài'}
      </>}
      {s.mode==='chat'&&!!s.lines?.length&&<div className="spyLog">{[...s.lines].reverse().map(([i,t],j)=><div key={j}><b>{s.names[i]}</b> · {t}</div>)}</div>}
      {(!local||p!=='deal')&&<div className="spyPeople">{s.names.map((n,i)=><span key={i}>{!local&&i===0?'♛ ':''}{n}{!local&&i===me?' (bạn)':''}{s.out?.includes(i)?' ×':''}{s.roles?.[i]!=null?' · '+roles[s.roles[i]]:''}</span>)}</div>}
      {!local&&<small>Phòng {s.code} · Tải lại trang rồi vào lại bằng cùng trình duyệt để tiếp tục.</small>}
      <ModeButton onClick={async()=>{
        if(p==='wait')return send('leave')
        if(p==='end'||await askUser(local?'Rời màn chơi sẽ mất ván hiện tại. Tiếp tục?':'Ván vẫn tiếp tục. Hãy lưu mã phòng để vào lại. Rời màn chơi?'))resetHome()
      }}>⚙ Đổi chế độ</ModeButton>
    </>}
    {error&&<b role="status">{error}</b>}
    <details><summary>Cách chơi</summary>
      Mỗi người nhận một từ. Gián điệp nhận từ gần nghĩa và không biết vai của mình. Kẻ trắng không nhận từ. Hãy mô tả mà không đọc đáp án, thảo luận rồi chọn một người để loại. Hòa phiếu thì chơi vòng mới.
      <p>Dân thường thắng khi loại hết đối thủ. Phe gián điệp thắng khi số gián điệp và Kẻ trắng còn lại bằng hoặc nhiều hơn số dân. Kẻ trắng bị loại có 30 giây đoán đúng từ của dân để thắng riêng.</p>
      Chuyền máy khi màn hình đã che bài hoặc phiếu. Chơi trực tiếp dùng nhiều máy và nói ngoài đời. Chat online dùng tin nhắn trong phòng.
    </details>
    </section>
  </main>
}
