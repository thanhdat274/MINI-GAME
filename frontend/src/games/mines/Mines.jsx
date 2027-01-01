import {buzz} from '../../feel'
import ModeButton from '../../ModeButton'
import { askUser } from '../../ask'
import { launch, useBoardSave, localGame } from '../../returnPlay'
import { finishGame } from '../../results'
import React,{useEffect,useRef,useState} from 'react'
import {read,save} from '../../storage'
import StartScreen,{Choices} from '../../StartScreen'
import SoundButton from '../../SoundButton'
import useSounds from '../memory/useSounds'
import {custom,fresh,hint,levels,limits,mostMines,move} from './game.mjs'
import './mines.css'

export function Icon({flag}) {
  return <svg viewBox="0 0 20 20" width="78%" aria-hidden="true">
    {flag ? <><path d="M10 3h2v11h3v2h2v2H3v-2h3v-2h4z"/><path fill="red" d="M11 2v9L2 7V6z"/></>
      : <><path stroke="black" strokeWidth="1.6" d="M10 1v18M1 10h18M4 4l12 12M4 16L16 4"/><circle cx="10" cy="10" r="6.5"/><path fill="white" d="M6 6h3v3H6z"/></>}
  </svg>
}

function Counter({value,label}) {
  const digits=String(Math.min(999,Math.max(-99,value))).padStart(3,'0').replace('0-','-0')
  return <svg width="66" height="36" viewBox="0 0 66 36" aria-label={label+' '+value} role="img">
    <rect width="66" height="36"/>
    {[...digits].map((d,i)=><g key={i} transform={'translate('+(3+i*21)+' 3)'}>
      {['M2 2h14','M16 3v11','M16 16v11','M2 28h14','M2 16v11','M2 3v11','M2 15h14'].map((path,j)=>
        <path key={j} d={path} strokeWidth="3.5" stroke={['02356789','01234789','013456789','0235689','0268','045689','2345689-'][j].includes(d)?'#ff1919':'#310000'}/>)}
    </g>)}
  </svg>
}

const cellName=(level,i)=>'hàng '+(Math.floor(i/level.cols)+1)+', cột '+(i%level.cols+1)
// Lý do của gợi ý, viết thành câu để người chơi học theo.
function explain(game,tip) {
  if(!tip) return game.fair?'Hãy kiểm tra lại các cờ đã cắm.':'Lúc này chưa ô nào chắc chắn, bạn phải đoán.'
  const {level,cells}=game, [a,b]=tip.from.map(i=>'số '+cells[i].count+' ở '+cellName(level,i))
  const why=tip.why==='count'?'Đã tìm ra hết mìn'
    :tip.why==='pair'?'So '+a+' với '+b:'Quanh '+a+' đã biết đủ mìn'
  return why+', nên ô '+cellName(level,tip.cell)+(tip.flagged?' an toàn, cờ ở đó đang sai.':' an toàn.')
}

// Nút trừ, ô gõ số, nút cộng. Gõ dở thì chưa đổi, rời ô mới chốt lại cho đúng khoảng.
function Stepper({label,value,min,max,step=1,onChange}) {
  const [text,type]=useState(null)
  const set=n=>{type(null);onChange(Math.max(min,Math.min(max,Math.round(Number(n)||min))))}
  return <div className="xpStep"><span>{label}<small>{min}–{max}</small></span>
    <button type="button" aria-label={'Bớt '+label.toLowerCase()} disabled={value<=min} onClick={()=>set(value-step)}>−</button>
    <input type="number" inputMode="numeric" aria-label={label} min={min} max={max} value={text??value}
      onChange={e=>type(e.target.value)} onBlur={()=>text!==null&&set(text)} onKeyDown={e=>{if(e.key==='Enter'&&text!==null)set(text)}}/>
    <button type="button" aria-label={'Thêm '+label.toLowerCase()} disabled={value>=max} onClick={()=>set(value+step)}>+</button>
  </div>
}

// Cùng một mức nhưng xếp bằng ô lục giác.
const shape=(level,hex)=>{const {hex:_,...plain}=level;return hex?{...plain,hex:true}:levels.find(l=>l.name===level.name)||plain}
export default function Mines({player}) {
  const [restored] = useState(()=>launch('tiep') && localGame('mines',player))
  const [playing,setPlaying] = useState(()=>!!restored || launch('nhanh'))
  const [game,setGame] = useState(()=>{
    const known = restored && levels.find(l=>l.name===restored.level.name)
    const level = restored && (known && shape(known,restored.level.hex===true) || (restored.level.name==='Tùy chỉnh' && restored.level))
    return level ? { ...restored, level, start:Date.now()-restored.elapsed } : fresh(levels[0],true)
  })
  useBoardSave('mines',player,playing,game)
  const [clock,tick]=useState(Date.now)
  const [mark,setMark]=useState(false)
  const [allowQ,setAllowQ]=useState(false)
  const [size,setSize]=useState(()=>{try{return custom(JSON.parse(read('mines:custom'))||{cols:12,rows:12,mines:22},true)}catch{return custom({cols:12,rows:12,mines:22},true)}})
  const [tip,setTip]=useState(null)
  const sound=useSounds('mines')
  const [zoom,setZoom]=useState(false)
  const [pressed,press]=useState(false)
  const hold=useRef(), held=useRef(false)
  const scroll=useRef(null)
  const {level,cells,status,start,end,fair,hints=0}=game
  const lost=status==='lost', won=status==='won'
  const seconds=start?Math.max(0,Math.floor(((end??clock)-start)/1000)):0
  const key=JSON.stringify(['mines',player.type,player.name,level.name==='Tùy chỉnh'?'custom':level.hex?level.cols+':hex':level.cols])
  const best=read(key)
  useEffect(()=>{
    if(status!=='playing') return
    const timer=setInterval(()=>tick(old=>Math.floor((Date.now()-start)/1000)===Math.floor((old-start)/1000)?old:Date.now()),250)
    return ()=>clearInterval(timer)
  },[status,start])
  useEffect(()=>()=>clearTimeout(hold.current),[])
  function play(i,flag) {
    const next=move(game,i,flag,Date.now(),Math.random,allowQ)
    if(next===game) return
    if(next.status==='won'||next.status==='lost') finishGame('mines',next.status==='won'?1:-1)
    setTip(null)
    sound.play(next.status==='lost'?'miss':next.status==='won'?'win':flag&&!cells[i].open?'match':'flip')
    if(next.status==='won'&&!hints&&level.name!=='Tùy chỉnh') {
      const time=Math.floor((next.end-next.start)/1000)
      if(level.name!=='Tùy chỉnh'&&(best===null||time<Number(best))) save(key,String(time))
    }
    setGame(next)
  }
  function release() {
    clearTimeout(hold.current)
    press(false)
  }
  function help() {
    const found=hint(game)
    setTip({cell:found?.cell,from:found?.from||[],text:explain(game,found)})
    if(found) setGame({...game,hints:hints+1})
  }
  function reset(l,easy=fair) {
    release()
    if(scroll.current) scroll.current.scrollLeft=0
    if(l!==level) setZoom(false)
    setGame(fresh(l,easy))
    setTip(null)
    setMark(false)
  }
  async function leave() {
    if(status==='playing'&&!await askUser('Bỏ ván đang chơi để chọn độ khó khác?')) return
    reset(level)
    setPlaying(false)
    window.scrollTo(0,0)
  }
  const keyRef=useRef()
  keyRef.current={reset,level,help,status}
  useEffect(()=>{
    if(!playing) return
    const onKey=e=>{
      if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,textarea,select,dialog')||document.querySelector('dialog[open]')) return
      if(e.code==='KeyR'){ e.preventDefault(); keyRef.current.reset(keyRef.current.level) }
      else if(e.code==='KeyF'){ e.preventDefault(); setMark(m=>!m) }
      else if(e.code==='KeyH'&&keyRef.current.status==='playing'){ e.preventDefault(); keyRef.current.help() }
    }
    window.addEventListener('keydown',onKey)
    return ()=>window.removeEventListener('keydown',onKey)
  },[playing])
  function makeCustom(next,easy=fair) {
    const clean=custom(next,easy)
    setSize(clean)
    save('mines:custom',JSON.stringify(clean))
    reset(clean,easy)
  }
  if(!playing) return <StartScreen path="do-min" start={()=>{sound.play('flip');setPlaying(true)}}>
    <Choices title="Độ khó" value={level.name} onChange={name=>{
      if(name==='Tùy chỉnh') makeCustom({...size,hex:level.hex})
      else reset(shape(levels.find(l=>l.name===name),level.hex))
    }}
      options={[...levels.map(l=>[l.name,l.name,l.cols+'×'+l.rows+' · '+l.mines+' mìn']),['Tùy chỉnh','Tùy chỉnh','Tự chọn kích thước']]}/>
    {level.name==='Tùy chỉnh'&&<div className="xpCustom">
      <Stepper label="Cột" value={level.cols} min={limits.cols[0]} max={limits.cols[1]} onChange={cols=>makeCustom({...level,cols})}/>
      <Stepper label="Hàng" value={level.rows} min={limits.rows[0]} max={limits.rows[1]} onChange={rows=>makeCustom({...level,rows})}/>
      <Stepper label="Mìn" value={level.mines} min={3} max={mostMines(level,fair)} onChange={mines=>makeCustom({...level,mines})}/>
    </div>}
    <Choices title="Kiểu ô" value={!!level.hex} onChange={hex=>level.name==='Tùy chỉnh'?makeCustom({...level,hex}):reset(shape(level,hex))}
      options={[[false,'Ô vuông','8 ô liền kề'],[true,'⬡ Ô lục giác','6 ô liền kề']]}/>
    <Choices title="Loại bàn" value={fair} onChange={value=>level.name==='Tùy chỉnh'?makeCustom(level,value):reset(level,value)}
      options={[[true,'Không cần đoán','Luôn suy luận ra được'],[false,'Cổ điển','Có lúc phải đoán']]}/>
    <Choices title="Đánh dấu nghi ngờ (?)" value={allowQ} onChange={setAllowQ}
      options={[[false,'Tắt','Chỉ cắm / bỏ cờ'],[true,'Bật','Cờ → ? → trống']]}/>
    <p className="entry-note">🏆 {level.name==='Tùy chỉnh'?'Bàn tùy chỉnh không lưu kỷ lục':best===null?'Chưa có kỷ lục ở mức này':'Kỷ lục mức này: '+best+' giây'}</p>
    <p className="entry-note entry-link"><a href="/thu-thach/mines">📅 Bàn chung hôm nay, mỗi người một lượt</a></p>
  </StartScreen>
  return <main className={'xpMine cols'+level.cols+(level.cols<=level.rows*1.5?' xpSide':'')+(level.hex?' xpHex':'')} style={{'--cols':level.cols,'--rows':level.rows}}>
    <div className="xpTitle"><Icon/>Dò mìn<a href="/" aria-label="Đóng">×</a></div>
    <div className="xpMenu"><ModeButton onClick={leave}>⚙ Đổi độ khó · {level.name}{level.hex&&' ⬡'}</ModeButton>
      <button aria-pressed={mark} onClick={()=>setMark(!mark)}><Icon flag/>Cờ</button>
      <button disabled={status!=='playing'} onClick={help}>💡 Gợi ý</button>
      <SoundButton sound={sound}/>
    </div>
    <div className="xpPanel">
      <div className="xpScore">
        <Counter label="Mìn còn lại" value={level.mines-cells.filter(c=>c.flag).length}/>
        <button aria-label="Chơi lại" title="Chơi lại" onClick={()=>reset(level)}>
          <svg width="30" viewBox="0 0 30 30" stroke="black" strokeWidth="2" fill="none">
            <circle cx="15" cy="15" r="13" fill="yellow"/>
            <path d={lost?'M8 9l5 5m0-5l-5 5m9-5l5 5m0-5l-5 5':won?'M5 10h20l-4 5h-4l-2-4-2 4H9z':'M11 10v4m8-4v4'} fill="black"/>
            {pressed&&!won&&!lost?<circle cx="15" cy="20" r="3"/>:<path d={lost?'M9 23q6-9 12 0':'M8 18q7 10 14 0'}/>}
          </svg>
        </button>
        <Counter label="Giây" value={seconds}/>
      </div>
      {level.cols>9&&<div className="xpHint">
        {(zoom||level.cols>20)&&<span>Vuốt ngang để xem hết bàn</span>}
        <button aria-pressed={zoom} onClick={()=>setZoom(!zoom)}>{zoom?'− Thu nhỏ':'+ Phóng to'}</button>
      </div>}
      <div ref={scroll} className="xpScroll"><div className={'xpGrid'+(zoom?' zoom':'')} onContextMenu={e=>e.preventDefault()}>
        {cells.map((c,i)=>{
          const wrong=lost&&c.flag&&!c.mine
          const content=c.flag?<Icon flag/>:c.question&&!lost?'?':lost&&c.mine?<Icon/>:c.open&&c.count||''
          return <button key={i} className={(c.hit?'hit':c.open||lost&&c.mine&&!c.flag?'opened':'')+(tip?.cell===i?' xpTip':tip?.from.includes(i)?' xpFrom':'')}
            aria-label={Math.floor(i/level.cols)+1+', '+(i%level.cols+1)+' · '+(wrong?'Cờ sai':c.flag?'Cờ':c.question?'Nghi ngờ':lost&&c.mine?'Mìn':c.open?c.count:'Chưa mở')}
            style={{gridColumn:level.hex?i%level.cols*2+1+Math.floor(i/level.cols)%2+' / span 2':undefined,color:c.open?['','blue','green','red','navy','maroon','teal','black','gray'][c.count]:undefined}}
            onPointerDown={e=>{
              if(!e.isPrimary) return
              release()
              held.current=false
              if(e.button!==0||lost||won||c.open) return
              press(true)
              if(e.pointerType!=='mouse') hold.current=setTimeout(()=>{
                held.current=true
                press(false)
                buzz(25)
                play(i,true)
              },450)
            }}
            onPointerUp={release} onPointerCancel={release} onPointerLeave={release}
            onContextMenu={e=>{if(!held.current&&e.nativeEvent.pointerType!=='touch') play(i,true)}}
            onClick={e=>{if(!held.current||!e.detail) play(i,mark)}}>
            {content}{wrong&&<span>×</span>}
          </button>
        })}
      </div></div>
    </div>
    <div className="xpFoot" role="status">
      <strong>{won?'Bạn thắng! '+seconds+' giây':lost?'Trúng mìn! Bấm mặt buồn để chơi lại.':tip?tip.text:mark?'Chế độ cắm cờ':status==='ready'?'Lượt mở đầu luôn an toàn':'Còn '+(cells.length-level.mines-cells.filter(c=>c.open).length)+' ô an toàn'}</strong>
      <div>{level.name==='Tùy chỉnh'?'Bàn tùy chỉnh':<>Kỷ lục {level.name.toLowerCase()} · {best===null?'—':best+' giây'}</>}</div>
      {won&&hints?'Ván có dùng gợi ý không tính kỷ lục':'Chuột phải/giữ để cắm cờ · Bấm số đủ cờ để mở nhanh · Phím: F cờ · H gợi ý · R chơi lại.'}
    </div>
  </main>
}
