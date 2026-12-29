import React, {useEffect,useRef,useState} from 'react'
import {post,errorText} from '../site'
import {GAMES} from '../progress.mjs'


const date = time => new Date(time).toLocaleDateString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit'})

function Board({round}) {
  const {mine,top} = round
  return <>
    <p>{mine ? `Bạn đứng hạng ${mine.place} · ${mine.score} điểm sau ${mine.games}/10 ván` : 'Bạn chưa thi đấu trong kỳ này.'}</p>
    {top.length>0 && <ol className="cup-table">{top.map((r,i)=>
      <li key={i} className={r.mine?'earned':''}><b>#{r.place}</b><span>{r.name}{r.mine?' (bạn)':''}</span><strong>{r.score} đ</strong></li>
    )}</ol>}
  </>
}

export default function Events(){
  const [data,setData]=useState(null)
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const pending=useRef(false)
  async function load(check=false){
    if(pending.current) return
    pending.current=true
    setBusy(true)
    setError('')
    try { setData(await post(check?'hub/checkin':'hub/events')) }
    catch(e){setError(errorText(e))}
    finally {pending.current=false;setBusy(false)}
  }
  useEffect(()=>{
    load()
    const refresh=()=>{if(!document.hidden) load()}
    document.addEventListener('visibilitychange',refresh)
    return ()=>document.removeEventListener('visibilitychange',refresh)
  },[])
  useEffect(()=>{
    if(!data) return
    const timer=setTimeout(()=>load(),Math.max(10000,(data.today+1)*86400000-25200000-Date.now()+1000))
    return ()=>clearTimeout(timer)
  },[data])
  return <main className="site events">
    <div className="event-heading"><h1>Sự kiện</h1><a href="/ho-so?muc=badges">⭐ {data?.stars??'…'} sao →</a></div>
    {error && <p role="alert">{error} <button onClick={()=>load()}>Thử lại</button></p>}
    {!data && busy && <p>Đang tải sự kiện…</p>}
    {data && <>
      <section className="site-card stamps">
        <h2>🎁 Điểm danh 7 ngày</h2>
        <p>Mỗi ngày nhận quà một lần. Nghỉ giữa chừng vẫn giữ tiến độ.</p>
        <div className="stamp-row">{data.gifts.map((gift,i)=>{
          const done=i<data.index || (i===data.index && data.checked)
          return <div key={i} className={done?'earned':i===data.index?'next':''}>
            <small>Ngày {i+1}</small><b>{done?'✓ ':''}{gift}⭐</b>
          </div>
        })}</div>
        <button className="stamp-btn" disabled={busy||data.checked} onClick={()=>load(true)}>
          {data.checked?'✓ Đã điểm danh hôm nay':`Điểm danh nhận ${data.gifts[data.index]} sao`}
        </button>
        <strong role="status">{data.added>0 && ` Đã cộng ${data.added} ⭐ vào ví`}</strong>
      </section>
      <p>Tuần mới bắt đầu lúc 0 giờ thứ Hai, {date(data.end)} theo giờ Việt Nam. Mở trang này trong tuần để nhận sao sự kiện và bạn bè.</p>
      {data.season&&<section className="site-card special-event">
        <h2>{data.season.title} · {data.season.stars} ⭐</h2>
        <p>{date(data.season.start)} – {date(data.season.end-1)} · Thắng online trước người chơi khác ở {data.season.goal} trò khác nhau. Nhận một lần mỗi mùa.</p>
        <progress aria-label="Tiến độ mùa" value={data.season.progress} max={data.season.goal}/> <b>{data.season.progress>=data.season.goal?'✓ Đã nhận':data.season.progress+'/'+data.season.goal+' trò'}</b>
        <div className="event-links"><a href="/">Chọn trò chơi →</a></div>
      </section>}
      {data.campaigns?.map(c=><section className="site-card special-event" key={c.id}>
        <h2>⚡ {c.title}</h2>
        <p>Hoàn thành {c.goal} ván {GAMES[c.src].name} online có đối thủ trước {new Date(c.end).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})} (giờ Việt Nam). Mở lại trang này trước khi kết thúc để nhận thưởng.</p>
        <b>{c.progress}/{c.goal} ván · {c.progress===c.goal?'✓ Đã nhận':'+'} {c.stars} ⭐</b>
        <div className="event-links"><a href={'/'+GAMES[c.src].path}>Chơi {GAMES[c.src].name} →</a></div>
      </section>)}
      <div className="event-grid">
        <section className="site-card">
          <h2>🎯 {data.title}</h2>
          <p>Hoàn thành ván ở 2 trò khác nhau trong danh sách tuần này.</p>
          <b>{data.played.length>=2?'✓ Đã nhận 4 ⭐':data.played.length+'/2 trò · +4 ⭐'}</b>
          <div className="event-links">{data.pool.map(src=><a key={src} href={'/'+GAMES[src].path}>
            {data.played.includes(src)?'✓':GAMES[src].icon} {GAMES[src].name}</a>)}</div>
        </section>
        <section className="site-card">
          <h2>🤝 Đồng đội ăn ý</h2>
          <p>Kết bạn rồi hoàn thành ván online có kết quả chung, chẳng hạn UNO hoặc Cờ caro. Mỗi ván chỉ tính một lần.</p>
          {[1,3].map(n=><div className="duo" key={n}><b>{Math.min(n,data.shared)}/{n} ván</b>
            <span>{data.shared>=n?'✓ Đã nhận':'+'} {n} ⭐</span></div>)}
          <div className="event-links"><a href="/ban-be">Mời bạn chơi →</a></div>
        </section>
      </div>
      <section className="site-card cup">
        <h2>🏆 Cúp cuối tuần</h2>
        <b>{data.current?'Đang thi đấu':'Sắp mở'} · {date(data.weekend)} – {date(data.end-1)}</b>
        <p>Từ 0 giờ thứ Bảy đến hết Chủ nhật, 10 ván online đầu tiên có kết quả chung của ít nhất hai người chơi được tính điểm. Thắng 3, hòa 1, thua 0. Bằng điểm cùng hạng.</p>
        <p>Ba hạng đầu có điểm nhận 8, 5 và 3 ⭐. Quay lại đây trong tuần kế tiếp để nhận giải.</p>
        {data.current && <><Board round={data.current}/><div className="event-links"><a href="/UNO?online">Vào sảnh UNO →</a></div></>}
        <details open={!data.current}><summary>Kết quả tuần trước {data.prize>0 && `· Đã nhận ${data.prize} ⭐`}</summary>
          <Board round={data.previous}/></details>
        <button disabled={busy} onClick={()=>load()}>Cập nhật kết quả</button>
      </section>
    </>}
  </main>
}
