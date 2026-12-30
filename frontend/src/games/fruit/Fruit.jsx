import React,{useEffect,useRef,useState} from 'react'
import {read,save} from '../../storage'
import useGameSounds from '../../useGameSounds'
import SoundButton from '../../SoundButton'
import match from '../memory/audio/match.mp3'
import miss from '../memory/audio/miss.mp3'
import win from '../memory/audio/win.mp3'
import Cover from './Cover'
import {modes,create} from './rules.mjs'
import {mount} from './board'
import './fruit.css'

const files={match,miss,win}
export default function Fruit({player}){
  const [phase,set]=useState('menu'),[hud,show]=useState({})
  const canvas=useRef(),game=useRef()
  const sound=useGameSounds('fruit:sound',files),audio=useRef(sound)
  audio.current=sound
  const key=m=>'fruit:best:'+player.name+':'+m
  const best=m=>Number(read(key(m)))||0
  function start(mode){
    game.current=create(mode)
    show({score:0,lives:3,left:game.current.limit})
    set('play')
  }
  useEffect(()=>{
    if(phase!=='play')return
    const stop=mount(canvas.current,game.current,g=>{
      show({score:g.score,lives:g.lives,left:Math.ceil(g.limit-g.time)})
      if(g.end){
        if(g.score>best(g.mode)){g.record=true;save(key(g.mode),String(g.score));audio.current.play('win')}
        set('end')
      }
    },name=>audio.current.play(name))
    const pause=()=>set('pause')
    const hide=()=>{if(document.hidden)pause()}
    const escape=e=>{if(e.key==='Escape')pause()}
    window.addEventListener('blur',pause)
    document.addEventListener('visibilitychange',hide)
    window.addEventListener('keydown',escape)
    return()=>{stop();window.removeEventListener('blur',pause);document.removeEventListener('visibilitychange',hide);window.removeEventListener('keydown',escape)}
  },[phase])
  const g=game.current
  return <main className="fruitGame" onClickCapture={()=>sound.prepare()}>
    {phase==='menu'?<>
      <div className="fruitTop"><h1>Chém hoa quả</h1><SoundButton sound={sound}/></div>
      <Cover/>
      <p>Vuốt hoặc kéo chuột qua trái cây. Chém liền tay để tăng combo!</p>
      {Object.entries(modes).map(([id,[title,sub]])=><button className="fruitMode" key={id} onClick={()=>start(id)}>
        <span>{title}<small>{sub}</small></span><strong>★ {best(id)}</strong>
      </button>)}
      <small>Quả vàng +50 điểm · Bom đen có dấu ×</small>
    </>:<>
      <div className="fruitTop"><b>★ {hud.score}</b>
        <b>{g.limit?hud.left+'s':'♥'.repeat(hud.lives)+'♡'.repeat(3-hud.lives)}</b>
        <SoundButton sound={sound}/>
        <button aria-label="Tạm dừng" disabled={phase!=='play'} onClick={()=>set('pause')}>Ⅱ</button>
      </div>
      <div className="fruitField">
        <canvas ref={canvas} aria-label="Sân chém hoa quả"/>
        {phase!=='play'&&<div className="fruitShade">
          <div role="status">
            <small>{modes[g.mode][0]}</small>
            <h2>{phase==='end'?g.end:'Tạm dừng'}</h2>
            <b>{g.record?'Kỷ lục mới! ':''}{g.score} điểm</b>
            <p>Combo cao nhất ×{g.best} · Kỷ lục {best(g.mode)}</p>
            {phase==='pause'?<button onClick={()=>set('play')}>Tiếp tục</button>:<button onClick={()=>start(g.mode)}>Chơi lại</button>}
            <button onClick={()=>set('menu')}>Chọn chế độ</button>
          </div>
        </div>}
      </div>
    </>}
  </main>
}
