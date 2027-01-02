import React,{useRef} from 'react'
import {createPortal} from 'react-dom'
import './businessWallet.css'

const games=[
 ['town','🏡 Thị trấn hạnh phúc','thi-tran-hanh-phuc','Xây dựng thị trấn & điều hành chuỗi kinh doanh'],
 ['farm','🌾 Nông trại vui vẻ','nong-trai-vui-ve','Trồng trọt, thu hoạch & xuất nguyên liệu'],
 ['factory','🏭 Quản lý nhà máy chế biến','quan-ly-nha-may-che-bien','Chế biến nông sản thành bánh, sữa, nước ép'],
 ['freight','🚚 Vận chuyển hàng hóa','van-chuyen-hang-hoa','Vạch tuyến giao hàng & nhận cước hỏa tốc'],
 ['bistro','🍜 Nhà hàng hạnh phúc','nha-hang-hanh-phuc','Nấu đặc sản từ kho trại & phục vụ khách'],
 ['market','🛒 Quản lý siêu thị','quan-ly-sieu-thi','Nhập hàng lên kệ & bán lẻ thu ngân'],
 ['port','⚓ Quản lý cảng biển','quan-ly-cang-bien','Xếp tàu xuất khẩu & nhập hàng cho cả chuỗi'],
 ['tailor','🧵 Xưởng may hạnh phúc','xuong-may-hanh-phuc','May đồ cho khách & đồng phục cho cả chuỗi'],
 ['recycle','♻️ Nhà máy tái chế','nha-may-tai-che','Biến rác của cả chuỗi thành phân bón, hộp giấy, phụ tùng'],
 ['energy','⚡ Đế chế năng lượng','de-che-nang-luong','Phát điện, nối dây và cấp điện cho cả chuỗi'],
 ['build','🏗️ Công ty xây dựng','cong-ty-xay-dung','Xây nhà theo bản vẽ, xây thêm tầng cho cả chuỗi'],
 ['garage','🚗 Gara ô tô','gara-o-to','Lắp bánh răng, làm mới xe cổ, bảo dưỡng cho cả chuỗi'],
 ['airport','✈️ Quản lý sân bay','quan-ly-san-bay','Xếp chỗ khách, mở đường bay, đưa khách du lịch tới cả chuỗi'],
 ['furniture','🪑 Xưởng nội thất','xuong-noi-that','Xẻ gỗ, đóng bàn ghế, bày nội thất cho thuê khắp chuỗi']
]
export default function BusinessWallet({amount,game,limited=false}){
 const dialog=useRef(null)
 const label=limited?'Khả dụng':'Ví chung'
 return <>
  <button type="button" className="business-wallet" onClick={()=>dialog.current.showModal()}>
   <span>{label}</span> 🪙 {amount.toLocaleString('vi')} xu
  </button>
  {createPortal(<dialog className="business-balance" ref={dialog} aria-label={label}>
   <h2>{label} · {amount.toLocaleString('vi')} xu</h2>
   <p>{limited?'Bạn đang dùng quyền hỗ trợ hoặc mã khôi phục. Chỉ phần tiền còn khả dụng của trò này được hiển thị.':'Cả 14 trò dùng chung một ví. Vào mục Dân cư ở thị trấn để thu thuế và tiền thuê nhà.'}</p>
   {!limited&&<div className="business-chain">
    {games.map(([id,title,url,note])=>id===game
     ?<div key={id} className="business-here"><b>{title} · Đang mở</b><small>{note}</small></div>
     :<a key={id} href={'/'+url}><b>{title} ↗</b><small>{note}</small></a>)}
   </div>}
   {!limited&&game!=='town'&&<p><a href="/thi-tran-hanh-phuc?tab=nhiem-vu">🎯 Xem lễ hội và nhiệm vụ của cả chuỗi</a></p>}
   <button className="primary" onClick={()=>dialog.current.close()}>Đóng</button>
  </dialog>,document.body)}
 </>
}
