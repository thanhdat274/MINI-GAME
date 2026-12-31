import React,{useState} from 'react'
import GameSelect from '../../ui/GameSelect'
import { askUser } from '../../ask'
import StartScreen,{Choices} from '../../StartScreen'
import useGameSounds from '../../useGameSounds'
import {read,save} from '../../storage'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import roll from '../ludo/audio/roll.wav'
import bonus from '../ludo/audio/bonus.wav'
import Room,{invitation,lastRoom} from './Room'
import Local,{restore} from './Local'
import Quick from './Quick'
import {sizeFor,boardSizes,rentRule,themes} from './city.mjs'
import {seatOf} from '../../rooms'
import './board.css'

export default function TyPhu({player}){
  const key=JSON.stringify(['typhu-v1',player.type,player.name])
  const [screen,show]=useState(()=>invitation()||seatOf('typhu')?'online':'')
  const [mode,choose]=useState(screen||'bot'),[board,pick]=useState('classic')
  const [count,seats]=useState(4),[size,resize]=useState(0),[picked,length]=useState(null),[resume,setResume]=useState(true)
  // Chưa chọn thì bàn Nhanh 16 vòng, bàn thường 30 vòng. 0 là đến cùng.
  const rounds=picked??30,short=picked||16
  const [sealed,seal]=useState(false),[strict,setStrict]=useState(false),[speed,hasten]=useState(false),[pace,setPace]=useState(()=>+read('typhu:pace')||1)
  const [theme,setTheme]=useState(()=>themes[read('typhu:theme')]?read('typhu:theme'):'viet'),[takeover,setTakeover]=useState(false)
  const sound=useGameSounds('typhu:sound',{flip,match,roll,bonus})
  const back=()=>{setResume(true);show('')}
  if(screen==='online')return <Room limit={rounds} capacity={count} sealed={sealed} speed={speed&&count>6} strict={strict} theme={theme} takeover={takeover&&!strict} sound={sound} exit={back}/>
  if(screen==='quick')return <Quick versus={mode==='bot'} rounds={short} sound={sound} exit={back}/>
  if(screen==='local')return <Local saveKey={key} saved={resume&&restore(read(key))} setup={{mode,count,limit:rounds,name:player.name,sealed,strict,speed:speed&&count>6,board:size,pace,theme,takeover}} sound={sound} exit={back}/>
  const saved=restore(read(key)),last=lastRoom(),going=resume&&saved
  const quick=mode!=='online'&&board==='quick'
  const rule=rentRule(count,speed,rounds,strict)
  const most=mode==='local'?6:10
  async function start(){
    sound.prepare()
    if(!going&&saved&&mode!=='online'&&!quick){
      if(!await askUser('Bỏ ván đang chơi dở để tạo ván mới?'))return
      save(key,'')
    }
    show(going?'local':mode==='online'?'online':quick?'quick':'local')
  }
  return <StartScreen path="co-ty-phu" start={start} label={going?'▶ Chơi tiếp':undefined}>
    {last&&<a href={'/co-ty-phu?phong='+last.code+'&id='+last.invite}>↩ Quay lại phòng {last.code}</a>}
    {saved&&<Choices title="Ván đang dở" options={[[true,'Chơi tiếp',saved.r.players.length+' người · Vòng '+(1+Math.floor(saved.r.game.turn/saved.r.players.length))],[false,'Ván mới']]} value={resume} onChange={setResume}/>}
    {!going&&<>
      <Choices title="Chế độ" options={[['bot','Đấu máy'],['local','Cùng máy'],['online','Online']]} value={mode} onChange={id=>{choose(id);if(id==='local')seats(Math.min(count,6))}}/>
      {mode!=='online'&&<Choices title="Bàn cờ" options={[['classic','Lớn','40–80 ô'],['quick','Nhanh','2 người · 20 ô']]} value={board} onChange={pick}/>}
      {!quick&&<GameSelect className="tc-count" label="Bản đồ" value={theme} options={Object.entries(themes).map(([k,t])=>[k,t.name])} onChange={v=>{setTheme(v);save('typhu:theme',v)}}/>}
      {!quick&&<Choices title="Luật" options={[[false,'Chơi nhanh','Về lại đất mình được xây'],[true,'Cổ điển','Đủ nhóm màu mới xây']]} value={strict} onChange={setStrict}/>}
      {!quick&&!strict&&<Choices title="Mua lại đất" options={[[false,'Không'],[true,'Có','Trả gấp đôi để lấy đất vừa thuê']]} value={takeover} onChange={setTakeover}/>}
      {!quick&&<GameSelect className="tc-count" label={mode==='online'?'Sức chứa phòng':mode==='bot'?'Số người, tính cả bạn':'Số người'} value={count} options={Array.from({length:most-1},(_,i)=>[i+2,(i+2)+' người · '+sizeFor(i+2)+' ô'])} onChange={seats}/>}
      {!quick&&mode!=='online'&&<GameSelect className="tc-count" label="Cỡ bàn" value={size} options={[[0,'Theo số người · '+sizeFor(count)+' ô'],...boardSizes.map(n=>[n,n+' ô'])]} onChange={resize}/>}
      {!quick&&rule&&<p>{mode==='online'?'Nếu đủ '+count+' người: ':''}{rule}</p>}
      <Choices title="Thời lượng" options={[...quick?[]:[[0,'Đến cùng','Có thể rất lâu']],[16,'16 vòng',!quick&&count>8&&'Gợi ý cho bàn đông'],[30,'30 vòng']]} value={quick?short:rounds} onChange={length}/>
      {!quick&&<Choices title="Đấu giá" options={[[false,'Công khai','Trả thêm từng lượt'],[true,'Kín','Mỗi người trả một lần']]} value={sealed} onChange={seal}/>}
      {!quick&&count>6&&<Choices title="Xúc xắc tốc độ" options={[[false,'Không'],[true,'Có','Thêm 1 viên, ván nhanh hơn']]} value={speed} onChange={hasten}/>}
    </>}
    {(going?saved.mode==='bot':mode==='bot'&&!quick)&&<Choices title="Tốc độ máy" options={[[1,'Thường'],[2,'Nhanh'],[3,'Rất nhanh']]} value={pace} onChange={v=>{setPace(v);save('typhu:pace',String(v))}}/>}
  </StartScreen>
}
