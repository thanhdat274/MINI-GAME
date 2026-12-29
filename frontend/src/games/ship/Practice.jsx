import React,{useEffect,useState} from 'react'
import { askUser } from '../../ask'
import {randomFleet,defaults,report,computerShot,fleets,cellsOf} from './rules.mjs'
import {read,save} from '../../storage'
import BackToLibrary from '../../BackToLibrary'
import './practice.css'

const rules={...defaults,size:8}
const fleet=()=>({ships:randomFleet(rules),shots:[]})
const fresh=()=>({sea:[fleet(),fleet()],target:1})
function fire(game,cell){
  const {target}=game
  const sea=game.sea.slice()
  const old=sea[target]
  if(old.shots.includes(cell))return game
  sea[target]={...old,shots:[...old.shots,cell]}
  const {sunk,hits}=report(sea[target],8)
  const hit=hits.includes(cell)
  return {sea,target:hit?target:1-target,last:cell,side:target,hit,
    winner:sunk.length===fleets[8].length?1-target:null}
}
export default function Practice({player}){
  const key='naval-practice:'+player.type+':'+player.name
  const [game,set]=useState(()=>{try{return JSON.parse(read(key))||fresh()}catch{return fresh()}})
  useEffect(()=>{
    save(key,JSON.stringify(game))
    if(game.target||game.winner!=null)return
    const timer=setTimeout(()=>set(fire(game,computerShot(report(game.sea[0],8),rules))),750)
    return ()=>clearTimeout(timer)
  },[game,key])
  return <main className="site practice">
    <BackToLibrary/><h1>Bắn tàu</h1>
    <p>Đấu máy ngoại tuyến · Bắn trúng được đi tiếp. Ván tập tự lưu trên thiết bị và không tính hạng.</p>
    <h2 role="status">{game.winner!=null?(game.winner?'Máy thắng':'Bạn thắng!'):game.target?'Chọn ô để bắn':'Máy đang ngắm…'}</h2>
    <div className="site-grid">{[1,0].map(side=>{
      const board=game.sea[side]
      const {sunk,hits}=report(board,8)
      const ships=board.ships.flatMap((s,i)=>cellsOf(s,fleets[8][i],8))
      return <section className="site-card" key={side}>
        <h2>{side?'Vùng biển của máy':'Hạm đội của bạn'} · {sunk.length}/4 tàu chìm</h2>
        <div className="practice-sea">{Array.from({length:64},(_,i)=>{
          const fired=board.shots.includes(i)
          return <button key={i} disabled={!side||fired||game.target!==side||game.winner!=null}
            aria-label={'Ô '+(i+1)} className={game.side===side&&game.last===i?'latest':''}
            onClick={()=>set(fire(game,i))}>{fired?hits.includes(i)?'💥':'•':(!side||game.winner!=null)&&ships.includes(i)?'🚢':''}</button>
        })}</div>
      </section>
    })}</div>
    <button onClick={async ()=>{if(game.winner!=null||await askUser('Bắt đầu lại với hạm đội mới?'))set(fresh())}}>Ván mới</button>
  </main>
}
