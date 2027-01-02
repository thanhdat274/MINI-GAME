import React,{useState} from 'react'
import OnlineRoom,{useSeconds} from './OnlineRoom'
import {CARD_TYPES,findPairs} from './games/meowboom/rules.mjs'
import {TEAM_LABEL,giveClue} from './games/codenames/rules.mjs'
import './competition.css'

const config={
 quiz:{path:'rung-chuong-vang',seats:20,rules:[['Số câu','length',[5,10,15].map(n=>[n,n+' câu'])]],note:'15 giây mỗi câu. Mỗi câu đúng được 1 điểm, nhiều điểm nhất thắng.'},
 codenames:{path:'mat-danh',seats:4,rules:[],note:'Ghế 1 và 2 đoán từ cho Đỏ và Xanh. Ghế 3 và 4 lần lượt ra gợi ý cho hai đội. Máy bù ghế trống.'},
 meowboom:{path:'meo-no',seats:5,rules:[['Số ghế','size',[3,4,5].map(n=>[n,n+' ghế'])]],note:'Máy bù ghế trống. Mỗi lượt có 45 giây để chọn bài hoặc rút.'}
}
function Questions({g,play}){
 const open=g.phase==='question'
 return <>
 {g.winners&&<h2>{g.winners.length?'🏆 '+g.winners.map(i=>g.names[i]).join(', ')+' đứng đầu':'Hòa · Chưa ai ghi điểm'}</h2>}
 <h2>Câu {g.index+1}/{g.length} · {g.q}</h2>
 <div className="matchChoices">{g.options.map((v,i)=><button key={i} disabled={!open||g.choice!==null}
 className={i===g.answer?'correct':i===g.choice?'selected':''} onClick={()=>play({index:g.index,choice:i})}>
 {i===g.answer?'✓ ':''}{'ABCD'[i]}. {v}{i===g.choice?' · Bạn chọn':''}</button>)}</div>
 {open?g.choice!==null&&<p>Đã ghi nhận. Đang chờ các bạn…</p>:<p>{g.explain}</p>}
 <ol>{g.scores.map((v,i)=>({v,i})).sort((a,b)=>b.v-a.v).map(({i,v})=><li key={i}>{g.names[i]}{i===g.me?' (bạn)':''} · {v} điểm</li>)}</ol>
 </>
}
function Words({g,send,mine}){
 const [word,type]=useState(''),[count,set]=useState(1)
 const error=mine&&g.stage==='clue'&&word?giveClue({phase:'clue',cards:g.cards,log:[]},word,count).error:null
 return <>
 <p>Bạn là {g.me<2?'người đoán':'đội trưởng'} {TEAM_LABEL[g.me%2?'blue':'red']} · 🔴 {g.counts.red} / 🔵 {g.counts.blue}</p>
 {g.winner?<h2>{TEAM_LABEL[g.winner]} thắng!</h2>:<b>{TEAM_LABEL[g.turn]} · {g.clue?g.clue.word+' ('+g.clue.count+') · Còn '+g.clue.left+' lượt đoán':'Đang ra gợi ý'}</b>}
 <div className="matchWords">{g.cards.map((c,i)=><button key={i} className={c.role||''}
 disabled={!mine||g.stage!=='guess'||c.revealed} onClick={()=>send({index:i})}>
 {c.revealed?'✓ ':''}{c.word}</button>)}</div>
 {mine&&g.stage==='clue'&&<><input aria-label="Từ gợi ý" placeholder="Từ gợi ý" maxLength={40} value={word} onChange={e=>type(e.target.value)}/>
 <select aria-label="Số từ" value={count} onChange={e=>set(Number(e.target.value))}>{Array.from({length:9},(_,i)=><option key={i}>{i+1}</option>)}</select>
 <button disabled={!word.trim()||!!error} onClick={()=>send({word,count})}>Gửi gợi ý</button>{error&&<p>{error}</p>}</>}
 {mine&&g.stage==='guess'&&<button onClick={()=>send({action:'end'})}>Dừng đoán</button>}
 </>
}
const label=type=>CARD_TYPES[type].icon+' '+CARD_TYPES[type].short
function Cats({g,send,mine}){
 const [target,pick]=useState(-1)
 const others=g.players.flatMap((p,i)=>p.alive&&p.count&&i!==g.me?[i]:[])
 const to=others.includes(target)?target:others[0]
 const giving=g.stage==='give',playing=g.stage==='play'
 const pairs=findPairs(g.hand)
 return <>
 <p>{g.players.map((p,i)=><span key={i} className="matchSeat">{g.names[i]}{g.me===i?' (bạn)':''} · {p.alive?p.count+' lá':'💥'}</span>)}</p>
 {g.winner!=null?<h2>🏆 {g.names[g.winner]} thắng!</h2>:<p>Nọc còn {g.deck} lá · Còn {g.turns} lượt {g.discard?' · Vừa đánh '+label(g.discard):''}</p>}
 {g.peek&&<p>👁️ Tiếp theo · {g.peek.map(c=>label(c.type)).join(' → ')}</p>}
 {mine&&g.stage==='nope'&&<><p>{g.names[g.pending.actor]} dùng {g.pending.kind==='pair'?'đôi mèo':label(g.pending.kind)} {g.pending.target!=null?'với '+g.names[g.pending.target]:''}{g.pending.noped?' · Đã bị chặn':''}</p>
 <button onClick={()=>send({block:true})}>Chặn</button><button onClick={()=>send({block:false})}>Bỏ qua</button></>}
 {mine&&giving&&<p>Chọn một lá để đưa cho {g.names[g.pending.actor]}</p>}
 {mine&&g.stage==='defuse_place'&&<><p>Đã gỡ bom. Đặt lại vào đâu?</p>{['top','random','bottom'].map((place,i)=><button key={place} onClick={()=>send({place})}>{['Trên cùng','Ngẫu nhiên','Dưới cùng'][i]}</button>)}</>}
 {mine&&playing&&<>
 <button className="primary" onClick={()=>send({action:'draw'})}>Rút bài</button>
 {others.length>0&&<label> Nhắm vào <select value={to} onChange={e=>pick(Number(e.target.value))}>{others.map(i=><option key={i} value={i}>{g.names[i]}</option>)}</select></label>}
 {pairs.map(pair=><button key={pair} disabled={to==null} onClick={()=>send({pair,target:to})}>Đánh đôi {label(pair)}</button>)}</>}
 <div className="matchChoices">{g.hand.map(({type,id})=><button key={id} title={CARD_TYPES[type].desc}
 disabled={!mine||!giving&&(!playing||['defuse','nope','cat1','cat2','cat3'].includes(type)||type==='favor'&&to==null)}
 onClick={()=>send({id,target:to})}>{label(type)}</button>)}</div>
 </>
}
function Table({game,g,play,now,isHost,replay,busy}){
 const end=g.phase==='end',mine=!end&&g.active===g.me
 const seconds=useSeconds(end?0:g.until,now)
 const Board={quiz:Questions,meowboom:Cats,codenames:Words}[game]
 return <main className="matchPanel">
 <header>{end?'🏆 Chung cuộc':(mine?'Lượt của bạn':g.active!=null?'Lượt '+g.names[g.active]:'🔔 Rung chuông vàng')+' · '+seconds+'s'}</header>
 <Board key={g.rev??g.index} g={g} mine={mine} play={play} send={data=>play({...data,rev:g.rev})}/>
 {end&&(isHost?<button className="primary" disabled={busy} onClick={replay}>Chơi lại</button>:<p>Đợi chủ phòng mở ván tiếp theo.</p>)}
 </main>
}
export default function Competition({game,back}){
 return <OnlineRoom game={game} {...config[game]} values={{}} back={back}>{props=><Table {...props} game={game}/>}</OnlineRoom>
}
