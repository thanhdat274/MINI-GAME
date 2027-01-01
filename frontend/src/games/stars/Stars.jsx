import { launch } from '../../returnPlay'
import ModeButton from '../../ModeButton'
import { askUser } from '../../ask'
import { finishGame, gameId } from '../../results'
import React,{useEffect,useRef,useState,useMemo} from 'react'
import {read,save} from '../../storage'
import StartScreen,{Choices} from '../../StartScreen'
import SoundButton from '../../SoundButton'
import useSounds from '../memory/useSounds'
import BotSay from '../../site/BotSay'
import {advance,slide,directions,modeOf,modes,outcome,canMove,start,targets,validSave} from './rules.mjs'
import './stars.css'

const colors = ['#9bf1d9','#94d5ff','#ffda50','#ffac80','#ffa5cc','#c2adff','#abf677','#68e2ee','#ffd3a1','#fff3ad','#ffd700','#ff6ec7','#4ef2ff']
const keys = {ArrowLeft:'left',ArrowRight:'right',ArrowDown:'down',ArrowUp:'up',a:'left',d:'right',w:'up',s:'down'}
function restore(key,mode){
  try{
    const game = JSON.parse(read(key))
    if(validSave(game,mode)) return game
    if(Number.isSafeInteger(game?.best) && game.best>0) return start(game.best,mode,game.goal)
  }catch{}
  return start(0,mode,mode==='moves'?targets[0].goal:undefined)
}

const clock = ms=>Math.floor(Math.ceil(ms/1000)/60)+':'+String(Math.ceil(ms/1000)%60).padStart(2,'0')

export default function Stars({player}){
  // Bàn cổ điển giữ khóa lưu cũ. Mỗi chế độ có ván dở và kỷ lục riêng.
  const keyOf = id=>JSON.stringify(['stars-v1',player.type,player.name,...id==='classic'?[]:[id]])
  const load = id=>({id:gameId(),...restore(keyOf(id),id)})
  const [mode,setMode] = useState(()=>launch('tiep')?'classic':modeOf(read(keyOf('mode'))).id)
  const [game,setGame] = useState(()=>load(mode))
  const [playing,setPlaying] = useState(()=>launch('nhanh') || (launch('tiep') && game.moves>0))
  const [resume,setResume] = useState(true)
  const [paused,setPaused] = useState(false)
  const sound = useSounds('stars')
  const origin = useRef(null)
  const key = keyOf(mode), rule = modeOf(mode), {cols,rows} = rule
  const {cells,score,best,moves,stars,previous,flash,left} = game
  const goal = game.goal ?? rule.goal, limit = mode==='moves' && targets.find(t=>t.goal===goal).limit
  const ending = outcome(game,mode), won = ending==='won', over = ending==='over', locked = Boolean(ending)
  const stuck = !canMove(cells,cols)
  const previews=useMemo(()=>directions.map(d=>slide(cells,d,cols)),[cells,cols])
  const strict = Boolean(rule.seconds || limit) // Đua giờ và đếm lượt không cho hoàn tác.
  const latest = useRef(game)
  const trail = useRef(null) // các ô vừa trượt từ đâu tới, chỉ để vẽ
  latest.current = game
  useEffect(()=>save(key,JSON.stringify(latest.current)),[cells,moves,stars,locked,playing,game.continued,key])
  useEffect(()=>{
    if (playing && locked && !game.continued) finishGame('stars',won?1:-1,game.id)
    if (playing && locked) sound.play(won?'win':'miss')
  },[playing,locked,won,game.continued,game.id])
  // Đồng hồ chỉ chạy từ lượt đầu tiên và dừng khi rời thẻ hoặc tạm dừng.
  const ticking = playing && Boolean(rule.seconds) && moves>0 && !locked && !paused
  useEffect(()=>{
    if(!ticking) return
    let last = document.hidden ? null : performance.now()
    function tick(){
      const now = performance.now(), passed = last===null ? 0 : now-last
      last = document.hidden ? null : now
      if(passed<=0) return
      const current = latest.current
      const next = {...current,left:Math.max(0,Math.round(current.left-passed))}
      latest.current = next
      setGame(next)
    }
    const timer = setInterval(tick,200)
    const keep = ()=>save(key,JSON.stringify(latest.current))
    function visibility(){
      tick()
      if(document.hidden) keep()
    }
    const onModal = e=>{ if(e.detail?.open){ tick(); keep(); setPaused(true) } }
    document.addEventListener('visibilitychange',visibility)
    window.addEventListener('pagehide',keep)
    window.addEventListener('choivui:modal',onModal)
    return ()=>{
      clearInterval(timer)
      document.removeEventListener('visibilitychange',visibility)
      window.removeEventListener('pagehide',keep)
      window.removeEventListener('choivui:modal',onModal)
    }
  },[ticking,key])
  function move(dir){
    if(paused) return
    const current = latest.current
    if((current===game ? locked : outcome(current,mode)) && dir!=='undo' || strict && dir==='undo') return
    const next = advance(current,dir,cols)
    if(next===current) return
    trail.current = directions.includes(dir) ? {moves:next.moves,from:slide(current.cells,dir,cols).from} : null
    sound.play(next.flash?.length>1?'match':'flip')
    latest.current = strict ? {...next,previous:undefined} : next
    setGame(latest.current)
  }
  const go = useRef(move)
  go.current = move
  const resetRef = useRef()
  resetRef.current = reset
  useEffect(()=>{
    if(!playing) return
    function handle(e){
      if(e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('input,textarea,select,[contenteditable]') ||
        document.querySelector('dialog[open],[role="dialog"]')) return
      if(rule.seconds && !locked && (e.code==='KeyP' || e.key==='Escape')){ e.preventDefault(); setPaused(p=>!p); return }
      if(paused) return
      const dir = keys[e.key] || keys[e.key.toLowerCase()]
      if(directions.includes(dir)){
        e.preventDefault()
        go.current(dir)
      }else if(e.code==='KeyZ' && !e.repeat){ e.preventDefault(); go.current('undo') }
      else if((e.code==='Space' || e.code==='KeyE') && !e.repeat){ e.preventDefault(); go.current('star') }
      else if(e.code==='KeyR' && !e.repeat){ e.preventDefault(); resetRef.current() }
    }
    window.addEventListener('keydown',handle)
    return ()=>window.removeEventListener('keydown',handle)
  },[playing,paused,locked,rule.seconds])
  function swipe(e){
    const p = origin.current
    if(!p || p.id!==e.pointerId) return
    const x=e.clientX-p.x, y=e.clientY-p.y
    if(Math.max(Math.abs(x),Math.abs(y))<18) return
    origin.current = null
    move(Math.abs(x)>Math.abs(y)?(x>0?'right':'left'):(y>0?'down':'up'))
  }
  const again = (id=mode,target=game.goal)=>{setPaused(false);setGame({...start(best,id,target),id:gameId()})}
  async function reset(){
    if(!moves || locked || await askUser('Bắt đầu lại và bỏ ván hiện tại? Kỷ lục vẫn được giữ.')) again()
  }
  function pick(id){
    save(keyOf('mode'),id)
    setMode(id)
    setGame(load(id))
    setResume(true)
  }
  function enter(){
    if(!resume || locked) again()
    setResume(true)
    sound.play('flip')
    setPlaying(true)
  }
  if(!playing) return <StartScreen path="2048" start={enter}>
    <Choices title="Chế độ" value={mode} onChange={pick} columns={2} options={modes.map(m=>[m.id,m.name,m.note])}/>
    {moves>0 && !locked && <Choices title="Ván chơi" value={resume} onChange={setResume}
      options={[[true,'Chơi tiếp',score+' điểm · '+moves+' lượt'],[false,'Ván mới','Bỏ ván cũ, giữ kỷ lục']]}/>}
    {mode==='moves' && (!moves || !resume || locked) && <Choices title="Đích" value={goal} onChange={target=>{again('moves',target);setResume(true)}}
      options={targets.map(t=>[t.goal,'Ô '+t.goal,t.limit+' lượt'])}/>}
    <p className="entry-note">🏆 {best?'Kỷ lục: '+best+' điểm':'Chưa có kỷ lục'}</p>
  </StartScreen>
  return <main className="star-game" style={{'--cols':cols,'--rows':rows}}>
    <section>
      <h1>2048</h1>
      <p>Vuốt để gộp hai số giống nhau. Tạo ô <b>{goal}</b> {limit?'trong '+limit+' lượt':rule.seconds?'trước khi hết giờ':''} để thắng!</p>
      <div className="star-stats" aria-live="polite">
        <div>Điểm<b>{score}</b></div><div>Kỷ lục<b>{best}</b></div>{rule.seconds?<div>Giờ<b>{clock(left)}</b></div>:limit?<div>Còn lượt<b>{limit-moves}</b></div>:<div>Lượt<b>{moves}</b></div>}
      </div>
      <div className="star-power">
        <strong aria-label={stars+' trên 3 sao'}>{'★'.repeat(stars)}{'☆'.repeat(3-stars)}</strong>
        <button disabled={locked || stars<3} onClick={()=>move('star')}>Dùng sao</button>
      </div>
      <small role="status">{stuck && stars===3?'Hết đường đi! Dùng sao để mở một ô.':stars===3?'Dùng 3 sao để xóa một ô nhỏ nhất.':'Gộp từ 2 cặp cùng lượt để nhận 1 sao.'}</small>
      <div className="star-actions">
        {!strict && <button disabled={!previous || won} onClick={()=>move('undo')}>↶ Hoàn tác</button>}
        {rule.seconds && !locked && <button onClick={()=>setPaused(p=>!p)}>{paused?'▶ Tiếp tục':'⏸ Tạm dừng'}</button>}
        <button onClick={reset}>Ván mới</button>
        <SoundButton sound={sound}/>
      </div>
      <ModeButton onClick={()=>{setPaused(false);setPlaying(false);window.scrollTo(0,0)}}>⚙ Đổi chế độ · {rule.name}</ModeButton>
    </section>
    <div className="star-play">
      <div className="star-board" aria-label="Bàn gộp số" onPointerDown={e=>{
        if(!e.isPrimary || e.button!==0 || locked) return
        e.currentTarget.setPointerCapture(e.pointerId)
        origin.current={id:e.pointerId,x:e.clientX,y:e.clientY}
      }} onPointerMove={swipe} onPointerUp={e=>{
        swipe(e)
        if(origin.current?.id===e.pointerId) origin.current=null
      }} onPointerCancel={e=>{if(origin.current?.id===e.pointerId) origin.current=null}}
      onLostPointerCapture={e=>{if(origin.current?.id===e.pointerId) origin.current=null}}>
        {cells.map((v,i)=>{
          const from = trail.current?.moves===moves ? trail.current.from[i] : undefined
          const moved = from!==undefined && from!==i, pop = flash?.includes(i)
          return <div key={i}>{v>0 && <b key={moved || pop ? moves : ''} className={(moved?'star-slide':'')+(pop?' star-pop':'')+(v>=2048?' star-crown':'')}
            style={{background:colors[Math.min(colors.length-1,Math.log2(v)-1)],fontSize:v>=10000?'6cqw':v>=1000?'7.5cqw':'10cqw',
              ...moved && {'--dx':from%cols-i%cols,'--dy':Math.floor(from/cols)-Math.floor(i/cols)}}}>{v}</b>}</div>
        })}
        {paused && !locked && <section role="alert" className="star-end">
          <h2>Đang tạm dừng</h2>
          <button onClick={()=>setPaused(false)}>▶ Tiếp tục</button>
          <button onClick={reset}>Ván mới</button>
        </section>}
        {locked && <section role="alert" className="star-end">
          <h2>{won?'★ Đã đạt '+goal+'!':rule.seconds&&!left?'Hết giờ':limit&&moves>=limit?'Hết lượt':'Hết nước đi'}</h2>
          <p>{score} điểm · {moves} lượt</p>
          {won && !strict && <button onClick={()=>setGame({...game,continued:true})}>Chơi tiếp</button>}
          {over && previous && !strict && <button onClick={()=>move('undo')}>Hoàn tác</button>}
          <button onClick={reset}>Ván mới</button>
        </section>}
      </div>
      <div className="star-actions">{directions.map((d,i)=><button key={d} disabled={locked || !previews[i]} title={!strict && previews[i]?.gain ? 'Gộp được '+previews[i].gain+' điểm' : undefined}
        aria-label={['Trái','Lên','Xuống','Phải'][i]} onClick={()=>move(d)}>{'←↑↓→'[i]}{!strict && previews[i]?.gain>0 && <sup className="merge-gain">+{previews[i].gain}</sup>}</button>)}</div>
      <BotSay companion mood={won ? 'win' : over ? 'lose' : moves === 0 ? 'start' : Math.max(...cells) >= 128 ? 'good' : 'play'} beat={Math.floor(moves / 12)}/>
      <small>Vuốt để dồn số<span className="keys-only"> · Kéo chuột hoặc ←↑↓→/WASD · Z hoàn tác · Space/E sao · R ván mới</span></small>
    </div>
  </main>
}
