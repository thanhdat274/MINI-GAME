import { launch, useBoardSave, localGame } from '../../returnPlay'
import ModeButton from '../../ModeButton'
import { askUser } from '../../ask'
import { finishGame } from '../../results'
import React,{useEffect,useRef,useState} from 'react'
import {read,save} from '../../storage'
import SoundButton from '../../SoundButton'
import StartScreen,{Choices} from '../../StartScreen'
import useSounds from '../memory/useSounds'
import {COMBO,choose,fresh,icons,boards,levels,rulesOf,shapes,stages,pause,takeHint,takeShuffle,tick} from './rules.mjs'
import './link.css'

// Phần lề quanh bàn, tính theo ô, để thấy đường nối đi vòng ra ngoài.
const EDGE = .4
const tall = ()=>matchMedia('(max-width:740px) and (orientation:portrait)').matches
const clock = ms=>{
  const s = Math.ceil(ms/1000)
  return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
}
const messages = {
  match:'Đã nối!',blocked:'Đường bị chặn hoặc phải rẽ quá hai lần.',hint:'Hai hình đang nhấp nháy nối được với nhau.',
  locked:'Hình này bị khóa. Nối hình cạnh nó để mở.',thaw:'Đã tan băng! Nối lại lần nữa để ăn.',
  shuffle:'Đã đảo các hình còn lại.',stuck:'Hết đường nối nên bàn vừa được xếp lại miễn phí.'
}

export default function Link({player}){
  const [restored] = useState(()=>launch('tiep') && localGame('link',player))
  const [playing,setPlaying] = useState(()=>!!restored || launch('nhanh'))
  const [game,setGame] = useState(()=>{
    const level = restored && [...boards,...stages].find(l=>l.name===restored.level.name)
    return level ? { ...restored, level, status:'playing' } : fresh(boards[0],tall())
  })
  useBoardSave('link',player,playing,game)
  const sound = useSounds('link')
  const {level,cols,rows,cells,status,left,score,combo,comboLeft,hints,shuffles,selected,hint,trail,event,turn} = game
  const keyOf = l=>JSON.stringify(['link-v1',player.type,player.name,l.id])
  const stageKey = JSON.stringify(['link-stage',player.type,player.name])
  const [cleared,setCleared] = useState(()=>Math.min(stages.length,Number(read(stageKey)) || 0))
  const inStage = Boolean(level.stage)
  const bestOf = l=>Number(read(keyOf(l))) || 0
  const best = bestOf(level)
  // Kỷ lục trước ván này, để biết ván vừa xong có vượt qua không.
  const before = useRef(best)
  const ended = status==='won' || status==='lost'
  useEffect(()=>{ if(ended) finishGame('link',status==='won'?1:-1) },[status])
  const paused = status==='paused'

  useEffect(()=>{
    if(status!=='playing') return
    let last = performance.now()
    const timer = setInterval(()=>{
      const now = performance.now()
      const passed = now-last
      last = now
      if(!document.querySelector('.cv-ask')) setGame(g=>tick(g,passed))
    },200)
    const hide = ()=>{if(document.hidden) setGame(g=>g.status==='playing'?pause(g):g)}
    const onModal = e=>{if(e.detail?.open) setGame(g=>g.status==='playing'?pause(g):g)}
    document.addEventListener('visibilitychange',hide)
    window.addEventListener('choivui:modal',onModal)
    return ()=>{
      clearInterval(timer)
      document.removeEventListener('visibilitychange',hide)
      window.removeEventListener('choivui:modal',onModal)
    }
  },[status])
  useEffect(()=>{
    const name = {select:'flip',match:'match',thaw:'match',locked:'miss',stuck:'match',blocked:'miss',lost:'miss',won:'win'}[event]
    if(turn && name) sound.play(name)
    if(ended && score>best) save(keyOf(level),String(score))
    if(event==='won' && level.stage>cleared){ save(stageKey,String(level.stage)); setCleared(level.stage) }
  },[turn])

  async function restart(next,question='Bỏ ván đang chơi và bắt đầu ván mới?'){
    if((status==='playing' || paused) && !await askUser(question)) return false
    before.current = bestOf(next)
    setGame(fresh(next,tall()))
    return true
  }
  const keyRef=useRef()
  keyRef.current={game,ended,paused,status,hints,shuffles,hint,level,restart}
  useEffect(()=>{
    if(!playing) return
    const onKey=e=>{
      if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,textarea,select,dialog')||document.querySelector('dialog[open]')) return
      const k=keyRef.current
      if(e.code==='KeyP'||e.key==='Escape'){
        if(!k.ended&&k.status!=='ready'){ e.preventDefault(); setGame(g=>pause(g)) }
      }else if(e.code==='KeyH'){
        if(!k.ended&&!k.paused&&k.hints&&!k.hint){ e.preventDefault(); setGame(g=>takeHint(g)) }
      }else if(e.code==='KeyS'){
        if(!k.ended&&!k.paused&&k.shuffles){ e.preventDefault(); setGame(g=>takeShuffle(g)) }
      }else if(e.code==='KeyR'){
        e.preventDefault(); k.restart(k.level)
      }
    }
    window.addEventListener('keydown',onKey)
    return ()=>window.removeEventListener('keydown',onKey)
  },[playing])
  async function leave(){
    if(!await restart(level,'Bỏ ván đang chơi để chọn lại?')) return
    setPlaying(false)
    window.scrollTo(0,0)
  }
  // Tọa độ 0 và cuối là viền ngoài, kéo sát vào mép bàn.
  const spot = (n,size)=>n===0?-EDGE/2:n>size?size+EDGE/2:n-.5
  const box = {'--cols':cols,'--rows':rows,'--edge':EDGE}

  if(!playing) return <StartScreen path="noi-hinh" start={()=>setPlaying(true)}>
 <Choices title="Chế độ" value={inStage?'stage':'free'} onChange={id=>restart(id==='stage'?stages[Math.min(cleared,stages.length-1)]:boards[0])}
      options={[['free','Tự do','Chọn độ khó, tính kỷ lục'],['stage','Qua màn','Đã qua '+cleared+'/'+stages.length+' màn']]}/>
    {inStage ? <div className="link-stages" role="group" aria-label="Chọn màn">{stages.map(l=>
      <button key={l.id} type="button" disabled={l.stage>cleared+1} aria-pressed={l===level}
        aria-label={l.name+(l.stage>cleared+1?', chưa mở':l.stage<=cleared?', đã qua':'')} onClick={()=>restart(l)}>{l.stage>cleared+1?'🔒':l.stage}{l.stage<=cleared && <small>★</small>}</button>)}</div> :
    <><Choices title="Kiểu bàn" value={level.shape} onChange={shape=>restart(boards.filter(l=>l.shape===shape)[boards.filter(l=>l.shape===level.shape).indexOf(level)])}
      options={Object.entries(shapes).map(([id,[name,note]])=>[id,name,note])}/>
    <Choices title="Độ khó" value={level.id} onChange={id=>restart(boards.find(l=>l.id===id))}
      options={boards.filter(l=>l.shape===level.shape).map((l,i)=>[l.id,levels[i].name,l.long+'×'+l.short+' · '+clock(l.seconds*1000)])}/></>}
    {inStage && <p className="entry-note">{level.name}: {[level.long+'×'+level.short,clock(level.seconds*1000),...rulesOf(level)].join(' · ')}</p>}
    <p className="entry-note">🏆 {best?'Kỷ lục '+level.name+': '+best+' điểm':'Chưa có kỷ lục '+level.name}</p>
  </StartScreen>

  const list=inStage?stages:boards.filter(l=>l.shape===level.shape)
  const stageIdx=inStage?stages.indexOf(level):-1
  const prevStage=inStage&&stageIdx>0?stages[stageIdx-1]:null
  const nextStage=inStage&&stageIdx>=0&&stageIdx<stages.length-1&&stages[stageIdx+1].stage<=cleared+1?stages[stageIdx+1]:null
  return <main className="link-game" style={box}>
    <section>
      <h1>Nối hình</h1>
      <p>Nối hai hình giống nhau bằng đường rẽ tối đa hai lần.</p>
      <div className="link-row">
        {inStage&&<button className="link-nav" disabled={!prevStage} aria-label="Màn trước" onClick={()=>restart(prevStage)}>◀</button>}
        <ModeButton onClick={leave}>⚙ Đổi chế độ · {level.name}</ModeButton>
        {inStage&&<button className="link-nav" disabled={!nextStage} aria-label="Màn sau" onClick={()=>restart(nextStage)}>▶</button>}
      </div>
      {inStage && rulesOf(level).length>0 && <p className="link-rules">{rulesOf(level).join(' · ')}</p>}
      <div className="link-stats">
        <div className={left<=20000?'link-low':''}>Thời gian<b>{clock(left)}</b></div>
        <div>Điểm<b>{score}</b></div>
        <div>Kỷ lục<b>{Math.max(best,ended?score:0)}</b></div>
      </div>
      <div className="link-row">
        <button disabled={ended || paused || !hints || Boolean(hint)} onClick={()=>setGame(takeHint(game))} title="Gợi ý (H)">💡 Gợi ý ({hints})</button>
        <button disabled={ended || paused || !shuffles} onClick={()=>setGame(takeShuffle(game))} title="Đảo bàn (S)">🔀 Đảo ({shuffles})</button>
      </div>
      <div className="link-row">
        <button disabled={ended || status==='ready'} onClick={()=>setGame(pause(game))} title="Tạm dừng (P)">{paused?'▶ Tiếp tục':'⏸ Tạm dừng'}</button>
        <button onClick={()=>restart(level)} title="Ván mới (R)">Ván mới</button>
        <SoundButton sound={sound}/>
      </div>
      <p className="link-note" role="status">{status==='ready'?'Đồng hồ chạy khi bạn chọn hình đầu tiên.':
        event==='match' && combo>1 && comboLeft>0?'Liên tiếp ×'+Math.min(5,combo)+'!':messages[event] || 'Còn '+cells.filter(v=>v!==null).length+' hình.'}</p>
    </section>
    <div className="link-board">
      {!ended && !paused && comboLeft>0 && <progress className="combo-window" aria-label="Thời gian nối liên tiếp" value={comboLeft} max={COMBO}/>}
      <div className="link-grid" inert={paused || ended}>{cells.map((kind,i)=>kind===null?<span key={i}/>:
        <button key={i} aria-pressed={selected===i}
          aria-label={icons[kind][1]+(game.marks?.[i]==='lock'?' bị khóa':game.marks?.[i]==='ice'?' đóng băng':'')+', hàng '+(Math.floor(i/cols)+1)+', cột '+(i%cols+1)}
          className={(selected===i?'link-on':'')+(hint?.includes(i)?' link-hint':'')+(game.marks?.[i]?' link-'+game.marks[i]:'')}
          style={{'--hue':kind*137%360}} onClick={()=>setGame(choose(game,i))}>{paused?'':icons[kind][0]}</button>)}</div>
      {trail && <svg key={trail.id} className="link-trail" aria-hidden="true" viewBox={[-EDGE,-EDGE,cols+2*EDGE,rows+2*EDGE].join(' ')}>
        {trail.ends.map(i=><text key={i} x={i%cols+.5} y={Math.floor(i/cols)+.5} fontSize=".58" textAnchor="middle" dominantBaseline="central">{icons[trail.kind][0]}</text>)}
        {['link-line-edge','link-line'].map(name=><polyline key={name} className={name}
          points={trail.path.map(([x,y])=>spot(x,cols)+','+spot(y,rows)).join(' ')}/>)}
      </svg>}
      {(paused || ended) && <div className="link-end" role="alert">
        <h2>{paused?'Đang tạm dừng':status==='won'?'★ Sạch bàn!':'Hết giờ!'}</h2>
        {ended && <p>{score} điểm{score>before.current?' · Kỷ lục mới!':''}</p>}
        {paused?<button onClick={()=>setGame(pause(game))}>▶ Tiếp tục</button>:<button onClick={()=>restart(level)}>Chơi lại</button>}
        {status==='won' && level!==list.at(-1) && <button onClick={()=>restart(list[list.indexOf(level)+1])}>{inStage?'Màn tiếp':'Mức khó hơn'} →</button>}
        {status==='won' && level===stages.at(-1) && <p>Bạn đã qua hết {stages.length} màn!</p>}
      </div>}
    </div>
  </main>
}
