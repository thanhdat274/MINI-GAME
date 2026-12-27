import React, { useRef, useState } from 'react'
import { shipRequest } from './api'
import { stages } from './campaign.mjs'

export const Stars = ({count}) => <span className="ship-stars" role="img" aria-label={count+'/3 sao'}>
  {[1,2,3].map(n=><i key={n} className={n<=count ? 'full' : ''}>★</i>)}</span>

export default function Campaign({busy,start}) {
  const ref = useRef(null)
  const [won,setWon] = useState(null)
  const [error,setError] = useState(false)
  function open() {
    setError(false)
    shipRequest('profile',{}).then(data=>setWon(new Map(data.campaign.map(s=>[s.stage,s.stars]))),()=>setError(true))
    ref.current.showModal()
  }
  return <>
    <button className="wide ship-campaign" onClick={open}>Chiến dịch 10 màn</button>
    <dialog className="ship-ranks" ref={ref} aria-label="Chiến dịch">
      <button className="ship-close" aria-label="Đóng chiến dịch" onClick={()=>ref.current.close()}>×</button>
      <h2>Chiến dịch</h2>
      {error ? <p role="alert">Không tải được chiến dịch. Hãy thử mở lại.</p> : !won ? <p>Đang tải…</p> : <>
        <p>★ {[...won.values()].reduce((sum,n)=>sum+n,0)}/{stages.length*3}. Còn 1, 2 hoặc từ 3 tàu khi thắng thì được 1, 2 hoặc 3 sao. Đủ 20 sao mở màu San hô.</p>
        <ol className="ship-stages">{stages.map(({name,text},i)=>{
          const number = i+1, locked = i>0 && !won.has(i)
          return <li key={name}><button disabled={busy || locked} onClick={()=>{ref.current.close();start(number)}}>
            <b>{locked ? '🔒' : number}</b><span><strong>{name}</strong><small>{text}</small></span><Stars count={won.get(number) || 0}/>
          </button></li>
        })}</ol>
      </>}
    </dialog>
  </>
}
