import {outputFor,volumeOf} from '../../feedback.mjs'
import React,{useEffect,useRef,useState} from 'react'
import {checkIn} from './extra.mjs'

const effects={
  horn:[[0,410,410,.65],[0,510,510,.65]],
  clock:Array.from({length:5},(_,i)=>[i*.5,i%2?900:1300,300,.055]),
  siren:[[0,530,1050,.5],[.5,1050,530,.5],[1,530,1050,.5],[1.5,1050,530,.5]],
  bell:[[0,830,830,.95],[.48,660,660,1.5]],
  drop:[[0,380,1500,.16],[.8,380,1500,.16]],
  cat:[[0,440,900,.22],[.2,900,340,.56]],
  bird:Array.from({length:6},(_,i)=>[i*.23,1700,3200-i%3*350,.14])
}
export function Listen({id}){
  const ctx=useRef()
  const [error,warn]=useState('')
  useEffect(()=>()=>{ctx.current?.close()},[])
  function play(){
    if(!volumeOf())return warn('Hãy tăng âm lượng chung trong Tài khoản để nghe gợi ý.')
    warn('')
    try{
      ctx.current?.close()
      const c=ctx.current=new AudioContext()
      for(const [at,start,end,duration] of effects[id]){
        const osc=c.createOscillator(),gain=c.createGain(),t=c.currentTime+at
        osc.type=id==='horn'?'sawtooth':id==='cat'?'triangle':'sine'
        osc.frequency.setValueAtTime(start,t)
        osc.frequency.linearRampToValueAtTime(end,t+duration)
        gain.gain.setValueAtTime(0,t)
        gain.gain.linearRampToValueAtTime(.13,t+.012)
        gain.gain.exponentialRampToValueAtTime(.001,t+duration)
        osc.connect(gain).connect(outputFor(c))
        osc.start(t);osc.stop(t+duration)
      }
    }catch{warn('Trình duyệt không hỗ trợ phát âm thanh.')}
  }
  return <><button onClick={play}>🔊 Nghe âm thanh</button>{error}</>
}

export function Puzzle({icon,opened,reveal}){
  return <div className="gs-puzzle"><span aria-hidden="true">{icon}</span>
    {Array.from({length:16},(_,i)=><button key={i} aria-label={'Mở ô '+(i+1)} disabled={opened.includes(i)} onClick={()=>reveal([...opened,i])}>{i+1}</button>)}
  </div>
}

export function Tasks({p,update,today}){
  const next=checkIn(p,new Date()),same=p.taskDay===today
  return <details className="gs-line"><summary>🎁 Điểm danh · Ngày {next.streak}/7 · {next===p?'Đã nhận':'+'+(next.coins-p.coins)+' xu'}</summary>
    {next!==p&&<button onClick={()=>update(next)}>Nhận {next.coins-p.coins} xu</button>}
    <p>Giải 10 từ · {Math.min(10,same?p.solved:0)}/10 · +25 xu</p>
    <p>Chuỗi thắng đạt 5 · {Math.min(5,same?p.chain:0)}/5 · +20 xu</p>
    <small>Thưởng nhiệm vụ tự cộng trong Gameshow chơi đơn. Điểm danh liên tiếp mỗi ngày tăng 5 xu, sau ngày 7 bắt đầu lại.</small>
  </details>
}
export function Locker({p,update}){
  return <>
    <h3>Bộ sưu tập · {p.book?.length||0} từ</h3>
    <details><summary>Xem từ đã giải</summary>{p.book?.join(' · ')||'Chưa có từ nào.'}</details>
    <h3>Trang trí cá nhân</h3>
    {Object.entries({avatar:['🐱','🦊','🐼','🦄'],frame:['Cơ bản','Vàng','Tím'],effect:['🎉','💎','🌸'],title:['Tự động','Thánh Đoán','Giáo Sư Tiếng Việt','Não To','Trùm Đố Mẹo']}).map(([key,options])=>
      <div key={key} className="gs-line"><b>{{avatar:'Avatar',frame:'Khung',effect:'Pháo giấy',title:'Danh hiệu'}[key]}</b><br/>
        {options.map((v,i)=>{
          const price=i&&!p.owned?.includes(v)?30:0
          return <button key={v} disabled={p.coins<price||(p[key]||options[0])===v} onClick={()=>update({...p,coins:p.coins-price,[key]:v,owned:[...new Set([...(p.owned||[]),v])]})}>{v}{price?' · 30 xu':''}</button>
        })}
      </div>)}
  </>
}
