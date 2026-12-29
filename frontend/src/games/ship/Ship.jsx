import React, { useEffect, useEffectEvent, useRef, useState } from 'react'
import Practice from './Practice'
import { isOffline } from '../../pwa'
import { shipRequest } from './api'
import Setup, { OnlineSetup, BotLevels, RuleFields, describe } from './Setup'
import Placement from './Placement'
import Battle from './Battle'
import { Avatar } from './sprites'
import EmotePicker, { Reaction } from './Emotes'
import useReplay from './useReplay'
import { Badge } from './Profile'
import { Energy } from './SkillBar'
import { gradeOf, grades } from './progress.mjs'
import Invite, { inviteCode } from './Invite'
import { stages } from './campaign.mjs'
import BotSay from '../../site/BotSay'
import { CAST, byLevel } from '../../bots.mjs'
import BackToLibrary from '../../BackToLibrary'
import StartScreen from '../../StartScreen'
import SoundButton from '../../SoundButton'
import HowToPlay from '../../hall/HowToPlay'
import useGameSounds from '../../useGameSounds'
import fire from './audio/fire.wav'
import miss from './audio/miss.wav'
import hit from './audio/hit.wav'
import sunk from './audio/sunk.wav'
import radar from './audio/radar.wav'
import shield from './audio/shield.wav'
import victory from '../caro/audio/victory.mp3'
import loss from '../caro/audio/loss.mp3'
import { later, retryDelay } from '../../later'
import './ship.css'

const files = {fire,miss,hit,sunk,radar,shield,victory,loss}

function readSeat(key) {
  try { return JSON.parse(sessionStorage.getItem(key)) } catch { return null }
}

function useSeconds(deadline) {
  const [,refresh] = useState(0)
  useEffect(()=>{
    if (deadline===null) return
    const timer = setInterval(()=>refresh(n=>n+1),200)
    return ()=>clearInterval(timer)
  },[deadline])
  return deadline===null ? null : Math.max(0,Math.ceil((deadline-performance.now())/1000))
}

function Clock({deadline}) {
  const seconds = useSeconds(deadline)
  return seconds===null ? <b className="ship-clock">∞</b> :
    <b className={'ship-clock'+(seconds<=5 ? ' urgent' : '')}>{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')}</b>
}

function Lobby({room,busy,error,act}) {
  return <section className="ship-panel">
    <h1>Chờ đối thủ</h1>
    <Invite code={room.code}/>
    <p>{room.private ? 'Phòng riêng tư, chỉ vào được bằng link hoặc mã.' : 'Gửi lời mời cho bạn bè, hoặc chờ người bấm Chơi nhanh.'}
      {room.members && ' Chỉ nhận người có tài khoản.'}</p>
    <div className="ship-rules-title"><h2>Luật</h2><span>Đổi được đến khi có đối thủ</span></div>
    <RuleFields rules={room.rules} disabled={busy} onChange={rules=>act('rules',{rules})}/>
    <BotLevels busy={busy} start={level=>act('bot',{level})}/>
    <button className="wide" disabled={busy} onClick={()=>act('leave')}>Đóng phòng</button>
    {error && <p role="alert">{error}</p>}
  </section>
}

function Versus({room,deadline}) {
  const seconds = useSeconds(deadline)
  return <section className="ship-panel ship-versus">
    <h1>Bắn tàu</h1>
    <div>{[room.seat,1-room.seat].map((seat,i)=><React.Fragment key={seat}>
      {i===1 && <span>VS</span>}
      <div><Avatar name={room.names[seat]}/><strong>{room.names[seat]}</strong>
        {room.looks?.[seat] && <small><Badge points={room.looks[seat].points}/> {grades[gradeOf(room.looks[seat].points)].name}</small>}</div>
    </React.Fragment>)}</div>
    <p>{describe(room.rules)}</p>
    <p role="timer">Bắt đầu sau <b>{seconds}</b></p>
  </section>
}

function status(room,offline) {
  if (offline) return 'Mất kết nối, đang thử lại…'
  if (room.phase==='placing') return room.ready[room.seat] ? 'Chờ đối thủ xếp tàu…' : 'Xếp hạm đội của bạn'
  if (room.away) return 'Đối thủ đang mất kết nối…'
  const {ammo} = room.rules, [mineHit,foeHit] = room.skip || []
  if (room.mine && ammo) return 'Đến lượt bạn · Còn '+(ammo-room.foe.shots.length)+' viên đạn'
  if (room.mine && foeHit) return 'Đến lượt bạn · Đối thủ trúng thủy lôi, mất lượt kế'
  if (!room.mine && mineHit) return 'Bạn trúng thủy lôi: đối thủ được đi thêm một lượt'
  if (room.mine) return room.missed ? 'Đến lượt bạn · Đã hết giờ '+room.missed+'/3 lần' : 'Đến lượt bạn: chọn ô, nhấn lại để bắn'
  return room.bot ? room.names[1]+' đang ngắm…' : 'Chờ đối thủ bắn…'
}

export default function ShipGame({player}) {
  const [practice]=useState(()=>isOffline()||new URLSearchParams(location.search).has('tap'))
  const [started,setStarted]=useState(false)
  if (practice && !started) return <>
    <div className="ship"><div className="ship-bar"><BackToLibrary/><HowToPlay small id="ban-tau"/></div></div>
    <StartScreen path="ban-tau" start={()=>setStarted(true)}><p>Ván tập với máy khi không có mạng. Ván tự lưu trên máy này và không tính hạng.</p></StartScreen>
  </>
  return practice?<Practice player={player}/>:<ConnectedShip player={player}/>
}
function ConnectedShip({player}) {
  const key = JSON.stringify(['ship',player.type,player.name])
  const [seat,setSeat] = useState(()=>readSeat(key))
  const [match,setMatch] = useState(null)
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  const [offline,setOffline] = useState(false)
  const [lobby,setLobby] = useState(()=>!!inviteCode()) // Đang ở sảnh online.
  const inFlight = useRef(false)
  const playedRound = useRef(null)
  const current = useRef(null)
  const sound = useGameSounds('ship:sound',files)
  const {view,shell,impact,locked} = useReplay(match)
  const room = view?.room, deadline = view?.deadline ?? null
  const over = room?.phase==='done' ? room.round : null
  const seenOver = useRef(over)
  const [mood,setMood] = useState(['start',0])

  useEffect(()=>{if (shell) sound.play('fire')},[shell])
  useEffect(()=>{if (impact) sound.play(impact.kind)},[impact])
  useEffect(()=>{
    if (impact) setMood(([,beat])=>[['hit','sunk'].includes(impact.kind) ? impact.own ? 'good' : 'bad' : 'play',beat+1])
  },[impact])
  useEffect(()=>setMood(['start',0]),[room?.code,room?.round])
  useEffect(()=>{
    // Reloading a finished match stays silent.
    if (over && playedRound.current===over && seenOver.current!==over && room.won!==null) sound.play(room.won ? 'victory' : 'loss')
    seenOver.current = over
    if (room?.phase==='battle') playedRound.current = room.round
  },[over,room])

  function receive(data) {
    // Máy chủ gọi đối thủ là "Máy …"; trên màn hình là tên nhân vật.
    const next = data.bot && data.names ? {...data,names:[data.names[0],CAST[byLevel[data.level || 'normal']].name]} : data
    const received = performance.now()
    setMatch(previous=>{
      if (previous?.room.code===next.code) {
        if (previous.room.version>next.version) return previous
        // Keep object identity while nothing changed, apart from the connection notice.
        if (previous.room.version===next.version)
          return previous.room.away===next.away ? previous : {...previous,room:{...previous.room,away:next.away}}
      }
      return {room:next,deadline:next.remaining===null ? null : received+next.remaining}
    })
  }
  function react(emote) {
    shipRequest('emote',{...seat,emote}).then(state=>{
      if (current.current===seat) receive(state)
    }).catch(()=>{}) // A lost reaction does not matter to the match.
  }
  function forget() {
    try { sessionStorage.removeItem(key) } catch {}
    sound.stop()
    setSeat(null)
    setMatch(null)
    setOffline(false)
  }

  useEffect(()=>{
    let failures = 0
    if (!seat) return
    let active = true, timer
    async function refresh() {
      if (!inFlight.current) {
        try {
          const state = await shipRequest('state',seat)
          failures = 0
          if (!active) return
          setOffline(false)
          receive(state)
        } catch (err) {
          if (!active) return
          if ([403,404].includes(err.status)) {
            forget()
            setError('Phòng đã đóng. Bạn có thể tạo hoặc vào phòng khác.')
            return
          }
          failures++
          setOffline(true)
        }
      }
      if (active) timer = later(refresh, retryDelay(850, failures))
    }
    refresh()
    return ()=>{active=false;timer?.()}
  },[seat])

  useEffect(()=>{current.current = seat},[seat])

  // An invitation link goes straight into the room. It stays in the address until a room is entered,
  // so a guest who has to sign in first is taken there afterwards.
  const accept = useEffectEvent(()=>{
    const code = inviteCode()
    if (!code) return
    setLobby(true)
    if (!seat) return act('join',{code})
    history.replaceState(null,'','/ban-tau')
    if (seat.code!==code) setError('Bạn đang ở phòng khác. Hãy rời phòng này rồi mở lại link mời.')
  })
  useEffect(()=>{
    accept()
    const open = () => accept()
    window.addEventListener('popstate',open)
    return ()=>window.removeEventListener('popstate',open)
  },[])

  async function act(action,body) {
    if (inFlight.current) return
    if (action==='leave' && match?.room.phase==='battle' && !window.confirm('Rời trận sẽ bị tính là thua. Bạn vẫn muốn rời?')) return
    inFlight.current = true
    setBusy(true)
    setError('')
    try {
      const moving = seat && action==='campaign' // On to the next stage in a new room.
      if (moving) await shipRequest('leave',seat).catch(()=>{})
      if (seat && !moving) {
        const state = await shipRequest(action,{...seat,...body})
        if (['radar','shield'].includes(body?.skill)) sound.play(body.skill)
        if (action==='leave') return forget()
        receive(state)
      } else {
        const computer = action==='computer'
        let state = await shipRequest(computer ? 'create' : action,{...player,...body,...(computer && {private:true,members:false})})
        const auth = {code:state.code,token:state.token}
        if (computer) state = await shipRequest('bot',{...auth,level:body.level})
        try { sessionStorage.setItem(key,JSON.stringify(auth)) } catch {}
        if (inviteCode()) history.replaceState(null,'','/ban-tau')
        setSeat(auth)
        receive(state)
      }
    } catch (err) {
      if (seat && [403,404].includes(err.status)) forget()
      setError(err.status ? err.message : 'Không kết nối được máy chủ. Hãy thử lại.')
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }

  const phase = room?.phase
  const playing = ['placing','battle','done'].includes(phase)
  const bar = <>
    <BackToLibrary/>
    <HowToPlay small id="ban-tau"/>
    <SoundButton sound={sound}/>
  </>
  if (!room && !seat && !lobby) return <div onClickCapture={sound.enabled ? sound.prepare : undefined}>
    <div className="ship ship-entry-bar"><div className="ship-bar">{bar}</div></div>
    <Setup busy={busy} error={error} act={act} openLobby={()=>{setError('');setLobby(true)}}/>
  </div>
  return <main className="ship" onClickCapture={sound.enabled ? sound.prepare : undefined}>
    <div className="ship-bar">
      {bar}
      {['countdown','placing','battle'].includes(phase) && <button disabled={busy} className={room.bot ? 'mode-switch' : undefined} onClick={()=>act('leave')}>{room.bot ? '⚙ Đổi chế độ' : 'Rời trận'}</button>}
    </div>
    {!room ? seat ? <section className="ship-panel"><h1>Đang kết nối lại…</h1><button className="wide" onClick={forget}>Bỏ phòng này</button></section> :
      <OnlineSetup player={player} busy={busy} error={error} act={act} back={()=>{setError('');setLobby(false)}}/> :
      phase==='lobby' ? <Lobby room={room} busy={busy} error={error || (offline ? 'Mất kết nối, đang thử lại…' : '')} act={act}/> :
      phase==='countdown' ? <Versus room={room} deadline={deadline}/> : null}
    {playing && <>
      <div className="ship-players">{[room.seat,1-room.seat].map((who,i)=>{
        const current = phase==='placing' ? !room.ready[who] : phase==='battle' && room.mine===(i===0)
        const look = room.looks?.[who]
        const reaction = match.room.emotes?.[who]
        return <div key={who} className={current ? 'current' : ''}>
          <Avatar name={room.names[who]} bot={room.bot && who===1}/>
          <div className="ship-name"><strong>{room.names[who]}</strong>
            {room.energy && phase==='battle' ? <small><Energy value={room.energy[i]}/>{(i ? room.foe : room.own).shield && ' 🛡️'}</small> :
              look && <small>{grades[gradeOf(look.points)].name}</small>}</div>
          {look && <Badge points={look.points}/>}
          {current && <Clock deadline={deadline}/>}
          {reaction && <Reaction key={reaction.id} emote={reaction.emote}/>}
        </div>
      })}</div>
      <div className="ship-talk">
        {phase!=='done' && <p className="ship-status" role="status">{status(room,offline)}</p>}
        {room.rules.series>1 && phase!=='done' && <b className="ship-tally" aria-label={'Tỉ số loạt '+room.score.join(' – ')}>{room.score[0]} – {room.score[1]}</b>}
        {!room.bot && !room.left && <EmotePicker send={react}/>}
      </div>
      {room.bot && <BotSay bot={byLevel[room.level || 'normal']} beat={phase==='done' ? 0 : mood[1]}
        mood={phase==='done' ? room.won===null ? 'draw' : room.won ? 'lose' : 'win' : mood[0]}/>}
      {room.campaign>0 && phase!=='done' && <p className="ship-stage"><b>Màn {room.campaign}: {stages[room.campaign-1].name}.</b> {stages[room.campaign-1].text}</p>}
      {error && <p role="alert">{error}</p>}
      {phase==='placing' ? <Placement key={room.round} room={room} deadline={deadline} busy={busy} submit={ships=>act('ready',{ships})}/> :
        <Battle room={room} busy={busy || locked} offline={offline} shell={shell} impact={impact} act={act}/>}
    </>}
  </main>
}
