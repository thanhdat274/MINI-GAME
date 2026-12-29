import React, { useEffect, useState } from 'react'
import { shipRequest } from './api'
import { stages } from './campaign.mjs'

export const Stars = ({count}) => <span className="ship-stars" role="img" aria-label={count+'/3 sao'}>
  {[1,2,3].map(n=><i key={n} className={n<=count ? 'full' : ''}>★</i>)}</span>

// Chọn sẵn màn tiếp theo chưa thắng.
export default function Campaign({stage,setStage}) {
  const [won,setWon] = useState(null)
  const [error,setError] = useState(false)
  useEffect(()=>{
    let active = true
    shipRequest('profile',{}).then(data=>{
      if (!active) return
      const stars = new Map(data.campaign.map(s=>[s.stage,s.stars]))
      setWon(stars)
      setStage(old=>old || stages.findIndex((_,i)=>!stars.has(i+1))+1 || stages.length)
    },()=>active && setError(true))
    return ()=>{active = false}
  },[])
  if (error) return <p role="alert">Không tải được chiến dịch. Hãy chọn Đấu máy hoặc thử lại sau.</p>
  if (!won) return <p>Đang tải chiến dịch…</p>
  return <div className="entry-choices">
    <h2>Màn · ★ {[...won.values()].reduce((sum,n)=>sum+n,0)}/{stages.length*3}</h2>
    <div className="ship-stage-grid" role="group" aria-label="Màn chiến dịch">{stages.map(({name},i)=>{
      const number = i+1, locked = i>0 && !won.has(i), stars = won.get(number) || 0
      return <button type="button" key={name} disabled={locked} aria-pressed={stage===number} onClick={()=>setStage(number)}
        aria-label={'Màn '+number+': '+name+(locked ? ', chưa mở' : ', '+stars+'/3 sao')}>
        {locked ? '🔒' : number}<small aria-hidden="true">{locked ? number : '★'.repeat(stars)+'☆'.repeat(3-stars)}</small></button>
    })}</div>
    {stage && <p className="ship-stage-note"><b>{stages[stage-1].name}.</b> {stages[stage-1].text}</p>}
    <p>Thắng khi còn 1, 2 hoặc từ 3 tàu được 1, 2 hoặc 3 sao. Đủ 20 sao mở màu San hô.</p>
  </div>
}
