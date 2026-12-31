import {calmMode} from '../../feedback.mjs'
import { askUser } from '../../ask'
import GameSelect from '../../ui/GameSelect'
import React,{memo,useCallback,useEffect,useMemo,useRef,useState} from 'react'
import {read,save} from '../../storage'
import Deals from './Deals'
import Clock from './Clock'
import Pawns,{center} from './Pawns'
import {spot} from './grid.mjs'
import {lightMode} from '../../quality'
import {mapFor,current,total,fee,landMultiplier,rentRule,options,buildHint,landPrice,leaders,bidders,stock,ranking,RAIL,UTILITY,sale as sellBack,pledge,redeemCost,salaryFor,BAIL,RAISE,themeOf,canTake,takeCost} from './city.mjs'

// Bàn nổi khối tải riêng, người dùng bản nhẹ không phải tải.
const Board3D=React.lazy(()=>import('./Board3D'))
const tokens=['👒','⛵','🐃','🛵','🏮','☕','🐟','🥁','🛕','⭐']
const views=[['tilt','2.5D','Nhìn chéo, nổi khối'],['top','2D','Nhìn từ trên xuống'],['flat','Nhẹ','Bàn phẳng cho máy yếu']]

export const colors=['#ff917f','#7cd9ff','#9be4a0','#ffdc6f','#d3b2ff','#ffa3ce','#56e4d7','#f8bb83','#adc6fe','#d9ee72']
// Tám nhóm đầu theo màu quen thuộc của bàn ngoài đời.
const bands=['#8b5a3c','#8fd3f5','#d8439a','#f08a24','#e23b3b','#f4d029','#2f9e58','#2c55c4','#12a5a5','#9b6be0','#7f1d3f','#93b71b','#5f7285','#ff7d63','#7c6a14','#0f5f73']
const signs={'Xuất phát':'🏁','Thăm tù':'⛓️','Đi tù':'🚔','Bãi đỗ xe':'🅿️','Ga':'🚆','Tiện ích':'⚡','Thuế':'🧾','Cơ hội':'❓','Khí vận':'🎁'}
const WHY={quit:'Bỏ cuộc bị trừ 10 điểm hạng.',short:'Ván dưới 10 vòng nên bạn không được cộng điểm hạng.',again:'Hôm nay bạn đã chơi đủ 3 ván tính điểm hạng với nhóm này.'}
const steps=['Đất trống','1 nhà','2 nhà','3 nhà','4 nhà','Khách sạn']
const pips={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]}
const help={'Xuất phát':'Đi tiến qua hoặc đến đây nhận '+salaryFor()+' xu. Đi lùi không được thưởng.','Thăm tù':'Ghé thăm thì không sao. Bị giam thì nộp '+BAIL+', dùng thẻ hoặc gieo đôi.','Bãi đỗ xe':'Nghỉ chân, không mất gì.','Đi tù':'Vào tù ngay, không nhận thưởng.','Cơ hội':'Rút một thẻ.','Khí vận':'Rút một thẻ.'}

// Quân cờ đi từng ô đến vị trí mới. Vào tù, đi lùi hoặc được đưa đi xa thì lướt thẳng tới nơi.
function useWalk(players,size,rolls,{first,step}){
  const [shown,set]=useState(()=>players.map(p=>p.pos)),seen=useRef(rolls)
  useEffect(()=>{
    if(players.every((p,i)=>p.pos===shown[i]))return
    const still=calmMode()||document.hidden
    const timer=setTimeout(()=>{
      seen.current=rolls
      set(old=>old.map((v,i)=>{
        const {pos,jail,out}=players[i],d=(pos-v+size)%size
        return !d||still||!step||jail||out||d>15?pos:(v+1)%size
      }))
    },still?0:seen.current!==rolls?first:step)
    return ()=>clearTimeout(timer)
  },[shown,players.map(p=>p.pos+'-'+p.jail).join(),size])
  return shown
}
// Số tiền vừa thay đổi của từng người, hiện vài giây cạnh tên.
function useDeltas(players){
  const before=useRef(players.map(p=>p.cash)),[deltas,set]=useState([])
  const cash=players.map(p=>p.cash).join()
  useEffect(()=>{
    const next=players.map((p,i)=>p.cash-before.current[i])
    if(!next.some(Boolean))return
    before.current=players.map(p=>p.cash)
    set(next)
    const timer=setTimeout(()=>set([]),2600)
    return ()=>clearTimeout(timer)
  },[cash])
  return deltas
}
// Báo ai vừa trả tiền thuê cho ai. Tin liên quan tới mình không bị tin của người khác đè lên.
function useRent(g,seat,shown){
  const rent=g.rent,seen=useRef(rent?.roll),[toast,set]=useState(null)
  const ready=!!rent&&(g.players[rent.from].out||shown[rent.from]===g.players[rent.from].pos)
  useEffect(()=>{
    if(!rent){seen.current=undefined;set(null);return}
    if(!ready||seen.current===rent.roll)return
    seen.current=rent.roll
    const mine=rent.from===seat||rent.to===seat
    set(old=>old?.mine&&!mine?old:{...rent,mine})
  },[rent?.roll,ready])
  useEffect(()=>{
    if(!toast)return
    const timer=setTimeout(()=>set(null),toast.mine?5000:2600)
    return ()=>clearTimeout(timer)
  },[toast])
  return [toast,()=>set(null)]
}
const jumps={4:'⏩',5:'⏩',6:'⏩'}
function Die({value,extra,chase}){
  if(extra)return <span className="tc-die extra" role="img" aria-label={'Xúc xắc tốc độ '+(jumps[value]?(chase?'tới tài sản đối thủ':'tới lô trống'):value)}>{jumps[value]||value}</span>
  return <span className="tc-die" role="img" aria-label={'Xúc xắc '+value}>{Array.from({length:9},(_,i)=><i key={i} className={pips[value].includes(i)?'on':''}/>)}</span>
}
const Houses=({level})=>level===5?<em className="tc-hotel"/>:Array.from({length:level},(_,i)=><em key={i}/>)

const Deck=({type})=><div className={'tc-deck'+(type==='Cơ hội'?'':' luck')}><b>{signs[type]}</b><span>{type}</span></div>
// Cảnh ở chân giữa bàn theo từng bản đồ.
const SCENES={
  // Ruộng bậc thang, núi và thuyền.
  viet:<>
    <circle cx="312" cy="30" r="15" fill="#ffd98a" opacity=".55"/>
    <path d="M0 74 46 34 80 62 128 18 176 66 214 40 262 72 318 36 400 78V110H0Z" fill="#3f6d93" opacity=".55"/>
    <path d="M0 88Q60 60 120 82T240 80T400 84V110H0Z" fill="#2f7f74" opacity=".6"/>
    <path d="M0 98Q80 78 170 94T400 94V110H0Z" fill="#256458" opacity=".8"/>
    <path d="M250 96h44l-8 8h-28ZM270 94V72l18 20Z" fill="#ffb45e" opacity=".8"/>
  </>,
  // Sông rộng, hàng dừa và ghe chợ nổi.
  mientay:<>
    <circle cx="86" cy="34" r="17" fill="#ffd98a" opacity=".6"/>
    <path d="M0 74Q90 62 200 72T400 68V110H0Z" fill="#2f7f74" opacity=".7"/>
    {[30,130,232,352].map((x,i)=><g key={x} fill="none" stroke="#4fae7c" strokeWidth="4" strokeLinecap="round" opacity=".85">
      <path d={'M'+x+' 78q'+(i%2?-6:6)+'-20 2-38'} stroke="#7d6a4d"/><path d={'M'+(x+2)+' 40q-13-8-20 4M'+(x+2)+' 40q-6-14-17-12M'+(x+2)+' 40q13-8 20 4M'+(x+2)+' 40q6-14 17-12'}/></g>)}
    <path d="M0 82Q50 77 100 82T200 82T300 82T400 82V110H0Z" fill="#2f86a8" opacity=".85"/>
    <path d="M160 86h74q-6 12-16 12h-42q-10 0-16-12ZM182 85V74h28v11Z" fill="#ffb45e" opacity=".9"/>
    <path d="M292 92h48q-4 9-11 9h-26q-7 0-11-9Z" fill="#e2675b" opacity=".85"/>
  </>,
  // Núi nối nhau, nhà rông và thác.
  taynguyen:<>
    <circle cx="330" cy="26" r="14" fill="#ffd98a" opacity=".55"/>
    <path d="M0 70 60 22 104 56 158 12 214 58 268 26 330 62 400 34V110H0Z" fill="#54719b" opacity=".55"/>
    <path d="M0 92Q70 64 150 84T300 80T400 88V110H0Z" fill="#2c7a57" opacity=".75"/>
    <path d="M152 30h8l5 54h-18Z" fill="#bfe6f5" opacity=".65"/>
    <path d="M232 78 252 26h6l20 52Z" fill="#c9803f" opacity=".95"/><path d="M238 78h34v14h-34Z" fill="#7a4a2c"/>
    <path d="M0 98Q90 86 190 97T400 95V110H0Z" fill="#a4532f" opacity=".85"/>
  </>,
  // Kim tự tháp, tháp thép, nhà chọc trời và máy bay.
  thegioi:<>
    <path d="M0 78Q200 58 400 78V110H0Z" fill="#3f6d93" opacity=".6"/>
    <path d="M22 96 66 48 110 96Z" fill="#e0b25f" opacity=".85"/><path d="M66 48 110 96H78Z" fill="#b98a3f" opacity=".85"/>
    <path d="M176 96q12-34 16-76h4q4 42 16 76h-9q-9-18-18 0ZM181 70h26v4h-26Z" fill="#c7d4e6" opacity=".8"/>
    <path d="M268 96V52h20v44ZM292 96V34h18v62ZM300 34V20h2v14ZM314 96V60h22v36ZM340 96V46h16v50Z" fill="#7fa0c9" opacity=".75"/>
    <path d="M232 24l34-8q8-1 4 4l-14 6-9 13h-6l4-11-9 3-4 5h-4l1-7Z" fill="#fff" opacity=".85"/>
    <path d="M0 98Q90 90 190 97T400 95V110H0Z" fill="#256458" opacity=".8"/>
  </>
}
const Scene=({theme})=><svg className="tc-scene" viewBox="0 0 400 110" preserveAspectRatio="xMidYMax slice" aria-hidden="true">{SCENES[theme]||SCENES.viet}</svg>

// Một ô trên bàn. Chỉ vẽ lại khi chính ô đó đổi.
const Cell=memo(function Cell({a,icon,i,side,owner,name,level,loan,price,picked,buildable,busy,inspect}){
  const [x,y]=spot(i,side),owned=owner!==undefined
  return <button data-i={i} onClick={()=>inspect(i)} className={'tc-cell e'+Math.floor(i/side)+(i%side?'':' corner')+(owned?' owned':'')+(picked?' picked':'')+(loan?' loan':'')+(buildable?' buildable':'')+(busy?' busy':'')}
    aria-label={a.name+(owned?' của '+name:a.price?' giá '+a.price:'')+(buildable?' xây được':'')} title={a.name+(buildable?' · Xây được':'')}
    style={{gridArea:(1+y)+' / '+(1+x),'--own':owned?colors[owner]:undefined}}>
    {a.type==='Đất'&&<span className="tc-band" style={{background:bands[a.group]}}>{!!level&&<Houses level={level}/>}</span>}
    {a.type!=='Đất'&&<span className="tc-icon">{icon}</span>}
    <span className="tc-name">{a.name}</span>
    <span className="tc-price">{price}</span>
    {owned&&<i className="tc-own" aria-hidden="true">{owner+1}</i>}
  </button>
})
// Đấu giá kín: nhập một giá rồi thôi, không ai thấy cho đến lúc mở.
function Sealed({price,cash,primary,send}){
  const [sum,set]=useState(()=>String(Math.min(price,Math.floor(cash/10)*10)))
  const ok=/^\d+$/.test(sum)&&+sum>=RAISE&&+sum<=cash
  return <form className="tc-sealed" onSubmit={e=>{e.preventDefault();if(ok)send('bid',+sum)}}>
    <input type="number" inputMode="numeric" min={RAISE} max={cash} aria-label="Giá kín của bạn" value={sum} onChange={e=>set(e.target.value)}/>
    <button ref={primary} className="primary" disabled={!ok}>Trả kín</button>
    <button type="button" onClick={()=>send('fold')}>Bỏ qua</button>
  </form>
}

export default function City({room,busy=false,send,sound}){
  const {game:g,seat,names,until,bots,trades}=room
  const {players,phase,land,dice,sale}=g,n=players.length,map=mapFor(g),size=map.length,side=size/4
  const theme=themeOf(g),icons=useMemo(()=>({...signs,Ga:theme.icon}),[theme])
  const id=current(g),p=players[id],me=players[seat],mine=id===seat,done=phase==='end'
  const [view,look]=useState(()=>{const v=read('typhu:view');return views.some(a=>a[0]===v)?v:lightMode()?'flat':'tilt'}),flat=view==='flat'
  const [zoom,magnify]=useState(()=>innerWidth<700&&side>12)
  const [selected,select]=useState(null),[sheet,setSheet]=useState(false),[dismissedCard,dismissCard]=useState(null)
  const [money,setMoney]=useState(false)
  const [tab,open]=useState('land'),[owner,whose]=useState(seat),[dragging,setDragging]=useState(false)
  // Bàn đông thì quân đi nhanh hơn. Ván với máy theo tốc độ đã chọn.
  const step=[n>=8?80:110,60,0][(room.pace||1)-1]
  const first3d=[500,250,100][(room.pace||1)-1]
  const shown=useWalk(players,size,g.rolls,{first:first3d,step}),deltas=useDeltas(players)
  const walking=shown.some((v,i)=>!players[i].out&&v!==players[i].pos)
  const [toast,closeToast]=useRent(g,seat,shown)
  const first=useRef(true),root=useRef(null),box=useRef(null),strip=useRef(null),sideRef=useRef(null)
  const primary=useRef(null),passBtn=useRef(null),foldBtn=useRef(null),bidBtns=useRef([])
  const drag=useRef(null),wasDragged=useRef(false)
  const rentScale=landMultiplier(g)
  const here=map[p.pos],index=selected??(sale?sale.lot:walking?shown[g.roller??id]:phase==='roll'&&g.roller!==undefined?players[g.roller].pos:p.pos)
  const t=map[index],l=land[index]
  const incoming=trades.filter(a=>a.to===seat).length
  const move=(move,value)=>send('play',{move,value})
  const winners=done?leaders(g):[]
  // Các con số chỉ phụ thuộc ván, nên quân đang đi thì không phải tính lại.
  const {prices,totals,builds,left}=useMemo(()=>({
    prices:map.map((a,i)=>land[i]?land[i].loan?'🔒':fee(g,map,i):a.price||(a.tax?'−'+a.tax:i?'':'+'+salaryFor(size))),
    totals:players.map((_,j)=>total(g,j)),
    builds:map.flatMap((_,i)=>options(g,map,i,seat).includes('build')?[i]:[]),
    left:stock(g,map)
  }),[g,seat])
  const faces=[...dice,...(g.extra?[g.extra]:[])]
  // Quân người khác đang đi thì vẫn quản lý đất của mình được.
  const moving=walking&&g.roller===seat
  const buildable=moving||done||me.out?[]:builds
  // Trạng thái từng ô cho bàn nổi khối.
  const cells=useMemo(()=>map.map((_,i)=>({owner:land[i]?.id,level:land[i]?.level,loan:!!land[i]?.loan,price:prices[i],buildable:buildable.includes(i)})),[g,prices,buildable.join()])
  const canBid=!!sale&&!walking&&sale.by!==seat&&bidders(g).includes(seat)
  const card=!walking&&g.card?.roll===g.rolls&&g.card
  const showCard=!!card&&dismissedCard!==card.roll
  const inspect=useCallback(i=>{
    if(innerWidth<900){select(i);setSheet(true)}
    else select(old=>old===i?null:i)
  },[])
  const closeSheet=()=>{setSheet(false);select(null)}
  // Nút đổi chỗ khi sang bước mới: khóa một thoáng để bấm đúp không trúng nút vừa hiện ra.
  const spotKey=[g.stage,seat,walking,me.jail].join(),[armed,arm]=useState(spotKey),guarded=armed!==spotKey
  useEffect(()=>{
    const timer=setTimeout(()=>arm(spotKey),450)
    return ()=>clearTimeout(timer)
  },[spotKey])
  // Bước này đang chờ chính người dùng quyết định.
  const needed=!done&&!me.out&&!bots[seat]&&(sale?canBid:mine&&!walking)
  // Tự gieo: mỗi bước thử một lần. Đang ở tù, đang xem đất hoặc có người hỏi mua thì để người chơi tự bấm.
  const [auto,setAuto]=useState(false),rolled=useRef(-1)
  const autoRoll=auto&&!room.shared&&mine&&!done&&!me.out&&phase==='roll'&&!p.jail&&!walking&&!guarded&&!busy&&!sheet&&!money&&!incoming
  useEffect(()=>{
    if(!autoRoll||rolled.current===g.stage)return
    const timer=setTimeout(()=>{rolled.current=g.stage;move('roll')},400)
    return ()=>clearTimeout(timer)
  },[autoRoll,g.stage])
  const show=v=>{save('typhu:view',v);look(v)}
  const failed=useCallback(()=>look('flat'),[])
  const turnView=()=>show(view==='tilt'?'top':'tilt')

  // Đang đọc một ô thì để yên, chỉ đóng khi tới bước mình phải quyết định.
  const asked=useRef(null)
  useEffect(()=>{
    const key=g.stage+'-'+seat
    if(!needed||asked.current===key)return
    asked.current=key
    select(null);setSheet(false)
  },[needed,g.stage,seat])
  // Báo đến lượt bằng âm thanh, rung và tiêu đề tab, kể cả khi đang mở tab khác.
  const rung=useRef(null),ring=needed&&!room.shared?sale?'sale'+g.stage:'turn'+g.turn+(phase==='debt'):''
  useEffect(()=>{
    if(!ring||rung.current===ring)return
    rung.current=ring
    if(!first.current)sound.play('bonus')
  },[ring])
  useEffect(()=>{if(incoming&&!room.shared&&!first.current)sound.play('bonus')},[incoming])
  const notice=room.shared||done?'':needed?sale?'🔔 Đến lượt trả giá':'🔔 Đến lượt bạn':incoming&&!me.out?'📩 Có đề nghị mới':''
  useEffect(()=>{
    if(!notice)return
    const old=document.title
    document.title=notice+' • Cờ tỷ phú'
    return ()=>{document.title=old}
  },[notice])
  useEffect(()=>{whose(seat);setMoney(false)},[seat])
  useEffect(()=>{if(incoming)open('trade')},[incoming])
  const lots=Object.keys(land).length
  useEffect(()=>{if(!first.current)sound.play('roll')},[g.rolls])
  useEffect(()=>{if(!first.current)sound.play('match')},[lots])
  useEffect(()=>{
    first.current=false
    // Điện thoại: đưa bàn cờ lên đầu màn hình ngay khi vào ván.
    if(innerWidth<900)root.current.scrollIntoView({block:'start'})
  },[])
  // Bàn phóng to thì tự cuộn theo quân đang đi.
  const focus=shown[walking?g.roller??id:id]
  useEffect(()=>{
    if(!zoom||!flat)return
    const el=box.current,[x,y]=center(focus,side,el.scrollWidth)
    el.scrollTo({left:x-el.clientWidth/2,top:y-el.clientHeight/2,behavior:walking?'auto':'smooth'})
  },[focus,zoom,size,flat])
  useEffect(()=>{
    const box=strip.current,chip=box.children[id]
    if(chip)box.scrollTo({left:chip.offsetLeft-box.clientWidth/2+chip.offsetWidth/2,behavior:'smooth'})
  },[id])

  const keyRef=useRef({})
  keyRef.current={phase,mine,walking,sale,canBid,sheet,money,setMoney,showCard,selected,card,turnView,magnify,setSheet,dismissCard,select}
  useEffect(()=>{
    function key(e){
      if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
      if(e.target.closest?.('input,select,textarea,[contenteditable]'))return
      const s=keyRef.current
      if(s.money){
        if(e.code==='Escape'){e.preventDefault();s.setMoney(false)}
        return
      }
      if(e.code==='Escape'){
        if(s.sheet){e.preventDefault();s.setSheet(false);s.select(null)}
        else if(s.showCard){e.preventDefault();s.dismissCard(s.card.roll)}
        else if(s.selected!==null){e.preventDefault();s.select(null)}
        return
      }
      if(e.code==='KeyZ'){e.preventDefault();s.magnify(z=>!z);return}
      if(e.code==='KeyV'){e.preventDefault();s.turnView();return}
      if(e.target.closest?.('button,a,summary,dialog,[role=dialog]'))return
      if(e.code==='Space'||e.code==='Enter'){
        if(primary.current&&!primary.current.disabled){e.preventDefault();primary.current.click()}
        return
      }
      if(e.code==='KeyB'&&['deal','visit','seize'].includes(s.phase)&&s.mine&&!s.walking&&!s.sale){
        if(primary.current&&!primary.current.disabled){e.preventDefault();primary.current.click()}
        return
      }
      if(e.code==='KeyP'&&['deal','visit','seize'].includes(s.phase)&&s.mine&&!s.walking&&!s.sale){
        if(passBtn.current&&!passBtn.current.disabled){e.preventDefault();passBtn.current.click()}
        return
      }
      if(s.canBid&&!s.sale.bids){
        const idx={Digit1:0,Digit2:1,Digit3:2}[e.code]
        if(idx!==undefined){
          const btn=bidBtns.current[idx]
          if(btn&&!btn.disabled){e.preventDefault();btn.click()}
          return
        }
        if(e.code==='KeyF'&&foldBtn.current&&!foldBtn.current.disabled){e.preventDefault();foldBtn.current.click()}
      }
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  },[])

  function onPointerDown(e){
    if(!zoom||e.button!==0||e.pointerType!=='mouse')return
    drag.current={x:e.clientX,y:e.clientY,sl:box.current.scrollLeft,st:box.current.scrollTop,moved:false}
  }
  function onPointerMove(e){
    const d=drag.current
    if(!d)return
    const dx=e.clientX-d.x,dy=e.clientY-d.y
    if(!d.moved&&Math.hypot(dx,dy)>5){
      d.moved=true
      setDragging(true)
      e.currentTarget.setPointerCapture?.(e.pointerId)
    }
    if(!d.moved)return
    Object.assign(d,{dx,dy})
    // Chuột báo nhiều lần trong một khung hình thì chỉ cuộn một lần.
    d.frame||=requestAnimationFrame(()=>{
      d.frame=0
      box.current?.scrollTo(d.sl-d.dx,d.st-d.dy)
    })
  }
  function onPointerEnd(){
    if(drag.current?.moved){
      wasDragged.current=true
      setTimeout(()=>{wasDragged.current=false},60)
    }
    drag.current=null
    setDragging(false)
  }
  function onClickCapture(e){
    if(wasDragged.current){e.stopPropagation();e.preventDefault();wasDragged.current=false}
  }

  // Các việc với một lô của mình, kèm số xu nhận hoặc phải trả.
  const estate=map.flatMap((_,i)=>land[i]?.id===seat?[i]:[])
  const deal=(a,i)=>{
    const t=map[i],l=land[i]
    if(a==='loan')return 'Thế chấp +'+pledge(t)
    if(a==='redeem')return 'Chuộc −'+redeemCost(t)
    if(a==='sell')return 'Bán '+(l.level===5?'khách sạn':'nhà')+' +'+sellBack(g,map,i).cash
    if(a==='dump')return 'Bán đất +'+landPrice(t,l)
    return (l.level===4?'Xây khách sạn −':'Xây nhà −')+t.house
  }
  async function manage(a,i){
    if(a==='dump'&&!await askUser('Bán '+map[i].name+' cho ngân hàng, nhận '+landPrice(map[i],land[i])+' xu? Đất thành ô trống, người khác mua được.'))return
    return send('play',{move:a,value:i})
  }
  function panel(){
    if(done)return room.host===seat?<button ref={primary} className="primary" data-kbd="Enter" onClick={()=>send('again')}>{room.local?'Chơi lại':'Mở lại phòng'}</button>:<span>Chờ chủ phòng mở lại</span>
    if(me.out)return <span>Bạn đã phá sản và đang xem.</span>
    if(walking)return <span>{names[g.roller]} đang đi…</span>
    if(sale){
      if(sale.by===seat)return <span>Bạn đang trả cao nhất. Chờ người khác…</span>
      if(sale.bids&&sale.out.includes(seat)){
        const mine=sale.bids.find(a=>a[0]===seat)
        return <span>{mine?'Bạn trả kín '+mine[1]+'. Chờ mở giá…':'Bạn đã bỏ qua lô này.'}</span>
      }
      if(!bidders(g).includes(seat))return <span>{sale.out.includes(seat)?'Bạn đã bỏ qua lô này.':'Không đủ xu để trả thêm.'}</span>
      if(sale.bids)return <Sealed key={g.stage+'-'+seat} price={map[sale.lot].price} cash={me.cash} primary={primary} send={move}/>
      return <>{[RAISE,50,100].map((k,i)=><button key={k} ref={el=>{bidBtns.current[i]=el;if(i===0)primary.current=el}} className={i?'':'primary'} data-kbd={String(i+1)} disabled={me.cash<sale.price+k} onClick={()=>move('bid',sale.price+k)}>Trả {sale.price+k}</button>)}
        <button ref={foldBtn} data-kbd="F" onClick={()=>move('fold')}>Bỏ qua</button></>
    }
    if(!mine)return <span>Chờ {names[id]}{phase==='debt'?' xoay tiền trả nợ':phase==='deal'?' quyết định mua':phase==='visit'?' chọn nâng nhà':phase==='seize'?' chọn mua lại đất':' gieo xúc xắc'}…</span>
    if(phase==='roll')return <>
      <button ref={primary} className="primary tc-roll" data-kbd="Space" onClick={()=>move('roll')}>🎲 {p.jail?'Gieo đôi để ra tù ('+p.jail+'/3)':g.doubles?'Được đôi, gieo tiếp':'Gieo xúc xắc'}</button>
      {!!p.jail&&<button disabled={p.cash<BAIL} onClick={()=>move('bail')}>Nộp {BAIL}</button>}
      {!!p.jail&&!!p.free&&<button onClick={()=>move('card')}>Dùng thẻ</button>}
    </>
    if(phase==='debt')return <>
      <button ref={primary} className="primary" data-kbd="Enter" onClick={()=>move('cover')}>Tự xoay tiền</button>
      {estate.length>0&&<button type="button" onClick={()=>setMoney(true)}>💰 Chọn đất để bán</button>}
      <button onClick={async ()=>{if(await askUser('Phá sản và rời ván?'))move('quit')}}>Phá sản</button>
    </>
    if(phase==='visit'){
      const lot=land[p.pos],can=options(g,map,p.pos,seat).includes('build')
      return <>
        {can&&<button ref={primary} className="primary" data-kbd="B" onClick={()=>move('build',p.pos)}>🏠 Nâng lên {steps[lot.level+1].toLowerCase()} · {here.house}</button>}
        <button ref={passBtn} data-kbd="P" onClick={()=>move('pass')}>Không nâng</button>
      </>
    }
    if(phase==='seize')return <>
      <button ref={primary} className="primary" data-kbd="B" disabled={!canTake(g,map)} onClick={()=>move('take')}>🤝 Mua lại{canTake(g,map)?' · '+takeCost(here,land[p.pos]):''}</button>
      <button ref={passBtn} data-kbd="P" onClick={()=>move('pass')}>Không mua lại</button>
    </>
    return <>
      <button ref={primary} className="primary" data-kbd="B" disabled={p.cash<here.price} onClick={()=>move('buy')}>Mua · {here.price}</button>
      <button ref={passBtn} data-kbd="P" onClick={()=>move('pass')}>{g.noAuction?'Không mua':'Không mua, đấu giá'}</button>
    </>
  }
  const title=done?(winners.map(j=>names[j]).join(', ')+(winners.length>1?' đồng hạng!':' thắng!'))
    :sale?(sale.bids?'Đấu giá kín ':'Đấu giá ')+map[sale.lot].name
    :phase==='debt'&&!walking?(mine?'Bạn':names[id])+' còn thiếu '+-p.cash+' xu'
    :phase==='deal'&&!walking?here.name+' đang trống'
    :phase==='visit'&&!walking&&mine?'Bạn về đất '+here.name
    :phase==='seize'&&!walking&&mine?'Mua lại '+here.name+'?'
    :mine&&!room.shared?'Đến lượt bạn':'Lượt '+names[id]
  const news=g.log[0],said=a=>a.msg+(a.to===undefined?'':' cho '+names[a.to])
  const you=j=>j===seat&&!room.shared
  const hint=l?.id===seat&&!done&&!me.out?buildHint(g,map,index):null
  const lotNames=ids=>ids.map(j=>map[j].name+(hint.kind==='group'?' ('+(land[j]?names[land[j].id]:'chưa có chủ')+')':'')).join(', ')
  const advice=hint&&{
    max:()=>'Đã là khách sạn, mức cao nhất.',
    group:()=>g.strict?'Gom đủ nhóm màu mới được xây, còn thiếu: '+lotNames(hint.lots)+'.':'Đi vào lại ô này thì được nâng một cấp, hết '+t.house+' xu. Muốn xây bất cứ lúc nào thì gom đủ nhóm, còn thiếu: '+lotNames(hint.lots)+'.',
    loan:()=>'Chuộc '+lotNames(hint.lots)+' rồi mới xây được.',
    even:()=>(g.strict?'X':'Đi vào lại ô này để nâng, hoặc x')+'ây trước ở: '+lotNames(hint.lots)+'.',
    stock:()=>'Ngân hàng đã hết '+(l.level===4?'khách sạn':'nhà')+', chờ người khác bán lại.',
    cash:()=>'Cần '+t.house+' xu để xây thêm một cấp.',
    ready:()=>'Đủ điều kiện nâng lên '+steps[l.level+1].toLowerCase()+'.'
  }[hint.kind]()
  const steps3=dice.length===2&&dice[0]+dice[1]+(g.extra<4?g.extra:0)
  const rows=map.flatMap((a,i)=>land[i]?.id===owner?[i]:[])
  const deedBody=<>
    <h3 style={{'--band':t.type==='Đất'?bands[t.group]:'var(--surface-soft)','--on':t.type==='Đất'&&[1,3,5,8,11,13].includes(t.group)?'#171932':t.type==='Đất'?'#fff':'var(--ink)'}}>{icons[t.type]||''} {t.name}</h3>
    <p>{l?<><i style={{background:colors[l.id]}}>{l.id+1}</i> {names[l.id]} · {l.loan?'Đang thế chấp':'Thuê hiện tại '+fee(g,map,index)}</>:t.price?'Chưa có chủ · Giá '+t.price:t.tax?'Nộp '+t.tax+' cho ngân hàng':help[t.type]}</p>
    {t.rents&&<><ol>{t.rents.map((v,k)=><li key={k} className={l&&!l.loan&&l.level===k?'on':''}><span>{steps[k]}</span><b>{Math.round(v*rentScale)}</b></li>)}</ol>
      <small>{rentRule(n,g.speed,g.limit,g.strict)+" "}Đủ nhóm thì đất trống thu gấp đôi. Nâng nhà {t.house} mỗi cấp. Cùng nhóm: {map.filter(a=>a.group===t.group&&a!==t).map(a=>a.name).join(', ')}.</small></>}
    {(t.type==='Ga'||t.type==='Tiện ích')&&<>
      <ol>{(t.type==='Ga'?RAIL:UTILITY).slice(0,map.filter(a=>a.type===t.type).length).map((v,k)=><li key={k} className={l&&!l.loan&&k+1===map.filter((a,j)=>a.type===t.type&&land[j]?.id===l.id).length?'on':''}><span>{k+1} {t.type==='Ga'?theme.stop:'công ty'}</span><b>{t.type==='Ga'?v:'×'+v}</b></li>)}</ol>
      <small>{t.type==='Ga'?'Chủ có càng nhiều '+theme.stop+' thì thu càng cao.':'Tiền thuê bằng tổng hai xúc xắc nhân với số trên.'}</small></>}
    {advice&&<p className={'tc-advice'+(hint.kind==='ready'?' ready':'')}>🏠 {advice}</p>}
    <div className="tc-row">{!moving&&options(g,map,index,seat).map(a=><button key={a} disabled={busy} onClick={()=>manage(a,index).then(()=>select(index))}>{deal(a,index)}</button>)}</div>
  </>

  const lens=<div className="tc-lens">{[-2,-1,0,1,2].map(d=>{
                const i=(focus+d+size)%size,a=map[i],lot=land[i]
                return <button type="button" key={d} onClick={()=>inspect(i)} className={(d?'':'on')+(selected===i?' picked':'')} aria-label={'Xem ô '+a.name}
                  style={{'--band':a.type==='Đất'?bands[a.group]:'#8a93ad','--own':lot?colors[lot.id]:'#fff9e7'}}>
                  <b>{a.type==='Đất'?'':icons[a.type]+' '}{a.name}</b><i>{lot?lot.loan?'🔒':'Thuê '+fee(g,map,i):a.price||(a.tax?'−'+a.tax:'')}</i></button>
              })}</div>
  const news3d=<div className="tc-news">
    {dice.length===2&&<b>🎲 {g.extra>3?dice[0]+dice[1]+' + '+jumps[g.extra]:steps3}{dice[0]===dice[1]?' · Đôi!':''}</b>}
    <span>{sale?'🔨 '+map[sale.lot].name+' · '+(sale.bids?'Đã xong '+sale.out.length+'/'+(sale.out.length+bidders(g).length)+' người':sale.by===null?'Chưa ai trả giá':names[sale.by]+' trả '+sale.price)
      :!walking&&news?<><b style={{'--p':colors[news.id]}}>{names[news.id]}</b> {said(news)}</>:walking?names[g.roller??id]+' đang đi…':'Gieo xúc xắc để bắt đầu'}</span>
    <small>🏠 {left.houses} · 🏨 {left.hotels}</small>
  </div>

  return <div className="tc-game" ref={root}>
    <section className="tc-stage">
      <div className={'tc-list'+(n>4?' many':'')} ref={strip}>{players.map((a,j)=><button key={j} className={'tc-player'+(!done&&j===id?' on':'')+(a.out?' out':'')} style={{'--p':colors[j]}} onClick={()=>{whose(j);open('land')}}>
        <b><i>{j+1}</i>{names[j]}{bots[j]?' 🤖':j===seat&&!room.shared?' (bạn)':''}</b>
        <span>{a.out?'Đã phá sản':<><strong>{a.cash}</strong> xu{a.jail?' ⛓️':''}{a.free?' 🎫':''}{!room.online[j]&&!bots[j]?' · Vắng':''}</>}</span>
        <small>Tài sản {totals[j]}</small>
        {!flat&&<em aria-hidden="true">{tokens[j]}</em>}
        {!!deltas[j]&&!a.out&&<u className={deltas[j]>0?'up':''}>{deltas[j]>0?'+':''}{deltas[j]}</u>}
      </button>)}</div>
      <div className="tc-bar"><b>{size} ô · Vòng {1+Math.floor(Math.min(g.turn,g.limit?n*g.limit-1:g.turn)/n)}{g.limit?'/'+g.limit:''}{rentScale!==1&&' · Thuê đất ×'+rentScale}</b>
        <span><button aria-pressed={zoom} data-kbd="Z" onClick={()=>magnify(!zoom)}>{zoom?'Thu nhỏ':'Phóng to'}</button>
        <span className="tc-views" role="group" aria-label="Góc nhìn">{views.map(([k,name,hint])=><button key={k} aria-pressed={view===k} title={hint} onClick={()=>show(k)}>{name}</button>)}</span></span></div>
      <div className="tc-view-wrap">
        {!flat&&<React.Suspense fallback={<div className="tc-canvas tc-wait">Đang dựng thành phố…</div>}>
          <div className={'tc-world s'+size}>
            <Board3D theme={g.theme||'viet'} side={side} map={map} cells={cells} bands={bands} icons={icons} colors={colors} at={shown.map((v,j)=>players[j].out?-1:v)} on={id} picked={index}
              view={view} zoom={zoom} focus={focus} dice={faces} rolls={g.rolls} rollMs={first3d} step={step} inspect={inspect} onFail={failed}/>
            {news3d}{lens}
          </div>
        </React.Suspense>}
        {flat&&<div className={'tc-view'+(zoom?' zoom':'')+(dragging?' dragging':'')} ref={box}
          onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerEnd} onPointerCancel={onPointerEnd} onClickCapture={onClickCapture}>
          <div className={'tc-map s'+size+' t-'+(g.theme||'viet')} style={{'--side':side,'--unit':side+2}}>
            {map.map((a,i)=>{
              const lot=land[i]
              return <Cell key={i} a={a} icon={icons[a.type]} i={i} side={side} owner={lot?.id} name={lot&&names[lot.id]} level={lot?.level} loan={!!lot?.loan} price={prices[i]}
                picked={index===i} buildable={buildable.includes(i)} busy={shown.some((v,j)=>v===i&&!players[j].out)} inspect={inspect}/>
            })}
            <section className="tc-hub">
              <small>{theme.name.toUpperCase()}</small>
              <div className="tc-table"><Deck type="Cơ hội"/><div className="tc-dice" key={'dice'+g.rolls}>{dice.length?dice.map((d,i)=><Die key={i} value={d}/>):<><Die value={6}/><Die value={6}/></>}{!!g.extra&&<Die value={g.extra} extra chase={g.chase}/>}</div><Deck type="Khí vận"/></div>
              {dice.length===2&&<div className="tc-dice-meta"><span>Tổng <b>{steps3}</b></span>{dice[0]===dice[1]&&<em className="tc-double">Đôi!</em>}</div>}
              {sale?<div className="tc-draw"><b>🔨 {map[sale.lot].name}</b><span>{sale.bids?'Đã xong '+sale.out.length+'/'+(sale.out.length+bidders(g).length)+' người':sale.by===null?'Chưa ai trả giá':names[sale.by]+' trả '+sale.price}</span></div>
                :!walking&&news&&<p><b style={{color:colors[news.id]}}>{names[news.id]}</b><br/>{said(news)}</p>}
              {lens}
              <div className="tc-stock">Ngân hàng còn 🏠 {left.houses} · 🏨 {left.hotels}</div>
              <Scene theme={g.theme}/>
            </section>
            <Pawns at={shown.map((v,j)=>players[j].out?-1:v).join()} side={side} colors={colors} on={id} hop={walking?g.roller??id:-1} step={step}/>
          </div>
        </div>}
        {(toast||showCard)&&<div className="tc-draw-float">
          {toast&&<div className={'tc-rent'+(you(toast.from)?' lose':you(toast.to)?' gain':'')} role="status" key={'rent'+toast.roll}>
            <button type="button" className="tc-close" aria-label="Đóng thông báo" onClick={closeToast}>×</button>
            <b>{you(toast.from)?'Bạn vào đất của '+names[toast.to]:names[toast.from]+' vào đất của '+(you(toast.to)?'bạn':names[toast.to])}</b>
            <span>{map[toast.lot].name}{map[toast.lot].type==='Đất'?' · '+steps[toast.level]:''}</span>
            <div className="tc-rent-pay"><i style={{background:colors[toast.from]}}>{toast.from+1}</i><strong>{you(toast.to)?'+':'−'}{toast.sum} xu</strong><span aria-hidden="true">➜</span><i style={{background:colors[toast.to]}}>{toast.to+1}</i></div>
            <span>{you(toast.from)?'Bạn trả tiền thuê cho '+names[toast.to]:names[toast.from]+' trả tiền thuê cho '+(you(toast.to)?'bạn':names[toast.to])}{toast.owe?' · Còn thiếu '+toast.owe+' xu':''}</span>
          </div>}
          {showCard&&<div role="status" className={'tc-draw'+(card.type==='Cơ hội'?'':' luck')} key={'card'+card.roll}>
            <button type="button" className="tc-close" aria-label="Đóng thẻ" onClick={()=>dismissCard(card.roll)}>×</button>
            <b>{icons[card.type]} {card.type}</b>
            <span>{card.text}</span>
          </div>}
        </div>}
      </div>
    </section>
    <section className={'tc-act'+(mine||sale?' mine':'')} style={{'--p':colors[sale||done?seat:id]}}>
      <div aria-live="polite"><strong>{title}</strong>{zoom&&!done&&dice.length===2&&<em className="tc-rolled">🎲 {dice[0]}+{dice[1]}{g.extra?'+'+(jumps[g.extra]||g.extra):''}{jumps[g.extra]?'':'='+steps3}{dice[0]===dice[1]?' · Đôi!':''}</em>}{!done&&until>0&&<Clock until={until} className="tc-clock" hurry={5}/>}
        <small>{sale?(sale.bids?'Giá gốc '+map[sale.lot].price+' · Mỗi người trả một lần, cao nhất được mua':sale.by===null?'Giá gốc '+map[sale.lot].price+' · Trả từ '+RAISE:names[sale.by]+' đang trả '+sale.price)+(g.queue?.length?' · Còn '+g.queue.length+' lô nữa':'')+(me.out?'':' · Bạn có '+me.cash)
          :phase==='visit'&&mine&&!walking&&land[p.pos]?.level<5?'Tiền thuê '+fee(g,map,p.pos)+' → '+Math.round(here.rents[land[p.pos].level+1]*rentScale)+' xu'
          :phase==='seize'&&mine&&!walking&&land[p.pos]?'Trả '+names[land[p.pos].id]+' gấp đôi giá đất và nhà, lấy luôn '+steps[land[p.pos].level].toLowerCase()
          :phase==='deal'&&mine&&!walking&&p.cash<here.price?'Chưa đủ xu. Có thể thế chấp đất hoặc thương lượng trước.'
          :!walking&&news?names[news.id]+' · '+said(news):'Gieo xúc xắc để bắt đầu'}</small></div>
      {done&&<ol className="tc-rank" aria-label="Xếp hạng">{ranking(g).map(a=><li key={a.id} className={a.id===seat&&!room.shared?'me':''}>
        <b>{{1:'🥇',2:'🥈',3:'🥉'}[a.rank]||a.rank}</b><i style={{background:colors[a.id]}}>{a.id+1}</i><span>{names[a.id]}</span><strong>{a.out?'Phá sản':a.sum+' xu'}</strong>{room.rp?.[a.id]&&<em className={room.rp[a.id].rp>0?'up':''}>{room.rp[a.id].rp>0?'+':''}{room.rp[a.id].rp} RP</em>}</li>)}</ol>}
      {done&&WHY[room.rp?.[seat]?.why]&&<small className="tc-why">{WHY[room.rp[seat].why]}</small>}
      <fieldset disabled={busy||guarded} className={guarded&&!busy?'wait':undefined}>{panel()}</fieldset>
      {!room.shared&&!done&&!me.out&&<label className="tc-auto"><input type="checkbox" checked={auto} onChange={e=>setAuto(e.target.checked)}/> Tự gieo khi đến lượt</label>}
      {buildable.length>0&&!sale&&!bots[seat]&&!(phase==='visit'&&mine)&&<button type="button" className="tc-build-pill" onClick={()=>{select(buildable[0]);if(innerWidth<900)setSheet(true)}}>🏠 Nâng cấp nhà · {buildable.length} lô xây được</button>}
      {estate.length>0&&!sale&&!done&&!me.out&&!bots[seat]&&!(phase==='debt'&&mine)&&<button type="button" className="tc-money-pill" disabled={moving} onClick={()=>setMoney(true)}>💰 Bán đất lấy tiền</button>}
      {incoming>0&&!done&&!me.out&&!bots[seat]&&<button type="button" className="tc-trade-pill" onClick={()=>{open('trade');sideRef.current?.scrollIntoView({behavior:'smooth',block:'start'})}}>📩 {incoming} đề nghị thương lượng · Xem ngay</button>}
      <div className="tc-hints" aria-hidden="true">
        {canBid&&sale.bids?<span><kbd>Enter</kbd> Trả kín</span>:canBid?<><span><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> Trả giá</span><span><kbd>F</kbd> Bỏ qua</span></>
          :phase==='visit'&&mine&&!walking?<><span><kbd>B</kbd> Nâng nhà</span><span><kbd>P</kbd> Bỏ qua</span></>
          :phase==='seize'&&mine&&!walking?<><span><kbd>B</kbd> Mua lại</span><span><kbd>P</kbd> Bỏ qua</span></>
          :phase==='deal'&&mine&&!walking&&!sale?<><span><kbd>B</kbd> Mua</span><span><kbd>P</kbd> {g.noAuction?'Bỏ qua':'Đấu giá'}</span></>
          :<><span><kbd>Space</kbd> / <kbd>Enter</kbd> Hành động</span></>}
        <span><kbd>Z</kbd> Phóng to</span><span><kbd>V</kbd> Đổi góc nhìn</span><span><kbd>Esc</kbd> Bỏ chọn</span>
      </div>
    </section>

    <aside className="tc-side" ref={sideRef}>
      <section className="tc-deed">{deedBody}</section>
      <nav className="tc-tabs">{[['land','Đất đai'],!g.noTrade&&['trade','Thương lượng'+(incoming?' ('+incoming+')':'')],['log','Nhật ký']].filter(Boolean).map(([k,name])=>
        <button key={k} aria-pressed={tab===k} onClick={()=>open(k)}>{name}{k==='land'&&buildable.length>0&&<span className="tc-badge" title={buildable.length+' lô xây được'}>{buildable.length}</span>}</button>)}</nav>
      {tab==='land'&&<div className="tc-lots">
        <GameSelect label="Đất của" value={owner} options={names.map((a,j)=>[j,a])} onChange={v=>whose(+v)}/>
        {!rows.length&&<p>Chưa có lô nào.</p>}
        {rows.map(i=>{
          const can=owner===seat&&options(g,map,i,seat).includes('build')
          return <button key={i} aria-pressed={selected===i} onClick={()=>select(i)}><i style={{background:map[i].type==='Đất'?bands[map[i].group]:'#8a93ad'}}/>{map[i].name}
            <small>{land[i].loan?'🔒':land[i].level===5?'🏨':land[i].level?'🏠'.repeat(land[i].level):can?'Xây được':'Thuê '+fee(g,map,i)}</small></button>
        })}
      </div>}
      {tab==='trade'&&(done||me.out||bots[seat]?<p>Không thể thương lượng lúc này.</p>:<Deals key={seat} room={room} map={map} send={send} busy={busy} bands={bands}/>)}
      {tab==='log'&&<ul className="tc-log">{g.log.map((a,k)=><li key={g.log.length-k}><b style={{background:colors[a.id]}}>{names[a.id]}</b> {said(a)}</li>)}</ul>}
    </aside>

    {money&&!done&&!me.out&&<div className="tc-sheet-back tc-money" onClick={()=>setMoney(false)}>
      <div className="tc-sheet" role="dialog" aria-modal="true" aria-label="Bán đất lấy tiền" onClick={e=>e.stopPropagation()}>
        <h3>💰 Bán đất lấy tiền</h3>
        <button type="button" className="tc-close" aria-label="Đóng" onClick={()=>setMoney(false)}>×</button>
        <p role="status">{me.cash<0?<>Bạn còn thiếu <strong>{-me.cash} xu</strong></>:<>Bạn đang có <strong>{me.cash} xu</strong></>}</p>
        <small><b>Thế chấp</b>: giữ đất, ngừng thu thuê, chuộc lại sau. <b>Bán đất</b>: mất đất, nhận 70% giá mua.</small>
        {sale&&<p>Chờ đấu giá xong rồi bán.</p>}
        {!estate.length&&<p>Bạn không còn lô nào.</p>}
        <ul>{estate.map(i=>{
          const can=moving?[]:options(g,map,i,seat).filter(a=>['loan','sell','dump'].includes(a)),lot=land[i]
          return <li key={i}><i style={{background:map[i].type==='Đất'?bands[map[i].group]:'#8a93ad'}}/>
            <span><b>{map[i].name}</b><small>{lot.loan?'🔒 Đang thế chấp':lot.level?steps[lot.level]+' · Thuê '+fee(g,map,i):'Thuê '+fee(g,map,i)}</small></span>
            <div>{can.map(a=><button key={a} disabled={busy} onClick={()=>manage(a,i)}>{deal(a,i)}</button>)}
              {!can.length&&!sale&&!moving&&<small>{lot.level?'Bán nhà ở lô cao hơn trước':'Bán hết nhà trong nhóm trước'}</small>}</div></li>
        })}</ul>
      </div>
    </div>}
    {sheet&&<div className="tc-sheet-back" onClick={closeSheet}>
      <div className="tc-sheet" role="dialog" aria-modal="true" aria-label={t.name} onClick={e=>e.stopPropagation()}>
        <div className="tc-sheet-bar"><span className="tc-sheet-grab" aria-hidden="true"/><button type="button" className="tc-close" aria-label="Đóng" onClick={closeSheet}>×</button></div>
        <section className="tc-sheet-deed">{deedBody}</section>
      </div>
    </div>}
  </div>
}
