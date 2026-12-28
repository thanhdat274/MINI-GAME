import { goTo } from '../../navigation.js'
import React, { useEffect, useEffectEvent, useRef, useState } from 'react'
import BackToLibrary from '../../BackToLibrary'
import SoundButton from '../../SoundButton'
import useGameSounds from '../../useGameSounds'
import { read,save } from '../../storage'
import { dictionary, pick, tail, check, choose, options } from './rules.mjs'
import text from './words.txt?raw'
import license from './VNTK-LICENSE.txt?raw'
import match from '../memory/audio/match.mp3'
import miss from '../memory/audio/miss.mp3'
import victory from '../caro/audio/victory.mp3'
import loss from '../caro/audio/loss.mp3'
import './words.css'
import Ranking,{roundId,SaveResult} from '../chain/Ranking'

const dict = dictionary(text)
const starters = ['học sinh','bầu trời','bạn học','trường học','mặt trời','cây xanh','mùa xuân',
  'sân chơi','bánh mì','tình yêu','máy tính','đường phố','cờ vua','thành phố','bài hát','bông hoa',
  'trò chơi','ngôi nhà','dòng sông','âm thanh','tủ sách','bóng đá','ánh sáng','hạnh phúc']
  .filter(word=>dict.words.has(word) && options(dict,[word]).length>=5)

function Finish({winner,reason,names,chain,cpu,again,setup,payload}) {
  const dialog = useRef(null)
  useEffect(()=>{dialog.current.showModal()},[])
  return <dialog className="word-result" ref={dialog} aria-labelledby="word-result-title" onCancel={setup}>
    <div aria-hidden="true">{cpu && winner ? '💪' : '🏆'}</div>
    <h2 id="word-result-title">{cpu ? winner ? 'Máy thắng!' : 'Bạn thắng!' : names[winner]+' thắng!'}</h2>
    <p>{reason}</p>
    <b>Đã nối {chain.length-1} từ · Từ cuối “{chain.at(-1)}”</b>
    <SaveResult payload={payload}/>
    <button className="primary" onClick={again}>↻ Chơi lại</button>
    <button onClick={setup}>Đổi chế độ</button>
    <BackToLibrary/>
  </dialog>
}

export default function Words({player}) {
  const [cpu,setCpu] = useState(true)
  const [seed,setSeed] = useState('')
  const [limit,setLimit] = useState(30)
  const [second,setSecond] = useState('')
  const [chain,setChain] = useState([])
  const [deadline,setDeadline] = useState(0)
  const [remaining,setRemaining] = useState(0)
  const [hints,setHints] = useState([2,2])
  const [hint,setHint] = useState('')
  const [input,setInput] = useState('')
  const [error,setError] = useState('')
  const [result,setResult] = useState(null)
  const field = useRef(null)
  const sound = useGameSounds('words:sound',{match,miss,victory,loss})
  const names = [player.nick,cpu ? 'Máy' : second.trim() || 'Người chơi 2']
  const turn = (chain.length-1)%2
  const machine = cpu && turn===1
  const running = chain.length>0 && !result
  const current = chain.at(-1) || 'học sinh'
  const first = tail(current)
  const bestKey = JSON.stringify(['words',player.type,player.name,cpu,limit])
  const best = Number(read(bestKey)) || 0

  function resetTurn() {
    setRemaining(limit)
    setDeadline(Date.now()+limit*1000)
    setInput('')
    setHint('')
    setError('')
  }
  function start() {
    setSeed(roundId())
    sound.stop()
    if (sound.enabled) sound.prepare()
    setChain([pick(starters.filter(w=>w!==chain[0]))])
    setHints([2,2])
    setResult(null)
    resetTurn()
  }
  function setup() {
    sound.stop()
    setChain([])
    setResult(null)
    setError('')
  }
  function finish(winner,reason,words=chain) {
    if (words.length-1>best) save(bestKey,words.length-1)
    setResult({winner,reason})
    sound.play(cpu && winner ? 'loss' : 'victory',0.15)
  }
  function accept(word) {
    const next = [...chain,word]
    setChain(next)
    setInput('')
    setHint('')
    setError('')
    if (!options(dict,next).length) {
      finish(turn,'Không còn từ chưa dùng bắt đầu bằng “'+tail(word)+'”.',next)
      return
    }
    sound.play('match')
    resetTurn()
  }
  function submit(e) {
    e.preventDefault()
    if (!running || machine || Date.now()>=deadline) return
    const answer = check(dict,chain,input)
    if (answer.error) {
      setError(answer.error)
      sound.play('miss')
      field.current?.select()
    } else accept(answer.word)
  }
  function suggest() {
    if (!hints[turn] || hint || machine || !running) return
    setHints(hints.map((n,i)=>i===turn?n-1:n))
    setHint(choose(dict,chain))
    setError('')
    field.current?.focus()
  }

  const onTimeout = useEffectEvent(()=>finish(1-turn,names[turn]+' đã hết giờ.'))
  const onReply = useEffectEvent(()=>accept(choose(dict,chain)))
  useEffect(()=>{
    if (!running) return
    if (!machine) field.current?.focus({preventScroll:true})
    const timer = setInterval(()=>{
      const left = Math.max(0,Math.ceil((deadline-Date.now())/1000))
      setRemaining(left)
      if (!left) {
        clearInterval(timer)
        onTimeout()
      }
    },150)
    const reply = machine && setTimeout(()=>{
      if (Date.now()<deadline) onReply()
    },950)
    return ()=>{clearInterval(timer); clearTimeout(reply)}
  },[running,deadline,chain,machine])

  return <main className="words">
    <aside>
      <small>✦ NGÔN NGỮ · 1–2 NGƯỜI</small>
      <div className="word-title"><h1>Nối từ</h1><SoundButton sound={sound}/></div>
      <p>Dùng tiếng cuối của từ trước để bắt đầu từ mới. Mỗi từ có hai tiếng, đúng dấu và không được lặp lại.</p>
      {!chain.length ? <>
        <div className="word-choice" role="group" aria-label="Chế độ chơi">
          <button aria-pressed={cpu} onClick={()=>setCpu(true)}>Đấu máy</button>
          <button aria-pressed={!cpu} onClick={()=>setCpu(false)}>Cùng máy</button>
        </div>
        {!cpu && <label>Tên người chơi 2<input value={second} onChange={e=>setSecond(e.target.value)} maxLength={20} placeholder="Người chơi 2"/></label>}
        <h3>Thời gian mỗi lượt</h3>
        <div className="word-choice" role="group" aria-label="Thời gian mỗi lượt">
          {[15,30,60].map(n=><button key={n} aria-pressed={n===limit} onClick={()=>setLimit(n)}>{n} giây</button>)}
        </div>
        <p>🏆 Kỷ lục trên máy · {best ? best+' từ' : 'Chưa có'}</p>
        <button className="primary" style={{marginBottom:14}} onClick={()=>{goTo('/noi-tu?lang=vi')}}>Phòng online · Tạo / nhập mã</button>
        <Ranking language="vi"/>
      </> : <>
        <div className="word-players">{names.map((name,i)=>
          <div key={i} className={turn===i?'current':''}><strong>{name}</strong><b>{Math.floor((chain.length-i)/2)} từ</b></div>)}</div>
        <details className="word-log" open>
          <summary>Chuỗi đã nối · {chain.length-1} từ</summary>
          <ol reversed>{[...chain].reverse().map((word,i)=><li key={word}>{word}</li>)}</ol>
        </details>
      </>}
    </aside>
    <section className="word-panel">
      {!chain.length ? <>
        <small>CHƠI THẾ NÀO?</small>
        <div className="word-demo"><div>học <span>sinh</span></div><b>↓</b><div><span>sinh</span> nhật</div></div>
        <p>Mỗi người có 2 gợi ý. Hết giờ hoặc không còn từ để nối thì thua.</p>
        <button className="word-start" onClick={start}>▶ Bắt đầu chơi</button>
      </> : <>
        <div className="word-clock"><strong role="status">{machine?'Máy đang nghĩ…':'Lượt của '+names[turn]}</strong><b>{remaining}s</b></div>
        <progress max={limit} value={remaining} aria-label="Thời gian còn lại"/>
        <div className="word-prompt" key={current}>{current.split(' ')[0]} <span>{first}</span></div>
        <form onSubmit={submit}>
          <label htmlFor="word-input">Nối tiếp bằng “{first}”</label>
          <div className="word-input">
            <input id="word-input" ref={field} autoComplete="off" autoCapitalize="off" spellCheck={false}
              maxLength={45} placeholder={first+' …'} value={input} disabled={machine || !running}
              onChange={e=>{setInput(e.target.value);setError('')}}/>
            <button disabled={machine || !running}>Nối →</button>
          </div>
        </form>
        <div className="word-feedback" aria-live="polite">{error || (hint?'Gợi ý · '+hint:'Nhập cả từ hoặc chỉ tiếng thứ hai.')}</div>
        <div className="word-actions">
          <button disabled={machine || !running || !hints[turn] || !!hint} onClick={suggest}>💡 Gợi ý ({machine?0:hints[turn]})</button>
          <button disabled={machine || !running} onClick={()=>finish(1-turn,names[turn]+' đã chịu thua.')}>Chịu thua</button>
        </div>
      </>}
    </section>
    <details className="word-credit"><summary>Từ điển · {dict.words.size.toLocaleString('vi-VN')} từ hai tiếng</summary>
      <p>Danh sách chọn lọc từ Viet74K của VNTK, có bổ sung từ thông dụng. Một số từ hợp lệ có thể chưa có trong danh sách.</p>
      <pre>{license}</pre>
    </details>
    {result && <Finish {...result} chain={chain} names={names} cpu={cpu} again={start} setup={setup}
      payload={{...player,seed,names,language:'vi',mode:cpu?'cpu':'local',words:options(dict,chain).length?[...chain,null]:chain}}/>}
  </main>
}
