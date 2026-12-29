import {Moderation} from './Moderation'
import React,{useEffect,useState} from 'react'
import {post,errorText} from '../site'
import {GAMES,RANKED_GAMES} from '../progress.mjs'
import './admin.css'

const vn=ms=>new Date(ms+7*3600000).toISOString().slice(0,16)
const asTime=v=>Date.parse(v+':00+07:00')
const date=ms=>new Date(ms).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'short',timeStyle:'short'})
export default function Admin(){
  const [data,set]=useState(null)
  const [error,report]=useState('')
  const [notice,notify]=useState('')
  const [busy,work]=useState(false)
  async function run(action,body){
    report('');work(true);notify('')
    try{
      set(await post('admin/'+action,body))
      if(action!=='stats')notify(action==='review'?'Đã xử lý báo cáo.':action==='stop'?'Đã dừng sự kiện.':'Đã lưu lịch sự kiện.')
    }catch(e){report(errorText(e));if(e.status===403)set(null)}
    finally{work(false)}
  }
  useEffect(()=>{run('stats')},[])
  function submit(e){
    e.preventDefault()
    const {title,src,start,end,goal,stars}=Object.fromEntries(new FormData(e.currentTarget))
    run('create',{title,src,start:start?asTime(start):Date.now(),end:asTime(end),goal:+goal,stars:+stars})
  }
  return <main className="site console-page">
    <h1>Quản trị</h1>
    {!data&&<p role="status">{busy?'Đang tải…':error}</p>}
    {data&&<>
      <div className="arena-row"><span>Cập nhật {date(data.now)} · giờ Việt Nam</span> <button disabled={busy} onClick={()=>run('stats')}>Làm mới</button></div>
      <div className="admin-metrics">{Object.entries({accounts:'Tài khoản',connected:'Hồ sơ online',today:'Chơi hôm nay',active:'Người chơi 7 ngày',rejected:'Lượt gửi bất thường 7 ngày'}).map(([key,label])=>
        <section className="site-card" key={key}><strong>{data.totals[key]}</strong>{label}</section>)}</div>
      <div className="admin-grid">
        <section className="site-card">
          <h2>Lịch sự kiện</h2>
          <form onSubmit={submit}>
            <label>Tên sự kiện<input name="title" maxLength={60} required/></label>
            <label>Trò chơi<select name="src">{RANKED_GAMES.map(k=><option key={k} value={k}>{GAMES[k].name}</option>)}</select></label>
            <label>Bắt đầu · bỏ trống để mở ngay<input name="start" type="datetime-local"/></label>
            <label>Kết thúc · giờ Việt Nam<input required name="end" type="datetime-local" defaultValue={vn(data.now+86400000)}/></label>
            <label>Ván online cần hoàn thành<input required type="number" name="goal" defaultValue={3} min={1} max={100}/></label>
            <label>Sao thưởng<input required type="number" name="stars" defaultValue={2} min={1} max={20}/></label>
            <p>Tối đa 31 ngày. Chỉ tính ván có kết quả của ít nhất hai người chơi.</p>
            <button className="primary" disabled={busy}>Lưu sự kiện</button>
          </form>
          <p role="status">{notice}</p>
          {error&&<p role="alert">{error}</p>}
          {data.campaigns.map(c=><article key={c.id}>
            <b>{c.title} · {GAMES[c.src]?.name}</b><p>{date(c.start)} – {date(c.end)}</p>
            <p>{c.goal} ván · {c.stars} ⭐ · {c.creator}</p>
            {c.stopped?'Đã dừng bởi '+c.operator:c.end<=data.now?'Đã kết thúc':<>
              {c.start>data.now?'Đã lên lịch':'Đang mở'} <button disabled={busy} onClick={()=>confirm('Dừng '+c.title+'? Sao đã nhận sẽ được giữ.')&&run('stop',{id:c.id})}>Dừng</button>
            </>}
          </article>)}
        </section>
        <section className="site-card">
          <h2>Hoạt động 7 ngày</h2>
          <p>Bao gồm khách. Mỗi mã ván được tính một lần trong từng trò.</p>
          {!data.games.length?<p>Chưa có ván hoàn thành.</p>:<table><thead><tr><th>Trò chơi</th><th>Người</th><th>Ván</th><th>Online</th></tr></thead>
            <tbody>{data.games.map(g=><tr key={g.src}><td>{GAMES[g.src]?.name||g.src}</td><td>{g.players}</td><td>{g.games}</td><td>{g.online}</td></tr>)}</tbody></table>}
        </section>
      </div>
      <Moderation data={data} run={run} busy={busy} date={date}/>
    </>}
  </main>
}
