import React,{useEffect,useRef,useState} from 'react'
import { later } from '../../later'
import ModeButton from '../../ModeButton'
import StartScreen,{Choices} from '../../StartScreen'
import GameSelect from '../../ui/GameSelect'
import {post,errorText} from '../../site'
import {holdSeat,joinAny,startCode} from '../../rooms'
import {FindRoom} from '../../RoomLobby'
import Invite from '../ship/Invite'
import {askUser} from '../../ask'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import miss from '../memory/audio/miss.mp3'
import hit from '../ship/audio/hit.wav'
import shield from '../ship/audio/shield.wav'
import victory from '../caro/audio/victory.mp3'
import loss from '../caro/audio/loss.mp3'
import draw from '../caro/audio/draw.mp3'
import {action,advantage,camp,chance,elements,encounter,fighter,fresh,habitat,level,moves,skills,species,title,valid,zones} from './rules.mjs'
import {Pet} from './Cover'
import './pets.css'

const path='thu-phuc-thu-cung',files={flip,match,miss,hit,shield,victory,loss,draw}
function load(key){
 try{
  const x=JSON.parse(localStorage.getItem(key))
  return x?.team?.[x.active]&&x.team.every(p=>valid(p.id))?x:null
 }catch{return null}
}
// Chọn tiếng theo thay đổi giữa hai lần lưu.
function cue(old,x,fn,k){
 if(fn===camp)return k==='evolve'?'match':'flip'
 if(fn===encounter||k===5)return 'flip'
 if(x.battle)return k===4?'miss':k>1?'shield':'hit'
 return x.stars>old.stars?'victory':x.wins>old.wins?'match':'loss'
}
function Fighter({p,label}){
 return <div className="petFighter"><small>{label} · Cấp {p.lv}</small>
 <div key={p.hp} className="petImpact"><Pet {...p}/></div><b>{title(p)}</b><progress value={p.hp} max={p.max}/>
 <span>{p.hp}/{p.max} HP · {elements[p.id%4]} · ⚡{p.energy}</span></div>
}
function Controls({p,act,locked}){
 return <div className="petMoves">{moves.map((m,k)=><button key={k} disabled={locked||!!(k%2)&&p.energy<2} onClick={()=>act(k)}><kbd>{k+1}</kbd> {k===1?skills[p.id%4]:m}<small>{k%2?'−2':'+1'} ⚡</small></button>)}</div>
}
function Duel({a,b,name,enemy}){
 return <div className="petDuel"><Fighter p={a} label={name}/><strong>VS</strong><Fighter p={b} label={enemy}/></div>
}
export default function Pets({player}){
 const key='pets:v1:'+player.type+':'+player.name
 const [size,format]=useState(0),[save,store]=useState(()=>load(key)),[page,choosePage]=useState(false)
 const [book,openBook]=useState(false)
 const [zone,travel]=useState(()=>Math.min(save?.stars||0,zones.length-1))
 const [code,type]=useState(()=>startCode('pets')),[online,lobby]=useState(!!code)
 const [s,set]=useState(null),[error,warn]=useState(''),[busy,wait]=useState(false)
 const lock=useRef(false),request=useRef(),seq=useRef(0),heard=useRef(null)
 const sound=useGameSounds('pets:sound',files)
 function menu(){
  choosePage(false)
  seq.current++;lock.current=false;wait(false);set(null);type('');lobby(false);warn('')
  holdSeat('pets','');history.replaceState(null,'','/'+path)
 }
 async function send(op,patch={}){
  if(lock.current)return
  const id=++seq.current
  if(op!=='sync'){lock.current=true;wait(true)}
  try{
   const data={code,size,pet:save?.team[save.active].id??0,...patch}
   const r=op==='quick'?await joinAny('pets',data):await post('pets/'+op,data)
   if(seq.current!==id)return
   if(r.left)return menu()
   if(!s){
    type(r.code);holdSeat('pets',r.me<0?'':r.code)
    history.replaceState(null,'','/'+path+'?phong='+r.code)
   }
   set(r);warn('')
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
  async function poll(){await request.current('sync');if(!stop)t=later(poll,750)}
  t=later(poll,800)
  return ()=>{stop=true;t?.()}
 },[s?.code])
 useEffect(()=>{
  const g=s?.game,before=heard.current,now=g&&g.match+'-'+g.round+'-'+g.phase
  heard.current=now||null
  if(!before||!now||before===now)return
  if(g.phase!=='end')sound.play(g.round===1?'flip':'hit')
  else if(s.me<0)sound.play('flip')
  else sound.play(g.winner===-1?'draw':g.winner===(g.raid?0:s.me)?'victory':'loss')
 },[s?.game?.match,s?.game?.round,s?.game?.phase])
 function persist(x){
  store(x)
  try{localStorage.setItem(key,JSON.stringify(x));warn('')}
  catch{warn('Trình duyệt không lưu được tiến trình.')}
 }
 function change(fn,...data){
  const x=structuredClone(save)
  fn(x,...data);persist(x)
  sound.play(cue(save,x,fn,data[0]))
 }
 const battleAction=useRef()
 battleAction.current=(k)=>{
  if(s?.game?.phase==='play'){
   const i=s.me,p=s.game.players[i]
   if(i>=0&&p?.hp&&!s.game.orders[i]&&!busy&&k>=0&&k<4&&(!(k%2)||p.energy>=2))
    send('move',{match:s.game.match,round:s.game.round,kind:k})
   return
  }
  const b=save?.battle
  if(!b)return
  if(k===5){change(action,5);return}
  if(k===4){if(b.kind==='wild'&&save.seals)change(action,4);return}
  if(k>=0&&k<4&&(!(k%2)||b.you.energy>=2))change(action,k)
 }
 useEffect(()=>{
  const inBattle=Boolean(save?.battle||s?.game?.phase==='play')
  if(!inBattle)return
  const onKey=e=>{
   if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,textarea,select,dialog')||document.querySelector('dialog[open]'))return
   if(['Digit1','Digit2','Digit3','Digit4'].includes(e.code)){e.preventDefault();battleAction.current(Number(e.code[5])-1)}
   else if(e.code==='KeyC'&&save?.battle){e.preventDefault();battleAction.current(4)}
   else if(e.code==='Escape'&&save?.battle){e.preventDefault();battleAction.current(5)}
  }
  window.addEventListener('keydown',onKey)
  return()=>window.removeEventListener('keydown',onKey)
 },[Boolean(save?.battle),s?.game?.phase])
 const alert=error&&<p role="alert">{error}</p>
 const back=<ModeButton onClick={menu}>⚙ Đổi chế độ</ModeButton>
 if(!s&&!online&&!page)return <StartScreen path={path} start={()=>{sound.prepare();size?lobby(true):choosePage(true)}}>
 <Choices title="Chế độ" columns={1} options={[[0,'Phiêu lưu','Bắt thú · Huấn luyện · Đấu máy'],[2,'Đấu tay đôi','2 người online'],[10,'Săn thủ lĩnh','2–10 người online']]} value={size} onChange={format}/>
 <p>{size?'Đấu công bằng với 12 loài ở cấp 6, dạng Siêu.':save?'Tiếp tục · '+save.team.length+'/12 loài · '+save.stars+'/'+zones.length+' huy hiệu':'Tiến trình được lưu trên trình duyệt này.'}</p>
 {!size&&save&&<button onClick={async()=>{if(await askUser('Xóa tiến trình phiêu lưu và chọn thú lại từ đầu?')){localStorage.removeItem(key);store(null);travel(0);choosePage(true)}}}>Chơi lại từ đầu</button>}
 </StartScreen>
 if(!s&&online)return <main className="petGame"><h2>{size===10?'Săn thủ lĩnh':size===2?'Đấu tay đôi':'Thu phục thú cưng'}</h2>
 <FindRoom {...{code,type,busy}} request={send} back={menu}>{alert}</FindRoom></main>
 if(s){
  const {me,names,pets,host,game:g}=s
  async function leave(){
   if(me<0)return menu()
   if(g?.phase==='play'&&!await askUser('Rời trận sẽ tính thua. Rời ngay?'))return
   send('leave')
  }
  const i=Math.max(me,0),p=g?.players[i],foe=g?.boss||g?.players[1-i]
  return <main className="petGame">
  <div className="petTop"><b>Phòng {code} · {names.length}/{s.size}</b><span><SoundButton sound={sound}/><ModeButton onClick={leave} disabled={busy}>Rời phòng</ModeButton></span></div>{alert}
  {!g?<>
  <Invite code={code} path={path} people={names.map((name,j)=>({name,tag:species[pets[j]]}))} host={host} me={me} size={s.size} busy={busy} change={me===host?v=>send('configure',v):undefined}
   rules={[['Thể thức',s.size,[[2,'Đấu tay đôi'],[10,'Săn thủ lĩnh']].filter(v=>v[0]>=names.length),'size']]} note={s.size===10?'2–10 người cùng hạ một thủ lĩnh. Càng đông thủ lĩnh càng khỏe.':'Hai người ra đòn cùng lúc.'}/>
  {me>=0&&<><GameSelect label="Thú ra trận" ariaLabel="Thú ra trận" disabled={busy} value={pets[i]} options={species.map((v,j)=>[j,v+' · '+elements[j%4]])} onChange={v=>send('pick',{pet:+v})}/>
  <div className="petPreview"><Pet id={pets[i]} form={1}/></div></>}
  {me===host?<button className="primary" disabled={busy||names.length<2} onClick={()=>send('start')}>Bắt đầu trận</button>:<p>{me<0?'Khán giả':'Chờ chủ phòng bắt đầu'}</p>}</>:<>
  <h2>{g.phase==='end'?(g.winner===-2?'Thủ lĩnh trụ vững':g.raid?'🏆 Cả đội chiến thắng!':g.winner===-1?'Hòa!':'🏆 '+names[g.winner]+' chiến thắng!'):'Lượt '+g.round+' · '+Math.max(0,Math.ceil((g.until-s.now)/1000))+'s'}</h2>
  <Duel a={p} b={foe} name={names[i]} enemy={g.raid?'Thủ lĩnh':names[1-i]}/>
  <p className="petLog">{g.log}</p>
  {g.phase==='play'&&<small>{g.raid?(g.round%3===0?'⚠ Thủ lĩnh sắp đánh mạnh!':'Thủ lĩnh sắp đánh thường.'):'Hai bên ra đòn cùng lúc.'} Hết giờ sẽ tự đánh thường.</small>}
  {g.phase==='end'?(me===host?<button className="primary" onClick={()=>send('start')} disabled={busy}>Chơi lại</button>:<p>Chờ chủ phòng mở trận mới.</p>):
   me<0||!p.hp?<p>Đang xem trận</p>:g.orders[i]?<p>Đã chọn · Đợi người chơi khác</p>:
   <Controls p={p} locked={busy} act={kind=>send('move',{match:g.match,round:g.round,kind})}/>}
  </>}
  {g&&<div className="petRoster">{names.map((name,j)=><div key={j}>{name}{j===me?' (bạn)':''} · {species[g?.players[j].id??pets[j]]} {g&&g.players[j].hp+' HP'} {g?.orders[j]?'✓':''}</div>)}</div>}
  </main>
 }
 if(!save)return <main className="petGame"><h2>Chọn bạn đồng hành đầu tiên</h2>
 <div className="petBook petFirst">{species.slice(0,4).map((v,id)=><button key={v} onClick={()=>persist(fresh(id))}><Pet id={id}/>{v}<small>{elements[id]}</small></button>)}</div>{back}</main>
 const p=save.team[save.active],lv=level(p),stats=fighter(p.id,lv,p.form),b=save.battle
 return <main className="petGame">
 <div className="petTop"><b>🏅 {save.stars}/{zones.length} · 🐾 {save.team.length}/12</b><b>🪙 {save.coins} · 🧿 {save.seals}</b><SoundButton sound={sound}/></div>
 {alert}
 {b?<><h2>{b.kind==='arena'?'Đấu luyện':zones[b.z]} · Lượt {b.round}</h2>
 <Duel a={b.you} b={b.foe} name="Đồng hành" enemy={b.kind==='boss'?'Thủ lĩnh':b.kind==='arena'?'Đấu máy':'Hoang dã'}/>
 <p className="petLog">{save.log}</p>
 <p className="petChart">🌿 Lá → 💧 Nước → ⚡ Điện → 🔥 Lửa → 🌿 Lá · <b>{advantage(p.id,b.foe.id)?'Bạn khắc hệ (+35%)':advantage(b.foe.id,p.id)?'Bị khắc hệ (−14%)':'Cân bằng'}</b> · {b.round%3===0?'⚠ Sắp có đòn mạnh!':'Đối thủ sắp đánh thường'}</p>
 <Controls p={b.you} act={k=>change(action,k)}/>
 <div className="petBattleBtns">
 {b.kind==='wild'&&<button className="primary" disabled={!save.seals} onClick={()=>change(action,4)}><kbd>C</kbd> Thu phục · {chance(b)}% · 1 ấn</button>}
 <button onClick={()=>change(action,5)}><kbd>Esc</kbd> Rút lui</button>
 </div></>:<>
 <div className="petTabs" role="group" aria-label="Khu trại">{['Phiêu lưu','Sổ thú'].map((t,i)=><button key={t} aria-pressed={book===!!i} onClick={()=>openBook(!!i)}>{t}{i?' · '+save.team.length+'/12':''}</button>)}</div>
 <div className={'petCamp'+(book?' book':'')}>
 <div className="petCampMain">
 <div className="petZones">{zones.map((z,i)=><button key={z} disabled={i>save.stars} aria-pressed={i===zone} onClick={()=>travel(i)}>{i>save.stars?'🔒 ':i<save.stars?'✓ ':''}{z}</button>)}</div>
 <div className={'petField field'+zone}>
 <div className="petHero" key={title(p)}><Pet {...p}/></div>
 <div><small>{zones[zone]} · Hệ {elements[p.id%4]}</small><h2>{title(p)}</h2>
 <b>Cấp {lv} · {lv===20?'Tối đa':p.xp%30+'/30 XP'}</b>
 <p>♥ {stats.max}　⚔ {stats.power}</p></div></div>
 <p className="petLog">{save.log}</p>
 {save.stars>=zones.length&&<b>🏆 Đã chinh phục cả {zones.length} vùng!</b>}
 <div className="petMoves">
 <button className="primary" onClick={()=>change(encounter,zone,'wild')}>Khám phá<small>Thú cấp {zone*3+1}</small></button>
 <button onClick={()=>change(encounter,zone,'boss')}>Thủ lĩnh<small>Cấp {zone*3+3}{zone>=4?' · Vương':''}</small></button>
 <button onClick={()=>change(encounter,zone,'arena')}>Đấu luyện<small>🏆 {save.cups} trận thắng</small></button>
 <button onClick={()=>change(camp,'buy')} disabled={save.coins<10}>Mua 3 ấn<small>10 xu</small></button>
 </div>
 <div className="petTrain">
 <button disabled={save.coins<15||lv===20} onClick={()=>change(camp,'train')}>Huấn luyện · 15 xu</button>
 <button disabled={p.form>=2||lv<[4,9][p.form]||save.coins<40} onClick={()=>change(camp,'evolve')}>{p.form===2?'Dạng cuối':'Tiến hóa · Cấp '+[4,9][p.form]+' · 40 xu'}</button>
 </div>
 </div>
 <div className="petCampBook">
 <h3>Sổ thú · Chọn bạn đồng hành</h3>
 <p className="petHint">Gặp tại {zones[zone]} · {species.slice(0,8).filter((_,i)=>habitat(zone).includes(i%4)).join(', ')}</p>
 <div className="petBook">{species.map((name,id)=>{
  const j=save.team.findIndex(v=>v.id===id),pet=save.team[j]
  return <button key={id} aria-pressed={save.active===j} disabled={!pet} onClick={()=>change(camp,'pick',j)}><Pet id={id} form={pet?.form}/>{name}<small>{pet?'Cấp '+level(pet):id>=8?'Thủ lĩnh vùng '+(id-7)+(id<10?' & '+(id-3):''):'Vùng '+zones.flatMap((_,z)=>habitat(z).includes(id%4)?[z+1]:[]).join(', ')}</small></button>
 })}</div>
 </div>
 </div></>}
 {back}</main>
}
