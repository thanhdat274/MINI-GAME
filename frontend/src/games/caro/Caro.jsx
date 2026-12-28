import React, {useState,useEffect} from 'react'
import {emptyGame, place, computerMove} from './rules.mjs'
import Room, {hasSeat,inviteCode} from './Room'
import {Board,Players,Result} from './Table'
import Ranking from './Ranking'
import {read,save} from '../../storage'
import './caro.css'
import useGameSounds from '../../useGameSounds'
import SoundButton from '../../SoundButton'
import BotSay from '../../site/BotSay'
import {CAST,byLevel} from '../../bots.mjs'
import X from './audio/cross.mp3'
import O from './audio/ring.mp3'
import victory from './audio/victory.mp3'
import loss from './audio/loss.mp3'
import draw from './audio/draw.mp3'

const files = { X, O, victory, loss, draw }

const levels = {easy:'Dễ',medium:'Trung bình',hard:'Khó'}
const newSeed = () => Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')

function Local({cpu,player,sound}) {
  const [level,setLevel] = useState(()=>Object.hasOwn(levels,read('caro:level')) ? read('caro:level') : 'medium')
  const [seed,setSeed] = useState(newSeed)
  const [saved,setSaved] = useState('')
  const [retry,setRetry] = useState(0)
  const opponentKey = 'caro:opponent:'+player.type+':'+player.name
  const [opponent,setOpponent] = useState(()=>read(opponentKey) || '')
  const restart = ()=>{
    setHistory([emptyGame()])
    setSeed(newSeed())
    setSaved('')
  }
  const [history,setHistory] = useState(()=>[emptyGame()])
  const game = history.at(-1)
  const thinking = cpu && !game.done && game.turn === 'O'
  const names = [player.name, cpu ? 'Máy' : opponent.trim() || 'Người chơi 2']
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
  const shownNames = bot ? [player.name,CAST[bot].name] : names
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
      {cpu && <div className="cpu-levels" role="group" aria-label="Độ khó của máy">
        {Object.entries(levels).map(([id,label],i)=><button key={id} aria-pressed={id===level}
          onClick={()=>{
            if (level===id) return
            if (history.length>1 && !game.done && !window.confirm('Đổi độ khó và bắt đầu ván mới?')) return
            restart(); setLevel(id); save('caro:level',id)
          }}>
          <i aria-hidden="true">{'▮'.repeat(i+1)}</i>{label}
        </button>)}
      </div>}
      {!cpu && history.length===1 && <label className="opponent">Tên khách chơi quân O
        <input maxLength={20} value={opponent} placeholder="Người chơi 2" onChange={e=>{
          setOpponent(e.target.value); save(opponentKey,e.target.value)
        }}/>
      </label>}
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
  const [mode,setMode] = useState(()=>inviteCode() || hasSeat(player)?2:0)
  const sound = useGameSounds('caro:sound', files)
  return <main className="caro" onClickCapture={sound.enabled ? sound.prepare : undefined}>
    <div className="caro-heading">
      <small>✦ CHIẾN THUẬT · 15 × 15</small>
      <div className="caro-title"><h1>Cờ caro</h1><SoundButton sound={sound}/></div>
      <p>X đi trước. Nối ít nhất 5 quân theo hàng ngang, dọc hoặc chéo để thắng.</p>
      <div className="modes" role="group" aria-label="Chế độ chơi">
        {['Đấu máy','Cùng máy','Phòng chơi'].map((label,i)=>
          <button key={i} aria-pressed={mode===i} onClick={()=>setMode(i)}>{label}</button>)}
      </div>
    </div>
    {mode===2 ? <Room sound={sound} player={player} exit={()=>setMode(0)}/> : <Local sound={sound} key={mode} cpu={mode===0} player={player}/>}
  </main>
}
