import { finishGame } from '../results'
import ModeButton from '../ModeButton'
import { askUser, showCopy } from '../ask'
import useSounds from './memory/useSounds'
import SoundButton from '../SoundButton'
import React,{useEffect,useRef,useState} from 'react'
import {post,errorText} from '../site'
import qrcode from 'qrcode-generator'
import './prism.css'
import {practice,update,levels} from './prismBot.mjs'
import {open as alwaysOpen,inTeams,mates,mixRules,switchMode,values,TARGET} from './prismRules.mjs'
import StartScreen,{Choices} from '../StartScreen'
import GameSelect from '../ui/GameSelect'
import { useCountdown } from '../useCountdown'
import { later, retryDelay } from '../later'

const paints=['#c82348','#1d5fd6','#047857','#f2b90c']
const colorNames=['Đỏ','Xanh dương','Xanh lá','Vàng']
const symbols='♥◆♣☀'
const modeNames={standard:'Luật chuẩn',quick:'Ván nhanh',friends:'Chơi với bạn bè'}
const scoringNames={win:'Tới '+TARGET+' điểm',low:'Ít điểm nhất thắng',single:'Một ván'}
const options={limit:'Số ghế',seconds:'Giây mỗi lượt',cards:'Bài mỗi người',scoring:'Tính điểm'}
const toggles={
  stack:['Cộng dồn','Bị +2 thì chồng +2, bị +4 thì chồng +4 để đẩy cả tổng cho người sau.'],
  mix:['Chồng lẫn +2 và +4','Chồng được cả hai loại lên nhau. Cần bật Cộng dồn.'],
  seven:['Lá 7 đổi bài','Đánh 7 thì đổi cả bài trên tay với một người bạn chọn.'],
  zero:['Lá 0 chuyền bài','Đánh 0 thì cả bàn chuyền bài cho người kế tiếp theo chiều đang chơi.'],
  jump:['Chen ngang','Có lá giống hệt cả màu lẫn ký hiệu thì đánh ngay khi chưa tới lượt, rồi chơi tiếp từ bạn.'],
  untilPlayable:['Rút tới khi đánh được','Không đánh thì rút liên tục đến khi gặp lá hợp lệ.'],
  force:['Bắt buộc đánh','Có lá hợp lệ thì phải đánh, không được chọn rút.'],
  replay:['Đánh lá vừa rút','Lá vừa rút hợp lệ thì được đánh ngay, hoặc giữ lại.'],
  dispute:['Thách đấu +4','Người đánh +4 còn lá cùng màu thì họ rút 4. Đoán sai thì bạn rút 6. Tắt thì +4 đánh lúc nào cũng được.'],
  shout:['Hô UNO','Quên hô mà bị bắt trước khi người sau bắt đầu lượt thì rút 2 lá.'],
  numberOut:['Không về bằng lá chức năng','Lá cuối cùng phải là lá số.']
}
const Card=React.forwardRef(function Card({x,color,i=0,...props},ref){
  const mark=x.slice(1)
  const wild=x[0]==='w'
  const tone=wild?color:x[0]
  const known=tone!==undefined&&tone!==null
  const pip=known?symbols[tone]:'✦'
  const label=(mark==='★'?'Đổi màu':mark==='↶'?'Đảo chiều':mark==='⊘'?'Cấm lượt':mark)+(known?' '+colorNames[tone].toLowerCase():'')
  return <button ref={ref} aria-label={label} className={['ps-card',mark.length>1?'ps-plus':'',wild?'ps-wild':'',tone==='3'?'ps-yellow':''].filter(Boolean).join(' ')}
    style={{'--paint':known?paints[tone]:'#17152c',animationDelay:Math.min(i,8)*45+'ms'}} {...props}>
    <small className="ps-pip" aria-hidden="true">{pip}</small>
    <span className="ps-val" aria-hidden="true">{mark}</span>
    <small className="ps-pip ps-pip-br" aria-hidden="true">{pip}</small>
  </button>
})
// Bảng luật dùng chung cho màn hình bắt đầu (đấu máy) và phòng online.
function RulePanel({mode,rules,seats=2,local,onMode,onChange}){
  const custom=mode==='friends'
  const fast=mode==='quick'
  const hidden=v=>v==='single'&&!custom&&!fast
  return <>
    {!local&&<div className="ps-actions" role="group" aria-label="Chế độ luật">
      {Object.entries(modeNames).map(([id,label])=><button type="button" key={id} aria-pressed={mode===id}
        className={mode===id?'ps-go':''} onClick={()=>onMode(id)}>{label}</button>)}
    </div>}
    <p className="ps-hint">{fast?'Chia 5 lá, 10 giây mỗi lượt, được cộng dồn +2 và +4. Sau 4 phút, ai còn ít điểm trên tay nhất thắng.':custom?'Bật tắt từng luật nhà bên dưới.':'Theo tờ luật chính thức của Mattel: 108 lá, chia 7 lá, không cộng dồn.'}</p>
    {!local&&<div className="ps-actions" role="group" aria-label="Chia đội">
      {[[false,'👤 Chơi lẻ'],[true,'👥 Đội 2–2']].map(([on,label])=><button type="button" key={label} aria-pressed={rules.teams===on} className={rules.teams===on?'ps-go':''} onClick={()=>onChange('teams',on)}>{label}</button>)}
    </div>}
    {rules.teams&&<p className="ps-hint">Bốn người, ngồi đối diện là cùng đội. Một người hết bài là cả đội thắng ván và ăn điểm bài của đội kia.</p>}
    <div className="ps-opts">{Object.keys(options).filter(k=>!(local&&rules.teams&&k==='limit')).map(k=><div key={k} className="ps-opt-item"><span>{local&&k==='limit'?'Số đối thủ':options[k]}</span>
      <GameSelect ariaLabel={local&&k==='limit'?'Số đối thủ':options[k]} className="ps-gselect"
        disabled={!custom&&(fast?k!=='limit':!alwaysOpen.includes(k))}
        value={rules[k]}
        options={values[k].filter(v=>!hidden(v)&&(k!=='limit'||v>=seats)).map(v=>[v, k==='scoring'?scoringNames[v]:k==='seconds'?v+'s':k==='cards'?v+' lá':local?v-1+' máy':String(v)])}
        onChange={v=>onChange(k,v)}/></div>)}</div>
    {custom&&<div className="ps-toggles">{Object.entries(toggles).map(([k,[name,note]])=><label key={k}>
      <input type="checkbox" disabled={k==='mix'&&!rules.stack||k==='replay'&&rules.untilPlayable} checked={k==='mix'?rules.mix&&rules.stack:k==='replay'?rules.replay||rules.untilPlayable:rules[k]}
        onChange={e=>onChange(k,e.target.checked)}/>
      <span><b>{name}</b> · {note}</span></label>)}</div>}
  </>
}
// Khách chỉ xem luật nên gọn thành vài dòng, khỏi phải cuộn trên điện thoại.
function RuleList({mode,rules}){
  const on=Object.keys(toggles).filter(k=>k==='mix'?rules.mix&&rules.stack:rules[k])
  return <ul className="ps-rule-list">
    <li><b>{modeNames[mode]}</b> · {rules.teams?'👥 Đội 2–2':'👤 Chơi lẻ'}</li>
    <li>{rules.limit} ghế · {rules.seconds}s mỗi lượt · {rules.cards} lá · {scoringNames[rules.scoring]}</li>
    {mode==='friends'&&<li>{on.length?'Luật nhà: '+on.map(k=>toggles[k][0]).join(', '):'Không bật luật nhà nào'}</li>}
  </ul>
}
function Scores({r}){
  const order=r.players.map((p,i)=>({...p,i,left:r.result?.left[i]})).sort((a,b)=>r.rules.scoring==='low'?a.score-b.score:b.score-a.score)
  return <div className="ps-scores"><table>
    <thead><tr><th>Người chơi</th>{r.result&&<th>Bài còn lại</th>}<th>Tổng điểm</th></tr></thead>
    <tbody>{order.map(p=><tr key={p.i} className={p.i===r.me?'me':undefined}>
      <td data-team={inTeams(r)?p.i%2:undefined}>{p.name}{p.i===r.me&&!r.local?' (bạn)':''}</td>{r.result&&<td>{p.left??'–'}</td>}<td>{p.score}</td></tr>)}</tbody>
  </table></div>
}
function RoomInvite({code}){
  const target=new URL('/UNO',location.origin)
  target.searchParams.set('phong',code)
  const loopback=/^(localhost|127\.|\[::1\])/.test(target.hostname)
  const local=/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)|\.local$/.test(target.hostname)
  const src=React.useMemo(()=>{
    const qr=qrcode(0,'M')
    qr.addData(target.href)
    qr.make()
    const scale=12,size=qr.getModuleCount()
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=(size+8)*scale
    const ctx=canvas.getContext('2d')
    ctx.fillStyle='white'
    ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.fillStyle='black'
    for(let y=0;y<size;y++) for(let x=0;x<size;x++){
      if(qr.isDark(y,x)) ctx.fillRect((x+4)*scale,(y+4)*scale,scale,scale)
    }
    return canvas.toDataURL()
  },[target.href])
  return <div className="ps-invite">
    {!loopback&&<img src={src} alt="Quét QR để vào thẳng phòng"/>}
    <div>
      <input className="ps-code" aria-label="Mã mời bạn" readOnly value={code} onFocus={e=>e.target.select()}/>
      {!loopback&&<a href={src} download={'Phong-'+code+'.png'}>Tải QR</a>}
    </div>
    <p className="ps-hint">{loopback?'Mở game bằng địa chỉ LAN hoặc tên miền để tạo QR cho thiết bị khác.':local?'Quét để vào thẳng phòng trên cùng mạng LAN.':'Quét QR để vào thẳng phòng. Chỉ gửi ảnh cho người bạn muốn mời.'}</p>
  </div>
}
function readSeat(key){
  try{return JSON.parse(sessionStorage.getItem(key))}catch{return null}
}
export default function Prism({player}){
  const sound=useSounds('prism')
  const key='prism:'+JSON.stringify([player.type,player.name])
  const invite=new URLSearchParams(location.search).get('phong')?.match(/^\d{6}$/)?.[0]
  const [code,setCode]=useState(invite||''),[wide]=useState(()=>innerWidth>640)
  const [seat,setSeat]=useState(()=>invite?null:readSeat(key))
  const [room,setRoom]=useState(null)
  const [rooms,setRooms]=useState([])
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const [paused,setPaused]=useState(false)
  const [sorted,setSorted]=useState(false)
  const pauseAt=useRef(0)
  // Có link mời hoặc đang giữ ghế thì vào thẳng phòng, bỏ qua màn hình bắt đầu.
  const [entered,setEntered]=useState(()=>!!invite||!!seat||new URLSearchParams(location.search).has('online'))
  const [versus,setVersus]=useState('bot')
  const [setup,setSetup]=useState(()=>{
    const first=practice()
    first.rules.limit=4
    return first
  })
  const seq=useRef(0)
  const local=useRef(null)
  function sit(next){
    try{
      if(next) sessionStorage.setItem(key,JSON.stringify(next))
      else sessionStorage.removeItem(key)
    }catch{}
    history.replaceState(null,'','/UNO')
    setSeat(next)
    if(!next) setRoom(null)
  }
  useEffect(()=>{
    if(seat?.local){
      if(paused) return
      const timer=setInterval(()=>{
        if(local.current?.phase==='play') setRoom(update(local.current,'tick'))
      },200)
      return ()=>clearInterval(timer)
    }
    if(!seat&&!entered) return
    let done=false,timer,failures=0
    async function sync(){
      const id=seq.current
      try{
        const data=await post(seat?'prism/state':'prism/list',seat)
        failures=0
        if(!done && id===seq.current){
          if(seat) setRoom(data)
          else setRooms(data.rooms)
          setError(old=>old.startsWith('Không kết nối')?'':old)
        }
      }catch(e){
        if(!done && id===seq.current){
          failures++
          if(seat && [403,404].includes(e.status)) sit(null)
          setError(errorText(e))
        }
      }
      if(!done) timer=later(sync,retryDelay(seat?650:4000,failures))
    }
    sync()
    return ()=>{done=true;timer?.()}
  },[seat,entered])
  async function act(action,body={}){
    if(busy) return
    const feedback=()=>{
      if(action==='play'||action==='draw') sound.play('flip')
    }
    ++seq.current
    if(local.current){
      if(action==='leave'){
        local.current=null
        setSeat(null)
        setRoom(null)
        setEntered(false)
      }else {
        setRoom(update(local.current,action,body))
        feedback()
      }
      return
    }
    setBusy(true)
    setError('')
    try{
      const data=await post('prism/'+action,{...seat,version:room?.version,match:room?.match,...body})
      feedback()
      if(action==='leave') sit(null)
      else{
        if(!seat) sit({code:data.code,token:data.token})
        setRoom(data)
      }
    }catch(e){setError(errorText(e))}
    finally{++seq.current;setBusy(false)}
  }
  const joined=useRef(false)
  useEffect(()=>{
    if(!invite||joined.current) return
    joined.current=true
    act('join',{code:invite})
  },[invite])
  const r=room,playing=r?.phase==='play',mine=playing&&r.me===r.turn
  useEffect(()=>{
    if(r?.local && Number.isInteger(r.result?.seat))
      finishGame('prism',mates(r,r.result.seat,r.me)?1:-1,r.match.replace(/[^a-zA-Z0-9_-]/g,'_'))
  },[r?.match,r?.result?.seat])
  const [copied,setCopied]=useState(false)
  useEffect(()=>{
    if(!copied) return
    const timer=setTimeout(()=>setCopied(false),2000)
    return ()=>clearTimeout(timer)
  },[copied])
  async function copyCode(){
    try{
      await navigator.clipboard.writeText(r.code)
      setCopied(true)
    }catch{
      showCopy('Sao chép mã phòng',r.code)
    }
  }
  const [choice,setChoice]=useState(null)
  const choosing=playing&&choice&&choice.match===r.match&&choice.turn===r.until&&r.hand.includes(choice.card)
  const handRef=useRef(null)
  const playableCount=playing ? r.playable.filter(Boolean).length : 0
  useEffect(()=>{
    const hand=handRef.current
    if(!mine || !hand || room.drawnIndex>=0 || !playableCount) return
    const cards=Array.from(hand.children).filter((_,i)=>room.playable[i])
    const bounds=hand.getBoundingClientRect()
    if(!cards.some(card=>{
      const box=card.getBoundingClientRect()
      return box.left>=bounds.left && box.right<=bounds.right
    })) cards[0]?.scrollIntoView({block:'nearest',inline:'center'})
  },[mine,room?.match,room?.turn,room?.until,playableCount])
  const lastCard=useRef(null)
  useEffect(()=>{
    if(room?.drawnIndex>=0) lastCard.current?.scrollIntoView({block:'nearest',inline:'center'})
  },[room?.drawnIndex])
  function play(card){
    const kind=card[0]==='w'?'color':card.slice(1)==='7'&&r.rules.seven&&r.hand.length>1?'target':null
    if(kind) setChoice({card,kind,match:r.match,turn:r.until})
    else act('play',{card})
  }
  function finish(body){
    setChoice(null)
    act('play',{card:choice.card,...body})
  }
  const change=(k,v)=>act('rules',{rules:{[k]:v}})
  // Ở phòng chờ, đội tính theo người được chọn cùng chủ phòng; vào ván thì ngồi xen kẽ.
  const pair=r?.pair??2
  const sideOf=i=>r.phase==='lobby'?(i===0||i===pair?0:1):i%2
  const bots=r?.botCount??0
  const humans=(r?.players.length??0)-bots
  const setBots=(count,level=r.level)=>act('bots',{count,level})
  const secsLeft=useCountdown(playing?r.until-r.now:null,r)??0
  const host=r?.me===0
  const roundLeft=useCountdown(playing&&r.endAt?r.endAt-r.now:null,r)
  function togglePause(){
    if(!r?.local||!playing) return
    setPaused(p=>{
      if(!p){ pauseAt.current=Date.now(); return true }
      const dt=Date.now()-pauseAt.current
      if(local.current){
        if(local.current.until) local.current.until+=dt
        if(local.current.endAt) local.current.endAt+=dt
      }
      return false
    })
  }
  const kbRef=useRef({})
  kbRef.current={playing,r,busy,paused,act,togglePause}
  useEffect(()=>{
    if(!playing) return
    const onKey=e=>{
      const {playing:pl,r:rm,busy:bs,paused:ps,act:doAct,togglePause:tp}=kbRef.current
      if(!pl||!rm||e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open]')||e.target.closest?.('input,select,textarea')) return
      const k=e.key.toLowerCase()
      if((k==='p'||e.code==='Escape')&&rm.local){ e.preventDefault(); tp(); return }
      if(ps||bs) return
      if(k==='d'&&rm.canDraw){ e.preventDefault(); doAct('draw') }
      else if(k==='u'&&rm.canShout){ e.preventDefault(); doAct('shout') }
      else if(k==='c'&&rm.canChallenge){ e.preventDefault(); doAct('challenge') }
    }
    window.addEventListener('keydown',onKey)
    return ()=>window.removeEventListener('keydown',onKey)
  },[playing])
  function begin(){
    if(versus==='online') return setEntered(true)
    local.current=structuredClone(setup)
    setError('')
    setPaused(false)
    setSeat({local:true})
    setRoom(update(local.current,'start'))
    setEntered(true)
  }
  async function leave(){
    if((playing||r.phase==='round')&&!await askUser('Đang chơi dở. Bỏ trận này?')) return
    act('leave')
  }
  if(!entered) return <StartScreen path="UNO" start={begin} label={versus==='online'?'🌐 Vào sảnh online':undefined}>
    <Choices title="Chế độ chơi" value={versus} onChange={setVersus} options={[['bot','🤖 Đấu máy','1–19 máy'],['online','🌐 Chơi online','Có thể thêm máy, tối đa 20 ghế']]}/>
    {versus==='bot'?<>
      <Choices title="Chia đội" value={setup.rules.teams} onChange={teams=>setSetup({...setup,rules:mixRules(setup.rules,{teams})})}
        options={[[false,'👤 Chơi lẻ','Ai cũng là đối thủ'],[true,'👥 Đội 2–2','Bạn và Máy 2 cùng đội']]}/>
      <Choices title="Kiểu ván" value={setup.mode} onChange={mode=>{const next={...setup};switchMode(next,mode);setSetup(next)}}
        options={[['standard','🏆 Cả trận','Luật chuẩn, tới '+TARGET+' điểm'],['quick','⚡ Ván nhanh','5 lá, xong trong 4 phút'],['friends','🎉 Luật nhà','Tự bật tắt từng luật']]}/>
      <Choices title="Độ khó" value={setup.level} onChange={level=>setSetup({...setup,level})} options={levels.map((name,i)=>[i,name])}/>
      <details className="ps-more">
        <summary>⚙ Tùy chỉnh bàn &amp; luật ({setup.rules.teams?'đội 2–2':setup.rules.limit - 1+' máy'} · {modeNames[setup.mode]})</summary>
        <div className="ps ps-setup"><RulePanel local mode={setup.mode} rules={setup.rules}
          onChange={(k,v)=>setSetup({...setup,rules:mixRules(setup.rules,{[k]:v})})}/></div>
      </details>
    </>:<p>Chủ phòng chọn luật chuẩn, ván nhanh hoặc bật tắt từng luật trong phòng.</p>}
  </StartScreen>
  return <main className={playing?(mine?'ps ps-live ps-mine':'ps ps-live'):'ps'}>
    <div className="ps-row">
      <div className="ps-brand">
        <SoundButton sound={sound}/>
        <strong>✦ UNO</strong>
        {r?<span className="ps-chip">{r.local?'Đấu máy · '+levels[r.level]+' · '+modeNames[r.mode]:(r.public?'Công khai':'Riêng tư')+' · '+r.code}</span>:<span className="ps-chip">Sảnh online · 2–20 người</span>}
      </div>
      {r&&<div className="ps-bar-actions">
        {roundLeft!==null&&<span className="ps-total" aria-label="Thời gian còn lại của ván">⏱ {Math.floor(roundLeft/60)}:{String(roundLeft%60).padStart(2,'0')}</span>}
        {playing&&<span className="ps-total">Bài bạn · {r.hand.length}</span>}
        {playing&&r.local&&<button className="ps-leave" onClick={togglePause}>{paused?'▶ Tiếp tục':'⏸ Dừng'}</button>}
        <ModeButton disabled={busy} onClick={leave}>{r.local?'⚙ Đổi chế độ':'Rời phòng'}</ModeButton>
      </div>}
      {!seat&&<ModeButton disabled={busy} onClick={()=>setEntered(false)}>⚙ Đổi chế độ</ModeButton>}
    </div>
    {error&&<p className="ps-alert" role="alert">{error}</p>}
    {!seat?<div className="ps-grid">
      <section className="ps-panel"><h2>Mở bàn mới</h2>
        <p>Ghép màu hoặc ký hiệu. Ai hết bài trước sẽ thắng.</p>
        <div className="ps-actions"><button disabled={busy} onClick={()=>act('create',{public:true})}>Tạo phòng công khai</button>
        <button disabled={busy} onClick={()=>act('create')}>Tạo phòng riêng</button></div>
        <p className="ps-hint">Nhập mã 6 chữ số để vào phòng riêng.</p>
        <form className="ps-join" onSubmit={e=>{e.preventDefault();act('join',{code})}}>
          <input placeholder="Mã 6 số" aria-label="Mã phòng" inputMode="numeric" value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,'').slice(0,6))}/>
          <button disabled={busy||code.length!==6}>Vào phòng</button>
        </form>
      </section>
      <section className="ps-panel"><h2>Phòng đang chờ</h2>
        {!rooms.length&&<p className="ps-hint">Chưa có phòng công khai còn ghế.</p>}
        {rooms.map(x=><button className="ps-list" key={x.code} disabled={busy} onClick={()=>act('join',{code:x.code})}>{x.host} · {x.n}/{x.capacity} · Vào →</button>)}
      </section>
    </div>:!r?<p className="ps-loading">Đang nối lại phòng…</p>:<>
      {!playing&&(r.winner||r.result)&&<section className="ps-panel ps-result">
        <h2 className="ps-winner">🏆 {r.winner?r.winner+' thắng '+(r.rules.scoring==='single'||!r.result?'ván này':'cả trận')+'!':r.result.winner+(inTeams(r)?' thắng ván ':' hết bài, thắng ván ')+r.round}</h2>
        {r.result&&<p>{r.last}. {r.rules.scoring==='low'?'Ai cũng cộng điểm bài còn trên tay. Có người chạm '+TARGET+' thì ít điểm nhất thắng.':r.rules.scoring==='single'?'':r.result.winner+' được '+r.result.gained+' điểm.'}</p>}
        {r.result&&<Scores r={r}/>}
        {r.local?<button className="ps-go ps-practice" onClick={()=>act('start')}>{r.winner?'Chơi lại':'Ván tiếp theo'}</button>
          :r.phase==='round'&&(host?<div className="ps-actions">
            <button className="ps-go" disabled={busy} onClick={()=>act('start')}>Ván tiếp theo</button>
            <button disabled={busy} onClick={async ()=>await askUser('Dừng trận và về phòng chờ?')&&act('finish')}>Dừng trận</button>
          </div>:<p className="ps-wait">Chờ chủ phòng chia ván tiếp theo</p>)}
      </section>}
      {(playing||!r.local&&r.phase==='lobby')&&<div className={r.players.length>8?'ps-people ps-many':'ps-people'} style={{'--seats':Math.min(5,r.players.length)}}>
        {r.players.map((p,i)=>{
          const active=playing&&r.turn===i
          const isMe=playing&&i===r.me
          const cls=[active?'active':'',isMe?'me':'',playing&&p.count===1?'uno':''].filter(Boolean).join(' ')
          return <span key={i} className={cls||undefined} aria-current={active?'step':undefined} title={p.name} data-team={r.rules.teams&&r.players.length===4?sideOf(i):undefined}>
            {playing&&<small>{active?'▶':''}{i+1}</small>}
            <em>{isMe?'Bạn':p.name}{playing&&!isMe&&mates(r,i,r.me)?' 🤝':''}</em>
            {playing?<b aria-label={p.count+' lá'}>{p.count}</b>:i===0?' ♛':''}
          </span>
        })}
      </div>}
      {!playing?!r.local&&r.phase==='lobby'&&<div className="ps-grid">
        <section className="ps-panel"><h2>Mời bạn · {r.players.length}/{r.rules.limit}</h2>
          <RoomInvite code={r.code}/>
          <div className="ps-bots">
            <b>{humans} người · {bots} máy · {r.rules.limit-r.players.length} ghế trống</b>
            {r.me===0?<fieldset disabled={busy}>
              <div className="ps-actions ps-step">
                <button disabled={r.players.length>=r.rules.limit} onClick={()=>setBots(bots+1)}>+ Thêm máy</button>
                <button disabled={!bots} onClick={()=>setBots(bots-1)}>− Bớt máy</button>
              </div>
              <div className="ps-opts">
                <div className="ps-opt-item"><span>Số máy</span><GameSelect ariaLabel="Số máy" className="ps-gselect" value={bots}
                  options={Array.from({length:r.rules.limit-humans+1},(_,i)=>[i,String(i)])}
                  onChange={v=>setBots(Number(v))}/></div>
                <div className="ps-opt-item"><span>Độ khó</span><GameSelect ariaLabel="Độ khó" className="ps-gselect" value={r.level}
                  options={levels.map((name,i)=>[i,name])}
                  onChange={v=>setBots(bots,Number(v))}/></div>
              </div>
            </fieldset>:bots>0&&<p className="ps-hint">Độ khó của máy · {levels[r.level]}</p>}
          </div>
          {r.rules.teams&&r.players.length===4&&(!host?<p className="ps-hint">🤝 Cùng đội với {r.players[0].name}: <b>{r.players[pair].name}</b></p>:<div className="ps-actions ps-pair" role="group" aria-label="Cùng đội với chủ phòng">
            <span className="ps-wait">Cùng đội với bạn:</span>
            {[1,2,3].map(i=><button key={i} disabled={busy} aria-pressed={pair===i} className={pair===i?'ps-go':''} onClick={()=>act('rules',{pair:i})}>{r.players[i].name}</button>)}
          </div>)}
          <div className="ps-actions"><button onClick={copyCode} aria-live="polite">{copied?'✓ Đã chép mã':'Chép mã'}</button>
          {r.me===0?<button className="ps-go" disabled={busy||r.players.length<2||r.rules.teams&&r.players.length!==4} onClick={()=>act('start')}>Bắt đầu</button>:<span className="ps-wait">Chờ chủ phòng</span>}</div>
          {r.rules.teams&&r.players.length<4?<p className="ps-hint">Đấu đội cần đủ bốn người. Mời bạn hoặc thêm máy.</p>:r.players.length<2&&<p className="ps-hint">Mời bạn hoặc thêm máy để bắt đầu.</p>}
        </section>
        {host?<details className="ps-panel ps-host-rules" open={wide}><summary><h2>Luật của bàn</h2><span>{modeNames[r.mode]} · {r.rules.teams?'Đội 2–2':'Chơi lẻ'}</span></summary>
          <fieldset disabled={busy}>
            <RulePanel mode={r.mode} rules={r.rules} seats={r.players.length} onMode={mode=>act('mode',{mode})} onChange={change}/>
          </fieldset>
        </details>:<section className="ps-panel"><h2>Luật của bàn</h2>
          <RuleList mode={r.mode} rules={r.rules}/><p className="ps-hint">Chỉ chủ phòng đổi được luật.</p>
        </section>}
      </div>:<>
        <section className="ps-table" style={{'--active-paint':r.color===null?'#7434c7':paints[r.color]}} aria-label="Bàn bài">
          <div className="ps-piles">
            <button className={r.debt?'ps-draw ps-draw-debt':'ps-draw'} disabled={!r.canDraw||busy} onClick={()=>act('draw')}>
              <span className="ps-draw-mark" aria-hidden="true">✦</span>
              <span>{r.drawnIndex>=0?(r.canDraw?'Giữ lá':'Đã rút'):r.rules.untilPlayable&&!r.debt?'Rút tiếp':'Rút '+(r.debt||1)}</span>
            </button>
            <div className="ps-discard">
              <Card key={r.match+':'+r.pileLength} x={r.top} color={r.color} disabled/>
            </div>
          </div>
          <div className="ps-turn">
            <div className="ps-turn-top">
              <b>{r.dir===1?'↻':'↺'} {mine?'Lượt bạn':'Lượt '+(r.turn+1)+' · '+r.players[r.turn].name} · {secsLeft}s</b>
            </div>
            <p>{r.drawnIndex>=0?(r.canDraw?'Đánh lá vừa rút hoặc giữ lại':'Phải đánh lá vừa rút'):r.noticeUntil>r.now?r.notice:r.last}</p>
            <div className="ps-color">Màu đang chơi: <b>{r.color===null?'chờ chọn':symbols[r.color]+' '+colorNames[r.color]}</b></div>
            {!!r.debt&&<div className="ps-debt" role="status">{r.rules.stack?'Chồng hoặc rút ':r.canChallenge?'Thách đấu hoặc rút ':'Rút '}{r.debt} lá</div>}
          </div>
          {r.canChallenge&&<button className="ps-decision" disabled={busy} onClick={()=>act('challenge')}>Thách đấu +4</button>}
          {r.catchSeats.map(i=><button key={i} className="ps-decision" disabled={busy} onClick={()=>act('catch',{seat:i})}>Bắt lỗi {r.players[i].name} quên hô UNO</button>)}
          {r.canShout&&<button className="ps-go ps-call" disabled={busy} onClick={()=>act('shout')}>
            {r.mustShout?'Quên hô! Hô UNO ngay':'Hô UNO!'}
          </button>}
          {r.reveal&&<div className="ps-reveal" role="status"><b>Bài của {r.reveal.name}</b>
            <div>{r.reveal.hand.map((x,i)=><Card key={i} x={x} disabled/>)}</div></div>}
          {(r.chooseColor||choosing)&&<div className="ps-picker" role="dialog" aria-modal="true" aria-label={choosing&&choice.kind==='target'?'Chọn người đổi bài':'Chọn màu'}>
            <div>{choosing&&choice.kind==='target'?<><b>Đổi bài với ai?</b>
              <div className="ps-targets">{r.players.map((p,i)=>i!==r.me&&<button key={i} onClick={()=>finish({target:i})}>{p.name} · {p.count} lá</button>)}</div></>
              :<><b>{choosing?'Chọn màu tiếp theo':'Lá mở đầu là ★, bạn chọn màu'}</b>
              {choosing&&choice.card==='w+4'&&r.rules.dispute&&r.matchesColor&&<p>Bạn còn lá cùng màu. Đánh +4 lúc này là sai luật, bị thách đấu thì bạn rút 4 lá.</p>}
              <div>{paints.map((paint,color)=><button key={paint} style={{background:paint,color:color===3?'#21163d':'#fff'}} aria-label={colorNames[color]}
                onClick={()=>choosing?finish({color}):act('color',{color})}>{symbols[color]}</button>)}</div></>}
              {choosing&&<button onClick={()=>setChoice(null)}>Hủy</button>}
            </div>
          </div>}
          {paused&&r.local&&<div className="ps-picker" role="dialog" aria-modal="true" aria-label="Đang tạm dừng">
            <div><b>Đang tạm dừng</b><p>Nhấn P hoặc Esc để tiếp tục ván đấu.</p><div><button className="ps-go" onClick={togglePause}>▶ Tiếp tục</button></div></div>
          </div>}
        </section>
        <section className="ps-dock" aria-label="Bài của bạn">
          <div className="ps-dock-head">
            <span>Bài của bạn · {r.hand.length} lá</span>
            <div style={{display:'flex',alignItems:'center',gap:8}}>
              <button type="button" className="ps-leave ps-sort-btn" aria-pressed={sorted} onClick={()=>setSorted(s=>!s)}>{sorted?'✓ Đã xếp bài':'⇅ Sắp xếp bài'}</button>
              <span className="ps-dock-hint">{r.canShout?'Nhớ hô UNO (U) trước khi đánh lá áp chót':mine?(playableCount ? playableCount+' lá đánh được · D rút bài' : 'Không có lá hợp lệ · D rút bài'):r.playable.includes(true)?'Có thể chen ngang!':'Đang chờ tới lượt…'}</span>
            </div>
          </div>
          <div className={'ps-hand'+(r.hand.length>10?' ps-hand-many':'')} ref={handRef} key={r.match}>{(sorted
            ? r.hand.map((_,i)=>i).sort((a,b)=>r.hand[a].localeCompare(r.hand[b]))
            : r.hand.map((_,i)=>i)
          ).map((idx,pos)=><Card key={idx} ref={idx===r.drawnIndex?lastCard:null} x={r.hand[idx]} i={pos} disabled={paused||busy||!r.playable[idx]} onClick={()=>play(r.hand[idx])}/>)}</div>
        </section>
      </>}
    </>}
    {r&&<details className="ps-rules"><summary>Điểm và luật của bàn</summary>
      {playing&&<><p>Ván {r.round} · {r.players[r.dealer]?.name} chia bài · {scoringNames[r.rules.scoring]}</p>{r.rules.scoring!=='single'&&<Scores r={r}/>}</>}
      <p><b>{modeNames[r.mode]}</b> · {r.rules.cards} lá mỗi người{r.players.length>10?' · trộn thêm bộ bài vì đông hơn 10 người':''}</p>
      {Object.entries(toggles).map(([k,[name,note]])=>r.rules[k]&&(k!=='mix'||r.rules.stack)&&<p key={k}><b>{name}</b> · {note}</p>)}
      {!r.local&&<p>Mở lại trò chơi trong cùng thẻ để nối lại. Sau 60 giây mất kết nối, ghế được giải phóng.</p>}
    </details>}
  </main>
}
