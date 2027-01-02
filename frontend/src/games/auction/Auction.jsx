import React,{useEffect,useRef,useState} from 'react'
import { later } from '../../later'
import ModeButton from '../../ModeButton'
import StartScreen,{Choices} from '../../StartScreen'
import GameSelect from '../../ui/GameSelect'
import SegmentedControl from '../../ui/SegmentedControl'
import {post,errorText} from '../../site'
import {holdSeat,joinAny,startCode} from '../../rooms'
import {FindRoom} from '../../RoomLobby'
import Invite from '../ship/Invite'
import {askUser} from '../../ask'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import shield from '../ship/audio/shield.wav'
import victory from '../caro/audio/victory.mp3'
import loss from '../caro/audio/loss.mp3'
import {start,act,advance,view,bot,modes,traits,goals,minimum,price,repair,wealth,tasks,fee,target} from './rules.mjs'
import {catalog,warehouses,icons,rarity} from './catalog.mjs'
import {Box} from './Cover'
import './auction.css'
const path='dau-gia-kho-hang-bi-an',files={flip,match,shield,victory,loss}
const key='auction-career-v1',money=n=>n.toLocaleString('vi-VN')
function load(){
 try{
  const g=JSON.parse(localStorage.getItem(key))
  if(g?.mode===0&&g.players?.length>1)return g
 }catch{}
}
function Item({g,x}){
 const a=catalog[x.id]
 return <div className={'aucItem tier'+a.tier}>
 <span>{icons[a.group]}</span><b>{a.name}</b>
 <small>{rarity[a.tier]}{x.broken?' · Hỏng':''}</small><strong>{money(price(g,x))} xu</strong>
 </div>
}
export default function Auction(){
 const [mode,choose]=useState(0),[days,length]=useState(5),[n,count]=useState(4),[level,skill]=useState(1)
 const [local,store]=useState(null),[saved,save]=useState(load),[access,hand]=useState(-1)
 const [tab,setTab]=useState(0),[remote,network]=useState(false),[amount,typeBid]=useState('')
 const [now,time]=useState(Date.now)
 const [code,type]=useState(()=>startCode('auction')),[online,lobby]=useState(!!code)
 const [s,set]=useState(null),[error,warn]=useState(''),[busy,wait]=useState(false)
 const lock=useRef(false),request=useRef(),seq=useRef(0),heard=useRef(null)
 const sound=useGameSounds('auction:sound',files)
 function menu(){
  store(null);setTab(0);hand(-1)
  seq.current++;lock.current=false;wait(false);set(null);type('');lobby(false);warn('')
  holdSeat('auction','');history.replaceState(null,'','/'+path)
 }
 async function send(op,patch={}){
  if(lock.current)return
  const id=++seq.current
  if(op!=='sync'){lock.current=true;wait(true)}
  try{
   const data={code,mode,days,...patch}
   const r=op==='quick'?await joinAny('auction',data):await post('auction/'+op,data)
   if(seq.current!==id)return
   if(r.left)return menu()
   if(!s){
    type(r.code);holdSeat('auction',r.me<0?'':r.code)
    history.replaceState(null,'','/'+path+'?phong='+r.code)
   }
   set(r)
   if(op!=='sync')warn(r.rejected?'Lượt hoặc giá đã thay đổi. Hãy kiểm tra lại.':'')
   else warn(old=>old===errorText({})?'':old)
  }catch(e){
   if(seq.current!==id)return
   if([403,404].includes(e.status)){menu();lobby(true)}
   warn(errorText(e))
  }finally{if(seq.current===id){lock.current=false;wait(false)}}
 }
 request.current=send
 useEffect(()=>{if(code)send('join')},[])
 useEffect(()=>{
  if(!s?.code)return
  let stop=false,t
  async function poll(){await request.current('sync');if(!stop)t=later(poll,450)}
  t=later(poll,800)
  return ()=>{stop=true;t?.()}
 },[s?.code])
 const onlineMode=mode===3||mode>=4&&remote
 const raw=s?s.game:local
 const me=s?s.me:local?.mode===2?local.turn:0
 const g=s?raw:raw&&view(raw,me)
 const names=s?.names||local?.players.map((p,i)=>p.bot?traits[(i-1)%4]+' '+i:local.mode===2?'Người '+(i+1):'Bạn')
 const ended=g?.phase==='end'
 function persist(next){
  store(next)
  if(next.mode===0){
   save(next)
   try{localStorage.setItem(key,JSON.stringify(next))}catch{warn('Không thể lưu sự nghiệp trên trình duyệt.')}
  }
 }
 function begin(reset=false){
  sound.prepare()
  hand(-1);setTab(0);typeBid('')
  if(onlineMode)return lobby(true)
  persist(mode===0&&saved&&!reset?saved:start(n,mode,Date.now(),1,level,days))
 }
 useEffect(()=>{
  if(!local||ended)return
  const auto=local.players[local.turn].bot
  if(!auto&&!local.until)return
  const id=setTimeout(()=>{
   const next=structuredClone(local),t=Date.now()
   if(!advance(next,t)&&auto)bot(next,t)
   persist(next)
  },auto?(local.phase==='bid'?450:950):Math.max(0,local.until-Date.now())+5)
  return ()=>clearTimeout(id)
 },[local])
 useEffect(()=>{
  if(!local?.until)return
  time(Date.now())
  const timer=setInterval(()=>time(Date.now()),200)
  return ()=>clearInterval(timer)
 },[local?.until])
 useEffect(()=>{
  if(!g){heard.current=null;return}
  typeBid('');setTab(0)
  if(heard.current){
   if(ended)sound.play(g.winners.includes(me)?'victory':'loss')
   else sound.play(g.phase==='unpack'?'match':'flip')
  }
  heard.current=true
 },[g?.turn,g?.phase,g?.day,g?.match])
 function move(op,slot,bid){
  const freeOp=['buy','sell','bulk','fix'].includes(op)
  if(!g||busy||ended||(!freeOp&&me!==g.turn)||(freeOp&&(!g.players[me]||g.players[me].out)))return
  const d={match:g.match,rev:g.rev,op,slot,amount:bid}
  if(s)return send('move',d)
  const next=structuredClone(local),t=Date.now()
  if(!advance(next,t)&&!act(next,me,d,t))return warn('Không thể thực hiện giao dịch này.')
  if(op==='open'||op==='fix')sound.play('shield')
  warn('');persist(next)
 }
 const alert=error&&<p role="alert">{error}</p>
 if(!local&&!s&&!online)return <StartScreen path={path} start={()=>begin()} label={mode===0&&saved?'Tiếp tục · Ngày '+saved.day:'▶ Bắt đầu chơi'}>
 <Choices title="Chế độ" columns={2} options={modes.map((v,i)=>[i,v])} value={mode} onChange={choose}/>
 <p>{goals[mode]}</p>
 {mode>=4&&<Choices title="Đối thủ" options={[[false,'Đấu máy'],[true,'Online']]} value={remote} onChange={network}/>}
 {!onlineMode&&!(mode===0&&saved)&&<GameSelect label={'Số người'+(mode!==2?' gồm cả máy':'')} value={n} options={[2,3,4,5,6,7,8].map(i=>[i,String(i)])} onChange={count}/>}
 {!onlineMode&&mode!==2&&!(mode===0&&saved)&&<Choices title="Độ khó của máy" options={['Dễ','Vừa','Khó'].map((v,i)=>[i,v])} value={level} onChange={skill}/>}
 {mode!==0&&mode!==6&&<Choices title="Số phiên đấu giá" options={[3,5,10].map(v=>[v,v+' ngày'])} value={days} onChange={length}/>}
 {mode===0&&saved&&<button onClick={async()=>{if(await askUser('Xóa sự nghiệp đã lưu và chơi lại từ đầu?'))begin(true)}}>Sự nghiệp mới</button>}
 </StartScreen>
 if(!s&&online)return <main className="auctionGame"><h2>Đấu giá kho hàng bí ẩn</h2><FindRoom {...{code,type,busy}} request={send} back={menu}>{alert}</FindRoom></main>
 async function leave(){
  if(!g||ended||g.mode===0||me<0||await askUser('Rời phiên đấu giá hiện tại?'))s&&me>=0?send('leave'):menu()
 }
 const exit=<ModeButton disabled={busy} onClick={leave}>{s?'Rời phòng':g?.mode===0?'⚙ Lưu và thoát':'⚙ Đổi chế độ'}</ModeButton>
 if(!g)return <main className="auctionGame">
 <h2>Phòng {code}</h2>{alert}
 <Invite code={code} path={path} people={names} host={s.host} me={me} size={12} busy={busy} change={me===s.host?v=>send('configure',v):undefined}
  rules={[['Thể thức',s.mode,[3,4,5,6].map(i=>[i,i===3?'Tiêu chuẩn':modes[i]]),'mode'],['Số ngày',s.mode===6?10:s.days,[3,5,10].map(d=>[d,d+' ngày']),s.mode===6?'':'days']]}
  note={goals[s.mode]}/>
 {me===s.host?<button className="primary" disabled={busy||names.length<2} onClick={()=>send('start')}>Mở phiên đấu giá</button>:<p>Chờ chủ phòng mở phiên.</p>}
 {exit}</main>
 if(g.mode===2&&access!==me&&!ended)return <main className="auctionGame"><section className="aucCurtain">
 <Box/><h2>Chuyển máy cho {names[me]}</h2>
 <p>Ngày {g.day} · Thông tin xem trước là riêng tư.</p><button className="primary" onClick={()=>hand(me)}>Nhận lượt</button></section>{exit}</main>
 const p=g.players[me],mine=g.turn===me&&!ended&&!busy,canTrade=Boolean(p)&&!p.out&&!ended&&!busy,min=minimum(g),bidding=g.phase==='bid'
 const val=i=>i===me?wealth(g,p):g.players[i].value
 const ranking=g.players.map((_,i)=>i).sort((a,b)=>Number(g.players[a].out)-Number(g.players[b].out)||val(b)-val(a))
 const offer=g.offer,seconds=Math.max(0,Math.ceil((g.until-(s?.now??now))/1000))
 const summary=<div className="aucRank">{ranking.map(i=><div key={i} className={g.turn===i&&!ended?'aucActive':''}>
 <b>{names[i]}{i===me?' ★':''}</b><span>{g.players[i].out?'Đã loại':g.players[i].pass&&!ended?'Đã bỏ':g.leader===i?'🔨':g.players[i].won+' kho'}</span>
 <strong>{money(val(i))}</strong></div>)}</div>
 return <main className="auctionGame">
 <div className="aucBar"><b>{modes[g.mode]} · {g.day}/{g.days}</b><b>{p?'🪙 '+money(p.cash):'Khán giả'}</b>{!!g.until&&<b>⏱ {seconds}s</b>}<SoundButton sound={sound}/></div>
 {alert}
 {ended&&<div className="aucResult"><h2>{g.winners.length?'🏆 '+g.winners.map(i=>names[i]).join(' & ')+' chiến thắng!':'Chưa có người đạt mục tiêu'}</h2>
 {summary}{(!s||me===s.host)&&<button className="primary" onClick={()=>s?send('start'):begin(true)}>Chơi lại</button>}</div>}
 {g.mode===0&&!ended&&<small>Sự nghiệp · Đứng đầu với {money(target(g))} xu sau 15 ngày · {p.claimed.length}/5 nhiệm vụ</small>}
 {g.mode===6&&!ended&&<p>Phí thuê cuối ngày · {money(fee(g))} xu</p>}
 <div className="aucLayout"><section>
 <div className="aucUnit">
 <h2>{icons[g.group]} {warehouses[g.group]} · Kho {String(g.day).padStart(2,'0')}</h2>
 <div className="aucCrates">{g.lot.map((x,j)=>{
 const scan=bidding&&g.mode!==4&&!p?.scanned&&p?.cash>=60
 return x?<Item g={g} x={x} key={j}/>:<button key={j} disabled={!mine||bidding&&!scan} onClick={()=>move(bidding?'scan':'open',j)}>
 <Box gold={g.bonus&&j===5}/><small>{!bidding?'Mở thùng '+(j+1):mine&&scan?'🔎 Soi · 60':'Niêm phong'}</small></button>
 })}</div>
 <small>{g.bonus?'Rương vàng · Chắc chắn có đồ hiếm trở lên':g.mode===4?'Đấu mù · Không được soi thùng':'Kính lúp · Tối đa 1 lần mỗi phiên'}</small>
 </div>
 {!ended&&<div className="aucBid">
 <b>{g.phase==='unsold'?'Không ai mua kho':(bidding?g.leader<0?'Khởi điểm':names[g.leader]+' dẫn giá':names[g.leader]+' mua kho')+' · '+money(g.bid)+' xu'}</b>
 {!mine?<p>Đang chờ {names[g.turn]} {bidding?'trả giá':'kiểm kho'}…</p>:bidding?<><div className="aucActions">
 <button className="primary" disabled={p.cash<min} onClick={()=>move('bid',null,min)}>Trả {money(min)}</button>
 <button disabled={p.cash<min+400} onClick={()=>move('bid',null,min+400)}>Trả {money(min+400)}</button>
 <button onClick={()=>move('pass')}>Bỏ lượt</button></div>
 <form onSubmit={e=>{e.preventDefault();move('bid',null,+amount)}}>
 <input type="number" min={min} max={p.cash} value={amount} onChange={e=>typeBid(e.target.value)} placeholder={'Từ '+money(min)} aria-label="Giá tự chọn"/>
 <button disabled={!Number.isInteger(+amount)||+amount<min||+amount>p.cash}>Ra giá</button></form></>:<>
 {g.phase==='unpack'&&<p>Đã mở {g.opened.length}/6 thùng · Đồ chuyển vào túi của bạn.</p>}
 <button className="primary" onClick={()=>move('next')}>{g.phase==='unpack'&&g.opened.length<6?'Nhận tất cả và ':''}{g.day===g.days?'Tổng kết':'Qua ngày'}</button></>}
 </div>}
 {g.last&&<details className="aucLast"><summary>Ngày {g.last.day} · {g.last.leader<0?'Không bán':names[g.last.leader]+' · Chênh lệch '+money(g.last.value-g.last.bid)+' xu'}</summary>
 <small>Giá bán đồ trước khi sửa · {money(g.last.value)} xu</small>
 <p>{g.last.lot.map(x=>catalog[x.id].name).join(' · ')}</p></details>}
 </section>
 <aside>
 {!ended&&<><h3>Tổng tài sản</h3>{summary}</>}
 {p&&<><SegmentedControl className="aucTabs" size="sm" fullWidth ariaLabel="Mục kho đấu giá" value={tab} onChange={setTab} options={['Túi ('+p.items.length+')','Chợ','Sổ đồ',...(g.mode===0?['Nhiệm vụ']:[])].map((label,i)=>[i,label])}/>
 {tab===0&&<><p>Đã mua {p.won} kho · Đã sửa {p.fixed} món</p>
 {!!p.items.length&&<button disabled={!canTrade} onClick={()=>move('bulk')}>Bán tất cả · {money(wealth(g,p)-p.cash)}</button>}
 <div className="aucStock">{p.items.map((x,j)=><div key={j}><Item x={x} g={g}/>
 {x.broken&&<button disabled={!canTrade||repair(x)>p.cash} onClick={()=>move('fix',j)}>Sửa · {repair(x)}</button>}
 <button disabled={!canTrade} onClick={()=>move('sell',j)}>Bán</button></div>)}</div></>}
 {tab===1&&<><h3>Tiệm đồ cũ</h3><Item g={g} x={offer}/>
 <button disabled={!canTrade||p.bought||p.cash<g.offerCost} onClick={()=>move('buy')}>{p.bought?'Đã mua':'Mua · '+money(g.offerCost)+' xu'}</button>
 <h3>Giá hôm nay so với giá gốc</h3>
 <div className="aucPrices">{warehouses.map((name,i)=><small key={i}>{icons[i]} {name} · {g.market[i]>=100?'+':''}{g.market[i]-100}%</small>)}</div></>}
 {tab===2&&<><h3>Đã tìm thấy {p.seen.length}/{catalog.length}</h3>
 {warehouses.map((v,i)=><details key={v}><summary>{icons[i]} {v} · {p.seen.filter(id=>catalog[id].group===i).length}/21</summary>
 {catalog.slice(i*21,i*21+21).map((a,j)=><p key={j}>{p.seen.includes(i*21+j)?'✓ '+a.name:'???'} · {rarity[a.tier]}</p>)}</details>)}</>}
 {tab===3&&tasks(p).map(([done,text,bonus])=><p key={text}>{done?'✅':'⬜'} {text} · +{bonus} xu</p>)}
 </>}
 </aside></div>{exit}</main>
}
