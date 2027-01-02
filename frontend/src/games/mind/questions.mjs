export const maps=['Tổng hợp','Ăn uống','Đời thường','Giả tưởng']
const sets=[
[
 'Trời mưa, cả nhóm rủ nhau ăn gì?|🍲 Lẩu|🍜 Mì cay|🥩 Đồ nướng|🥖 Bánh mì',
 'Đâu là món ăn sáng quen thuộc nhất?|🍜 Phở|🥖 Bánh mì|🍚 Xôi|🍳 Trứng ốp la',
 'Đi xem phim, bạn mua gì trước?|🍿 Bắp rang|🥤 Nước ngọt|🍟 Khoai chiên|🍫 Sô cô la',
 'Đang khát giữa trưa hè, bạn nghĩ tới ly nào?|🍋 Chanh đá|🧋 Trà sữa|🥥 Nước dừa|🧊 Trà đá',
 'Món nào biến mất nhanh nhất ở tiệc sinh nhật?|🍕 Pizza|🍗 Gà rán|🎂 Bánh kem|🍇 Trái cây',
 'Một vị kem cho cả nhóm, chọn vị nào?|🍫 Sô cô la|🍓 Dâu|🍦 Vani|🍵 Trà xanh',
 'Thêm gì vào bát mì gói lúc nửa đêm?|🥚 Trứng|🌭 Xúc xích|🥬 Rau xanh|🧀 Phô mai',
 'Quả nào khiến bạn nghĩ đến mùa hè?|🍉 Dưa hấu|🥭 Xoài|🍍 Dứa|🍑 Đào',
 'Món quà nào dễ mua nhất sau chuyến đi biển?|🦑 Mực khô|🐟 Nước mắm|🥥 Kẹo dừa|🦐 Tôm khô',
 'Chọn một món cho buổi dã ngoại nhé!|🥪 Sandwich|🍙 Cơm nắm|🌽 Ngô nướng|🥗 Salad',
 'Topping nào hợp trà sữa nhất?|⚫ Trân châu|🍮 Bánh flan|🧊 Thạch|🥛 Kem sữa',
 'Tết đến, bạn nhớ vị gì đầu tiên?|🟩 Bánh chưng|🍬 Mứt|🥩 Thịt kho|🌰 Hạt dưa'
],[
 'Có một ngày nghỉ bất ngờ, cả nhóm sẽ làm gì?|😴 Ngủ nướng|🎮 Chơi game|🎬 Xem phim|🏕️ Đi chơi xa',
 'Được nuôi một bé thú cưng, chọn bé nào?|🐱 Mèo|🐶 Chó|🐰 Thỏ|🐹 Hamster',
 'Đi chơi mà quên gì thì bạn sẽ quay lại?|📱 Điện thoại|👛 Ví|🎧 Tai nghe|🔑 Chìa khóa',
 'Bạn bè hẹn 7 giờ, mấy giờ mới đủ mặt?|🕖 Đúng 7 giờ|🕢 7 giờ rưỡi|🕗 8 giờ|🙃 Hôm sau',
 'Chỗ ngồi lý tưởng trên xe khách?|🪟 Cạnh cửa sổ|🚪 Gần cửa lên|🎒 Hàng cuối|🛣️ Cạnh lối đi',
 'Bức ảnh nhóm sẽ được chụp ở đâu?|🌊 Bờ biển|⛰️ Đỉnh núi|☕ Quán cà phê|🌃 Phố đêm',
 'Nhạc vừa bật, bạn làm gì đầu tiên?|🎤 Hát theo|🕺 Nhảy múa|👏 Vỗ tay|🎧 Nghe thôi',
 'Ai hay thức khuya nhất trong thế giới động vật?|🦉 Cú mèo|🦇 Dơi|🐈 Mèo|🦟 Muỗi',
 'Chọn một màu áo đồng phục cho nhóm!|⚪ Trắng|⚫ Đen|🔵 Xanh dương|🟣 Tím',
 'Pin còn 1%, bạn làm gì?|🔌 Tìm sạc|💬 Nhắn tin|🔋 Bật tiết kiệm|📵 Cất máy',
 'Đi du lịch, thứ nào chiếm nhiều chỗ nhất?|👕 Quần áo|👟 Giày|📷 Máy ảnh|🍪 Đồ ăn vặt',
 'Thời điểm nào trong ngày đẹp nhất?|🌅 Bình minh|🌞 Buổi trưa|🌇 Hoàng hôn|🌙 Đêm khuya'
],[
 'Bạn muốn có siêu năng lực nào nhất?|🪽 Bay|👻 Tàng hình|🌀 Dịch chuyển|🧠 Đọc suy nghĩ',
 'Nếu được nói chuyện với một loài vật?|🐬 Cá heo|🐱 Mèo|🐘 Voi|🐶 Chó',
 'Cánh cửa thần kỳ mở ra nơi nào?|🏝️ Đảo nhiệt đới|🌕 Mặt trăng|🏰 Lâu đài|🧜 Đáy biển',
 'Lên sao Hỏa, bạn mang hạt giống gì?|🥔 Khoai tây|🌾 Lúa|🌻 Hướng dương|🌶️ Ớt',
 'Một con rồng nhỏ sẽ ngủ ở đâu?|🔥 Lò sưởi|🛏️ Trên gối|🪹 Trên cây|🎒 Trong ba lô',
 'Chọn phương tiện đi học ở trường phép thuật!|🧹 Chổi bay|🐉 Rồng|🚂 Tàu hỏa|☁️ Mây',
 'Bạn muốn robot giúp việc gì nhất?|🧹 Dọn nhà|🍳 Nấu ăn|📚 Học bài|💆 Mát xa',
 'Nếu thời gian dừng lại, bạn làm gì?|😴 Ngủ thêm|🌍 Đi khám phá|📸 Chụp ảnh|📖 Đọc sách',
 'Đào được rương báu, bên trong là gì?|💰 Tiền vàng|💎 Kim cương|🗺️ Bản đồ|🧦 Một chiếc tất',
 'Chọn một người bạn đồng hành khi phiêu lưu!|🧙 Pháp sư|🛡️ Hiệp sĩ|🧚 Tiên nhỏ|🤖 Robot',
 'Nếu mưa không rơi nước, bạn muốn mưa gì?|🍬 Kẹo|🌸 Hoa|💵 Tiền|🫧 Bong bóng',
 'Cỗ máy thời gian sẽ đưa bạn đến đâu?|🦖 Thời khủng long|🚀 Năm 3000|🧸 Tuổi thơ|🏯 Thời cổ đại'
]]
export const questions=sets.flatMap((set,i)=>set.map(line=>{
 const [title,...options]=line.split('|')
 return {title,options,topic:i+1}
}))
