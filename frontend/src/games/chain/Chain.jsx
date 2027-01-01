import {outputFor} from '../../feedback.mjs'
import ModeButton from '../../ModeButton'
import GameSelect from '../../ui/GameSelect'
import { askUser } from '../../ask'
import { goTo } from '../../navigation.js'
import React, {useState,useRef,useEffect,useEffectEvent,useMemo} from 'react'
import TimeBar from '../../TimeBar'
import { useCountdown } from '../../useCountdown'
import BotSay from '../../site/BotSay'
import { CAST, botNamed } from '../../bots.mjs'
import {createMatch,advance,validate,botWord,pick,turnLimit,reroll,canChop,englishRules,lettersFor,WORD_COUNT,NOT_FOUND} from './game.mjs'
import {dictionary as makeViDict, tail as viTail, check as viCheck, choose as viChoose, matchRules, starters as openingVi} from '../words/rules.mjs'
import viText from '../words/words.txt?raw'
import {loadLetter,useLexicon} from './useLexicon'
import StartScreen, {Choices} from '../../StartScreen'
import SoundButton from '../../SoundButton'
import BackToLibrary from '../../BackToLibrary'
import useGameSounds from '../../useGameSounds'
import matchTone from '../memory/audio/match.mp3'
import miss from '../memory/audio/miss.mp3'
import victory from '../caro/audio/victory.mp3'
import loss from '../caro/audio/loss.mp3'
import './chain.css'
import './room-theme.css'

const files = {matchTone,miss,victory,loss}
import {Avatar,tint,Tiles,Message,ReportWord} from './Widgets'
import Online, {storedSeat} from './Online'
import Ranking,{roundId,SaveResult} from './Ranking'

const bots = Object.values(CAST).map(bot=>bot.name)

// Máy lên tiếng lúc vào ván và khi ai đó mất lượt.
function speech(game) {
  const last = game.events.at(-1), spoke = game.events.length<4 ? 1 : !last.word && last.seat>=0 ? last.seat : -1
  const bot = botNamed(game.players[spoke]?.name)
  return bot && {bot,mood:game.events.length<4 ? 'start' : 'bad',beat:game.events.length<4 ? 0 : game.events.length}
}
const openingEn = ['now','river','school','water','moon','green','apple','sun','hello','book','star','heart']

const viDict = makeViDict(viText)

const viRules = matchRules(viDict)

function viBotWord(match, difficulty = 'normal') {
  const score = match.players[match.turn].score
  const failRate = difficulty === 'easy'
    ? Math.min(.55, score * .10 + .12)
    : difficulty === 'hard'
      ? Math.min(.18, score * .03)
      : Math.min(.42, score * .06)
  if (Math.random() < failRate) return null
  if (difficulty === 'hard' && canChop(match) && Math.random() < .3) {
    const chop = pick(viRules.deadEnds(match))
    if (chop) return chop
  }
  return viChoose(viDict, [...match.used], difficulty) || null
}

let audioCtx

function playFx(type, enabled) {
  if (!enabled || typeof window === 'undefined') return
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    if (!audioCtx) audioCtx = new Ctx()
    if (audioCtx.state === 'suspended') audioCtx.resume()
    const now = audioCtx.currentTime
    const tone = (freq, start, dur, gain = 0.08, wave = 'sine', endFreq) => {
      const osc = audioCtx.createOscillator()
      const g = audioCtx.createGain()
      osc.type = wave
      osc.frequency.setValueAtTime(freq, start)
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, start + dur)
      g.gain.setValueAtTime(gain, start)
      g.gain.exponentialRampToValueAtTime(0.001, start + dur)
      osc.connect(g).connect(outputFor(audioCtx))
      osc.start(start)
      osc.stop(start + dur)
    }
    if (type === 'tick') tone(700, now, 0.045, 0.055, 'triangle')
    else if (type === 'pop') tone(320, now, 0.08, 0.08, 'sine', 640)
    else if (type === 'chop') {
      tone(900, now, 0.09, 0.09, 'sawtooth', 160)
      tone(180, now + 0.09, 0.2, 0.1, 'square', 60)
    }
    else if (type === 'chime') {
      tone(523.25, now, 0.11, 0.07, 'triangle')
      tone(659.25, now + 0.07, 0.12, 0.07, 'triangle')
      tone(783.99, now + 0.14, 0.16, 0.08, 'triangle')
    }
  } catch {}
}

function Summary({game,replay,exit,payload}) {
  const ref=useRef(null)
  useEffect(()=>{ref.current.showModal()},[])
  const isCoop = game.mode === 'coop'
  const winner = !isCoop ? game.players[game.winner] : null
  const humanWin = isCoop ? game.winner === 'coop' : !winner?.bot
  return <dialog ref={ref} className={'chain-end'+(humanWin?' human-win':'')} onCancel={exit} aria-label="Kết quả Nối từ">
    <small>★ KẾT QUẢ</small>
    {humanWin && <div className="win-sparkles" aria-hidden="true">✨ 🎉 ✨</div>}
    <h2>{isCoop ? (game.winner === 'coop' ? `🤝 Cả nhóm thắng (${game.coopWords}/${game.coopGoal} từ)!` : `💔 Hết tim chung (${game.coopWords}/${game.coopGoal} từ)`) : winner.label + ' thắng!'}</h2>
    {game.players.map((p,i)=><div className="end-row" key={i} style={tint(i)}>
      <Avatar seat={i}/><strong>{p.label}</strong><b>{p.score} từ · {p.points ?? p.score}đ{p.bestStreak >= 3 ? ` · 🔥${p.bestStreak}` : ''}</b>
    </div>)}
    {!isCoop && <SaveResult payload={payload}/>}
    <button className="gold-button" onClick={replay}>↻ Chơi lại</button>
    <button onClick={exit}>⚙ Đổi chế độ</button>
    <BackToLibrary/>
  </dialog>
}

export default function Chain({player}) {
  const [routePath, queryString = ''] = (location.pathname+location.search).split('?')
  const params = new URLSearchParams(queryString)
  const invite = (params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6)
  const initialLang = routePath === '/noi-tu-viet' || params.get('lang') === 'vi' ? 'vi' : 'en'
  const [lang,setLang] = useState(initialLang)
  const [online,setOnline] = useState(()=>!!storedSeat(player) || !!invite || params.has('lang'))
  const [count,setCount] = useState(4)
  const [mode,setMode] = useState('bot')
  const local = mode==='local'
  const [guests,setGuests] = useState(()=>Array(7).fill(''))
  const [seed,setSeed] = useState('')
  const [limit,setLimit] = useState(15)
  const [difficulty,setDifficulty] = useState('normal')
  const [speedUp,setSpeedUp] = useState(true)
  const [style,setStyle] = useState('classic')
  const survival = style==='survival', coop = style==='coop'
  const [game,setGame] = useState(null)
  const {lexicon,failed}=useLexicon(lang==='en' && !online ? lettersFor(game) : '')
  const [draft,setDraft] = useState('')
  const [error,setError] = useState('')
  const [missing,setMissing] = useState('')
  const [hint,setHint] = useState('')
  const [shake,setShake] = useState(false)
  const [speedNotice,setSpeedNotice] = useState('')
  const [turnSec,setTurnSec] = useState(15)
  const [deadline,setDeadline] = useState(0)
  const [paused,setPaused] = useState(false)
  const pausedLeft = useRef(0)
  const input=useRef(null)
  const feed=useRef(null)
  const lastTick=useRef(0)
  const sound=useGameSounds('words:sound',files)
  const vi = lang === 'vi'
  const startLives = survival ? 1 : 2
  const players=game?.players || Array.from({length:count},(_,i)=>({
    label:i===0?(local?player.nick:'Bạn'):local?guests[i-1].trim() || 'Người '+(i+1):bots[i-1],
    name:i===0?player.nick:local?guests[i-1].trim() || 'Người '+(i+1):bots[i-1],bot:i>0&&!local,lives:startLives,maxLives:startLives,score:0
  }))
  const active=game && game.winner===null
  const seat=game?.turn ?? 0
  const current=players[seat]
  const prompt=game ? (vi ? viTail(game.word) : game.word.at(-1)) : ''
  const events=game?.events || []
  // Lượt chỉ tính giờ khi từ điển của chữ đang nối đã tải xong.
  const waiting=active && !vi && lexicon.pending.has(prompt)
  const running=active && deadline>0 && !paused
  function togglePause(force) {
    if (!active) return
    const next = typeof force === 'boolean' ? force : !paused
    if (next === paused) return
    if (next) {
      pausedLeft.current = Math.max(1000, deadline - Date.now())
      setPaused(true)
    } else {
      setDeadline(Date.now() + (pausedLeft.current || turnSec * 1000))
      pausedLeft.current = 0
      setPaused(false)
    }
  }
  const typed=draft.trim().toLowerCase().normalize('NFC')
  const duplicate=active && !current.bot && typed && game.used.has(vi && !typed.includes(' ') ? prompt+' '+typed : typed)

  useEffect(()=>{
    const [p, q = ''] = (location.pathname+location.search).split('?')
    const sp = new URLSearchParams(q)
    const nextLang = p === '/noi-tu-viet' || sp.get('lang') === 'vi' ? 'vi' : 'en'
    if (!game) setLang(nextLang)
    if (sp.get('room') || sp.has('lang')) setOnline(true)
  },[(location.pathname+location.search)])


  function switchLang(nextLang) {
    if (nextLang === lang || game) return
    setLang(nextLang)
    setError('')
    setDraft('')
    history.replaceState(null, '', nextLang === 'vi' ? '/noi-tu-viet' : '/noi-tu')
    window.dispatchEvent(new Event('popstate'))
  }

  function change(next) {
    const nextSec = speedUp ? turnLimit(limit, next.chainStreak || 0) : limit
    const prevSec = game && speedUp ? turnLimit(limit, game.chainStreak || 0) : limit
    setSpeedNotice(speedUp && next.chainStreak > 0 && nextSec < prevSec ? `⚡ Tăng tốc: còn ${nextSec}s/lượt!` : '')
    setTurnSec(nextSec)
    setMissing('')
    setGame(next)
    setDeadline(!vi && lexicon.pending.has(next.word.at(-1)) ? 0 : Date.now()+nextSec*1000)
    lastTick.current = 0
    setDraft('')
    setError('')
    setHint('')
  }

  function start() {
    if (local && new Set(players.map(p=>p.name.normalize().toLowerCase())).size!==count) {
      setError('Hãy chọn tên khác nhau cho từng người.')
      return
    }
    setSeed(roundId())
    sound.stop()
    if (sound.enabled) sound.prepare()
    const pool = vi ? openingVi : openingEn
    const starter = game ? pick(pool.filter(w=>w!==game.events[0].word)) : pick(pool)
    change(createMatch(players, starter, coop ? 3 : startLives, coop ? 'coop' : 'classic'))
  }

  function move(answer,reason) {
    if (!active) return
    const next=advance(game,lexicon,answer,reason,vi ? viRules : undefined)
    if (next.winner!==null) sound.play(next.mode==='coop' ? (next.winner==='coop'?'victory':'loss') : (players[next.winner].bot?'loss':'victory'))
    else {
      sound.play(answer?'matchTone':'miss')
      if (answer) {
        const latestEv = next.events.at(-1)
        const mover = next.players[game.turn]
        if (next.events.some((e,i) => i >= game.events.length && e.chopped)) playFx('chop', sound.enabled)
        else if (latestEv?.healed || (mover && mover.streak >= 3)) playFx('chime', sound.enabled)
      }
    }
    change(next)
  }

  useEffect(()=>{
    if (active && !waiting && !deadline) setDeadline(Date.now()+turnSec*1000)
  },[active,waiting,deadline,turnSec])

  const seconds=useCountdown(running?turnSec*1000:null,deadline) ?? (active ? turnSec : 0)
  const barEnd=useMemo(()=>performance.now()+deadline-Date.now(),[deadline])
  const expire=useEffectEvent(()=>move(null,'Hết giờ'))
  const reply=useEffectEvent(word=>move(word,word?undefined:'Bỏ lượt'))
  useEffect(()=>{
    if (!running) return
    const interval=setInterval(()=>{
      const left=Math.max(0,deadline-Date.now())
      if (!current.bot && left > 0 && left <= 5000) {
        const sec = Math.ceil(left / 1000)
        if (sec !== lastTick.current) {
          lastTick.current = sec
          playFx('tick', sound.enabled)
        }
      }
      if (!left) {
        clearInterval(interval)
        expire()
      }
    },100)
    const timers=[]
    if (current.bot) {
      const word = vi ? viBotWord(game, difficulty) : botWord(game, lexicon, difficulty)
      // Tải trước chữ kế tiếp trong lúc máy đang gõ.
      if (word && !vi) loadLetter(word.at(-1)).catch(()=>{})
      if (word) {
        const display = vi ? viTail(word) : word
        for (let i=1;i<=display.length;i++) timers.push(setTimeout(()=>setDraft(display.slice(0,i)),380+i*85))
      }
      const len = word ? (vi ? viTail(word).length : word.length) : 0
      timers.push(setTimeout(()=>{
        if (Date.now()<deadline) reply(word)
      },word ? 780+len*85 : 1800))
    } else input.current?.focus({preventScroll:true})
    return ()=>{clearInterval(interval); timers.forEach(clearTimeout)}
  },[game,running,deadline,vi])

  useEffect(()=>{
    if (!active) return
    const onKey = e => {
      if (e.code === 'Escape' && !e.repeat && !document.querySelector('dialog[open]')) { e.preventDefault(); togglePause() }
    }
    const onHide = () => { if (document.hidden) togglePause(true) }
    window.addEventListener('keydown', onKey)
    document.addEventListener('visibilitychange', onHide)
    return () => { window.removeEventListener('keydown', onKey); document.removeEventListener('visibilitychange', onHide) }
  }, [active, paused, deadline])

  useEffect(()=>{
    if (feed.current) feed.current.scrollTop=feed.current.scrollHeight
  },[game,draft])

  function triggerShake() {
    setShake(false)
    requestAnimationFrame(() => setShake(true))
  }

  function submit(e) {
    e.preventDefault()
    if (!active || current.bot || Date.now()>=deadline) return
    if (vi) {
      const result = viCheck(viDict, [...game.used], draft)
      if (result.error) {
        setError(result.error)
        setMissing(result.missing || '')
        sound.play('miss')
        triggerShake()
        input.current?.select()
        return
      }
      move(result.word)
      return
    }
    const answer=draft.toLowerCase()
    const message=validate(game,lexicon,answer)
    if (message) {
      setError(message)
      setMissing(message === NOT_FOUND ? answer : '')
      sound.play('miss')
      triggerShake()
      input.current?.select()
      return
    }
    move(answer)
  }

  function useHint() {
    if (!running || current.bot || !current.hints || hint) return
    const clue = (vi ? viRules : englishRules(lexicon)).hint(game)
    setHint(clue ? '💡 Gợi ý: '+clue : '💡 Không còn từ gợi ý nào.')
    setError('')
    playFx('pop', sound.enabled)
    setGame(g => ({...g, players: g.players.map((p,i) => i === seat ? {...p, hints: p.hints - 1} : p)}))
    input.current?.focus({preventScroll:true})
  }

  function useReroll() {
    if (!running || current.bot || !current.rerolls) return
    const next = reroll(game, lexicon, vi ? viRules : undefined)
    if (next === game) return
    playFx('pop', sound.enabled)
    change(next)
  }

  if (online) return <Online player={player} sound={sound} initialCount={count} initialLimit={limit}
    invite={invite} language={params.get('lang')==='vi' ? 'vi' : lang}
    exit={()=>{setOnline(false);if(params.size) goTo('/noi-tu')}}/>

  if (!game) return <StartScreen path="noi-tu" guide={vi ? 'noi-tu-viet' : 'noi-tu-anh'}
    start={mode==='online' ? ()=>setOnline(true) : start}
    label={mode==='online' ? '🌐 Vào sảnh online' : undefined}>
    <Choices title="Ngôn ngữ" value={lang} onChange={switchLang} options={[['vi','🇻🇳 Tiếng Việt','Nối tiếng cuối'],['en','🇬🇧 English','Nối chữ cái cuối']]}/>
    <Choices title="Chế độ chơi" value={mode} onChange={setMode} options={[['bot','Đấu máy'],['local','Cùng máy'],['online','Online','Tìm trận, mời bạn']]}/>
    {mode!=='online' && <>
      {mode==='bot' && <Choices title="Độ khó" value={difficulty} onChange={setDifficulty} options={[['easy','Dễ'],['normal','Vừa'],['hard','Khó']]}/>}
      <Choices title="Kiểu ván" value={style} onChange={setStyle} options={[['classic','Thường','Mỗi người 2 tim'],['survival','💀 Sinh tồn','Mỗi người 1 tim'],['coop','🤝 Hợp tác','Cùng nối 20 từ']]}/>
      <div className="entry-choices chain-entry-options">
        <GameSelect label="Số người" value={count} options={[2,3,4,5,6,8].map(n=>[n,n+' người'])} onChange={setCount}/>
        <GameSelect label="Mỗi lượt" value={limit} options={[10,15,30,60].map(n=>[n,n+' giây'])} onChange={setLimit}/>
        <label><input type="checkbox" checked={speedUp} onChange={e=>setSpeedUp(e.target.checked)}/> ⚡ Tăng tốc theo chuỗi</label>
      </div>
      {local && <div className="entry-choices"><h2>Tên người chơi</h2><div style={{'--columns':2}}>{guests.slice(0,count-1).map((value,i)=>
        <input className="entry-name" key={i} aria-label={'Tên người '+(i+2)} placeholder={'Người '+(i+2)} value={value} maxLength={20}
          onChange={e=>{setError('');setGuests(guests.map((v,j)=>i===j?e.target.value:v))}}/>)}</div></div>}
      {error && <p role="alert">{error}</p>}
    </>}
    <div className="chain-entry-more">
      <Ranking language={lang}/>
      <details><summary>{(vi ? viDict.words.size : WORD_COUNT).toLocaleString('vi-VN')} từ · Nguồn từ điển</summary>
        <p>{vi ? 'Từ điển tiếng Việt 2 tiếng lọc từ VNTK (MIT), thêm từ đời thường, chuẩn hóa dấu thanh.' : 'Trích nghĩa ngắn từ tratu-core 2.2.0 (Hieu Dong, ISC), có bổ sung và hiệu chỉnh. Một số từ có thể thiếu hoặc có nhiều nghĩa.'}</p>
      </details>
    </div>
  </StartScreen>

  return <main className="chain" onClickCapture={sound.enabled ? sound.prepare : undefined}>
    <div className="chain-head">
      <div className="chain-title-block">
        <small>✦ TỪ VỰNG · 1–12 NGƯỜI</small>
        <h1>Nối từ <span>{vi ? 'VI' : 'EN'}</span></h1>
      </div>
      <div className="chain-head-actions">
        {active && <button type="button" onClick={()=>togglePause()}>{paused ? '▶ Tiếp tục' : '⏸ Dừng'}</button>}
        <SoundButton sound={sound}/>
        <ModeButton onClick={async ()=>{if(!active || await askUser('Bỏ ván đang chơi để chọn chế độ khác?')){sound.stop();setPaused(false);setGame(null)}}}>⚙ Đổi chế độ</ModeButton>
      </div>
    </div>
    <section className="chain-panel" aria-label="Bàn chơi Nối từ">
      {game?.mode==='coop' && <div className="race-round">🤝 Hợp tác: {game.coopWords}/{game.coopGoal} từ · {'♥'.repeat(game.coopLives)}{'♡'.repeat(Math.max(0,(game.coopMaxLives ?? 3)-game.coopLives))}</div>}
      <div className="word-seats" style={{'--count':count}}>
        {players.map((p,i)=><div key={i} style={tint(i)} className={'word-seat'+(!p.lives?' out':'')+(game && i===seat?' playing':'')}>
          <Avatar seat={i}/>
          <div><strong>{p.name}{p.streak >= 2 && <em className="streak-pill">🔥x{p.streak}</em>}</strong><div>{p.lives ? <>{p.score} từ <span>{'♥'.repeat(p.lives)}</span>{'♡'.repeat(Math.max(0,(p.maxLives ?? startLives)-p.lives))}</> : 'Rời ván'}</div></div>
        </div>)}
      </div>
      <div ref={feed} className="word-feed" role="log" aria-label="Lịch sử nối từ">
        {events.map((event,i)=><Message event={event} players={players} lexicon={lexicon} vi={vi} key={i} latest={i===events.length-1}/>)}
        {active && !local && speech(game) && <BotSay {...speech(game)}/>}
        {active && <div className={'word-message live'+(seat===0?' own':'')} style={tint(seat)}>
          <Avatar seat={seat}/>
          <div className="word-bubble">
            <div className="word-by"><strong>{current.label}</strong><b>⌛ {seconds}s</b></div>
            {vi ? <div className="vi-phrase">{prompt} <span>{draft || '…'}</span></div> :
              <Tiles word={draft || prompt} highlight={!draft}/>}
            <div className="chain-time">{running && <TimeBar end={barEnd} total={turnSec*1000} color={seconds<=5?'#c92e52':seconds<=8?'#e69500':'#7444eb'}/>}</div>
          </div>
        </div>}
      </div>
      {active && <form className="chain-entry" onSubmit={submit}>
        {speedNotice && <div className="speed-banner" role="status">{speedNotice}</div>}
        <div role="status">{paused ? '⏸ Đang tạm dừng — nhấn Esc hoặc nút Tiếp tục để chơi tiếp.' : waiting && failed ? 'Mất mạng, đang tải lại từ điển… Đồng hồ tạm dừng.' : waiting ? 'Đang tải từ điển…' : current.bot ? current.name+' đang nghĩ…' : error || (duplicate && 'Từ này đã dùng rồi. Thử từ khác nhé!') || hint || (vi ? current.label+' · Nối sau tiếng “'+prompt+'”' : current.label+' · Nhập từ bắt đầu bằng '+prompt.toUpperCase())}
          {!current.bot && error && missing && <ReportWord key={missing} language={lang} word={missing}/>}</div>
        <div className="entry-row">
          <input ref={input} className={(vi ? 'vi-input' : '') + (shake ? ' shake' : '')} onAnimationEnd={()=>setShake(false)} aria-label={vi ? 'Tiếng nối tiếp' : 'Từ tiếng Anh'}
            placeholder={vi ? prompt+' …' : prompt.toUpperCase()+'…'} value={draft} maxLength={vi ? 28 : 16}
            autoComplete="off" autoCapitalize="off" spellCheck={false} disabled={current.bot || paused}
            onChange={e=>{setDraft(vi ? e.target.value : e.target.value.trim());setError('');setMissing('')}}/>
          <button className="gold-button" disabled={!running || current.bot || !draft.trim() || !!duplicate}>Gửi ↑</button>
          <button type="button" className="power-btn" title="Gợi ý (1 lần/ván)" disabled={!running || current.bot || !current.hints || !!hint} onClick={useHint}>💡 {current.hints ?? 0}</button>
          <button type="button" className="power-btn" title="Đổi từ không mất tim (1 lần/ván)" disabled={!running || current.bot || !current.rerolls} onClick={useReroll}>🎲 {current.rerolls ?? 0}</button>
          {vi && <span className={'chop-chip'+(canChop(game) ? '' : ' off')} title="Chặt đẹp: ra từ không thể nối tiếp (mở sau vòng đầu)">⚔️ {current.chops ?? 0}</span>}
          <button type="button" disabled={!running || current.bot} onClick={()=>move(null,'Bỏ lượt')}>Bỏ lượt</button>
        </div>
      </form>}
    </section>
    {game && !active && <Summary game={game} replay={start} exit={()=>{sound.stop();setGame(null)}}
      payload={{...player,seed,language:lang,mode:local?'local':'cpu',names:players.map(p=>p.name),lives:startLives,
        words:events.filter(e=>!e.chopped).map(e=>e.rerolledBy != null ? '~'+e.word : e.word || null)}}/>}
  </main>
}
