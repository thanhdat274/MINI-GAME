import React,{useState,useEffect} from 'react'
import {post,errorText} from '../site'
import SkinArt from '../games/archery/SkinArt'

export default function Shop(){
  const [data,setData]=useState(null)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [pending,setPending]=useState(null)
  const [notice,setNotice]=useState('')
  async function run(action,item,slot){
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const next=await post('profile/'+action,{item,slot})
      setData(next)
      setPending(null)
      if(action!=='shop') setNotice(item?'Đang dùng '+next.items.find(i=>i.id===item).name:'Đã tháo vật phẩm')
    } catch(e){setError(errorText(e))}
    finally {setBusy(false)}
  }
  useEffect(()=>{run('shop')},[])
  const season=data?.season
  const ware=i=>{
    const active=i.slot?data.gear[i.slot]===i.id:data.wearing?.id===i.id
    return <section key={i.id} className="site-card product" data-active={active}>
      {i.slot?<div className="skin"><SkinArt id={i.id}/><b>{i.icon} {i.name}</b></div>:<span className="profile-charm" data-item={i.id}>{i.icon} {i.name}</span>}
      {pending===i.id ? <div><p>Mua với {i.price} ⭐ và dùng ngay?</p>
        <button disabled={busy} onClick={()=>run('buy',i.id)}>Xác nhận</button>
        <button disabled={busy} onClick={()=>setPending(null)}>Hủy</button></div>
      : i.owned ? <button disabled={busy} onClick={()=>run('equip',active?'':i.id,i.slot)}>{active?'Đang dùng · Tháo':'Trang bị'}</button>
      : <button disabled={busy||data.balance<i.price} onClick={()=>setPending(i.id)}>{data.balance<i.price?'Cần '+i.price:'Mua · '+i.price} ⭐</button>}
    </section>
  }
  return <main className="site boutique">
    <h1>Cửa hàng sao</h1>
    {error && <p role="alert">{error} <button onClick={()=>run('shop')}>Tải lại</button></p>}
    {!data && busy && <p>Đang mở cửa hàng…</p>}
    {data && <>
      <section className="site-card shop-banner">
        <div><h2>⭐ {data.balance} sao khả dụng</h2>
          <span>Đã tích lũy {data.stars} sao · Đã tiêu {data.stars-data.balance}</span></div>
        <a href="/ho-so?muc=badges">Kiếm thêm sao →</a>
      </section>
      <section className="site-card shop-season">
        <h2>🏆 {season.label} · {season.tier.name} · {season.rp}&nbsp;RP</h2>
        <p>Đạt hạng Bạc (60 RP) để nhận kỷ niệm chương Tinh tú riêng của tháng. Giữ vĩnh viễn và không bán trong cửa hàng.</p>
        <progress value={Math.min(60,season.rp)} max="60" aria-label="Mốc Tinh tú"/>
        <p>{data.items.some(i=>i.id==='cup-'+season.id)?'✓ Đã nhận Tinh tú':('Còn '+(60-season.rp)+' RP')} · Kết thúc ngày {new Date(season.end-1).toLocaleDateString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})}</p>
        <a href="/bang-xep-hang">Xem bảng xếp hạng →</a>
      </section>
      <h2>Trang trí hồ sơ</h2>
      <p>Chọn một vật phẩm cạnh tên trên <a href="/ho-so">hồ sơ của bạn</a>. Mua một lần, dùng mãi. Các mốc sao đã mở vẫn được giữ.</p>
      <p role="status">{notice}</p>
      <div className="wares">{data.items.filter(i=>!i.slot).map(ware)}</div>
      <h2>Cung và mũi tên</h2>
      <p>Dùng trong <a href="/ban-cung">Bắn cung</a>, đối thủ online cũng nhìn thấy. Chỉ để đẹp, không bắn mạnh hơn.</p>
      <div className="wares">{data.items.filter(i=>i.slot).map(ware)}</div>
    </>}
  </main>
}
