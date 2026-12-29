import { launch, localKey, localGame } from '../../returnPlay'
import React, {useState,useEffect,useRef} from 'react'
import {emptyGame, place, computerMove} from './rules.mjs'
import Room, {hasSeat,inviteCode} from './Room'
import {Board,Players,Result} from './Table'
import Ranking from './Ranking'
import {read,save} from '../../storage'
import './caro.css'
import useGameSounds from '../../useGameSounds'
import SoundButton from '../../SoundButton'
import StartScreen, {Choices} from '../../StartScreen'
import BotSay from '../../site/BotSay'
import {CAST,byLevel} from '../../bots.mjs'
import X from './audio/cross.mp3'
import O from './audio/ring.mp3'
import victory from './audio/victory.mp3'
import loss from './audio/loss.mp3'
import draw from './audio/draw.mp3'

const files = { X, O, victory, loss, draw }

const modes = [[0,'Đấu máy'],[1,'Cùng máy'],[2,'Phòng online']]
const levels = {easy:'Dễ',medium:'Trung bình',hard:'Khó'}
const newSeed = () => Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')

function Local({restored,cpu,player,sound,level,opponent,playing}) {
  const [seed,setSeed] = useState(()=>restored?.seed || newSeed())
  const [saved,setSaved] = useState('')
  const [retry,setRetry] = useState(0)
  const restart = ()=>{
    setHistory([emptyGame()])
    setSeed(newSeed())
    setSaved('')
  }
  const [history,setHistory] = useState(()=>{
    const states = [emptyGame()]
    for (const index of restored?.moves || []) {
      const next = place(states.at(-1),index)
      if (!next || next.done) return [emptyGame()]
      states.push(next)
    }
    return states
  })
  const game = history.at(-1)
  playing.current = history.length>1 && !game.done
  useEffect(()=>{
    save(localKey('caro',player), playing.current ? JSON.stringify({
      seed,cpu,level,opponent,moves:history.slice(1).map(g=>g.last)
    }) : '')
  },[history,seed,cpu,level,opponent,player])
  const thinking = cpu && !game.done && game.turn === 'O'
  const names = [player.nick, cpu ? 'Máy' : opponent.trim() || 'Người chơi 2']
  const mode = cpu ? level : 'local'
  useEffect(()=>{
    if (!game.done) return
    let active = true
    setSaved('pending')
    fetch('/api/caro/finish',{
      method:'POST',headers:{'Content-Type':'application/json'},keepalive:true,
      body:JSON.stringify({...player,mode,seed,opponent:names[1],moves:history.slice(1).map(g=>g.last)})
    }).then(async res=>{
      const data = await res.json()
      if (!res.ok || !data.saved) throw new Error(data.error)
      if (active) setSaved('ok')
    }).catch(()=>{if (active) setSaved('failed')})
    return ()=>{active=false}
  },[game,history,mode,seed,retry,player.name,player.type,opponent])
  const notice = saved==='ok' ? 'Đã lưu kết quả' : saved==='failed' ?
    <button onClick={()=>setRetry(retry+1)}>Chưa lưu được · Thử lại</button> : 'Đang lưu kết quả…'
  // Máy chủ lưu đối thủ là "Máy"; trên màn hình thì hiện tên nhân vật.
  const bot = cpu ? byLevel[level] : null
  const shownNames = bot ? [player.nick,CAST[bot].name] : names
  const name = piece => shownNames[piece === 'X' ? 0 : 1]
  const turns = history.length-1
  const mood = game.done ? (!game.line.length ? 'draw' : game.cells[game.last]==='O' ? 'win' : 'lose') : turns<4 ? 'start' : 'play'
  useEffect(()=>{
    if (!thinking) return
    const timer = setTimeout(()=>{
      const next = place(game,computerMove(game,level,seed))
      if (next) setHistory(h=>[...h,next])
    },440)
    return ()=>clearTimeout(timer)
  },[game,thinking,level,seed])
  const status = game.done ? (game.line.length ? name(game.cells[game.last])+' thắng!' : 'Hòa cờ!') :
    thinking ? name('O')+' đang nghĩ…' : 'Lượt của '+name(game.turn)+' · '+game.turn
  return <>
    <aside>
      <Players game={game} names={shownNames}/>
      <BotSay bot={bot} mood={mood} beat={game.done ? 0 : Math.floor(turns/8)}/>
      <p className="turn" role="status">{status}</p>
      <div className="row">
        <button disabled={history.length===1 || game.done} onClick={()=>setHistory(history.slice(0,cpu && !thinking ? -2 : -1))}>↶ Đi lại</button>
        <button className="primary" onClick={restart}>↻ Chơi lại</button>
      </div>
      {game.done && <p role="status">{notice}</p>}
      <Ranking mode={mode}/>
    </aside>
    <Board game={game} sound={sound} mark={cpu ? 'X' : null} disabled={thinking} onMove={i=>{
      const next = place(game,i)
      if (next) setHistory([...history,next])
    }}/>
    {game.done && <Result sound={sound} game={game} mode={cpu ? 'Đấu máy · '+levels[level] : 'Hai người cùng máy'}
      title={cpu && game.line.length ? (game.cells[game.last]==='X' ? 'Bạn thắng!' : 'Bạn thua!') : status}>
      <p role="status">{notice}</p>
      {saved==='ok' && <Ranking mode={mode}/>}
      <button className="primary" onClick={restart}>↻ Chơi lại</button>
    </Result>}
  </>
}

export default function Caro({player}) {
  const [restored,setRestored] = useState(()=>launch('tiep') && localGame('caro',player))
  const [mode,setMode] = useState(()=>restored ? (restored.cpu?0:1) : inviteCode() || hasSeat(player)?2:0)
  // Có link mời hoặc đang giữ ghế thì vào thẳng phòng.
  const [started,setStarted] = useState(!!restored || mode===2 || launch('nhanh'))
  const [level,setLevel] = useState(()=>restored ? restored.level : Object.hasOwn(levels,read('caro:level')) ? read('caro:level') : 'medium')
  const opponentKey = 'caro:opponent:'+player.type+':'+player.name
  const [opponent,setOpponent] = useState(()=>restored?.opponent || read(opponentKey) || '')
  const playing = useRef(false) // Ván trên máy đang dở thì hỏi trước khi bỏ.
  const sound = useGameSounds('caro:sound', files)
  const exit = ()=>{
    playing.current = false
    if (mode!==2) save(localKey('caro',player),'')
    setRestored(null)
    setStarted(false)
    window.scrollTo(0,0)
  }
  function leave() {
    const question = mode===2
      ? hasSeat(player) && 'Bạn vẫn giữ chỗ trong phòng và đối thủ sẽ phải chờ. Ra ngoài chọn chế độ khác?'
      : playing.current && 'Bỏ ván đang chơi để chọn chế độ khác?'
    if (!question || window.confirm(question)) exit()
  }
  if (!started) return <StartScreen path="co-caro" start={()=>setStarted(true)} label={mode===2 ? '🌐 Vào sảnh online' : undefined}>
    <Choices title="Chế độ chơi" options={modes} value={mode} onChange={setMode}/>
    {mode===0 && <Choices title="Độ khó" options={Object.entries(levels)} value={level}
      onChange={id=>{setLevel(id); save('caro:level',id)}}/>}
    {mode===1 && <div className="entry-choices">
      <h2>Tên khách chơi quân O</h2>
      <input type="text" className="entry-name" aria-label="Tên khách chơi quân O" maxLength={20} value={opponent} placeholder="Người chơi 2"
        onChange={e=>{setOpponent(e.target.value); save(opponentKey,e.target.value)}}/>
    </div>}
  </StartScreen>
  return <main className="caro" onClickCapture={sound.enabled ? sound.prepare : undefined}>
    <div className="caro-heading">
      <small>✦ CHIẾN THUẬT · 15 × 15</small>
      <div className="caro-title"><h1>Cờ caro</h1><SoundButton sound={sound}/></div>
      <p>X đi trước. Nối ít nhất 5 quân theo hàng ngang, dọc hoặc chéo để thắng.</p>
      <button className="mode-switch" onClick={leave}>⚙ Đổi chế độ · {modes[mode][1]}{mode===0 && ' · '+levels[level]}</button>
    </div>
    {mode===2 ? <Room sound={sound} player={player} exit={exit}/> : <Local restored={restored} sound={sound} cpu={mode===0} player={player}
      level={level} opponent={opponent} playing={playing}/>}
  </main>
}
