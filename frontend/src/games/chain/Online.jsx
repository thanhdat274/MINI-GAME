import React,{useState,useEffect,useEffectEvent,useRef} from 'react'
import {Avatar,tint,Tiles,Message} from './Widgets'
import SoundButton from '../../SoundButton'
import './online.css'
import Ranking from './Ranking'
import {Entry,Lobby} from './Lobby'
import './room-theme.css'

const seatKey = player=>JSON.stringify(['chain-room',player.type,player.name])
export function storedSeat(player) {
  try {return JSON.parse(sessionStorage.getItem(seatKey(player)))} catch {return null}
}

async function api(action,body) {
  const response=await fetch('/api/chain/'+action,{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify(body),signal:AbortSignal.timeout?.(6000)
  })
  const data=await response.json()
  if (!response.ok) throw Object.assign(new Error(data.error || 'Máy chủ chưa hỗ trợ phòng Nối từ.'),{status:response.status})
  return data
}

export default function Online({player,sound,lexicon,exit,initialCount,initialLimit,invite='',language='en'}) {
  const [auth,setAuth]=useState(()=>storedSeat(player))
  const [room,setRoom]=useState(null)
  const [settings,setSettings]=useState({capacity:initialCount,limit:initialLimit,lives:2,language,privateRoom:true,membersOnly:false,speedUp:true})
  const [busy,setBusy]=useState(false)
  const [offline,setOffline]=useState(false)
  const [error,setError]=useState('')
  const [draft,setDraft]=useState('')
  const [ms,setMs]=useState(0)
  const latest=useRef(null)
  const sending=useRef(false)
  const deadline=useRef(0)
  const feed=useRef(null)
  const field=useRef(null)
  const game=room?.game
  const vi=room?.language==='vi'
  const prompt=game && (vi?game.word.split(' ')[1]:game.word.at(-1))
  const active=game?.winner===null
  const mine=active && room.seat===game.turn
  const host=room && room.host===room.seat

  function remember(value) {
    try {
      if (value) sessionStorage.setItem(seatKey(player),JSON.stringify(value))
      else sessionStorage.removeItem(seatKey(player))
    } catch {}
    setAuth(value)
    if (!value) {
      latest.current=null
      setRoom(null)
      setOffline(false)
    }
  }

  function apply(data) {
    const previous=latest.current
    if (previous && data.version<previous.version) return
    if (previous && data.game && previous.game && data.version>previous.version) {
      if (data.game.winner!==null && previous.game.winner===null)
        sound.play(data.game.winner===data.seat?'victory':'loss')
      else if (data.game.winner===null)
        sound.play(data.game.events.at(-1).seat===-1?'miss':'matchTone')
    }
    if (data.game?.turn!==previous?.game?.turn || data.game?.number!==previous?.game?.number) setDraft('')
    latest.current=data
    deadline.current=performance.now()+data.remaining
    setMs(data.remaining)
    setRoom(data)
    setError('')
  }
  const receive=useEffectEvent(data=>apply(data))

  useEffect(()=>{
    if (!auth) return
    let running=true,timer
    async function poll() {
      const version=latest.current?.version
      if (!sending.current) {
        try {
          const data=await api('state',{...auth,version})
          if (!running) return
          setOffline(false)
          if (!data.unchanged) receive(data)
          else if (version===latest.current?.version) deadline.current=performance.now()+data.remaining
        } catch(err) {
          if (!running) return
          if ([403,404].includes(err.status)) {
            remember(null)
            setError(err.message)
            return
          }
          setOffline(true)
        }
      }
      if (running) timer=setTimeout(poll,550)
    }
    poll()
    return ()=>{running=false;clearTimeout(timer)}
  },[auth])

  useEffect(()=>{
    if (!active) return
    const timer=setInterval(()=>setMs(Math.max(0,deadline.current-performance.now())),100)
    return ()=>clearInterval(timer)
  },[active])

  useEffect(()=>{
    if (mine) field.current?.focus({preventScroll:true})
    if (feed.current) feed.current.scrollTop=feed.current.scrollHeight
  },[game,draft,mine])

  async function act(action,extra={}) {
    if (sending.current) return
    if (sound.enabled) sound.prepare()
    sending.current=true
    setBusy(true)
    setError('')
    try {
      const data=await api(action,auth ? {...auth,version:room?.version,turnId:room?.turnId,word:draft,...extra} :
        {...player,...extra})
      if (action==='leave') {
        remember(null)
        setDraft('')
        return
      }
      if (!auth) remember({code:data.code,token:data.token})
      setOffline(false)
      apply(data)
    } catch(err) {
      setError(err.status ? err.message : 'Không kết nối được máy chủ. Hãy thử lại.')
      if (auth && err.status===404) remember(null)
      if (action==='answer') {sound.play('miss');field.current?.select()}
    } finally {
      setBusy(false)
      sending.current=false
    }
  }

  const notice=offline?'Mất kết nối · Đang thử lại…':error
  const labels=game?.players.map((p,i)=>({...p,label:i===room.seat?'Bạn':p.name}))
  return <main className={'chain online-chain'+(!active?' room-menu':'')}>
    <div className="chain-bar">
      {auth ? <button disabled={busy} onClick={()=>{if (!active || window.confirm('Rời phòng sẽ bỏ cuộc trong ván này.')) act('leave')}}>Rời phòng</button> :
        <button disabled={busy} onClick={exit}>← Nối từ</button>}
      <h1>{auth ? 'Phòng '+auth.code : 'Nối từ online'}</h1>
      <SoundButton sound={sound}/>
    </div>
    {!active ? <div className="online-scroll">
      {notice && <p role="alert">{notice}</p>}
      {!room ? auth ? <div className="chain-card"><p>Đang kết nối lại…</p>
        <button onClick={()=>remember(null)}>Quay lại chọn phòng</button></div> :
        <Entry value={settings} change={setSettings} act={act} api={api} initialCode={invite} guest={player.type==='guest'} busy={busy}/> :
        !game ? <Lobby room={room} act={act} busy={busy || offline} guest={player.type==='guest'}/> :
        <div className="chain-card chain-finish">
          <small>★ KẾT QUẢ · {vi?'TIẾNG VIỆT':'ENGLISH'}</small>
          <h2>{labels[game.winner].label} thắng!</h2>
          <p>{room.ranked?'Đã lưu kết quả của người chơi.':'Ván giao hữu · Cần hồ sơ khác nhau để tính hạng.'}</p>
          {labels.map((p,i)=><div className="end-row" key={i} style={tint(i)}>
            <Avatar seat={i}/><strong>{p.label}{p.bot?' · Máy':''}</strong><b>{p.score} từ · {p.points ?? p.score}đ</b>
          </div>)}
          <Ranking language={room.language} mode="room"/>
          {host ? <button className="gold-button" disabled={busy || offline} onClick={()=>act('lobby')}>↻ Mở lại phòng chờ</button> :
            <p role="status">Đang chờ chủ phòng mở lại phòng chờ…</p>}
        </div>}
    </div> : <>      <div className="word-seats" style={{'--count':labels.length}}>
        {labels.map((p,i)=><div key={i} style={tint(i)} className={'word-seat'+(!p.lives?' out':'')+(game.turn===i?' playing':'')}>
          <Avatar seat={i}/><div><strong>{p.label}{p.streak>=2 && <span className="streak-pill">🔥x{p.streak}</span>}</strong>
          <div>{p.lives?<>{p.score} từ <span>{'♥'.repeat(p.lives)}</span>{'♡'.repeat(Math.max(0,(p.maxLives ?? room.lives)-p.lives))}</>:room.names[i]?'Hết tim':'Đã rời'}</div></div>
        </div>)}
      </div>
      <div ref={feed} className="word-feed" role="log" aria-label="Lịch sử nối từ">
        {game.events.map((event,i)=><Message key={i} event={event} mine={room.seat} players={labels} lexicon={lexicon} vi={vi} latest={i===game.events.length-1}/>)}
        <div className={'word-message live'+(mine?' own':'')} style={tint(game.turn)}>
          <Avatar seat={game.turn}/>
          <div className="word-bubble">
            <div className="word-by"><strong>{labels[game.turn].label}</strong><b>⌛ {Math.ceil(ms/1000)}s</b></div>
            {vi?<strong className="vi-phrase">{mine && draft || prompt+' …'}</strong>:<Tiles word={mine && draft || prompt} highlight={!mine || !draft}/>}
            <div className="chain-time"><i style={{width:ms/((room.turnLimit || room.limit)*10)+'%',background:ms<5000?'#ff646e':'var(--accent)'}}/></div>
          </div>
        </div>
      </div>
      <form className="chain-entry" onSubmit={e=>{e.preventDefault();if(mine && ms>0 && draft)act('answer')}}>
        <div role="status">{notice || (mine?'Lượt bạn · Bắt đầu bằng '+prompt.toUpperCase():
          (labels[room.seat].lives?'':'Bạn đã hết tim · ')+'Đang chờ '+labels[game.turn].name)}</div>
        {mine && <div className="entry-row">
          <input ref={field} aria-label={vi?'Từ tiếng Việt':'Từ tiếng Anh'} value={draft} placeholder={prompt.toUpperCase()+'…'}
            autoComplete="off" spellCheck={false} maxLength={vi?45:16} readOnly={busy} onChange={e=>{setDraft(e.target.value);setError('')}}/>
          <button className="gold-button" disabled={busy || !draft || !ms}>Gửi ↑</button>
          <button type="button" disabled={busy || !ms} onClick={()=>act('skip')}>Bỏ lượt</button>
        </div>}
      </form>
    </>}
  </main>
}

