import React,{useState} from 'react'
import { askUser } from '../ask'
import {post,errorText} from '../site'
import GameSelect from '../ui/GameSelect'
const reasons={conduct:'Ứng xử không phù hợp',spam:'Làm phiền',profile:'Hồ sơ vi phạm',cheating:'Nghi gian lận'}
export function Report({code}){
  const [status,set]=useState('')
  const [reason,setReason]=useState('conduct')
  async function submit(e){
    e.preventDefault()
    const body=Object.fromEntries(new FormData(e.currentTarget))
    set('busy')
    try{await post('profile/report',{code,...body});set('sent')}
    catch(err){set(errorText(err))}
  }
  return <details className="site-card cv-report">
    <summary>Báo cáo vi phạm</summary>
    {status==='sent'?<p role="status">Đã gửi báo cáo cho quản trị viên.</p>:<form onSubmit={submit}>
      <GameSelect label="Lý do" name="reason" value={reason} options={Object.entries(reasons)} onChange={setReason}/>
      <label>Mô tả sự việc<textarea name="note" required maxLength={300} rows={3} placeholder="Ghi thời điểm và mã ván nếu có. Tránh thông tin riêng tư."/></label>
      <button disabled={status==='busy'}>Gửi báo cáo</button>
      {status&&status!=='busy'&&<span role="alert">{status}</span>}
    </form>}
  </details>
}
export function Moderation({data,run,busy,date}){
  const actions={dismiss:'Bác báo cáo',limit:'Hạn chế 24 giờ',release:'Gỡ hạn chế'}
  return <div className="admin-grid">
    <section className="site-card"><h2>Kiểm duyệt</h2>
      <p>Hạn chế kết bạn, mời chơi, chat nhanh đấu trường, tạo và đổi tên bang, sửa và thích hồ sơ. Với vi phạm hồ sơ, xóa phần giới thiệu nếu chưa thay đổi.</p>
      {!data.reports.length&&<p>Chưa có báo cáo.</p>}
      {data.reports.map(r=><article key={r.id} style={{overflowWrap:'anywhere'}}>
        <hr/><b>{reasons[r.reason]} · {r.label} #{r.code}</b>
        <p>{date(r.created)} · {r.note}</p>
        {r.bio&&<blockquote>Giới thiệu khi báo cáo · {r.bio}</blockquote>}
        {r.reviewed&&<p>{actions[r.status]} · {date(r.reviewed)}{r.until&&' · Đến '+date(r.until)}</p>}
        <div className="arena-row">{(r.status==='open'?['dismiss','limit']:r.until>data.now?['release']:[]).map(decision=>
          <button key={decision} disabled={busy} onClick={async ()=>await askUser(actions[decision]+' · '+r.label+'?')&&run('review',{id:r.id,decision})}>{actions[decision]}</button>)}</div>
      </article>)}
    </section>
    <section className="site-card"><h2>Lỗi trong 7 ngày</h2>
      <p>{data.alerts?.configured?'Đã bật cảnh báo tự động':'Chưa cấu hình nơi nhận cảnh báo'}</p>
      {data.alerts?.history.map(a=><p key={a.area+a.kind}>{date(a.attempt)} · {a.area} · {a.kind} · {{sent:'Đã gửi',failed:'Gửi lỗi',pending:'Đang gửi'}[a.state]}</p>)}
      {!data.incidents.length?<p>Chưa ghi nhận lỗi.</p>:<table><thead><tr><th>Khu vực</th><th>Lượt</th><th>Gần nhất</th></tr></thead>
        <tbody>{data.incidents.map(i=><tr key={i.area+i.kind}><td>{i.area} · {i.kind}</td><td>{i.hits}</td><td>{date(i.last)}</td></tr>)}</tbody></table>}
    </section>
  </div>
}
