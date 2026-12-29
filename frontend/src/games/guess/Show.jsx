import { finishGame } from '../../results'
import React, { useEffect, useState } from 'react'
import { read, save } from '../../storage'
import { alphabet, bare, tidy } from './rules.mjs'
import { packs, draw, pool, feedback, settle, fold, route, eventOf } from './show.mjs'
import {extra,topics,themes,shuffleWord,recordWords} from './extra.mjs'
import {Listen,Puzzle,Tasks,Locker} from './Extras.jsx'
import Online,{Confetti} from './Online.jsx'
import './show.css'

const games = {
  online:['🌐','Phòng online','Bom chữ · Vẽ và đoán · Từ cấm · Cướp đáp án + 3 trò'],
  scramble:['🔀','Đảo chữ','30 giây sắp xếp lại từ'],
  puzzle:['🧩','Mảnh ghép bí ẩn','Mở càng ít ô, điểm càng cao'],
  listen:['🎧','Nghe âm thanh','Đoán tiếng động quanh ta'],
  topic:['🇻🇳','Chủ đề Việt','8 chủ đề để khám phá'],
  map:['🗺️','Vượt ải','10 chặng · 30 sao'],
  survival:['🛡️','Sinh tồn','3 tim · 15 câu liên tiếp'],
  clues:['💡','5 gợi ý','Mở càng ít, điểm càng cao'],
  emoji:['🎯','Đuổi hình bắt chữ','Ghép hình, tìm thành ngữ'],
  trick:['🧩','Đố mẹo','Thử tài chơi chữ'],
  wheel:['🎡','Vòng quay','Lật chữ, giữ 3 tim'],
  bot:['🤖','Đấu Mèo Máy','Thắng 2 trong 3 vòng'],
  duo:['🔥','Song đấu','Hai từ, tám lượt'],
  shop:['🎒','Túi đồ','Vật phẩm và thành tựu']
}
const today = () => new Date().toDateString()
function load(key) {
  try {
    const data=JSON.parse(read(key))
    if(data && ['xp','coins','count'].every(k=>Number.isSafeInteger(data[k]))) return data
  } catch {}
  return {xp:0,coins:0,count:0}
}
export default function Show({own,sound,playing,invite}) {
  const key=own('show-v1')
  const [profile,setProfile]=useState(()=>load(key))
  const [mode,select]=useState(invite?'online':'')
  const [round,restart]=useState(0)
  const [result,end]=useState(null)
  const [deck,setDeck]=useState([])
  const [stage,setStage]=useState(null)
  const [theme,setTheme]=useState('')
  // Cửa hàng và màn chọn trò thì không có ván nào để hỏi.
  playing.current=Boolean(mode)&&mode!=='shop'&&!result
  const event=eventOf(new Date().getDay())
  const {combo=0,best=0,stars={},badges=[],shields=0,hints=0}=profile
  const {xp,coins,count,date}=profile
  const done=date===today()?Math.min(count,3):0
  const rank=xp>=5000?'Từ điển sống':xp>=1500?'Bậc thầy tiếng Việt':xp>=300?'Thám tử chữ':'Tập sự'
  function update(p) { save(key,JSON.stringify(p)); setProfile(p) }
  function finish(won,answer,points,words=[],hard) {
    if(result) return
    finishGame('guess',won?1:-1)
    const next=recordWords(settle(profile,mode,won,points,today(),event,stage),words,today(),won?combo+1:0)
    update(next)
    sound.play(won?'win':'loss',0.3)
    end({won,answer,hard,total:words.length,points:next.xp-xp,gain:next.coins-coins})
  }
  function go(id) {
    sound.play('flip',.25)
    if(id!==mode)setStage(null)
    if(id!=='topic')setTheme('')
    const list=id==='topic'&&theme?topics[theme]:extra[id]||packs[id==='wheel'?'emoji':id]
    if(list) setDeck(id===mode&&deck.length>1?deck.slice(1):draw(list,list.length))
    select(id); restart(n=>n+1); end(null)
  }
  const Game=mode==='map'||mode==='survival'?Run:mode==='wheel'?Wheel:mode==='duo'||mode==='bot'?Race:Quiz
  const useItem=id=>update({...profile,[id]:profile[id]-1})
  return <section className="gs">
    <header><b><span className="gs-avatar" data-frame={profile.frame}>{profile.avatar||'🐱'}</span> {profile.title&&profile.title!=='Tự động'?profile.title:rank}</b><span>{xp} điểm · 🪙 {coins}</span></header>
    <div className="gs-task">Thắng 3 ván hôm nay <progress max="3" value={done}/> {done}/3 · {done===3?'✓ Đã nhận':'+'} 30 xu</div>
    {!mode?<><Tasks p={profile} today={today()} update={update}/><button className="gs-event" onClick={()=>go(event)}>🎉 Hôm nay · {games[event][1]} {profile.eventDate===today()?'✓ Đã nhận':'· Thắng nhận thêm 20 xu'}</button>
    <div className="gs-cat">🐱 {combo>=3?'Đang vào guồng rồi!':combo?'Thêm một ván nữa nhé?':'Chọn trò nào, đồng đội?'} · <strong className={combo>=3?'gs-fire':''}>🔥 {combo}</strong> · Cấp {1+Math.floor(xp/500)}</div>
    <div className="gs-menu">{Object.entries(games).map(([id,[icon,name,desc]])=>
      <button key={id} onClick={()=>go(id)}><i>{icon}</i><b>{name}</b><small>{desc}</small></button>)}</div></>:
      <article>
        <header><button onClick={()=>go('')}>‹ Chọn trò</button><b>{games[mode][1]}</b></header>
        {mode==='online'?<Online invite={invite} own={own} sound={sound}/>:mode==='topic'&&!theme?<div className="gs-menu">{themes.map(t=><button key={t} onClick={()=>{setTheme(t);setDeck(draw(topics[t],topics[t].length))}}>{t}</button>)}</div>:mode==='shop'?<>
          <h3>Đổi xu lấy vật phẩm</h3>
          <p>Dùng trong các câu đố chơi đơn. Đóng băng dành cho Đảo chữ. Đổi câu và nhân đôi dành cho ván một câu.</p>
          {[['shields','🛡️ Chặn một lần sai',15,shields],['hints','🔍 Mở chữ đầu mỗi tiếng',10,hints],['freeze','❄️ Dừng 5 giây',10,profile.freeze||0],['skip','🎲 Đổi câu',10,profile.skip||0],['double','⚡ Nhân đôi điểm câu',20,profile.double||0],['revive','❤️ Hồi sinh',25,profile.revive||0]].map(([id,label,cost,n])=>
            <div className="gs-line" key={id}>{label} · Có {n} <button disabled={coins<cost} onClick={()=>{sound.play('match');update({...profile,coins:coins-cost,[id]:n+1})}}>Mua · {cost} xu</button></div>)}
          <Locker p={profile} update={update}/>
          <h3>Thành tựu · {badges.length}/5</h3>
          <p>Chuỗi cao nhất {best} · Mỗi ván thắng liên tiếp cộng thêm 10 điểm, tối đa 40.</p>
          {badges.map(b=><p key={b}>{b}</p>)}
          <small>Thắng lần đầu, thắng liên tiếp 5 ván, hạ Bot, hoàn thành Sinh tồn và vượt ải cuối.</small>
        </>:mode==='map'&&stage===null?<><h3>Hành trình 30 sao</h3>
          <p>Mỗi chặng 4 câu. Số tim còn lại là số sao nhận được.</p>
          <div className="gs-path">{['🛶 Bến đò','🍉 Chợ quê','🎋 Làng tre','🌾 Cánh đồng','🏮 Phố cổ','🍃 Đồi chè','🌲 Rừng mây','🪨 Hang đá','⛰️ Đèo gió','👑 Đỉnh trí tuệ'].map((name,i)=>
            <button key={i} disabled={i>0&&!stars[i-1]} onClick={()=>setStage(i)}>{i+1}. {name}<small>{stars[i]?'⭐'.repeat(stars[i]):i&&!stars[i-1]?'🔒':'Khám phá'}</small></button>)}</div>
        </>:result?<div className="gs-result" role="status">
          {result.won&&<Confetti symbol={profile.effect}/>}
          <div className="gs-big">{result.won?'🏆':'😿'}</div>
          <h2>{result.won?'🐱 Tuyệt lắm!':'🐱 Suýt nữa rồi!'}</h2>
          <p>{result.answer}</p>
          <p>Đã giải {result.total} từ {result.hard&&'· Khó nhất: '+result.hard}</p>
          {result.won&&<p>+{result.points} điểm · +{result.gain} xu</p>}
          {result.won&&<p>🔥 Chuỗi {combo} · Kỷ lục {best}</p>}
          <button className="gs-main" onClick={()=>{if(mode==='map')setStage(null);go(mode)}}>{mode==='map'?'Về bản đồ':'Chơi tiếp →'}</button>
        </div>:<Game key={round} stage={stage} items={{...profile,hints,shields,useItem,swap:()=>{useItem('skip');go(mode)}}} card={deck[0]} mode={mode} sound={sound} finish={finish} coins={coins} spend={()=>update({...profile,coins:coins-10})}/>}
      </article>}
    <small>Thắng mỗi ván nhận 5 xu. Dùng 10 xu để hồi tim ở Vòng quay. Tiến trình lưu trên thiết bị này.</small>
  </section>
}

function Race({mode,finish,sound}) {
  const bot=mode==='bot'
  const [targets]=useState(()=>draw(pool.filter(([w])=>w.length===4),bot?3:2))
  const [wonWords,remember]=useState([])
  const [wins,setWins]=useState([0,0])
  const [you,cpu]=wins
  const [pause,announce]=useState('')
  const active=bot?[targets[you+cpu]]:targets
  function resolve(won) {
    const next=[you+Number(won),cpu+Number(!won)]
    const answer=active.map(([w])=>w).join(' · ')
    if(!bot||next.includes(2)) return finish(bot?next[0]===2:won,bot?'Tỉ số '+next.join(' – ')+' · '+answer:answer,bot?200:250,bot?wonWords.concat(won?[answer]:[]):won?active.map(([w])=>w):[],won?null:answer)
    sound.play(won?'match':'miss')
    announce((won?'Bạn thắng! ':'Mèo thắng! ')+answer)
    if(won)remember([...wonWords,answer])
    setWins(next)
  }
  return <>
    {bot&&<h3>Bạn {you} – {cpu} 🐱 Mèo Máy</h3>}
    {pause?<><p>{pause}</p><button onClick={()=>announce('')}>Vòng tiếp theo →</button></>:
      <Board targets={active} bot={bot} resolve={resolve} sound={sound}/>}
  </>
}

function Board({targets,bot,resolve,sound}) {
  const [rows,log]=useState([])
  const [error,warn]=useState('')
  const [moves,setMoves]=useState([])
  const [answer]=targets[0]
  useEffect(()=>{
    if(!bot) return
    const timer=setTimeout(()=>{
      const candidates=pool.filter(([w])=>w.length===4&&moves.every(g=>feedback(w,g)===feedback(answer,g)))
      const guess=draw(candidates,1)[0][0]
      if(guess===answer) resolve(false)
      else setMoves([...moves,guess])
    },9000)
    return ()=>clearTimeout(timer)
  },[moves])
  return <>
    <p>{bot?'Mèo đoán mỗi 9 giây. Ai tìm ra trước thắng vòng này.':'Mỗi lần đoán áp dụng cho cả hai bảng. Giải cả hai trong 8 lượt.'}</p>
    <div className="gs-boards">
      {targets.map(([word,hint])=><div key={word}>
        <b>{rows.includes(word)?'✓ '+word:hint}</b>
        {rows.map((g,i)=>rows.slice(0,i).includes(word)?null:<div key={i}>{g} <span>{feedback(word,g)}</span></div>)}
      </div>)}
      {bot&&<div><b>🐱 {moves.length?'Sắp ra rồi nhé!':'Đua với tớ nào!'}</b>{moves.map(g=><div key={g}>{feedback(answer,g)}</div>)}</div>}
    </div>
    <small>🟩 Đúng · 🟪 Sai dấu thanh · 🟨 Sai chỗ · ⬜ Không khớp</small>
    <Entry placeholder={'4 chữ cái có dấu · '+(8-rows.length)+' lượt'} submit={input=>{
      const g=tidy(input)
      if(g.length!==4||[...bare(g)].some(c=>!alphabet.includes(c))) {warn('Nhập một tiếng gồm 4 chữ cái.');return false}
      if(rows.includes(g)){warn('Bạn thử từ này rồi.');return false}
      const next=[...rows,g]
      if(targets.every(([w])=>next.includes(w))) resolve(true)
      else if(next.length===8) resolve(false)
      else {log(next);warn('');sound.play('flip')}
      return true
    }}/>
    <div role="status">{error}</div>
  </>
}

function Entry({submit,placeholder}) {
  const [value,set]=useState('')
  return <form onSubmit={e=>{e.preventDefault();if(value.trim() && submit(value.trim()))set('')}}>
    <input aria-label="Đáp án" placeholder={placeholder} autoComplete="off" maxLength={80} value={value} onChange={e=>set(e.target.value)}/>
    <button className="gs-main" disabled={!value.trim()}>Đoán</button>
  </form>
}
function Run({mode,stage,finish,sound,items}){
  const map=mode==='map'
  const [cards]=useState(()=>map?route.slice(stage*4,stage*4+4):draw(route,15))
  const [index,advance]=useState(0)
  const [lives,setLives]=useState(3)
  const [score,setScore]=useState(0)
  const [bonus,choose]=useState(false)
  const [kind,card]=cards[index]
  const [solvedWords,remember]=useState([])
  const [hardest,setHard]=useState(null)
  function solved(won,answer,points,left){
    const list=[...solvedWords,answer]
    const hard=!hardest||points<hardest.points?{answer,points}:hardest
    remember(list);setHard(hard)
    if(!won)return finish(false,'Đáp án: '+answer+' · Đã qua '+index+' câu',0,solvedWords,answer)
    if(index===cards.length-1)return finish(true,map?'⭐'.repeat(left)+' · Chặng '+(stage+1):'Vượt qua đủ 15 câu!',map?left*100:score+points,list,hard.answer)
    sound.play('match')
    setLives(left);advance(index+1);setScore(score+points)
    if(!map&&(index+1)%5===0)choose(true)
  }
  if(bonus)return <><h3>🎁 Qua {index} câu! Chọn phần thưởng</h3>
    <button disabled={lives===3} onClick={()=>{setLives(lives+1);choose(false)}}>❤️ Hồi tim</button>
    <button onClick={()=>{setScore(score+150);choose(false)}}>+150 điểm</button></>
  return <><p>{map?'Chặng '+(stage+1):score+' điểm'} · {games[kind][1]} · {index+1}/{cards.length}</p>
    <Quiz series key={index} items={items} lives={lives} mode={kind} finish={solved} sound={sound} card={card}/></>
}
function Quiz({mode,finish,sound,card,lives=3,items,series=false}) {
  const [answers,...lines]=card
  const answer=answers.split('/')[0]
  const [open,setOpen]=useState(1)
  const [miss,setMiss]=useState(0)
  const [shield,protect]=useState(false)
  const [hint,showHint]=useState(false)
  const [opened,reveal]=useState([])
  const [mixed]=useState(()=>shuffleWord(answer))
  const [time,tick]=useState(30)
  const [pause,freeze]=useState(0)
  const [double,boost]=useState(false)
  const [dead,knock]=useState(false)
  const [saved,rescue]=useState(false)
  const timed=mode==='scramble'
  const lose=()=>series?finish(false,answer,0):finish(false,answer,0,[],answer)
  function fail(){
    if(items.revive&&!saved)knock(true)
    else lose()
  }
  useEffect(()=>{
    if(!timed||dead)return
    if(time===0){fail();return}
    if(!pause&&time<=5)sound.play('flip')
    const id=setTimeout(()=>pause?freeze(pause-1):tick(time-1),1000)
    return ()=>clearTimeout(id)
  },[time,pause,dead])
  if(dead)return <><h3>Hết lượt!</h3><button onClick={()=>{items.useItem('revive');rescue(true);knock(false);setMiss(lives-1);tick(15)}}>❤️ Hồi sinh · 1 tim</button><button onClick={lose}>Kết thúc</button></>
  const points=Math.max(10,100-(open-1)*20-miss*10-opened.length*5)*(double?2:1)
  return <>
    <header><b>{'❤️'.repeat(lives-miss)}</b><b>{points} điểm</b></header>
    {timed?<><h2 className={time<=5?'gs-hot':''}>{pause?'❄️ '+pause+' · ':''}{time}s</h2><h3>{mixed}</h3><p>{lines[0]}</p>
      {!!items.freeze&&!pause&&<button onClick={()=>{items.useItem('freeze');freeze(5)}}>❄️ Đóng băng ({items.freeze})</button>}</>:
    mode==='listen'?<Listen id={lines[0]}/>:mode==='puzzle'?<><Puzzle icon={lines[0]} opened={opened} reveal={reveal}/><small>−5 điểm mỗi ô</small></>:
    lines.slice(0,open).map((line,i)=><div key={i} className={!i&&mode==='emoji'?'gs-big':'gs-line'}>{mode==='clues'&&<b>{i+1}. </b>}{line}</div>)}
    {open<lines.length&&<button onClick={()=>{sound.play('flip');setOpen(open+1)}}>💡 {mode==='clues'?'Mở gợi ý tiếp':'Xem gợi ý'} (−20 điểm)</button>}
    {hint?<p>{answer.split(' ').map(w=>w[0]+'_'.repeat(w.length-1)).join(' ')}</p>:items.hints>0&&<button onClick={()=>{items.useItem('hints');showHint(true)}}>🔍 Mở chữ ({items.hints})</button>}
    {!series&&!!items.skip&&<button onClick={items.swap}>🎲 Đổi câu ({items.skip})</button>}
    {!series&&!!items.double&&!double&&<button onClick={()=>{items.useItem('double');boost(true)}}>⚡ ×2 ({items.double})</button>}
    {shield?<p>🛡️ Đã bật khiên</p>:items.shields>0&&<button onClick={()=>{items.useItem('shields');protect(true)}}>🛡️ Bật khiên ({items.shields})</button>}
    <Entry placeholder="Có thể gõ không dấu" submit={value=>{
      if(answers.split('/').some(a=>fold(a)===fold(value))) series?finish(true,answer,points,lives-miss):finish(true,answer,points,[answer])
      else if(shield){protect(false);sound.play('miss')}
      else if(miss===lives-1) fail()
      else {sound.play('miss');setMiss(miss+1)}
      return true
    }}/>
    <div role="status" key={miss} className="gs-cat">{miss>0?(lives-miss===1?'🙀 Còn một tim, nghĩ kỹ nhé! ':'😸 Thử lại nào! '):'🐱 '}Đáp án gồm {answer.split(' ').map(w=>w.length).join(' + ')} chữ cái.</div>
    <button onClick={lose}>Xem đáp án và kết thúc</button>
  </>
}

const prizes=['100','300','×2','Mất lượt','200','Gợi ý']
function Wheel({finish,sound,coins,spend,card}) {
  const [answers,,hint]=card
  const answer=answers.split('/')[0]
  const [used,pick]=useState('')
  const [lives,life]=useState(3)
  const [score,add]=useState(0)
  const [angle,rotate]=useState(0)
  const [phase,set]=useState('ready')
  const [message,say]=useState('Quay rồi chọn chữ. Đoán sai mất một tim.')
  const [help,reveal]=useState(false)
  const [saved,rescue]=useState(false)
  const prize=prizes[(6-angle/60%6)%6]
  useEffect(()=>{
    if(phase!=='spin') return
    const timer=setTimeout(()=>{
      if(prize==='Gợi ý') reveal(true)
      say(prize==='Mất lượt'?'Mất lượt! Quay lại nhé.':prize==='Gợi ý'?'Mở gợi ý · 100 điểm mỗi chữ':prize==='×2'?'Nhân đôi tổng sau khi cộng 100 mỗi chữ':prize+' điểm mỗi chữ')
      set(prize==='Mất lượt'?'ready':'pick')
    },1050)
    return ()=>clearTimeout(timer)
  },[phase,prize])
  function choose(c) {
    const next=used+c
    pick(next)
    const hits=fold(answer).split(c).length-1
    set('ready')
    if(!hits) {
      sound.play('miss')
      if(lives===1) return finish(false,answer,0)
      life(lives-1);say('Không có chữ này. Quay tiếp nhé!')
      return
    }
    const total=(score+hits*(Number(prize)||100))*(prize==='×2'?2:1)
    add(total); sound.play('match'); say('Trúng '+hits+' ô! Quay tiếp nhé.')
    if([...fold(answer)].every(x=>next.includes(x))) finish(true,answer,total,[answer])
  }
  return <>
    <header><b>{'❤️'.repeat(lives)}</b><b>{score} điểm</b></header>
    <div className="gs-wheel" style={{transform:'rotate('+angle+'deg)'}}>{prizes.map((p,i)=><b key={p} style={{transform:'rotate('+i*60+'deg) translateY(-62px)'}}>{p}</b>)}</div>
    <button className="gs-main" disabled={phase!=='ready'} onClick={()=>{sound.play('flip');rotate(angle+1080+60*Math.floor(Math.random()*6));set('spin')}}>{phase==='spin'?'Đang quay…':'Quay vòng'}</button>
    <p role="status">{message}</p>
    {help&&<p>💡 {hint}</p>}
    <h2>{[...answer].map(c=>c===' '?'  ':used.includes(fold(c))?c.toUpperCase():'_').join(' ')}</h2>
    <small>Chọn chữ gốc để mở cả các biến thể có dấu, kể cả D và Đ.</small>
    <div className="gs-keys">{[...new Set(fold(alphabet))].map(c=><button key={c} disabled={phase!=='pick'||used.includes(c)} onClick={()=>choose(c)}>{c.toUpperCase()}</button>)}</div>
    {lives===1&&!saved&&<button disabled={coins<10} onClick={()=>{spend();life(2);rescue(true)}}>❤️ Hồi 1 tim · 10 xu</button>}
  </>
}
