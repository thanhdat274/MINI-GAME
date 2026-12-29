import React,{useEffect,useState,useRef} from 'react'
import { askUser } from '../ask'
import {post,errorText,getPlayer} from '../site'
import {titles,Cards,Pieces} from './CupBoards'
import './arena.css'

const storage=()=> 'my-cups:'+getPlayer().type+':'+getPlayer().name
function recent(){
  try{return JSON.parse(localStorage.getItem(storage()))||[]}catch{return []}
}
function Board({cup,table,run,busy}){
  const g=cup.games[table]
  const [step,setStep]=useState(null)
  const [auto,setAuto]=useState(false)
  const end=g.winner!=null||g.draw
  const moves=g.moves.slice(0,step??g.moves.length)
  const cells=Array(225).fill('')
  if(cup.kind==='caro')moves.forEach((index,i)=>cells[index]=i%2?'O':'X')
  const send=body=>run('move',{table,ply:g.moves.length,...body})
  const current=g.seats[cup.kind==='prism'?(g.moves.at(-1)||g.initial).turn:g.moves.length%2]
  const [a,b]={caro:['X','O'],chess:['Trắng','Đen'],xiangqi:['Đỏ','Đen'],prism:['A','B']}[cup.kind]
  const play=!end && current===cup.seat
  useEffect(()=>{
    if(!auto)return
    if(step>=g.moves.length){setAuto(false);return}
    const t=setTimeout(()=>setStep(step+1),650)
    return ()=>clearTimeout(t)
  },[step,auto,g.moves.length])
  return <div className="duel">
    <h2>{a} · {cup.names[g.seats[0]]} — {b} · {cup.names[g.seats[1]]}</h2>
    <p>{g.draw?'Hòa · Đấu lại ở bàn mới':end?'🏆 '+cup.names[g.winner]+' thắng'+(g.timeout?' do đối thủ hết giờ':''):
      (play?'Đến lượt bạn':'Lượt của '+cup.names[current])+' · '+Math.max(0,Math.ceil((g.until-cup.now)/1000))+' giây'}</p>
    {cup.kind==='prism'?<Cards g={g} send={send} step={moves.length} busy={busy}/>:g.boards?
      <Pieces g={g} kind={cup.kind} send={send} busy={busy} step={moves.length} flip={g.seats[1]===cup.seat}/>:
    <div className="duel-board">{cells.map((v,i)=><button key={i} data-mark={v} className={i===moves.at(-1)?'last':''}
      aria-label={'Ô '+(i+1)+(v?' '+v:'')} disabled={!play||!!v||busy}
      onClick={()=>run('move',{table,index:i,ply:g.moves.length})}>{v}</button>)}</div>}
    {end && <div className="arena-row">
      <button onClick={()=>{if(!auto)setStep(0);setAuto(!auto)}}>{auto?'Dừng':'Xem lại'}</button>
      <input type="range" min="0" max={g.moves.length} value={moves.length} aria-label="Nước đi" onChange={e=>{setAuto(false);setStep(+e.target.value)}}/>
      <b>{moves.length}/{g.moves.length}</b>
    </div>}
  </div>
}

export default function Arena(){
  const [kind,setKind]=useState('caro')
  const [ranking,setRanking]=useState([])
  const [newTitle,setNewTitle]=useState('')
  const [guild,setGuild]=useState()
  const [cup,setCup]=useState()
  const [title,setTitle]=useState('')
  const [code,setCode]=useState('')
  const [invite,setInvite]=useState('')
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const [selected,select]=useState(null)
  const seq=useRef(0)
  const [muted,mute]=useState(false)
  async function run(action,body={},silent=false){
    const key=++seq.current
    if(!silent){setBusy(true);setError('')}
    try{
      const next=await post('arena/'+action,{code:cup?.code,...body})
      if(key!==seq.current)return
      if('guild' in next){setGuild(next.guild);setRanking(next.ranking);setNewTitle('')}
      else {
        setCup(next)
        if(!silent && ['create','view','join'].includes(action)){
          select(null)
          try{localStorage.setItem(storage(),JSON.stringify([next.code,...recent().filter(c=>c!==next.code)].slice(0,8)))}catch{}
        }
      }
    }catch(e){if(key===seq.current)setError(errorText(e))}
    finally{if(!silent)setBusy(false)}
  }
  useEffect(()=>{run('guild')},[])
  useEffect(()=>{
    if(!cup||busy)return
    const t=setInterval(()=>{if(!document.hidden)run('view',{},true)},cup.champion!=null?10000:2500)
    return ()=>clearInterval(t)
  },[cup,busy])
  const table=selected??cup?.games.findLastIndex(g=>g.seats.includes(cup.seat)&&g.winner==null&&!g.draw)
  const admin=guild?.players.some(p=>p.mine&&p.leader)
  const field=(value,set,label)=><input placeholder={label} aria-label={label} value={value} inputMode="numeric" maxLength={8} onChange={e=>set(e.target.value.replace(/\D/g,''))}/>
  return <main className="site arena">
    <h1>Đấu trường</h1>
    {error&&<p role="alert">{error}</p>}
    {!cup?<div className="arena-grid">
      <section className="site-card">
        <h2>🏆 Cúp loại trực tiếp</h2>
        <div className="arena-row cup-types">{Object.entries(titles).map(([id,text])=><button key={id} aria-pressed={kind===id} onClick={()=>setKind(id)}>{text}</button>)}</div>
        {kind==='prism'&&<p>Đấu tay đôi, ai hết bài trước thắng. Khán giả chỉ thấy lá đã đánh và số bài mỗi bên.</p>}
        <p>2, 4 hoặc 8 người · 2 phút mỗi nước. Thắng đi tiếp, hòa đấu lại. Hết giờ bị loại, không tính điểm hạng cho ván hết giờ.</p>
        <button className="primary" disabled={busy} onClick={()=>run('create',{kind})}>Tạo giải</button>
        <div className="arena-row">{field(code,setCode,'Mã giải 8 số')}
          <button disabled={busy||code.length!==8} onClick={()=>run('view',{code})}>Vào xem</button></div>
        <p>Nhập mã để xem hoặc đăng ký trước khi giải bắt đầu. Bản ghi được giữ 7 ngày sau hoạt động cuối.</p>
        {recent().length>0&&<><h3>Giải gần đây</h3><div className="arena-row">{recent().map(c=><button key={c} disabled={busy} onClick={()=>run('view',{code:c})}>{c}</button>)}</div></>}
      </section>
      <section className="site-card">
        <h2>🛡️ {guild?.title||'Bang hội'}</h2>
        {guild===undefined?<p>Đang tải…</p>:!guild?<><p>Lập bang hoặc nhập mã để cùng tối đa 30 thành viên tích lũy sao mỗi tuần.</p>
          <div className="arena-row"><input placeholder="Tên bang" aria-label="Tên bang" value={title} maxLength={24} onChange={e=>setTitle(e.target.value)}/>
          <button disabled={busy||!title.trim()} onClick={()=>run('found',{title})}>Lập bang</button></div>
          <div className="arena-row">{field(invite,setInvite,'Mã bang 8 số')}<button disabled={busy||invite.length!==8} onClick={()=>run('enlist',{code:invite})}>Gia nhập</button></div></>:
        <><strong>Mã bang · {guild.club}</strong>
          <p>Ít nhất 2 người cùng đóng góp. Mỗi thành viên chơi xong một ván online có đối thủ được tính một lượt. Mở trang này trong tuần để nhận sao nếu bạn đã góp lượt.</p>
          {guild.goals.map(g=><div key={g.goal}><b>{Math.min(guild.total,g.goal)}/{g.goal} lượt · {g.done?'✓ Đã nhận':'+'} {g.stars} ⭐</b><progress max={g.goal} value={guild.total}/></div>)}
          <h3>{guild.contributors}/{guild.players.length} người đã góp lượt</h3>
          {admin&&<div className="arena-row"><input placeholder="Tên bang mới" value={newTitle} maxLength={24} onChange={e=>setNewTitle(e.target.value)}/>
            <button disabled={busy||!newTitle.trim()} onClick={()=>run('rename',{title:newTitle})}>Đổi tên</button></div>}
          {guild.players.map(p=><div className="arena-row" key={p.slot}>
            <b>{!!p.leader&&'👑 '}{p.name}{p.mine?' (bạn)':''} · {p.games} lượt</b>
            {admin&&!p.mine&&<>
              <button disabled={busy} onClick={async ()=>await askUser('Chuyển quyền bang chủ cho '+p.name+'?')&&run('transfer',{slot:p.slot})}>Trao quyền</button>
              <button disabled={busy} onClick={async ()=>await askUser('Loại '+p.name+' và chặn gia nhập lại?')&&run('kick',{slot:p.slot})}>Loại</button>
            </>}
          </div>)}
          <div className="arena-row"><button disabled={busy} onClick={()=>run('guild')}>Cập nhật</button>
          <button disabled={busy} onClick={async ()=>await askUser('Rời bang và ngừng đóng góp lượt cho bang này?')&&run('quit')}>Rời bang</button></div></>}
      </section>
      <section className="site-card club-top"><h2>🏅 Bảng xếp hạng bang tuần này</h2>
        <p>Xếp theo lượt đóng góp, sau đó theo số người góp lượt. Tuần mới bắt đầu lúc 0 giờ thứ Hai, giờ Việt Nam.</p>
        {!ranking.length&&<p>Chưa có lượt đóng góp trong tuần.</p>}
        {ranking.map((r,i)=><div className="club-line" key={i}><strong>#{r.place}</strong><span>{r.title}{r.mine?' (bang bạn)':''}<small>{r.contributors}/{r.members} thành viên đóng góp</small></span><b>{r.games} lượt</b></div>)}
      </section>
    </div>:<>
      <div className="arena-row"><span>{titles[cup.kind]}</span><b>Mã giải · {cup.code}</b>
        <button disabled={busy} onClick={()=>{seq.current++;setCup(null);setError('');run('guild')}}>Về đấu trường</button></div>
      <div className="arena-grid">
        <section className="site-card">
          {cup.champion!=null&&<h2>🏆 Vô địch · {cup.names[cup.champion]}</h2>}
          {!cup.games.length?<><h2>Phòng chờ · {cup.names.length}/8</h2>
            <p>{cup.names.join(' · ')}</p><p>Gửi mã giải cho bạn bè. Chủ giải có thể bắt đầu khi đủ 2, 4 hoặc 8 người.</p>
            {cup.seat<0&&<button disabled={busy} onClick={()=>run('join')}>Đăng ký thi đấu</button>}
            {cup.seat===0&&<button disabled={busy||![2,4,8].includes(cup.names.length)} onClick={()=>run('start')}>Bắt đầu giải</button>}</>:
            <Board key={Math.max(0,table)} cup={cup} table={Math.max(0,table)} busy={busy} run={run}/>}
        </section>
        <section className="site-card">
          <h2>{cup.seat<0?'👀 Khán giả':'🎮 '+cup.names[cup.seat]}</h2>
          {cup.games.map((g,i)=><button className="arena-table" key={i} aria-pressed={i===Math.max(0,table)} onClick={()=>select(i)}>
            Vòng {g.round} · {g.seats.map(n=>cup.names[n]).join(' – ')} {g.winner!=null?'✓ '+cup.names[g.winner]:g.draw?'Hòa':'●'}</button>)}
          <div className="arena-row"><b>Chat nhanh</b><button onClick={()=>mute(!muted)}>{muted?'Hiện chat':'Ẩn chat'}</button></div>
          {!muted&&<><div className="arena-log" aria-live="polite">{cup.chat.slice(-5).map((m,i)=><p key={i}><b>{m.name}</b> {m.text}</p>)}</div>
            <div className="arena-row">{cup.phrases.map(text=><button disabled={busy} key={text} onClick={()=>run('say',{text})}>{text}</button>)}</div></>}
        </section>
      </div>
    </>}
  </main>
}
