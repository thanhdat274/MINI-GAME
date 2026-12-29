import { launch } from '../../returnPlay'
import { finishGame, gameId } from '../../results'
import React,{useEffect,useRef,useState} from 'react'
import {read,save} from '../../storage'
import StartScreen,{Choices} from '../../StartScreen'
import BotSay from '../../site/BotSay'
import {advance,directions,slide,start,validSave} from './rules.mjs'
import './stars.css'

const colors = ['#9bf1d9','#94d5ff','#ffda50','#ffac80','#ffa5cc','#c2adff','#abf677','#68e2ee','#ffd3a1','#fff3ad','#fff']
const keys = {ArrowLeft:'left',ArrowRight:'right',ArrowDown:'down',ArrowUp:'up',a:'left',d:'right',w:'up',s:'down'}
function restore(key){
  try{
    const game = JSON.parse(read(key))
    if(validSave(game)) return game
    if(Number.isSafeInteger(game?.best) && game.best>0) return start(game.best)
  }catch{}
  return start()
}

export default function Stars({player}){
  const key = JSON.stringify(['stars-v1',player.type,player.name])
  const [game,setGame] = useState(()=>({id:gameId(),...restore(key)}))
  const [playing,setPlaying] = useState(()=>launch('nhanh') || (launch('tiep') && game.moves>0))
  const [resume,setResume] = useState(true)
  const origin = useRef(null)
  const {cells,score,best,moves,stars,previous,flash} = game
  const won = !game.continued && Math.max(...cells)>=2048
  const stuck = !directions.some(dir=>slide(cells,dir))
  const over = stuck && stars<3
  const locked = won || over
  useEffect(()=>save(key,JSON.stringify(game)),[game,key])
  useEffect(()=>{
    if (playing && locked && !game.continued) finishGame('stars',won?1:-1,game.id)
  },[playing,locked,won,game.continued,game.id])
  useEffect(()=>{
    if(!playing) return
    function handle(e){
      if(locked || e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input,textarea,select,[contenteditable]') ||
        document.querySelector('dialog[open],[role="dialog"]')) return
      const dir = keys[e.key] || keys[e.key.toLowerCase()]
      if(directions.includes(dir)){
        e.preventDefault()
        setGame(g=>advance(g,dir))
      }
    }
    window.addEventListener('keydown',handle)
    return ()=>window.removeEventListener('keydown',handle)
  },[locked,playing])
  function move(dir){
    if(!locked || dir==='undo') setGame(advance(game,dir))
  }
  function release(e){
    const p = origin.current
    if(!p || p.id!==e.pointerId) return
    origin.current = null
    const x=e.clientX-p.x, y=e.clientY-p.y
    if(Math.max(Math.abs(x),Math.abs(y))<18) return
    move(Math.abs(x)>Math.abs(y)?(x>0?'right':'left'):(y>0?'down':'up'))
  }
  function reset(){
    if(!moves || locked || window.confirm('Bắt đầu lại và bỏ ván hiện tại? Kỷ lục vẫn được giữ.')) setGame({...start(best),id:gameId()})
  }
  function enter(){
    if(!resume) setGame({...start(best),id:gameId()})
    setResume(true)
    setPlaying(true)
  }
  if(!playing) return <StartScreen path="2048" start={enter}>
    {moves>0 && <Choices title="Ván chơi" value={resume} onChange={setResume}
      options={[[true,'Chơi tiếp',score+' điểm · '+moves+' lượt'],[false,'Ván mới','Bỏ ván cũ, giữ kỷ lục']]}/>}
    <p className="entry-note">🏆 {best?'Kỷ lục: '+best+' điểm':'Chưa có kỷ lục'}</p>
  </StartScreen>
  return <main className="star-game">
    <section>
      <h1>2048</h1>
      <p>Vuốt để gộp hai số giống nhau. Tạo ô <b>2048</b> để thắng!</p>
      <div className="star-stats" aria-live="polite">
        <div>Điểm<b>{score}</b></div><div>Kỷ lục<b>{best}</b></div><div>Lượt<b>{moves}</b></div>
      </div>
      <div className="star-power">
        <strong aria-label={stars+' trên 3 sao'}>{'★'.repeat(stars)}{'☆'.repeat(3-stars)}</strong>
        <button disabled={locked || stars<3} onClick={()=>move('star')}>Dùng sao</button>
      </div>
      <small role="status">{stuck && stars===3?'Hết đường đi! Dùng sao để mở một ô.':stars===3?'Dùng 3 sao để xóa một ô nhỏ nhất.':'Gộp từ 2 cặp cùng lượt để nhận 1 sao.'}</small>
      <div className="star-actions">
        <button disabled={!previous || won} onClick={()=>move('undo')}>↶ Hoàn tác</button>
        <button onClick={reset}>Ván mới</button>
      </div>
    </section>
    <div className="star-play">
      <div className="star-board" aria-label="Bàn gộp số" onPointerDown={e=>{
        if(!e.isPrimary || e.button!==0 || locked) return
        e.currentTarget.setPointerCapture(e.pointerId)
        origin.current={id:e.pointerId,x:e.clientX,y:e.clientY}
      }} onPointerCancel={()=>origin.current=null} onPointerUp={release}>
        {cells.map((v,i)=><div key={i+'-'+(flash?.includes(i)?moves:'')} className={flash?.includes(i)?'star-pop':''}
          style={v?{background:colors[Math.min(10,Math.log2(v)-1)],fontSize:v>=10000?'6cqw':v>=1000?'7.5cqw':'10cqw'}:{}}>{v||''}</div>)}
        {locked && <section role="alert" className="star-end">
          <h2>{won?'★ Đã đạt 2048!':'Hết nước đi'}</h2>
          <p>{score} điểm · {moves} lượt</p>
          {won && <button onClick={()=>setGame({...game,continued:true})}>Chơi tiếp</button>}
          {over && !won && previous && <button onClick={()=>move('undo')}>Hoàn tác</button>}
          <button onClick={reset}>Ván mới</button>
        </section>}
      </div>
      <div className="star-actions">{directions.map((d,i)=><button key={d} disabled={locked}
        aria-label={['Trái','Lên','Xuống','Phải'][i]} onClick={()=>move(d)}>{'←↑↓→'[i]}</button>)}</div>
      <BotSay companion mood={won ? 'win' : over ? 'lose' : moves === 0 ? 'start' : Math.max(...cells) >= 128 ? 'good' : 'play'} beat={Math.floor(moves / 12)}/>
      <small>Vuốt, kéo chuột hoặc dùng phím mũi tên / WASD</small>
    </div>
  </main>
}
