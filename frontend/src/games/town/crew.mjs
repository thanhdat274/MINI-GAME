// Đội ngũ quản lý: phần chữ và giá, trình duyệt và máy chủ cùng dùng. Việc làm thật nằm ở shift.mjs.
export const minute=60000,shift=5*minute,maxAway=8*60*minute
// Mỗi cơ sở một người: chức danh, hình, việc làm được ở từng cấp.
export const crew={
 farm:['Nông dân','👩‍🌾',['Thu hoạch cây, chuồng, quả và hàng đã làm xong','Gieo lại ruộng, cho vật nuôi ăn','Tưới cây, chạy xưởng, giao đơn khách đặt']],
 factory:['Quản đốc','👷',['Xếp mẻ cho dây chuyền rảnh','Lấy nguyên liệu từ kho trại','Gửi thành phẩm dư ra kho cảng']],
 freight:['Tài xế','🧑‍✈️',['Nhận hàng thuê, chạy và lấy cước','Chở đồ cho thị trấn khi sắp hết','Chọn đường có nhiều thưởng nhất']],
 bistro:['Quản lý quán','🧑‍🍳',['Trông quán và thu doanh thu','Nấu món từ nông sản, học món mới','Tuyển và đào tạo nhân viên quán']],
 market:['Cửa hàng trưởng','🧑‍💼',['Xếp kệ, nhập thêm món sắp hết','Tính tiền cho khách','Chỉnh giá tốt nhất theo mùa']],
 port:['Cảng trưởng','⚓',['Nhận tiền tàu đã về','Đón tàu, xếp hàng thuê kín boong','Xếp hàng trong kho lên tàu để được giá cao']],
 tailor:['Thợ cả','🧵',['Cất đồ máy may xong, chạy mẻ mới','Mua vải khi sắp hết','Bán bớt đồ khi có trên 5 món']],
 recycle:['Tổ trưởng xanh','🧑‍🔧',['Cất hàng đã tái chế, chạy mẻ mới','Phân loại một chuyến rác mỗi ca, đúng khoảng 8/10','Giao đơn đặt hàng, bán bớt khi có trên 8 món']],
 energy:['Kỹ sư điện','👷',['Lau trạm phát bám bụi, mua nhiên liệu cho lò','Nối điện một khu mỗi ca, đạt 2 sao','Giao hợp đồng điện, bán bớt khi pin gần đầy']],
 build:['Chỉ huy công trường','👷',['Bàn giao nhà xây xong, mua thêm vật liệu sắp hết','Khởi công đơn cỡ nhỏ và dựng khối, đạt 2 sao','Nhận gói thầu khi kho đủ vật liệu']],
 garage:['Thợ máy trưởng','🧑‍🔧',['Trả xe đã khô sơn, mua thêm đồ nghề sắp hết','Nhận xe sửa nhẹ và lắp hộp máy, đạt 2 sao','Nhận cuộc gọi cứu hộ khi tủ đủ đồ nghề']],
 airport:['Tiếp viên trưởng','🧑‍✈️',['Đón chuyến đã hạ cánh, mua thêm đồ dùng sắp hết','Nhận chuyến máy bay nhỏ và xếp chỗ cho khách, đạt 2 sao','Nhận khách bao máy bay khi kho đủ đồ dùng']],
 furniture:['Thợ mộc cả','🧑‍🔧',['Giao món đã khô sơn, thu tiền thuê nội thất, mua thêm vật liệu sắp hết','Nhận đơn bộ nhỏ và xẻ gỗ, đạt 2 sao','Nhận đơn đặc biệt khi kho đủ vật liệu']],
 town:['Thư ký','🧑‍💻',['Thu tiền thuế và tiền thuê nhà','Chỉnh mức thuế theo hạnh phúc','Nâng cấp nhà khi hết chỗ ở']]
}
export const prices=[150,400,900]
export const pace=[4,8,14]
export const keeps=[0,200,1000,5000]
export const fresh=()=>({rev:0,keep:200,crop:-1,staff:{},at:0,day:-1,log:{}})
export const working=c=>Object.values(c.staff).some(v=>v.on)
