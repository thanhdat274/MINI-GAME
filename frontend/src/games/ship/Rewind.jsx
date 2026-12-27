import React, { useEffect, useState } from 'react'

// Steps through the strikes of a finished match. `step` is how many strikes are shown.
export default function Replay({room,step,setStep}) {
  const total = room.history.length
  const [playing,setPlaying] = useState(true)
  useEffect(()=>{
    if (!playing) return
    if (step>=total) return setPlaying(false)
    const timer = setTimeout(()=>setStep(step+1),900)
    return ()=>clearTimeout(timer)
  },[playing,step,total])
  const go = next => {setPlaying(false);setStep(Math.max(0,Math.min(total,next)))}
  const strike = room.history[step-1]
  return <section className="ship-replay" aria-label="Xem lại trận">
    <div className="ship-row"><span>Phát {step}/{total}{strike && (strike.own ? ' · Đối thủ bắn' : ' · Bạn bắn')}</span>
      <button onClick={()=>setStep(null)}>Đóng</button></div>
    <input type="range" min="0" max={total} value={step} aria-label="Phát bắn" onChange={e=>go(+e.target.value)}/>
    <div className="ship-actions">
      <button disabled={!step} onClick={()=>go(step-1)}>Lùi</button>
      <button className="main" onClick={()=>{if (step>=total) setStep(0);setPlaying(!playing)}}>{playing ? 'Dừng' : 'Phát'}</button>
      <button disabled={step>=total} onClick={()=>go(step+1)}>Tới</button>
    </div>
    {room.storms>0 && <p>Tàu hiện ở vị trí cuối trận, sau khi bão đổi chỗ.</p>}
  </section>
}
