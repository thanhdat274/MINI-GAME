import React,{useEffect,useRef,useState} from 'react'
import StartScreen,{Choices} from '../../StartScreen'
import {read,save} from '../../storage'
import useGameSounds from '../../useGameSounds'
import SoundButton from '../../SoundButton'
import match from '../memory/audio/match.mp3'
import miss from '../memory/audio/miss.mp3'
import win from '../memory/audio/win.mp3'
import Cover from './Cover'
import {modes,create,pair,versus} from './rules.mjs'
import {mount} from './board'
import './fruit.css'

const files={match,miss,win}
export default function Fruit({player}){
  const [phase,set]=useState('menu'),[hud,show]=useState({}),[selectedMode,pickMode]=useState(()=>Object.keys(modes)[0])
  const canvas=useRef(),canvas2=useRef(),game=useRef(),[other,setOther]=useState({})
  const sound=useGameSounds('fruit:sound',files),audio=useRef(sound)
  audio.current=sound
  const key=m=>'fruit:best:'+player.name+':'+m
  const best=m=>Number(read(key(m)))||0
  function start(mode){
    game.current=versus(mode)?pair(mode)[0]:create(mode)
    setOther({score:0})
    show({score:0,lives:3,left:game.current.limit})
    set('play')
  }
  useEffect(()=>{
    if(phase!=='play')return
    const rival=game.current.rival
    const stop2=rival&&mount(canvas2.current,rival,g=>setOther({score:g.score}),name=>audio.current.play(name),rival.mode==='bot')
    const stop=mount(canvas.current,game.current,g=>{
      show({score:g.score,lives:g.lives,left:Math.ceil(g.limit-g.time),slow:Math.ceil(g.slow||0),double:Math.ceil(g.double||0)})
      if(g.end&&g.rival){
        g.rival.end||=g.end
        setOther({score:g.rival.score})
        audio.current.play(g.mode==='bot'&&g.score<g.rival.score?'miss':'win')
        set('end')
      }else if(g.end){
        if(g.score>best(g.mode)){g.record=true;save(key(g.mode),String(g.score));audio.current.play('win')}
        set('end')
      }
    },name=>audio.current.play(name))
    const pause=()=>set('pause')
    const hide=()=>{if(document.hidden)pause()}
    const modal=e=>{if(e.detail?.open)pause()}
    const escape=e=>{if(e.key==='Escape')pause()}
    window.addEventListener('blur',pause)
    document.addEventListener('visibilitychange',hide)
    window.addEventListener('choivui:modal',modal)
    window.addEventListener('keydown',escape)
    return()=>{stop();stop2?.();window.removeEventListener('blur',pause);document.removeEventListener('visibilitychange',hide);window.removeEventListener('choivui:modal',modal);window.removeEventListener('keydown',escape)}
  },[phase])
  const g=game.current
  if(phase==='menu')return <StartScreen path="/chem-hoa-qua" start={()=>start(selectedMode)}>
    <Choices title="Chế độ chơi" value={selectedMode} onChange={pickMode}
      options={Object.entries(modes).map(([id,[title,sub]])=>[id,title,sub+(versus(id)?'':' · ★ '+best(id))])}/>
  </StartScreen>
  const rival=g.rival,foe=g.mode==='duel'?'Đỏ':'Máy',mine=g.mode==='duel'?'Xanh':'Bạn'
  return <main className="fruitGame" onClickCapture={()=>sound.prepare()}>
    <div className="fruitTop"><b>{rival?hud.score+' – '+(other.score||0):'★ '+hud.score}</b>
      <b>{g.limit?hud.left+'s':'♥'.repeat(hud.lives)+'♡'.repeat(3-hud.lives)}</b>
      {hud.slow>0&&<span>❄️ {hud.slow}s</span>}
      {hud.double>0&&<span>×2 {hud.double}s</span>}
      <SoundButton sound={sound}/>
      <button className="mode-switch" onClick={()=>set('menu')}>⚙ Đổi chế độ</button>
      <button aria-label="Tạm dừng" disabled={phase!=='play'} onClick={()=>set('pause')}>Ⅱ</button>
    </div>
    <div className={'fruitField'+(rival?' fruitPair '+g.mode:'')}>
      {rival&&<div className="fruitHalf foe"><canvas ref={canvas2} aria-label={'Sân của '+foe}/><b aria-hidden="true">{foe} {other.score||0}</b></div>}
      {rival?<div className="fruitHalf"><canvas ref={canvas} aria-label={'Sân của '+mine}/><b aria-hidden="true">{mine} {hud.score||0}</b></div>
        :<canvas ref={canvas} aria-label="Sân chém hoa quả"/>}
      {phase!=='play'&&<div className="fruitShade">
        <div role="status">
          <small>{modes[g.mode][0]}</small>
          <h2>{phase!=='end'?'Tạm dừng':!rival?g.end:g.score===rival.score?'Hòa nhau!':(g.score>rival.score?mine:foe)+' thắng!'}</h2>
          <b>{g.record?'Kỷ lục mới! ':''}{rival?mine+' '+g.score+' – '+rival.score+' '+foe:g.score+' điểm'}</b>
          <p>{rival?'Vuốt một đường qua 3 quả để ném bom sang đối thủ':'Combo cao nhất ×'+g.best+' · Kỷ lục '+best(g.mode)}</p>
          {phase==='pause'?<button onClick={()=>set('play')}>Tiếp tục</button>:<button onClick={()=>start(g.mode)}>Chơi lại</button>}
          <button onClick={()=>set('menu')}>Chọn chế độ</button>
        </div>
      </div>}
    </div>
  </main>
}
