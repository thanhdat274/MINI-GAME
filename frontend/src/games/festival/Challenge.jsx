import React from 'react'
import {needle} from './rules.mjs'
export function Challenge({v,label,second,now,hit}){
 const {q,score,pos,count,last,delta}=v
 const game=v.order[v.round],show=game===3&&now<q.show
 const hot=game===7&&now>=q.green
 return <section className="festChallenge">
 <header><b>{label}</b><span>{last&&delta!==null&&now-last<440?(delta>0?'+'+delta:'Trượt'):'Điểm'} <b>{score}</b></span></header>
 <div className={'festPrompt game'+game}>
 {game===0&&<span>🔨</span>}
 {game===2&&<div className="festRun"><span style={{left:Math.min(90,score%40*2.25)+'%'}}>🏃</span>🏁</div>}
 {game===3&&(show?<span>{v.seq?.map(k=>q.options[k]).join(' ')}</span>:<span>{'●'.repeat(pos)}{'○'.repeat(count-pos)}</span>)}
 {game===4&&<div className="festTrack"><span style={{left:(q.center-14)+'%'}}/><i style={{left:needle(now,q.at)+'%'}}/></div>}
 {game===7&&<div className={'festLight '+(hot?'go':'')}>{hot?'🟢 BẤM NGAY':'🔴 CHỜ'}</div>}
 {q.text&&<b>{q.text}</b>}
 {q.icons&&<div className="festFruits">{q.icons.map((icon,i)=><span key={i}>{icon}</span>)}</div>}
 </div>
 <div className={'festButtons count'+q.options.length}>
 {q.options.map((option,i)=><button key={i} disabled={show||now>=v.until} className={q.lit===i?'lit':''}
 onClick={()=>hit(second?1:0,i)}><small>{(second?'JKL;':'1234')[i]}</small>{option}</button>)}
 </div>
 </section>
}

