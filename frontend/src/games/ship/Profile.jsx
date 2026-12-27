import React, { useEffect, useRef, useState } from 'react'
import { shipRequest } from './api'
import { gradeOf, grades, skins, streakStars } from './progress.mjs'
import { Ship } from './sprites'

// Stripes on a shoulder board: one more for every grade.
export function Badge({points}) {
  const grade = gradeOf(points)
  return <svg className="ship-badge" viewBox="0 0 12 14" shapeRendering="crispEdges" role="img" aria-label={grades[grade].name}>
    <title>{grades[grade].name}</title>
    <path fill="#201d35" d="M0 0h12v11h-2v2H8v1H4v-1H2v-2H0z"/><path fill={grade===4 ? '#c4164b' : '#7444eb'} d="M1 1h10v9H9v2H7v1H5v-1H3v-2H1z"/>
    {Array.from({length:grade+1},(_,n)=><path key={n} fill="#ffda50" d={`M3 ${2+n*2}h6v1H3z`}/>)}
  </svg>
}

export default function Profile({compact=false}) {
  const ref = useRef(null)
  const [data,setData] = useState(null)
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  function load() {
    return shipRequest('profile',{}).then(next=>{setData(next);setError('')},()=>setError('Không tải được hồ sơ. Hãy thử mở lại.'))
  }
  useEffect(()=>{load()},[])
  async function wear(skin) {
    setBusy(true)
    try { setData(await shipRequest('skin',{skin}));setError('') }
    catch (err) { setError(err.status ? err.message : 'Không kết nối được máy chủ. Hãy thử lại.') }
    finally { setBusy(false) }
  }
  const grade = data ? gradeOf(data.points) : 0, next = grades[grade+1]
  const conquered = data ? data.campaign.reduce((sum,s)=>sum+s.stars,0) : 0
  const open = () => {load();ref.current.showModal()}
  return <>
    {compact ? <button className="wide" onClick={open}>Nhiệm vụ và màu tàu</button> :
      <button className="wide ship-me" onClick={open}>
        {data && <Badge points={data.points}/>}
        <span><strong>{data ? grades[grade].name : 'Hồ sơ'}</strong>
          <small>{data ? data.missions.filter(m=>m.done).length+'/3 nhiệm vụ hôm nay'+(data.streak ? ' · 🔥 '+data.streak+' ngày' : '') : error || 'Đang tải…'}</small></span>
        {data && <b>⭐ {data.stars}</b>}
      </button>}
    <dialog className="ship-ranks" ref={ref} aria-label="Hồ sơ Bắn tàu">
      <button className="ship-close" aria-label="Đóng hồ sơ" onClick={()=>ref.current.close()}>×</button>
      <h2>Hồ sơ</h2>
      {error && <p role="alert">{error}</p>}
      {!data ? !error && <p>Đang tải…</p> : <>
        <div className="ship-grade"><Badge points={data.points}/><div><strong>{grades[grade].name} · {data.points} điểm</strong>
          {next && <progress max={next.from-grades[grade].from} value={data.points-grades[grade].from} aria-label="Tiến độ lên cấp"/>}
          <small>{next ? 'Còn '+(next.from-data.points)+' điểm để lên '+next.name : 'Bạn đã đạt cấp cao nhất.'}</small></div></div>
        <h3>Chuỗi ngày chơi · 🔥 {data.streak}</h3>
        <ol className="ship-streak">{Array.from({length:7},(_,n)=>{
          const done = n<(data.streak ? (data.streak-1)%7+1 : 0), stars = streakStars(n+1)
          return <li key={n} className={done ? 'done' : ''} aria-label={'Ngày '+(n+1)+(done ? ', đã chơi' : '')}>{n+1}{stars>0 && <small>⭐ {stars}</small>}</li>
        })}</ol>
        <p>{data.playedToday ? 'Hôm nay bạn đã chơi. Mai quay lại để nối chuỗi.' : data.streak ? 'Chơi xong một trận hôm nay để giữ chuỗi.' : 'Chơi xong một trận để bắt đầu chuỗi.'}</p>
        <h3>Nhiệm vụ hôm nay</h3>
        <ul className="ship-missions">{data.missions.map(m=><li key={m.key} className={m.done ? 'done' : ''}>
          <span>{m.label}</span><b>{m.done ? '⭐ Xong' : m.value+'/'+m.goal}</b><progress max={m.goal} value={m.value} aria-label={m.label}/></li>)}</ul>
        <p>Mỗi nhiệm vụ được 1 ⭐. Nhiệm vụ đổi lúc 0 giờ, tính cả trận chiến dịch, không tính trận giao hữu.</p>
        <h3>Màu tàu · ⭐ {data.stars}</h3>
        <div className="ship-skins">{skins.map(skin=>{
          const locked = data.stars<skin.stars || conquered<(skin.campaign || 0), worn = data.skin===skin.key
          return <button key={skin.key} className={worn ? 'main' : ''} aria-pressed={worn} disabled={busy || locked} onClick={()=>wear(skin.key)}>
            <span><Ship kind={0} skin={skin.key}/><Ship kind={2} skin={skin.key}/></span>{skin.name}
            <small>{locked ? '🔒 '+(skin.campaign ? skin.campaign+' ★ chiến dịch' : '⭐ '+skin.stars) : worn ? 'Đang dùng' : 'Chọn'}</small></button>
        })}</div>
        <p>Màu mới được dùng từ trận kế tiếp.</p>
      </>}
    </dialog>
  </>
}
