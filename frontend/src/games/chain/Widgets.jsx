import React,{useState} from 'react'
const palette = ['#76e5ae','#ff90a8','#b8a1ff','#77cef9','#ffd273','#ffab87','#9ce678','#f5a6e6']
function Avatar({seat}) {
  if (seat===-1) return <b className="wa star">★</b>
  const style=tint(seat)
  const s=seat%8
  const k=seat%4
  return <svg className="wa" style={style} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="var(--accent)" d="M0 0h16v16H0z"/>
    <path fill="#352945" d="M2 3h2V1h8v2h2v10H2z"/>
    <path fill={['#ffcc86','#ffd2b5','#f6a97d','#e79b79'][k]} d="M3 6h10v6h-2v2H5v-2H3z"/>
    <path fill="#242337" d="M5 7h2v3H5zm5 0h2v3h-2zM7 11h3v1H7z"/>
    <path fill="#fff" d="M5 7h1v1H5zm5 0h1v1h-1z"/>
    <path fill="#ed7979" d="M3 10h2v1H3zm9 0h1v1h-1z"/>
    <path fill={['#79432d','#ed5454','#684db2','#21748e','#c47a1c','#d9534f','#2e8b57','#a64ca6'][s]} d={['M2 2h12v3H9v1H5v1H2z','M1 3h3V1h8v2h3v3H1z','M2 0h2v2h8V0h2v6H9v1H7V5H2z','M2 3h2V1h9v2h1v3H8v1H6V5H2z'][k]}/>
    <path fill="#fff" d="M5 2h4v1H5z"/>
    <path fill="#313149" d="M2 16v-2h3v-1h1v2h4v-2h1v1h3v2z"/>
  </svg>
}
const tint = seat => ({'--accent':palette[seat%palette.length] || '#ffd071'})

function Tiles({word,highlight=false}) {
  return <div className="letter-tiles" aria-label={word}>{[...word.toUpperCase()].map((letter,i)=>
    <b aria-hidden="true" className={highlight && i===word.length-1?'gold':''} key={i+letter}>{letter}</b>)}</div>
}

function Message({event,players,lexicon,latest,mine=0,vi=false}) {
  const {seat,number,word,reason,eliminated,bonus,tag,healed,rerolledBy,gain}=event
  const player=players[seat]
  const label = rerolledBy != null ? (players[rerolledBy]?.label || 'Người chơi') + ' · 🎲 Đổi từ' : (player?.label || 'Từ mới')
  return <div style={tint(seat)} className={'word-message'+(seat===mine?' own':'')+(seat===-1?' system':'')+(latest?' fresh':'')+(healed?' healed':'')}>
    <Avatar seat={seat}/>
    <div className="word-bubble">
      <div className="word-by"><strong>{label}</strong>{number && <b>#{number}</b>}</div>
      {reason ? <div className="lost-life">{reason} · {eliminated?'Rời ván':'−1 ♥'}</div> :
        vi ? <div className="vi-phrase">{word.split(' ')[0]} <span>{word.split(' ')[1]}</span></div> :
        <><Tiles word={word} highlight={latest}/><div className="gloss">{lexicon?.words.get(word)}</div></>}
      {(tag || healed) && <div className="word-tags">
        {tag && <span className="word-tag">{tag} +{gain ?? 1+(bonus||0)}</span>}
        {healed && <span className="word-tag heal">💚 +1 ♥</span>}
      </div>}
    </div>
  </div>
}

function ReportWord({language,word}) {
  const [status,setStatus]=useState('')
  async function send() {
    setStatus('…')
    try {
      const res=await fetch('/api/chain/report',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({language,word})})
      const data=await res.json()
      setStatus(data.saved?'✓ Đã gửi, cảm ơn bạn!':data.error || 'Chưa gửi được.')
    } catch {setStatus('Chưa gửi được.')}
  }
  return status ? <span className="report-word">{status}</span> :
    <button type="button" className="report-word" onClick={send}>🚩 Báo thiếu từ</button>
}

export {Avatar,tint,Tiles,Message,ReportWord}
