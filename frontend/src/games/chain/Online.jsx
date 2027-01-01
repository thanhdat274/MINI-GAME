import {useLexicon} from './useLexicon'
import ModeButton from '../../ModeButton'
import {lettersFor} from './game.mjs'
import { askUser } from '../../ask'
import React,{useState,useEffect,useEffectEvent,useRef} from 'react'
import {isWinner,canChop} from './game.mjs'
import TimeBar from '../../TimeBar'
import { useCountdown } from '../../useCountdown'
import {Avatar,tint,Tiles,Message,ReportWord} from './Widgets'
import SoundButton from '../../SoundButton'
import './online.css'
import Ranking from './Ranking'
import {Entry,Lobby} from './Lobby'
import { later, retryDelay } from '../../later'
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
  if (!response.ok) throw Object.assign(new Error(data.error || 'Máy chủ chưa hỗ trợ phòng Nối từ.'),{status:response.status,missing:data.missing})
  return data
}

const emotes=['😂','😱','🔥','👏','😭','🤔']
// Placings of a finished match: race by points, team by side.
function standings(game,labels) {
  const rows=labels.map((p,i)=>({...p,i,won:isWinner(game,i)}))
  return rows.sort((a,b)=>b.won-a.won || (game.mode==='race' ? b.points-a.points : 0))
}

export default function Online({player,sound,exit,initialCount,initialLimit,invite='',language='en'}) {
  const [auth,setAuth]=useState(()=>storedSeat(player))
  const [room,setRoom]=useState(null)
  const [settings,setSettings]=useState({capacity:initialCount,limit:initialLimit,lives:2,language,mode:'classic',privateRoom:true,speedUp:true})
  const [busy,setBusy]=useState(false)
  const [offline,setOffline]=useState(false)
  const [error,setError]=useState('')
  const [missing,setMissing]=useState('')
  const [draft,setDraft]=useState('')
  const [clock,setClock]=useState({ms:0,end:0})
  const latest=useRef(null)
  const sending=useRef(false)
  const feed=useRef(null)
  const field=useRef(null)
  const game=room?.game
  const vi=room?.language==='vi'
  const {lexicon}=useLexicon(vi ? '' : lettersFor(game))
  const prompt=game && (vi?game.word.split(' ')[1]:game.word.at(-1))
  const active=game?.winner===null
  const race=game?.mode==='race'
  const team=game?.mode==='team'
  const coop=game?.mode==='coop'
  const watching=room?.seat===-1
  const answer=race && game.answers.find(a=>a.seat===room.seat)
  const alive=!watching && !!game?.players[room.seat]?.lives
  const mine=active && (race ? alive && !answer : room.seat===game.turn)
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
        sound.play(data.seat<0 || isWinner(data.game,data.seat)?'victory':'loss')
      else if (data.game.winner===null && data.game.events.length!==previous.game.events.length)
        sound.play(data.game.events.at(-1).seat===-1?'miss':'matchTone')
    }
    if (data.game?.turn!==previous?.game?.turn || data.game?.number!==previous?.game?.number) setDraft('')
    latest.current=data
    tick(data.remaining)
    setRoom(data)
    if (data.turnId!==previous?.turnId) {
      setError('')
      setMissing('')
    }
  }
  // Lệch ít do mạng thì giữ đồng hồ đang chạy, khỏi vẽ lại cả phòng mỗi lần hỏi máy chủ.
  function tick(remaining) {
    const end=performance.now()+remaining
    setClock(old=>Math.abs(end-old.end)<250?old:{ms:remaining,end})
  }
  const receive=useEffectEvent(data=>apply(data))
  const refresh=useEffectEvent(({emotes,watchers})=>setRoom(old=>{
    if (!old || !emotes || JSON.stringify([old.emotes,old.watchers])===JSON.stringify([emotes,watchers])) return old
    return latest.current={...old,emotes,watchers}
  }))

  useEffect(()=>{
    if (!auth) return
    let running=true,timer,failures=0
    async function poll() {
      const version=latest.current?.version
      if (!sending.current) {
        try {
          const data=await api('state',{...auth,version})
          if (!running) return
          failures=0
          setOffline(false)
          if (!data.unchanged) receive(data)
          else if (version===latest.current?.version) {
            tick(data.remaining)
            refresh(data)
          }
        } catch(err) {
          if (!running) return
          failures++
          if ([403,404].includes(err.status)) {
            remember(null)
            setError(err.message)
            return
          }
          setOffline(true)
        }
      }
      if (running) timer=later(poll,retryDelay(550,failures))
    }
    poll()
    return ()=>{running=false;timer?.()}
  },[auth])

  const seconds=useCountdown(active?clock.ms:null,clock) ?? 0

  useEffect(()=>{
    if (mine) field.current?.focus({preventScroll:true})
    if (feed.current) feed.current.scrollTop=feed.current.scrollHeight
  },[game,draft,mine])

  async function act(action,extra={}) {
    if (sending.current) return
    if (sound.enabled) sound.prepare()
    sending.current=true
    setBusy(true)
    if (action!=='emote') {
      setError('')
      setMissing('')
    }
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
      if (['answer','skip'].includes(action)) setDraft('')
    } catch(err) {
      setMissing(err.missing || '')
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
  return <main className={'chain online-chain'+(!active?' room-menu':'')} onClickCapture={sound.enabled ? sound.prepare : undefined}>
    <div className="chain-head">
      <div className="chain-title-block">
        <small>✦ TỪ VỰNG · PHÒNG CHƠI ONLINE</small>
        <h1>{auth ? 'Phòng '+auth.code : 'Nối từ'}</h1>
      </div>
      <div className="chain-head-actions">
        <SoundButton sound={sound}/>
        {auth ? <ModeButton disabled={busy} onClick={async ()=>{if (!active || watching || await askUser('Rời phòng sẽ bỏ cuộc trong ván này.')) act('leave')}}>{watching?'Thôi xem':'Rời phòng'}</ModeButton> :
          <ModeButton disabled={busy} onClick={exit}>⚙ Đổi chế độ</ModeButton>}
      </div>
    </div>
    {!active ? <div className="online-scroll">
      {notice && <p role="alert">{notice}</p>}
      {!room ? auth ? <div className="chain-card"><p>Đang kết nối lại…</p>
        <button onClick={()=>remember(null)}>Quay lại chọn phòng</button></div> :
        <Entry value={settings} change={setSettings} act={act} api={api} initialCode={invite} busy={busy}/> :
        !game ? <Lobby room={room} act={act} busy={busy || offline}/> :
        <div className="chain-card chain-finish">
          <small>★ KẾT QUẢ · {vi?'TIẾNG VIỆT':'ENGLISH'}</small>
          <h2>{coop?(game.winner==='coop'?`🎉 Cả nhóm thắng (${game.coopWords}/${game.coopGoal} từ)!`:`💔 Hết tim chung (${game.coopWords}/${game.coopGoal} từ)`):(team?(game.winner%2?'🔵 Đội Xanh thắng!':'🔴 Đội Đỏ thắng!'):game.winner<0?'Hòa · Chưa ai ghi điểm':labels[game.winner].label+' thắng!')}</h2>
          <p>{room.ranked?'Đã lưu kết quả của người chơi.':'Ván giao hữu · Cần hồ sơ khác nhau để tính hạng.'}</p>
          {standings(game,labels).map((p,place)=><div className="end-row" key={p.i} style={tint(p.i)}>
            <Avatar seat={p.i}/><strong>{race?(['🥇','🥈','🥉'][place] || place+1+'.')+' ':team?p.i%2?'🔵 ':'🔴 ':''}{p.label}{p.bot?' · Máy':''}</strong><b>{p.score} từ · {p.points ?? p.score}đ</b>
          </div>)}
          <Ranking language={room.language} mode="room"/>
          {host ? <button className="gold-button" disabled={busy || offline} onClick={()=>act('lobby')}>↻ Mở lại phòng chờ</button> :
            <p role="status">Đang chờ chủ phòng mở lại phòng chờ…</p>}
        </div>}
    </div> : <section className="chain-panel" aria-label="Phòng nối từ online">
      {race && <div className="race-round">⚡ Vòng {game.round}/{game.rounds} · Ai nhanh hơn được nhiều điểm hơn</div>}
      {coop && <div className="race-round">🤝 Hợp tác: {game.coopWords}/{game.coopGoal} từ · {'♥'.repeat(game.coopLives)}{'♡'.repeat(Math.max(0,(game.coopMaxLives ?? 3)-game.coopLives))}</div>}
      <div className="word-seats" style={{'--count':labels.length}}>
        {labels.map((p,i)=><div key={i} style={tint(i)} className={'word-seat'+(!p.lives?' out':'')+((race?game.answers.some(a=>a.seat===i):game.turn===i)?' playing':'')}>
          <Avatar seat={i}/><div><strong>{team && (i%2?'🔵 ':'🔴 ')}{p.label}{p.streak>=2 && <span className="streak-pill">🔥x{p.streak}</span>}</strong>
          <div>{p.lives && race?<>{p.points}đ {game.answers.some(a=>a.seat===i) && '✓'}</>:p.lives?<>{p.score} từ <span>{'♥'.repeat(p.lives)}</span>{'♡'.repeat(Math.max(0,(p.maxLives ?? room.lives)-p.lives))}</>:room.names[i]?'Hết tim':'Đã rời'}</div></div>
        </div>)}
      </div>
      <div ref={feed} className="word-feed" role="log" aria-label="Lịch sử nối từ">
        {game.events.map((event,i)=><Message key={i} event={event} mine={watching?-2:room.seat} players={labels} lexicon={lexicon} vi={vi} latest={i===game.events.length-1}/>)}
        <div className={'word-message live'+(mine || answer?' own':'')} style={tint(race?Math.max(0,room.seat):game.turn)}>
          <Avatar seat={race?room.seat:game.turn}/>
          <div className="word-bubble">
            <div className="word-by"><strong>{race?watching?'Cả phòng':'Bạn':labels[game.turn].label}</strong><b>⌛ {seconds}s</b></div>
            {vi?<strong className="vi-phrase">{answer?.word || mine && draft || prompt+' …'}</strong>:<Tiles word={answer?.word || mine && draft || prompt} highlight={!mine || !draft}/>}
            <div className="chain-time"><TimeBar end={clock.end} total={(room.turnLimit || room.limit)*1000} color={seconds<=5?'#ff646e':'#7444eb'}/></div>
          </div>
        </div>
      </div>
      <form className="chain-entry" onSubmit={e=>{e.preventDefault();if(mine && seconds>0 && draft)act('answer')}}>
        <div className="emote-bar">
          {emotes.map(emote=><button key={emote} type="button" aria-label={'Gửi '+emote} onClick={()=>act('emote',{emote})}>{emote}</button>)}
          {room.watchers.length>0 && <small title={room.watchers.join(', ')}>👀 {room.watchers.length}</small>}
          <div className="emote-feed" aria-live="polite">{room.emotes.map(e=><span key={e.id}>{e.name} <b>{e.emote}</b></span>)}</div>
        </div>
        <div role="status">{notice || (mine?(room.hint?'💡 Gợi ý: '+room.hint:(race?'Cả phòng cùng trả lời':'Lượt bạn')+' · Bắt đầu bằng '+prompt.toUpperCase()):
          (watching?'👀 Bạn đang xem · ':alive?'':'Bạn đã hết tim · ')+(race?answer?answer.word?'✓ Đã trả lời, chờ mọi người…':'Đã bỏ vòng này, chờ mọi người…':'Chờ mọi người trả lời…':'Đang chờ '+labels[game.turn].name))}
          {mine && error && missing && <ReportWord key={missing} language={room.language} word={missing}/>}</div>
        {mine && <div className="entry-row">
          <input ref={field} className={vi ? 'vi-input' : ''} aria-label={vi?'Từ tiếng Việt':'Từ tiếng Anh'} value={draft} placeholder={vi ? prompt+' …' : prompt.toUpperCase()+'…'}
            autoComplete="off" spellCheck={false} maxLength={vi?45:16} readOnly={busy} onChange={e=>{setDraft(e.target.value);setError('');setMissing('')}}/>
          <button className="gold-button" disabled={busy || !draft || !seconds}>Gửi ↑</button>
          <button type="button" className="power-btn" title="Gợi ý (1 lần/ván)" disabled={busy || !seconds || !game.players[room.seat].hints || !!room.hint} onClick={()=>act('hint')}>💡 {game.players[room.seat].hints}</button>
          {!race && <button type="button" className="power-btn" title="Đổi từ không mất tim (1 lần/ván)" disabled={busy || !seconds || !game.players[room.seat].rerolls} onClick={()=>act('reroll')}>🎲 {game.players[room.seat].rerolls}</button>}
          {vi && !race && <span className={'chop-chip'+(canChop(game)?'':' off')} title="Chặt đẹp: ra từ không thể nối tiếp (mở sau vòng đầu)">⚔️ {game.players[room.seat].chops}</span>}
          <button type="button" disabled={busy || !seconds} onClick={()=>act('skip')}>{race?'Bỏ vòng':'Bỏ lượt'}</button>
        </div>}
      </form>
    </section>}
  </main>
}

