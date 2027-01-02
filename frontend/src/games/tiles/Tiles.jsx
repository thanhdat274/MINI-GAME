import React,{useEffect,useState} from 'react'
import {start,step,choices,bot,size} from './rules.mjs'
import './tiles.css'
import StartScreen,{Choices} from '../../StartScreen'
import ModeButton from '../../ModeButton'
import {askUser} from '../../ask'

export default function Tiles(){
  const [game,setGame]=useState(start)
  const [solo,setSolo]=useState(true)
  const [playing,setPlaying]=useState(false)
  const {at,winner,turn,gone}=game
  const waiting=playing && solo && turn===1 && winner===null
  const moves=waiting || winner!==null ? [] : choices(game)
  const names=solo ? ['Bạn','Máy'] : ['Xanh','Cam']
  useEffect(()=>{
    if(!waiting) return
    const timer=setTimeout(()=>setGame(step(game,bot(game))),500)
    return ()=>clearTimeout(timer)
  },[waiting,game])
  async function leave(){
    if(winner===null && gone.length && !await askUser('Bỏ ván đang chơi?')) return
    setPlaying(false)
  }
  if(!playing) return <StartScreen path="san-tan-bang" start={()=>{setGame(start());setPlaying(true)}}>
    <Choices title="Chế độ" value={solo} onChange={setSolo} options={[[true,'Đấu máy'],[false,'2 người cùng máy']]}/>
  </StartScreen>
  return <main className="ice-duel">
    <ModeButton onClick={leave}>⚙ Đổi chế độ · {solo?'Đấu máy':'2 người cùng máy'}</ModeButton>
    <h1>Sàn tan băng</h1>
    <p>Đi một ô ngang hoặc dọc. Ô vừa rời sẽ chìm. Ai bị chặn hết đường trước sẽ thua.</p>
    <h2 role="status">{winner!==null ? '🏆 '+names[winner]+' thắng!' : waiting ? 'Máy đang đi…' : 'Lượt '+names[turn]} · {gone.length} bước</h2>
    <div className="ice-board">
      {Array.from({length:size*size},(_,i)=>{
        const player=at.indexOf(i)
        const open=moves.includes(i)
        const label=player>=0 ? names[player] : gone.includes(i) ? 'đã chìm' : 'băng'
        return <button key={i} disabled={!open} className={gone.includes(i)?'sunk':''}
          aria-label={String.fromCharCode(65+i%size)+(1+Math.floor(i/size))+' '+label}
          onClick={()=>setGame(step(game,i))}>
          {player>=0 && <b className={player?'amber':''}>{player+1}</b>}
          {open && '●'}
        </button>
      })}
    </div>
    <p>Chọn ô có chấm tròn để đi. Quân 1 màu xanh, quân 2 màu cam.</p>
    <button className="primary" onClick={()=>setGame(start())}>Chơi lại</button>
  </main>
}
