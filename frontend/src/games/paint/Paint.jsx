import React,{useEffect,useState} from 'react'
import StartScreen,{Choices} from '../../StartScreen'
import Online from '../guess/Online'
import {draw,fold} from '../guess/show.mjs'
import useGameSounds from '../../useGameSounds'
import SoundButton from '../../SoundButton'
import flip from '../memory/audio/flip.mp3'
import miss from '../memory/audio/miss.mp3'
import win from '../memory/audio/win.mp3'
import loss from '../caro/audio/loss.mp3'
import {prompts} from './prompts.mjs'
import Sketch from './Sketch'
import Cover from './Cover'
import '../guess/show.css'
import './paint.css'

const files={flip,miss,win,loss}
function Local({sound,exit}){
  const [deck]=useState(()=>draw(prompts,5))
  const [index,next]=useState(0),[score,add]=useState(0)
  const [stage,set]=useState('ready'),[path,edit]=useState([])
  const [text,type]=useState(''),[message,note]=useState('')
  const [left,time]=useState(60),[paused,setPaused]=useState(false)
  const word=deck[index]
  useEffect(()=>{
    if((stage!=='draw'&&stage!=='guess')||paused)return
    const end=Date.now()+left*1000
    const timer=setInterval(()=>{
      const n=Math.max(0,Math.ceil((end-Date.now())/1000))
      time(n)
      if(!n){
        if(stage==='draw'){time(30);set('guess')}
        else{note('Hết giờ!');set('result')}
      }
    },250)
    return()=>clearInterval(timer)
  },[stage,paused])
  return <>
    <div className="paintInfo">
      <b>Tranh {index+1}/5</b>
      <b>⭐ {score} điểm</b>
      <div style={{display:'flex',gap:6}}>
        {(stage==='draw'||stage==='guess')&&<button type="button" onClick={()=>setPaused(p=>!p)}>{paused?'▶ Tiếp tục':'⏸ Dừng'}</button>}
        <button type="button" className="mode-switch" onClick={exit}>⚙ Đổi chế độ</button>
      </div>
    </div>
    {paused&&<div className="gs-line"><h2>Đang tạm dừng</h2><button className="gs-main" onClick={()=>setPaused(false)}>Tiếp tục</button></div>}
    {!paused&&stage==='ready'&&<>
      <h2>Đưa máy cho người vẽ</h2><p>Chỉ người vẽ được xem từ. Bạn có 60 giây để vẽ, sau đó nhóm có 30 giây để đoán.</p>
      <button className="gs-main" onClick={()=>set('draw')}>Xem từ và vẽ</button>
    </>}
    {!paused&&stage==='draw'&&<>
      <h2>Vẽ “{word}” · {left}s</h2>
      <Sketch artist onEdit={edit}/>
      <button className="gs-main" disabled={!path.length} onClick={()=>{set('guess');time(30)}}>Che từ và chuyển máy</button>
    </>}
    {!paused&&stage==='guess'&&<>
      <h2>Cả nhóm đoán đi! · {left}s</h2>
      <Sketch shared={path}/>
      <form onSubmit={e=>{
        e.preventDefault()
        if(fold(text)===fold(word)){
          add(score+1);note('Chính xác!');set('result');sound.play('win')
        }else{note('Chưa đúng, thử lại nhé.');sound.play('miss')}
        type('')
      }}>
        <input value={text} onChange={e=>type(e.target.value)} placeholder="Nhập đáp án" aria-label="Đáp án" maxLength={60}/>
        <button className="gs-main" disabled={!text.trim()}>Đoán</button>
      </form>
      <p role="status">{message}</p><button onClick={()=>{set('result');note('Bỏ qua')}}>Bỏ qua</button>
    </>}
    {!paused&&stage==='result'&&<>
      <h2>{message} · {word}</h2>
      <Sketch shared={path}/>
      {index===4?<><h2>Cả nhóm đoán đúng {score}/5 tranh</h2><button className="gs-main" onClick={exit}>Về menu</button></>:
        <button className="gs-main" onClick={()=>{edit([]);note('');type('');time(60);next(index+1);set('ready')}}>Đổi người vẽ</button>}
    </>}
  </>
}
export default function Paint({player}){
  const invite=new URLSearchParams(location.search).get('phong')?.match(/^\d{8}$/)?.[0]
  const [local,set]=useState(false),[inside,joined]=useState(!!invite),[mode,setMode]=useState('local')
  const sound=useGameSounds('paint:sound',files)
  if(!local&&!inside&&!invite&&mode!=='online-ready'){
    return <StartScreen path="/ve-hinh-doan-chu" start={()=>mode==='local'?set(true):setMode('online-ready')}>
      <Choices title="Chế độ chơi" value={mode} onChange={setMode} options={[
        ['local','Chơi chung một máy','5 tranh · Đổi người vẽ từng lượt'],
        ['online','Phòng online','Tạo phòng hoặc nhập mã mời bạn'],
      ]}/>
    </StartScreen>
  }
  return <main className="paintGame gs" onClickCapture={sound.enabled?sound.prepare:undefined}>
    <div className="paintHero">
      <h1>Vẽ hình đoán chữ</h1><SoundButton sound={sound}/>
    </div>
    <section>
      {local?<Local sound={sound} exit={()=>{set(false);setMode('local')}}/>:<>
        <button className="mode-switch" onClick={()=>{joined(false);setMode('online')}}>⚙ Đổi chế độ</button>
        <Online paintOnly onRoom={joined} sound={sound} invite={invite} own={key=>JSON.stringify([key,player.type,player.name])}/>
      </>}
    </section>
  </main>
}
