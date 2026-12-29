import React,{useEffect,useRef,useState} from 'react'
import { askUser } from '../../ask'
import {keyOf} from '../../rooms'
import {post,errorText} from '../../site'
import {read,save} from '../../storage'
import {useCountdown} from '../../useCountdown'
import { later, retryDelay } from '../../later'

const modes={
  bomb:['💣 Bom chữ','2–8 người · Bom nổ ngẫu nhiên sau 20–45 giây. Nhập từ hai tiếng có chứa tiếng yêu cầu. Không lặp từ. Bom nổ trừ một trong ba tim.'],
  paint:['🎨 Vẽ và đoán','2–8 người · Mỗi người vẽ một lượt 60 giây. Gửi hình để cả phòng đoán. Đoán đúng đầu tiên được 1 điểm. Từ 3 người, người vẽ cũng được 1 điểm.'],
  taboo:['🚫 Từ cấm','2–8 người · Mô tả trong 60 giây, tránh đáp án và 3 từ cấm. Đoán đúng được 1 điểm. Từ 3 người, người mô tả cũng được 1 điểm.'],
  steal:['⚡ Cướp đáp án','2 người · 6 câu. Mỗi lượt 20 giây, sai thì đối thủ có 5 giây cướp điểm.'],
  pvp:['⚔️ Đua đoán từ','2 người · 5 câu, 30 giây mỗi câu. Gõ đúng dấu trước để ghi điểm.'],
  spy:['🕵️ Gián điệp','3–10 người · Lần lượt mô tả từ riêng rồi bỏ phiếu, mỗi lượt 90 giây. Gián điệp thắng nếu không bị nhiều phiếu nhất hoặc hòa phiếu.'],
  pair:['💕 Tâm đầu ý hợp','2 người · Trả lời riêng 10 câu, mỗi câu 90 giây. Cùng đáp án, kể cả dấu, được 10% ăn ý.']
}

// Trình duyệt chặn bộ nhớ (chế độ riêng tư) thì vẫn chơi được, chỉ là không nhớ ghế.
const keep=code=>{
  try{code?sessionStorage.setItem(keyOf('guess'),JSON.stringify({code})):sessionStorage.removeItem(keyOf('guess'))}catch{}
}

export default function Online({own,sound,invite}){
  const key=own('online')
  const [code,setCode]=useState(()=>invite||read(key)||'')
  const [room,setRoom]=useState(null)
  const [error,warn]=useState('')
  const [connection,setConnection]=useState('')
  const [busy,lock]=useState(false)
  const [value,type]=useState('')
  const [rank,showRank]=useState(null)
  const pending=useRef(false)
  async function request(action,extra={}){
    if(pending.current) return
    pending.current=true
    lock(true);warn('')
    try{
      const data=await post('wordshow/'+action,{code,match:room?.match,version:room?.version,round:room?.round,phase:room?.phase,...extra})
      setConnection('')
      if(action==='rank'){showRank(data.rows);return}
      if(action==='leave'){keep();setRoom(null);setCode('');save(key,'');return}
      save(key,data.code);setCode(data.code);setRoom(data);if(action!=='react')type('')
      sound.play('flip')
    }catch(e){if(action==='play')sound.play('miss');warn(errorText(e))}
    finally{pending.current=false;lock(false)}
  }
  useEffect(()=>{ if(invite) request('join',{code:invite}) },[invite])
  useEffect(()=>{
    if(room?.code) keep(room.code)
  },[room?.code])
  const active=!!room
  useEffect(()=>{
    if(!active)return
    let cancelled=false,timer,failures=0
    const poll=async()=>{
      if(!pending.current)try{
        const data=await post('wordshow/state',{code})
        if(cancelled)return
        failures=0
        setConnection('')
        if(!pending.current)setRoom(prev=>prev&&prev.code===code&&prev.version<=data.version?data:prev)
      }catch(e){
        if(cancelled)return
        failures++
        setConnection(errorText(e))
        if([403,404].includes(e.status)){keep();setRoom(null);setCode('');save(key,'');return}
      }
      if(!cancelled)timer=later(poll,retryDelay(room.phase==='end'?1900:650,failures))
    }
    timer=later(poll,1200)
    return ()=>{cancelled=true;timer?.()}
  },[active,code,room?.phase])
  useEffect(()=>{
    if(room?.phase==='end') sound.play(room.winners.includes(room.seat)||room.mode==='pair'?'win':'loss',.3)
    else if(room?.mode==='bomb'&&room.round>1&&room.phase==='play') sound.play('miss')
  },[room?.phase,room?.round])
  const left=useCountdown(room?.ms,room)
  const urgent=room?.phase==='play'&&(room.hot||left!==null&&left<=5)
  useEffect(()=>{
    if(!urgent)return
    sound.play('flip')
    const id=setInterval(()=>sound.play('flip'),950)
    return ()=>clearInterval(id)
  },[urgent])
  useEffect(()=>{type('');warn('')},[room?.round,room?.turn,room?.match])
  const notice=<div role="alert">{connection||error}</div>
  if(!room)return <>
    <form onSubmit={e=>{e.preventDefault();request('join')}}>
      <input placeholder="Mã phòng 8 số" aria-label="Mã phòng" inputMode="numeric" maxLength={8} value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,''))}/>
      <button disabled={busy||code.length!==8}>Vào phòng</button>
    </form>
    {notice}
    <small>Mỗi người dùng một trình duyệt riêng. Mã phòng gần nhất được lưu để vào lại.</small>
    {Object.entries(modes).map(([id,[title,desc]])=><div className="gs-line" key={id}>
      <b>{title}</b><p>{desc}</p><button disabled={busy} onClick={()=>request('create',{mode:id})}>Tạo phòng</button>
    </div>)}
    <h3>🏆 Top 10 chiến thắng</h3>
    {['week','month','all'].map((period,i)=><button key={period} onClick={()=>request('rank',{period})}>{['Tuần này','Tháng này','Tất cả'][i]}</button>)}
    {rank&&<ol>{rank.length?rank.map((r,i)=><li key={i}>{r.name} · {r.wins} trận thắng</li>):'Chưa có trận xếp hạng.'}</ol>}
    <p>Không tính Tâm đầu ý hợp.</p>
  </>
  const {phase,seat,names,turn,mode,points,history,winners}=room
  const can=phase==='play'&&!room.sent&&(mode==='pvp'||mode==='pair'||(seat===turn?mode!=='paint':(['paint','taboo'].includes(mode)&&room.shared)))
  return <>
    <h2>{modes[mode][0]}</h2>
    <b>Mã phòng · {room.code}</b>
    <p>{modes[mode][1]}</p>
    {names.map((n,i)=><div className="gs-player" key={i}>
      <b>{mode==='bomb'&&phase==='play'&&turn===i?'💣 ':''}{n}{i===seat?' (bạn)':''}{i===0?' ♛':''}</b>
      {points&&<span>{mode==='bomb'?'❤️'.repeat(points[i])||'Đã loại':mode==='spy'?phase==='end'?points[i]+' phiếu':'':points[i]+' điểm'}</span>}{phase==='end'&&room.passes&&<small>{room.passes[i]} lần chuyền</small>}
    </div>)}
    {phase==='wait'&&(seat===0?<button className="gs-main" disabled={busy||names.length<(mode==='spy'?3:2)} onClick={()=>request('start')}>Bắt đầu</button>:<p>Chờ chủ phòng bắt đầu…</p>)}
    {room.note&&<p role="status">{room.note}</p>}
    {phase==='end'&&<h3>{winners.length?'🏆 '+winners.map(i=>names[i]).join(', '):mode==='pvp'&&!room.note.includes('rời')?'Hòa điểm':'Kết thúc'}</h3>}
    {phase==='end'&&<>
      {winners.includes(seat)&&<Confetti/>}
      {room.hard&&<p>{mode==='bomb'?'Tiếng làm nổ bom đầu tiên':'Câu khó không ai giải được'} · {room.hard}</p>}
      {mode!=='pair'&&history?.map((h,i)=><div key={i}>{i+1}. {h}</div>)}
      {!room.note.includes('đã rời phòng')&&<button disabled={busy||room.ready?.includes(seat)} onClick={()=>request('rematch')}>Phục thù · {room.ready?.length||0}/{names.length} sẵn sàng</button>}
    </>}
    {phase==='play'&&<>
      {room.react&&<p key={room.react.at} className="gs-reaction">{names[room.react.i]} {room.react.emoji}</p>}
      {['paint','taboo','steal'].includes(mode)&&<h3 className={urgent?'gs-hot':''}>{room.stolen?'Cướp điểm! ':''}{names[turn]} · {left}s</h3>}
      {room.card&&<p>Từ của bạn · <b>{room.card[0]}</b>{mode==='taboo'&&<strong> 🚫 {room.card.slice(1).join(' · ')}</strong>}</p>}
      {mode==='taboo'&&<p>{room.shared||'Đang chờ mô tả…'}</p>}
      {mode==='paint'&&<Sketch key={room.round} artist={seat===turn} shared={room.shared} busy={busy} send={value=>request('play',{value})}/>}

      {mode==='bomb'&&<div className={'gs-bomb'+(room.hot?' burning':'')}>
        <span key={turn}>💣</span><div><small>Vòng {room.round} · {room.hot?'Sắp nổ!':seat===turn?'Bạn đang giữ bom':names[turn]+' giữ bom'}</small>
        <b>Từ chứa tiếng — {room.prompt}</b></div>
        {!!room.used.length&&<small>{room.used.join(' · ')}</small>}
      </div>}
      {mode!=='bomb'&&room.prompt&&<div className="gs-line"><b>{mode==='pair'?'Câu '+room.round+'/10'+(left===null?'':' · '+left+'s'):'Câu '+room.round+' · '+left+'s'} — {room.prompt}</b></div>}
      {mode==='spy'&&<p>Đến lượt <b>{names[turn]}</b>{left!==null&&' · '+left+'s'}</p>}
      {room.sent&&<p>Đã gửi · Chờ người còn lại…</p>}
    </>}
    {room.secret&&<p>Từ riêng của bạn · <b>{room.secret}</b></p>}
    {room.clues?.map((s,i)=><div className="gs-line" key={i}>{names[i]} — {s}</div>)}
    {phase==='vote'&&left!==null&&<p>Bỏ phiếu · còn {left}s</p>}
    {phase==='vote'&&(room.sent?<p>Đã bỏ phiếu.</p>:names.map((n,i)=>i!==seat&&<button key={i} disabled={busy} onClick={()=>request('play',{value:String(i)})}>Chọn {n}</button>))}
    {can&&<form onSubmit={e=>{e.preventDefault();request('play',{value})}}>
      <input placeholder={mode==='spy'||room.card?'Mô tả từ của bạn':'Nhập đáp án'} aria-label="Câu trả lời" value={value} maxLength={80} onChange={e=>type(e.target.value)}/>
      <button className="gs-main" disabled={busy||!value.trim()}>Gửi</button>
    </form>}
    {notice}
    {phase==='play'&&<div>{['😂','🔥','👏','😱'].map(value=><button disabled={busy} key={value} onClick={()=>request('react',{value})}>{value}</button>)}</div>}
    {mode==='pair'&&history?.slice().reverse().map(([q,a,b,same])=><div key={q} className="gs-line"><b>{same?'💕':'💬'} {q}</b><p>{a} · {b}</p></div>)}
    {phase==='end'&&mode==='pair'&&history?.length===10&&<button onClick={async()=>{
      const text=names.join(' & ')+' · '+room.note+' 💕 Tâm đầu ý hợp'
      try{await navigator.clipboard.writeText(text);warn('Đã chép kết quả!')}catch{warn(text)}
    }}>Chia sẻ kết quả</button>}
    <button disabled={busy} onClick={async ()=>{if(phase==='end'||(phase==='wait'&&(seat!==0||names.length===1))||await askUser('Rời phòng sẽ kết thúc trận cho mọi người và bạn bị tính thua. Tiếp tục?'))request('leave')}}>Rời phòng</button>
  </>
}

function Sketch({artist,shared,busy,send}){
  const [path,set]=useState(()=>artist&&shared?shared:[])
  const drawing=useRef(null)
  function point(e,start){
    if(!artist||(!start&&drawing.current!==e.pointerId))return
    const rect=e.currentTarget.getBoundingClientRect()
    const clamp=n=>Math.max(0,Math.min(254,Math.round(n*254)))
    const p=1+clamp((e.clientX-rect.left)/rect.width)*255+clamp((e.clientY-rect.top)/rect.height)
    set(a=>{
      const last=a.at(-1)
      if(a.length>=159||(!start&&Math.hypot((last-p)/255,(last-1)%255-(p-1)%255)<5))return a
      return start?[...a,0,p]:[...a,p]
    })
  }
  const data=artist?path:shared||[]
  return <>
    <svg viewBox="0 0 255 255" className="gs-sketch" style={{touchAction:artist?'none':'auto'}}
      onPointerDown={e=>{if(!artist||drawing.current!==null)return;e.currentTarget.setPointerCapture(e.pointerId);drawing.current=e.pointerId;point(e,true)}}
      onPointerMove={e=>point(e,false)} onLostPointerCapture={e=>{if(drawing.current===e.pointerId)drawing.current=null}}>
      <path fill="none" stroke="#32215f" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"
        d={data.map((p,i)=>p?(data[i-1]?'L':'M')+Math.floor((p-1)/255)+' '+(p-1)%255:'').join(' ')}/>
    </svg>
    {artist&&<div><button onClick={()=>set([])}>Xóa</button><button onClick={()=>set(path.slice(0,path.lastIndexOf(0)))}>Hoàn tác</button>
    <button disabled={busy||path.length<3} onClick={()=>send(path)}>Gửi hình · {path.length}/160</button></div>}
  </>
}

export function Confetti({symbol}){
  return <div aria-hidden="true" className="gs-rain">{Array.from({length:30},(_,i)=><i key={i} style={{left:(i*37%100)+'%',animationDelay:i%9*.12+'s'}}>{symbol||'🎉⭐✨'.match(/./gu)[i%3]}</i>)}</div>
}
