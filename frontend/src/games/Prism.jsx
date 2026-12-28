import React,{useEffect,useRef,useState} from 'react'
import {post,errorText} from '../site'
import qrcode from 'qrcode-generator'
import './prism.css'

const paints=['#c82348','#1d5fd6','#047857','#7434c7','#b45309']
const symbols='♥◆♣☾☀'
const options={limit:['Số ghế',Array.from({length:19},(_,i)=>i+2)],cards:['Bài mỗi người',[4,6,8]],seconds:['Giây mỗi lượt',[10,20,30,45]]}
const toggles={echo:'Trùng ký hiệu khác màu được thêm lượt (trừ lá phạt và cấm lượt)',reverse:'↶ Đảo chiều',stars:'★ Đánh tự do, đổi sang màu của lá sao',
  plus2:'+2 · Người kế tiếp rút 2 lá và mất lượt',
  plus4:'+4 · Người kế tiếp rút 4 lá và mất lượt',
  skip:'⊘ Cấm người kế tiếp đánh một lượt',
  stack:'Cộng dồn · Chồng +2 hoặc +4 bất kỳ màu, hoặc rút cả tổng và mất lượt',
  shout:'Hô UNO trong 5 giây khi còn 1 lá, quên hô rút 2 lá'
}
function Card({x,i=0,...props}){
  const mark=x.slice(1)
  return <button className={x.length>2?'ps-card ps-plus':'ps-card'} style={{'--paint':paints[x[0]],animationDelay:Math.min(i,8)*45+'ms'}} {...props}>
    <small className="ps-pip">{symbols[x[0]]}</small>
    <span className="ps-val">{mark}</span>
    <small className="ps-pip ps-pip-br" aria-hidden="true">{symbols[x[0]]}</small>
  </button>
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
export default function Prism({player}){
  const key='prism:'+JSON.stringify([player.type,player.name])
  const invite=new URLSearchParams(location.search).get('phong')?.match(/^\d{6}$/)?.[0]
  const [code,setCode]=useState(invite||'')
  const [seat,setSeat]=useState(()=>invite?null:JSON.parse(sessionStorage.getItem(key)||'null'))
  const [room,setRoom]=useState(null)
  const [rooms,setRooms]=useState([])
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const seq=useRef(0)
  function sit(next){
    if(next) sessionStorage.setItem(key,JSON.stringify(next))
    else sessionStorage.removeItem(key)
    history.replaceState(null,'','/UNO')
    setSeat(next)
    if(!next) setRoom(null)
  }
  useEffect(()=>{
    let done=false,timer
    async function sync(){
      const id=seq.current
      try{
        const data=await post(seat?'prism/state':'prism/list',seat)
        if(!done && id===seq.current){
          if(seat) setRoom(data)
          else setRooms(data.rooms)
          setError(old=>old.startsWith('Không kết nối')?'':old)
        }
      }catch(e){
        if(!done && id===seq.current){
          if(seat && [403,404].includes(e.status)) sit(null)
          setError(errorText(e))
        }
      }
      if(!done) timer=setTimeout(sync,seat?650:4000)
    }
    sync()
    return ()=>{done=true;clearTimeout(timer)}
  },[seat])
  async function act(action,body={}){
    if(busy) return
    ++seq.current
    setBusy(true)
    setError('')
    try{
      const data=await post('prism/'+action,{...seat,version:room?.version,...body})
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
      window.prompt('Sao chép mã phòng',r.code)
    }
  }
  const change=(k,v)=>act('rules',{rules:{...r.rules,[k]:v}})
  const secsLeft=playing?Math.max(0,Math.ceil((r.until-r.now)/1000)):0
  const callSecs=playing&&r.callBy?Math.max(1,Math.ceil((r.callBy-r.now)/1000)):0
  return <main className={playing?(mine?'ps ps-live ps-mine':'ps ps-live'):'ps'}>
    <div className="ps-row">
      <div className="ps-brand">
        <strong>✦ UNO</strong>
        {r?<span className="ps-chip">{r.public?'Công khai':'Riêng tư'} · {r.code}</span>:<span className="ps-chip">Online · 2–20 người</span>}
      </div>
      {r&&<div className="ps-bar-actions">
        {playing&&<span className="ps-total">Bài bạn · {r.hand.length}</span>}
        <button className="ps-leave" disabled={busy} onClick={()=>act('leave')}>Rời phòng</button>
      </div>}
    </div>
    {error&&<p className="ps-alert" role="alert">{error}</p>}
    {!seat?<div className="ps-grid">
      <section className="ps-panel"><h2>Mở bàn mới</h2>
        <p>Ghép màu hoặc ký hiệu. Ai hết bài trước sẽ thắng.</p>
        <div className="ps-actions"><button className="ps-go" disabled={busy} onClick={()=>act('create',{public:true})}>Tạo phòng công khai</button>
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
      {r.winner&&<h2 className="ps-winner">🏆 {r.winner} thắng ván vừa rồi!</h2>}
      <div className="ps-people" style={{'--seats':Math.min(5,r.players.length)}}>
        {r.players.map((p,i)=>{
          const active=playing&&r.turn===i
          const isMe=playing&&i===r.me
          const cls=[active?'active':'',isMe?'me':'',playing&&p.count===1?'uno':''].filter(Boolean).join(' ')
          return <span key={i} className={cls||undefined} aria-current={active?'step':undefined} title={p.name}>
            {playing&&<small>{active?'▶':''}{i+1}</small>}
            <em>{isMe?'Bạn':p.name}</em>
            {playing?<b aria-label={p.count+' lá'}>{p.count}</b>:i===0?' ♛':''}
          </span>
        })}
      </div>
      {!playing?<div className="ps-grid">
        <section className="ps-panel"><h2>Mời bạn · {r.players.length}/{r.rules.limit}</h2>
          <RoomInvite code={r.code}/>
          <div className="ps-actions"><button onClick={copyCode} aria-live="polite">{copied?'✓ Đã chép mã':'Chép mã'}</button>
          {r.me===0?<button className="ps-go" disabled={busy||r.players.length<2} onClick={()=>act('start')}>Bắt đầu</button>:<span className="ps-wait">Chờ chủ phòng</span>}</div>
          {r.players.length<2&&<p className="ps-hint">Cần thêm ít nhất một người.</p>}
        </section>
        <section className="ps-panel"><h2>Luật của bàn</h2>
          <fieldset disabled={busy||r.me!==0}>
            <div className="ps-opts">{Object.entries(options).map(([k,[label,values]])=><label key={k}><span>{label}</span><select name={k} className={k==='limit'?'ps-select ps-select-grid':'ps-select'} value={r.rules[k]} onChange={e=>change(k,+e.target.value)}>{values.filter(v=>k!=='limit'||v>=r.players.length).map(v=><option key={v} value={v}>{k==='seconds'?v+'s':k==='cards'?v+' lá':v}</option>)}</select></label>)}</div>
            <div className="ps-toggles">{Object.entries(toggles).map(([k,label])=><label key={k}><input type="checkbox" checked={r.rules[k]} onChange={e=>change(k,e.target.checked)}/> <span>{label}</span></label>)}</div>
          </fieldset>
        </section>
      </div>:<>
        <section className="ps-table" style={{'--active-paint':paints[r.top[0]]}} aria-label="Bàn bài">
          <div className="ps-piles">
            <button className={r.debt?'ps-draw ps-draw-debt':'ps-draw'} disabled={!mine||busy} onClick={()=>act('draw')}>
              <span className="ps-draw-mark" aria-hidden="true">✦</span>
              <span>Rút {r.debt||1}</span>
            </button>
            <div className="ps-discard">
              <Card key={r.match+':'+r.pileLength} x={r.top} disabled/>
            </div>
          </div>
          <div className="ps-turn">
            <div className="ps-turn-top">
              <b>{r.dir===1?'↻':'↺'} {mine?'Lượt bạn':'Lượt '+(r.turn+1)+' · '+r.players[r.turn].name} · {secsLeft}s</b>
            </div>
            <p>{r.noticeUntil>r.now?r.notice:r.last}</p>
            {!!r.debt&&<div className="ps-debt" role="status">Chồng lá phạt hoặc rút {r.debt} lá</div>}
          </div>
          {r.callBy&&<button className="ps-go ps-call" disabled={busy} onClick={()=>act('shout',{match:r.match})}>
            Hô UNO! · {callSecs}s
          </button>}
        </section>
        <section className="ps-dock" aria-label="Bài của bạn">
          <div className="ps-dock-head">
            <span>Bài của bạn · {r.hand.length} lá</span>
            <span className="ps-dock-hint">{r.callBy?'Bấm Hô UNO ngay!':mine?'Chọn lá sáng viền để đánh':'Đang chờ tới lượt…'}</span>
          </div>
          <div className="ps-hand" key={r.match}>{r.hand.map((x,i)=><Card key={i} x={x} i={i} disabled={busy||!mine||!!r.callBy||!r.playable[i]} onClick={()=>act('play',{card:x})}/>)}</div>
        </section>
      </>}
    </>}
    <details className="ps-rules"><summary>Cách chơi</summary>
      <p>Đánh cùng màu hoặc cùng ký hiệu ở giữa lá bài. Bạn cũng có thể rút một lá rồi nhường lượt. Hết giờ sẽ tự rút. Hết bài trước là thắng.</p>
      {Object.entries(toggles).map(([k,label])=>(!r||r.rules[k])&&<p key={k}>{label}</p>)}
      <p>Mở lại trò chơi trong cùng thẻ để nối lại. Sau 60 giây mất kết nối, ghế được giải phóng.</p>
    </details>
  </main>
}
