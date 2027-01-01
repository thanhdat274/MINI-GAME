import React,{useEffect,useState} from 'react'
import ModeButton from '../../ModeButton'
import { askUser } from '../../ask'
import SoundButton from '../../SoundButton'
import {save} from '../../storage'
import City,{colors} from './Board'
import {create,current,play,bidders,mapFor} from './city.mjs'
import {act,cover,nextBidder,robotSale} from './bot.mjs'
import {trade,prune,hustle} from './trade.mjs'

const bots=['Máy Mai','Máy Lan','Máy Cúc','Máy Trúc','Máy Sen','Máy Đào','Máy Quế','Máy Hồng','Máy Nhài']
export function restore(text){
  try{
    const saved=JSON.parse(text),{game,players}=saved.r
    if(game.phase!=='end'&&game.players.length===players.length&&mapFor(game)[game.players[0].pos])return saved
  }catch{}
  return null
}
function begin({mode,count,limit,name,sealed,speed,strict,board,theme,takeover}){
  const players=Array.from({length:count},(_,i)=>mode==='bot'?i?{name:bots[i-1],bot:true}:{name}:{name:'Người '+(i+1)})
  return {players,trades:[],game:create(count,limit,{sealed,speed,strict,board,theme,takeover})}
}
// Một thiết bị: đấu máy hoặc chuyền tay nhau. Dùng chung luật và giao diện với phòng online.
export default function Local({setup,saved,saveKey,sound,exit}){
  const [mode]=useState(saved?.mode||setup.mode)
  const [r,set]=useState(()=>saved?.r||begin(setup)),[err,error]=useState(''),[round,next]=useState(0)
  const pace=mode==='bot'?setup.pace:1
  const g=r.game,{players}=r,robot=i=>!!players[i].bot
  function update(fn){
    const copy=structuredClone(r),result=fn(copy)
    prune(copy,0)
    if(copy.players.every((p,i)=>p.bot||copy.game.players[i].out))copy.game.phase='end'
    set(copy)
    return result
  }
  useEffect(()=>save(saveKey,g.phase==='end'?'':JSON.stringify({mode,r})),[r])
  const asked=r.trades.find(t=>!robot(t.to))
  useEffect(()=>{
    if(g.phase==='end'||asked)return
    const auction=g.phase==='auction',id=auction?nextBidder(g,robot):current(g)
    if(id===undefined||!robot(id))return
    const timer=setTimeout(()=>update(c=>{
      if(auction)return robotSale(c.game,robot)
      const count=c.trades.length
      hustle(c,id,0)
      // Có đề nghị cho người chơi thì chờ trả lời rồi máy mới gieo.
      if(c.trades.length===count)act(c.game,id)
    }),(auction?[700,350,120]:[1500,750,250])[pace-1])
    return ()=>clearTimeout(timer)
  },[r])
  let seat=0
  if(mode==='local'){
    seat=asked?asked.to:current(g)
    if(g.phase==='auction'&&!asked){
      const ids=bidders(g)
      seat=ids.find(i=>i>g.sale.last)??ids[0]
    }
  }
  async function send(action,data={}){
    error('')
    if(action==='again'){set(begin({mode,count:players.length,limit:g.limit,name:players[0].name,sealed:g.sealed,speed:g.speed,strict:g.strict,board:g.boardSize,theme:g.theme,takeover:g.takeover}));next(round+1);return true}
    const fail=update(c=>action==='trade'?trade(c,seat,data,0):(data.move==='cover'?cover(c.game,seat):play(c.game,seat,data.move,data.value))?'':'Không thực hiện được lúc này.')
    if(fail)error(fail)
    return !fail
  }
  const room={seat,names:players.map(p=>p.name),bots:players.map(p=>!!p.bot),online:players.map(()=>true),game:g,
    trades:r.trades.filter(t=>t.from===seat||t.to===seat),host:seat,local:true,pace,shared:mode==='local'}
  const handoffReason=asked?'Trả lời đề nghị thương lượng':g.phase==='auction'?'Lượt trả giá đấu giá':g.phase==='debt'?'Xoay tiền trả nợ':g.phase==='deal'?'Quyết định mua đất':g.phase==='visit'?'Nâng cấp nhà':g.phase==='seize'?'Mua lại đất':'Gieo xúc xắc'
  return <main className="tc">
    <header><b>Cờ tỷ phú</b><SoundButton sound={sound}/>
      <ModeButton onClick={async ()=>{if(g.phase==='end'||await askUser('Rời ván? Ván được lưu để chơi tiếp sau.'))exit()}}>⚙ Đổi chế độ</ModeButton></header>
    {err&&<p role="alert">{err}</p>}
    {mode==='local'&&g.phase!=='end'&&<div key={seat+'-'+g.phase+'-'+(asked?.id||'')} className="tc-handoff" style={{'--p':colors[seat]}} role="status">
      <i>{seat+1}</i>
      <span>Chuyền máy cho <strong>{room.names[seat]}</strong> · {handoffReason}</span>
    </div>}
    <City key={round} room={room} send={send} sound={sound}/>
  </main>
}
