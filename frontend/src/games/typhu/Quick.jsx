import React,{useState,useEffect,useRef} from 'react'
import ModeButton from '../../ModeButton'
import { askUser } from '../../ask'
import SoundButton from '../../SoundButton'
import {tiles,fresh,step,worth,rent,offer,auto,winner} from './rules.mjs'

const colors=['#ff826a','#50c9ff']
const zones=['#ffb253','#49d5ad','#bc99ff','#ff96bb']
const icons={0:'➜',3:'🎁',5:'🎟️',9:'🌉',10:'🎁',13:'🎟️',15:'🎆',18:'🎁'}
// Bản nhanh 20 ô cho hai người, luật riêng trong rules.mjs.
export default function Quick({versus,rounds,sound,exit}){
  const [g,set]=useState(()=>fresh(versus,rounds))
  const primary=useRef(null)
  const {bot,turn,phase,limit,players,land,die}=g
  const id=turn%2,p=players[id],done=phase==='end',cpu=bot && id===1 && !done
  const names=bot?['Bạn','Máy']:['Người 1','Người 2']
  const o=offer(g)
  function act(a){
    sound.play(a==='buy'?'match':'flip')
    set(step(g,a,Math.random()))
  }
  useEffect(()=>{
    if(!cpu) return
    const timer=setTimeout(()=>act(auto(g)),1050)
    return ()=>clearTimeout(timer)
  },[g])
  useEffect(()=>{
    function onKey(e){
      if(e.code!=='Space'||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
      if(e.target.closest?.('button,input,select,textarea,a,summary,dialog,[role=dialog]'))return
      if(!primary.current||primary.current.disabled)return
      e.preventDefault()
      primary.current.click()
    }
    window.addEventListener('keydown',onKey)
    return ()=>window.removeEventListener('keydown',onKey)
  },[])
  function destination(k){
    const i=(p.pos+die+k)%20,t=tiles[i],l=land[i]
    return t.name+(l && l.id!==id?' −'+rent(g,i):'')
  }
  return <main className="tp">
    <header><strong>Cờ tỷ phú · Nhanh</strong><SoundButton sound={sound}/><ModeButton onClick={async ()=>{
      if(done||await askUser('Bỏ ván hiện tại?'))exit()
    }}>⚙ Đổi chế độ</ModeButton></header>
    <div className="tp-scores">{players.map((a,j)=><section key={j} style={{borderColor:colors[j],background:!done&&id===j?colors[j]:'var(--surface)',color:!done&&id===j?'#171832':'var(--ink)'}}>
      <b>{names[j]} · {a.cash} xu</b><br/>Tài sản {worth(g,j)} · {a.tickets} vé
    </section>)}</div>
    <div className="tp-board">
      {tiles.map(({name,price,zone},i)=>{
        const col=i<=5?i+1:i<=10?6:i<=15?16-i:1
        const row=i<=5?1:i<=10?i-4:i<=15?6:21-i
        const l=land[i],d=(i-p.pos+20)%20
        return <div key={i} className="tp-cell" style={{gridArea:row+' / '+col,background:l?colors[l.id]:'#fff8e4',borderTopColor:price?zones[zone]:'#ffd955',outline:phase==='move'&&(d===die||p.tickets>0&&d===die+1)?'3px solid #ffd955':''}}>
          <b>{name}</b><span>{l?'⌂'.repeat(l.level+1)+' '+rent(g,i):price||icons[i]}</span>
          <div>{players.map((a,j)=>a.pos===i&&<i key={j} style={{background:colors[j]}}>{j+1}</i>)}</div>
        </div>
      })}
      <section className="tp-center" aria-live="polite">
        <small>DỌC MIỀN VIỆT · {Math.min(limit,1+Math.floor(turn/2))}/{limit}</small>
        <strong style={{color:done?'#ffe274':colors[id]}}>{done?(winner(g)<0?'Hòa!':names[winner(g)]+' thắng!'):'Lượt '+names[id]}</strong>
        {phase==='move'&&<div key={turn} className="tp-die">{'⚀⚁⚂⚃⚄⚅'[die-1]}</div>}
        {done?<><b>{players.some(a=>a.cash<0)?'Phá sản':'Tổng tài sản'} · {worth(g,0)} – {worth(g,1)}</b><button ref={primary} className="primary" onClick={()=>set(fresh(bot,limit))}>Chơi lại</button></>:
        cpu?<b>{phase==='deal'?g.log[0].msg:'Máy đang chọn…'}</b>:
        phase==='roll'?<button ref={primary} className="primary" onClick={()=>act('roll')}>⚄ Gieo xúc xắc</button>:
        phase==='move'?<><button ref={primary} className="primary" onClick={()=>act('move')}>{die} bước · {destination(0)}</button>
        {!!p.tickets&&<button onClick={()=>act('extra')}>+1 bằng vé · {destination(1)}</button>}</>:
        <><b>{g.log[0].msg}</b>{o&&<><span>Thu {o.after} xu/lần</span><button ref={primary} className="primary" disabled={p.cash<o.cost} onClick={()=>act('buy')}>{p.cash<o.cost?'Thiếu xu':o.label} · {o.cost}</button></>}
        <button ref={o&&p.cash>=o.cost?undefined:primary} onClick={()=>act('pass')}>{o?'Bỏ qua':'Hết lượt'}</button></>}
        {!cpu&&<span className="tp-hint" aria-hidden="true"><kbd>Space</kbd> {done?'Chơi lại':phase==='roll'?'Gieo':phase==='move'?'Đi':'Chọn'}</span>}
      </section>
    </div>
    <aside>Ô trắng ghi giá mua · Ô màu ghi tiền thuê<br/>Hai lô cùng dải màu tăng 40 xu tiền thuê mỗi lô.</aside>
    {g.log.map((a,j)=><div key={j} className="tp-log"><b style={{background:colors[a.id]}}>{names[a.id]}</b> {a.msg}</div>)}
  </main>
}
