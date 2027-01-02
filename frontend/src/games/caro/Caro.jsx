import {botTurn} from '../botTurn.mjs'
import ModeButton from '../../ModeButton'
import { askUser } from '../../ask'
import { launch, localKey, localGame } from '../../returnPlay'
import React, {useState,useEffect,useMemo,useRef} from 'react'
import {emptyGame, place, swapChoice, computerMove, hint, losingMove, SIZES, sideOf} from './rules.mjs'
import Room, {hasSeat,inviteCode} from './Room'
import {Board,Players,Result} from './Table'
import Ranking from './Ranking'
import Puzzle, {PuzzleChoices} from './PuzzleGame'
import {read,save} from '../../storage'
import './caro.css'
import useGameSounds from '../../useGameSounds'
import SoundButton from '../../SoundButton'
import StartScreen, {Choices} from '../../StartScreen'
import BotSay from '../../site/BotSay'
import {CAST,byLevel} from '../../bots.mjs'
import X from './audio/cross.mp3'
import O from './audio/ring.mp3'
import victory from './audio/victory.mp3'
import loss from './audio/loss.mp3'
import draw from './audio/draw.mp3'

const files = { X, O, victory, loss, draw }

const modes = [[0,'Đấu máy'],[1,'Cùng máy'],[2,'Phòng online'],[3,'Cờ thế']]
const levels = {easy:'Dễ',medium:'Trung bình',hard:'Khó'}
const newSeed = () => Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')

const HINTS = 3

function Local({restored,cpu,player,sound,level,block,exact,size,renju,swap2,opponent,playing}) {
  const [hints,setHints] = useState(()=>restored?.hints ?? HINTS)
  const [tip,setTip] = useState(-1)
  const [practice,setPractice] = useState(null)
  const [at,setAt] = useState(null) // Đang xem lại tới nước thứ mấy.
  const [seed,setSeed] = useState(()=>restored?.seed || newSeed())
  const [saved,setSaved] = useState('')
  const [retry,setRetry] = useState(0)
  const fresh = () => emptyGame(block, { size, exact, renju, swap2 })
  const restart = ()=>{
    setHistory([fresh()])
    setHints(HINTS)
    setTip(-1)
    setAt(null)
    setPractice(null)
    setSeed(newSeed())
    setSaved('')
  }
  const [history,setHistory] = useState(()=>{
    const states = [fresh()]
    for (const index of restored?.moves || []) {
      const next = place(states.at(-1),index)
      if (!next || next.done) return [fresh()]
      states.push(next)
    }
    return states
  })
  const game = history.at(-1)
  const side = sideOf(game)
  const standard = side === 15 && !exact && !renju && !swap2
  const humanMark = game.swapped ? 'O' : 'X'
  const botMark = game.swapped ? 'X' : 'O'
  const isSwapPick = game.swapStage === 'choose' || game.swapStage === 'choose2'
  playing.current = history.length>1 && !game.done
  useEffect(()=>{
    save(localKey('caro',player), playing.current && !swap2 ? JSON.stringify({
      seed,cpu,level,block,exact,size,renju,hints,opponent,moves:history.slice(1).map(g=>g.last)
    }) : '')
  },[history,seed,cpu,level,block,exact,size,renju,swap2,hints,opponent,player])
  const thinking = cpu && !game.done && !isSwapPick && game.swapStage !== 'open3' && game.turn === botMark
  const names = game.swapped
    ? [cpu ? 'Máy' : opponent.trim() || 'Người chơi 2', player.nick]
    : [player.nick, cpu ? 'Máy' : opponent.trim() || 'Người chơi 2']
  const mode = cpu ? level : 'local'
  useEffect(()=>{
    if (!game.done || !standard) return
    let active = true
    setSaved('pending')
    fetch('/api/caro/finish',{
      method:'POST',headers:{'Content-Type':'application/json'},keepalive:true,
      body:JSON.stringify({...player,mode,seed,block,opponent:names[1],moves:history.slice(1).map(g=>g.last)})
    }).then(async res=>{
      const data = await res.json()
      if (!res.ok || !data.saved) throw new Error(data.error)
      if (active) setSaved('ok')
    }).catch(()=>{if (active) setSaved('failed')})
    return ()=>{active=false}
  },[game,history,mode,seed,retry,player.name,player.type,opponent,standard])
  const notice = !standard ? 'Ván tùy chỉnh không ghi bảng xếp hạng.' : saved==='ok' ? 'Đã lưu kết quả' : saved==='failed' ?
    <button onClick={()=>setRetry(retry+1)}>Chưa lưu được · Thử lại</button> : 'Đang lưu kết quả…'
  // Máy chủ lưu đối thủ là "Máy"; trên màn hình thì hiện tên nhân vật.
  const bot = cpu ? byLevel[level] : null
  const shownNames = bot ? (game.swapped ? [CAST[bot].name, player.nick] : [player.nick, CAST[bot].name]) : names
  const name = piece => shownNames[piece === 'X' ? 0 : 1]
  const turns = history.length-1
  const mood = game.done ? (!game.line.length ? 'draw' : game.cells[game.last]==='O' ? 'win' : 'lose') : turns<4 ? 'start' : 'play'
  const verdict = useMemo(()=>at===null ? null : losingMove(history),[at===null,history])
  const review = ()=>{
    const found = losingMove(history)
    setAt(found ? found.at : history.length-1)
  }
  const shown = practice?.at(-1) ?? (at===null ? game : history[at])
  // Đứng ở ngay trước hoặc sau nước thua thì chỉ luôn nước nên đi.
  const better = verdict && verdict.better>=0 && (at===verdict.at || at===verdict.at-1) ? verdict.better : -1
  const cell = i => 'hàng '+(Math.floor(i/side)+1)+', cột '+(i%side+1)
  useEffect(()=>{
    if (!cpu || game.swapStage !== 'choose') return
    const t = setTimeout(()=>{
      const next = swapChoice(game, Math.random() < 0.5 ? 'keep' : 'swap')
      if (next) setHistory(h => h.at(-1)===game ? [...h,next] : h)
    }, 520)
    return ()=>clearTimeout(t)
  },[cpu,game])
  useEffect(()=>{
    if (!thinking) return
    return botTurn(() => new Worker(new URL('./worker.mjs', import.meta.url), { type: 'module' }),
      {game,level,seed}, () => computerMove(game,level,seed), index => {
        const next = place(game,index)
        if(next) setHistory(h => h.at(-1)===game ? [...h,next] : h)
      },440)
  },[game,thinking,level,seed])
  useEffect(()=>{
    const onKey = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target?.closest?.('input,textarea,select,dialog')) return
      const k = e.key.toLowerCase()
      if (at !== null && !practice) {
        if (e.key === 'ArrowLeft' && at > 0) { e.preventDefault(); setAt(at - 1) }
        else if (e.key === 'ArrowRight' && at < turns) { e.preventDefault(); setAt(at + 1) }
        return
      }
      if (k === 'z' && history.length > 1 && !game.done) {
        e.preventDefault(); setTip(-1); setHistory(history.slice(0, cpu && !thinking ? -2 : -1))
      } else if (k === 'h' && hints && !thinking && !game.done && tip < 0) {
        e.preventDefault(); setTip(hint(game)); setHints(hints - 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  },[at,practice,turns,history,game,cpu,thinking,hints,tip])
  const status = game.done ? (game.line.length ? name(game.cells[game.last])+' thắng!' : 'Hòa cờ!') :
    game.swapStage === 'open3' ? `Swap2 · Đặt 3 quân mở màn (${game.swapCount}/3) · ${game.turn}` :
    game.swapStage === 'open2' ? `Swap2 · Đặt thêm 2 quân (${game.swapCount}/2) · ${game.turn}` :
    game.swapStage === 'choose' ? (cpu ? 'Swap2 · Máy đang chọn bên…' : 'Swap2 · Người 2 chọn bên hoặc đặt thêm 2 quân') :
    game.swapStage === 'choose2' ? 'Swap2 · Người 1 chọn giữ bên hay đổi bên' :
    thinking ? name(botMark)+' đang nghĩ…' : 'Lượt của '+name(game.turn)+' · '+game.turn
  return <>
    <aside>
      <Players game={shown} names={shownNames}/>
      <BotSay bot={bot} mood={mood} beat={game.done ? 0 : Math.floor(turns/8)}/>
      <p className="turn" role="status">{practice ? shown.done ? 'Hết lượt thử' : 'Thử nước đi · Lượt '+shown.turn : at!==null ? 'Xem lại · Nước '+at+'/'+turns : status}</p>
      {isSwapPick && !(cpu && game.swapStage === 'choose') && <div className="row">
        <button className="primary" onClick={()=>{const n=swapChoice(game,'keep'); if(n) setHistory([...history,n])}}>Giữ quân</button>
        <button onClick={()=>{const n=swapChoice(game,'swap'); if(n) setHistory([...history,n])}}>Đổi bên (X ↔ O)</button>
        {game.swapStage==='choose' && <button onClick={()=>{const n=swapChoice(game,'add2'); if(n) setHistory([...history,n])}}>Đặt thêm 2 quân</button>}
      </div>}
      <div className="row">
        <button disabled={history.length===1 || game.done} onClick={()=>{setTip(-1); setHistory(history.slice(0,cpu && !thinking ? -2 : -1))}}>↶ Đi lại</button>
        <button disabled={!hints || thinking || game.done || tip>=0} onClick={()=>{setTip(hint(game)); setHints(hints-1)}}>💡 Gợi ý ({hints})</button>
        <button className="primary" onClick={restart}>↻ Chơi lại</button>
      </div>
      {game.done && at===null && <button onClick={review}>🔎 Xem lại ván</button>}
      {practice && <div className="caro-review">
        <p>Thử cả hai bên từ nước {at}. Kết quả gốc được giữ nguyên.</p>
        <div className="row">
          <button disabled={practice.length===1} onClick={()=>setPractice(practice.slice(0,-1))}>Lùi một nước</button>
          <button onClick={()=>setPractice(null)}>Về ván gốc</button>
        </div>
      </div>}
      {at!==null && !practice && <div className="caro-review">
        <b>Nước {at} / {turns}</b>
        <button disabled={at===turns} onClick={()=>setPractice([history[at]])}>Thử từ đây</button>
        {verdict && at===verdict.at && at>0 && <button onClick={()=>{setAt(at-1); setPractice([history[at-1]])}}>Thử thay nước thua</button>}
        <input type="range" min="0" max={turns} value={at} aria-label="Chọn nước đi để xem" onChange={e=>setAt(+e.target.value)}/>
        <div className="row">
          <button aria-label="Nước trước" disabled={!at} onClick={()=>setAt(at-1)}>◀</button>
          <button aria-label="Nước sau" disabled={at===turns} onClick={()=>setAt(at+1)}>▶</button>
          {verdict && at!==verdict.at && <button onClick={()=>setAt(verdict.at)}>Tới nước thua</button>}
        </div>
        <p role="status">{!game.line.length ? 'Ván hòa, không có nước thua.' : !verdict ? 'Không thấy nước nào thua ngay. Bên thắng ép dần từng chút.' :
          <>Nước {verdict.at} của {name(history[verdict.at-1].turn)} ({cell(history[verdict.at].last)}) là nước thua: từ đó đối thủ ép thắng được. {verdict.better>=0 ?
            <>Nên đi {cell(verdict.better)}, ô đang viền sáng.</> : 'Lúc ấy thế cờ đã khó cứu, cần chặn sớm hơn.'}</>}</p>
      </div>}
      {game.done && <p role="status">{notice}</p>}
      <Ranking mode={mode}/>
    </aside>
    <Board game={shown} tip={practice ? -1 : at===null ? tip : better} sound={sound} mark={cpu ? humanMark : null} disabled={thinking || isSwapPick || (at!==null && !practice)} onMove={i=>{
      if (practice) {
        const next=place(shown,i)
        if (next) setPractice([...practice,next])
        return
      }
      const next = place(game,i)
      setTip(-1)
      if (next) setHistory([...history,next])
    }}/>
    {game.done && at===null && <Result sound={sound} game={game} mode={cpu ? 'Đấu máy · '+levels[level] : 'Hai người cùng máy'}
      title={cpu && game.line.length ? (game.cells[game.last]==='X' ? 'Bạn thắng!' : 'Bạn thua!') : status}>
      <p role="status">{notice}</p>
      {saved==='ok' && <Ranking mode={mode}/>}
      <button className="primary" onClick={restart}>↻ Chơi lại</button>
      <button onClick={review}>🔎 Xem lại ván</button>
    </Result>}
  </>
}

export default function Caro({player}) {
  const [restored,setRestored] = useState(()=>launch('tiep') && localGame('caro',player))
  const [mode,setMode] = useState(()=>restored ? (restored.cpu?0:1) : inviteCode() || hasSeat(player)?2:0)
  // Có link mời hoặc đang giữ ghế thì vào thẳng phòng.
  const [started,setStarted] = useState(!!restored || mode===2 || launch('nhanh'))
  const [level,setLevel] = useState(()=>restored ? restored.level : Object.hasOwn(levels,read('caro:level')) ? read('caro:level') : 'medium')
  const [block,setBlock] = useState(()=>restored ? !!restored.block : read('caro:block')==='true')
  const [exact,setExact] = useState(()=>restored ? !!restored.exact : read('caro:exact')==='true')
  const [renju,setRenju] = useState(()=>restored ? !!restored.renju : read('caro:renju')==='true')
  const [swap2,setSwap2] = useState(()=>read('caro:swap2')==='true')
  const [size,setSize] = useState(()=>{
    const v = Number(restored?.size || read('caro:size'))
    return SIZES.includes(v) ? v : 15
  })
  const opponentKey = 'caro:opponent:'+player.type+':'+player.name
  const [opponent,setOpponent] = useState(()=>restored?.opponent || read(opponentKey) || '')
  const [puzzle,setPuzzle] = useState(0)
  const playing = useRef(false) // Ván trên máy đang dở thì hỏi trước khi bỏ.
  const sound = useGameSounds('caro:sound', files)
  const exit = ()=>{
    playing.current = false
    if (mode<2) save(localKey('caro',player),'')
    setRestored(null)
    setStarted(false)
    window.scrollTo(0,0)
  }
  async function leave() {
    const question = mode===2
      ? hasSeat(player) && 'Bạn vẫn giữ chỗ trong phòng và đối thủ sẽ phải chờ. Ra ngoài chọn chế độ khác?'
      : playing.current && 'Bỏ ván đang chơi để chọn chế độ khác?'
    if (!question || await askUser(question)) exit()
  }
  if (!started) return <StartScreen path="co-caro" start={()=>setStarted(true)} label={mode===2 ? '🌐 Vào sảnh online' : undefined}>
    <Choices title="Chế độ chơi" options={modes} value={mode} onChange={setMode}/>
    {mode===0 && <Choices title="Độ khó" options={Object.entries(levels)} value={level}
      onChange={id=>{setLevel(id); save('caro:level',id)}}/>}
    {mode===1 && <div className="entry-choices">
      <h2>Tên khách chơi quân O</h2>
      <input type="text" className="entry-name" aria-label="Tên khách chơi quân O" maxLength={20} value={opponent} placeholder="Người chơi 2"
        onChange={e=>{setOpponent(e.target.value); save(opponentKey,e.target.value)}}/>
    </div>}
    {mode===3 && <PuzzleChoices player={player} index={puzzle} onIndex={setPuzzle}/>}
    {mode!==3 && <Choices title={mode===2 ? 'Luật khi bạn tạo phòng' : 'Kiểu luật'} options={[[false,'Caro','Luật quen thuộc'],[true,'Renju','Quân X có nước cấm']]}
      value={renju} onChange={value=>{setRenju(value); save('caro:renju',value)}}/>}
    {mode!==3 && !renju && <Choices title="Luật thắng" options={[[false,'Tự do','Đủ 5 quân là thắng'],[true,'Chặn hai đầu','5 quân bị chặn cả hai đầu thì chưa thắng']]}
      value={block} onChange={value=>{setBlock(value); save('caro:block',value)}}/>}
    {mode<2 && !renju && <>
      <Choices title="Khai cuộc" options={[[false,'Thường','X đi trước'],[true,'Swap2','Đặt 3 quân rồi chọn bên']]}
        value={swap2} onChange={value=>{setSwap2(value); save('caro:swap2',value)}}/>
      <Choices title="Luật hơn 5 quân" options={[[false,'5 quân trở lên','6+ quân vẫn thắng'],[true,'Đúng 5 quân','6+ quân không thắng']]}
        value={exact} onChange={value=>{setExact(value); save('caro:exact',value)}}/>
      <Choices title="Kích thước bàn" options={SIZES.map(s=>[s,`${s} × ${s}`,s===12?'Nhanh':s===15?'Tiêu chuẩn':'Rộng'])}
        value={size} onChange={value=>{setSize(value); save('caro:size',String(value))}}/>
    </>}
  </StartScreen>
  return <main className="caro" onClickCapture={sound.enabled ? sound.prepare : undefined}>
    <div className="caro-heading">
      <small>✦ CHIẾN THUẬT · {mode>=2 || renju ? '15 × 15' : `${size} × ${size}`}</small>
      <div className="caro-title"><h1>Cờ caro</h1><SoundButton sound={sound}/></div>
      <p>{mode===3 ? 'Thắng trong 3 nước, O luôn chặn.' : <>X đi trước. {renju && mode!==2 ? 'X phải nối đúng 5 quân và không được đi vào ô cấm, O nối từ 5 quân là thắng.' : <>Nối {exact && mode!==2 ? 'đúng' : 'ít nhất'} 5 quân theo hàng ngang, dọc hoặc chéo để thắng.{block && mode!==2 && ' Đúng 5 quân mà bị chặn cả hai đầu thì chưa thắng.'}</>}</>}</p>
      <ModeButton onClick={leave}>⚙ Đổi chế độ · {modes[mode][1]}{mode===0 && ' · '+levels[level]}</ModeButton>
    </div>
    {mode===3 ? <Puzzle key={puzzle} index={puzzle} onIndex={setPuzzle} player={player} sound={sound} playing={playing}/> : mode===2 ? <Room sound={sound} player={player} exit={exit} block={block} renju={renju}/> : <Local restored={restored} sound={sound} cpu={mode===0} player={player}
      level={level} block={block} exact={exact} size={size} renju={renju} swap2={!renju && swap2} opponent={opponent} playing={playing}/>}
  </main>
}
