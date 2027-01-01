import React,{useEffect,useRef,useState} from 'react'
import ModeButton from '../../ModeButton'
import { askUser } from '../../ask'
import {post,errorText} from '../../site'
import SoundButton from '../../SoundButton'
import {keyOf,seatOf} from '../../rooms'
import {read,save} from '../../storage'
import City,{colors} from './Board'
import Invite from '../ship/Invite'
import {current,sizeFor,startCashFor,boardSizes,startCashes,rentRule,themes} from './city.mjs'
import {pause} from './pace.mjs'
import {retryDelay} from '../../later'

// Giờ của máy chủ đổi sang giờ của máy này để đồng hồ tự đếm.
const ends=seconds=>seconds?Date.now()+seconds*1000:0
const stamp=r=>({...r,until:ends(r.seconds),trades:r.trades.map(t=>({...t,until:ends(t.seconds)}))})
// Máy chủ báo ván chưa đổi: giữ nguyên phòng, chỉ sửa giờ lệch, người online và đề nghị hết hạn.
export function merge(old,r){
  const until=ends(r.seconds),trades=old.trades.filter(t=>r.trades.includes(t.id))
  if(Math.abs(until-old.until)<1500&&trades.length===old.trades.length&&r.online.join()===old.online.join())return old
  return {...old,until,trades,online:r.online}
}
export const invitation=()=>new URLSearchParams(location.search).get('phong')
const roomPath=r=>'/co-ty-phu?phong='+r.code+'&id='+r.invite
export const lastRoom=()=>{
  try{return JSON.parse(read('typhu:last:'+keyOf('typhu')))}catch{return null}
}
const coins=n=>n.toLocaleString('vi-VN')+' xu'
// Luật phòng: chủ phòng đổi được đến khi bắt đầu, bàn tự lớn theo số người nếu để tự động.
function rulesOf(room){
  const n=Math.max(2,room.names.length),size=room.board||sizeFor(n)
  return [
    ['Bản đồ',room.theme,Object.entries(themes).map(([k,t])=>[k,t.name]),'theme'],
    ['Cỡ bàn',room.board,[[0,'Theo số người · '+sizeFor(n)+' ô'],...boardSizes.map(s=>[s,s+' ô'])],'board'],
    ['Sức chứa',room.capacity,[2,3,4,5,6,7,8,9,10].filter(c=>c>=room.names.length).map(c=>[c,c+' người']),'capacity'],
    ['Kết thúc',room.limit,[[0,'Đến khi phá sản hết'],[16,'Sau 16 vòng'],[30,'Sau 30 vòng']],'limit'],
    ['Vốn khởi đầu',room.cash,[[0,'Theo bàn · '+coins(startCashFor(size))],...startCashes.map(c=>[c,coins(c)])],'cash'],
    ['Thời gian mỗi lượt',room.turn,[[0,'Theo số người'],...[15,30,45,60].map(s=>[s,s+' giây'])],'turn'],
    ['Luật xây nhà',room.strict,[[false,'Chơi nhanh'],[true,'Cổ điển, đủ nhóm màu']],'strict'],
    !room.strict&&['Mua lại đất',room.takeover,true,'takeover'],
    ['Đấu giá',room.auction?room.sealed?2:1:0,[[1,'Công khai'],[2,'Kín'],[0,'Tắt']],'bidding'],
    ['Giao dịch',room.trade,true,'trade'],
    n>=7&&size>=60&&['Xúc xắc tốc độ',room.speed,true,'speed'],
    ['Phòng công khai',room.public,true,'public']
  ]
}
export default function Room({exit,sound,limit,capacity,sealed,speed,strict,theme,takeover}){
  const [room,set]=useState(null),[code,input]=useState(invitation()||''),[err,error]=useState(''),[busy,lock]=useState(false)
  const init=useRef(false),live=useRef(null),retry=useRef(null),changed=useRef(0)
  const storage='typhu:last:'+keyOf('typhu')
  const [offline,disconnected]=useState(false)
  const failures=useRef(0)
  function clear(){
    live.current=null
    sessionStorage.removeItem(keyOf('typhu'))
    history.replaceState(history.state,'',location.pathname)
    set(null)
  }
  async function send(action,data={}){
    const before=live.current
    if(action==='state'&&!before)return
    if(action!=='state')retry.current=null
    if(action!=='state'){lock(true);error('')}
    try{
      const got=await post('typhu/'+action,{known:before?.version,code:before?.code,token:before?.token,version:before?.version,stage:before?.game?.stage,...data})
      if(action==='leave'||action==='away'){
        if(action==='leave'||got.closed||!before.game)save(storage,'')
        clear();exit();return
      }
      if(action==='state'&&before!==live.current)return
      if(live.current&&got.version<live.current.version)return
      const r=got.unchanged?merge(before,got):stamp(got)
      if(r.version!==before?.version)changed.current=Date.now()
      live.current=r
      if(!before||before.token!==r.token){
        sessionStorage.setItem(keyOf('typhu'),JSON.stringify({code:r.code,token:r.token,invite:r.invite}))
        save(storage,JSON.stringify({code:r.code,invite:r.invite}))
        history.replaceState(history.state,'',roomPath(r))
      }
      failures.current=0
      disconnected(false)
      set(r)
      if(action==='state')error(old=>old.startsWith('Không kết nối')?'':old)
      return true
    }catch(e){
      if(action==='state'&&before!==live.current)return
      if(!e.status||e.status>=500){
        failures.current++
        disconnected(true)
        if(action==='join')retry.current=data
        return
      }
      failures.current=0
      disconnected(false)
      if([403,404].includes(e.status)){
        input("")
        if(lastRoom()?.code===(data.code||before?.code))save(storage,'')
        clear()
      }
      error(errorText(e))
    }finally{if(action!=='state')lock(false)}
  }
  async function enter(){
    const saved=seatOf('typhu')
    const invite=new URLSearchParams(location.search).get('id')
    if(saved&&(!code||saved.code===code))send('join',{code:saved.code,invite:invite??saved.invite})
    else if(code&&/^\d{6}$/.test(code)){
      if(!saved||await askUser('Rời phòng hiện tại để vào phòng được mời?')){
        if(saved)post('typhu/away',saved).catch(()=>{})
        send('join',{code,invite})
      }else send('join',{code:saved.code,invite:saved.invite})
    }
  }
  useEffect(()=>{
    if(init.current)return
    init.current=true
    enter()
  },[])
  useEffect(()=>{
    let querying=false,timer
    const refresh=async()=>{
      if(querying)return
      querying=true
      clearTimeout(timer)
      const from=Date.now()
      if(retry.current)await send('join',retry.current)
      else if(live.current)await send('state')
      querying=false
      const g=live.current?.game,now=Date.now()
      const wait=retry.current||!live.current?1200:pause({phase:g?.phase,mine:!!g&&current(g)===live.current.seat,hidden:document.hidden,changed:now-changed.current,took:now-from})
      if(!gone)timer=setTimeout(refresh,Math.max(wait,retryDelay(wait,failures.current)))
    }
    let gone=false
    const wake=()=>{if(!document.hidden)refresh()}
    // Đóng hoặc tải lại trang: báo để cả bàn không phải chờ hết giờ. Quay lại ngay thì vẫn giữ lượt.
    const hide=()=>{
      const r=live.current
      if(r?.game&&r.game.phase!=='end')post('typhu/hide',{code:r.code,token:r.token},{keepalive:true}).catch(()=>{})
    }
    timer=setTimeout(refresh,1200)
    window.addEventListener('online',refresh)
    window.addEventListener('pagehide',hide)
    document.addEventListener('visibilitychange',wake)
    return ()=>{
      gone=true;clearTimeout(timer)
      window.removeEventListener('online',refresh)
      window.removeEventListener('pagehide',hide)
      document.removeEventListener('visibilitychange',wake)
    }
  },[room?.code])
  const host=room&&room.host===room.seat
  return <main className="tc">
    <header><b>{room?'Phòng '+room.code:'Cờ tỷ phú online'}</b>
    <SoundButton sound={sound}/><ModeButton disabled={busy} onClick={async ()=>{if(!room){clear();exit()}else if(room.game?await askUser('Tạm rời và giữ ghế? Nếu bạn là người cuối cùng, phòng sẽ đóng.'):await askUser('Rời phòng chờ?'))send('away')}}>{room?(room.game?'Tạm rời':'Rời phòng'):'⚙ Đổi chế độ'}</ModeButton></header>
    {offline&&<p role="status">Mất kết nối · Đang tự kết nối lại…</p>}
    {err&&<p role="alert">{err}</p>}
    {!room?<section className="tc-card">
      <h2>Chơi cùng bạn bè</h2>
      <p>2–{capacity} người · {limit?limit+' vòng':'Đến khi còn 1 người'}</p>
      <button className="primary" disabled={busy} onClick={()=>send('create',{limit,capacity,sealed,speed,strict,theme,takeover})}>Tạo phòng riêng</button>
      <button disabled={busy} onClick={()=>send('create',{limit,capacity,sealed,speed,strict,theme,takeover,public:true})}>Tạo phòng công khai</button>
      <hr/>
      <form onSubmit={e=>{e.preventDefault();send('join',{code})}}>
        <input aria-label="Mã phòng" placeholder="Mã phòng 6 số" inputMode="numeric" value={code} onChange={e=>input(e.target.value.replace(/\D/g,'').slice(0,6))}/>
        <button disabled={busy||code.length!==6}>Vào phòng</button>
      </form>
    </section>:!room.game?<section className="tc-card tc-lobby">
      <Invite path="co-ty-phu" code={room.code} invite={room.invite} host={room.host} me={room.seat} size={room.capacity} busy={busy}
        people={room.names.map((name,j)=>({name,bot:room.bots[j],off:!room.bots[j]&&!room.online[j]}))}
        rules={rulesOf(room)} change={host?patch=>send('config',patch):undefined}
        note={rentRule(Math.max(2,room.names.length),room.speed,room.limit,room.strict)}/>
      {host&&<div className="tc-row">
        <button disabled={busy||room.names.length>=room.capacity} onClick={()=>send('bot',{op:'add'})}>+ Thêm máy</button>
        <button disabled={busy||!room.bots.includes(true)} onClick={()=>send('bot',{op:'remove'})}>− Bớt máy</button>
      </div>}
      {host?<button className="primary" disabled={busy||room.names.length<2} onClick={()=>send('start')}>Bắt đầu ván</button>:<p>Chờ chủ phòng bắt đầu</p>}
      {host&&<p>Cứ sang ứng dụng khác gửi link, phòng chờ được giữ 10 phút.</p>}
    </section>:<City room={room} busy={busy} send={send} sound={sound}/>}
    {room?.game&&<details className="tc-card"><summary>Link phòng và cách quay lại</summary>
      <Invite path="co-ty-phu" code={room.code} invite={room.invite}/>
      <p>Mở lại link trên cùng trình duyệt để về đúng ghế. Nếu tất cả mất kết nối, phòng chờ 3 phút. Khi người cuối cùng chủ động rời, phòng đóng ngay.</p>
      <button disabled={busy} onClick={async ()=>{if(await askUser('Bỏ ghế vĩnh viễn trong ván này?'))send('leave')}}>Bỏ cuộc và rời phòng</button>
    </details>}
  </main>
}
