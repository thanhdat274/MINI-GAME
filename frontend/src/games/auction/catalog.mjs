export const warehouses=['Gara cổ','Tiệm đồng hồ','Hiệu kim hoàn','Nhà sưu tầm','Xưởng ảnh','Phòng nhạc','Kho thể thao','Phố đồ gỗ','Bến cảng','Bảo tàng']
export const icons=['🚗','⌚','💍','🧸','📷','🎷','⚽','🪑','⚓','🏺']
export const rarity=['Phổ thông','Ít gặp','Hiếm','Sử thi','Huyền thoại']
const groups=[
 'Cờ lê|Đèn pha|Tay lái|Bơm lốp|Kích xe|Biển số|Bánh căm|Thùng đồ nghề|Xe đạp đua|Động cơ hơi nước|Xe tay ga|Xe máy thùng|Mô tô đường trường|Xe bán tải cổ|Xe mui trần|Xe địa hình cổ|Xe đua một chỗ|Xe limousine|Xe thể thao 1962|Siêu xe bạc|Xe hoàng gia',
 'Đồng hồ cát|Đồng hồ bếp|Đồng hồ báo thức|Đồng hồ nhựa|Dây đeo da|Đồng hồ để bàn|Đồng hồ bấm giây|Đồng hồ số|Đồng hồ lặn|Đồng hồ quả lắc|Đồng hồ bỏ túi|Đồng hồ chim gõ kiến|Đồng hồ cơ|Đồng hồ trăng sao|Đồng hồ mặt trời|Đồng hồ thủy thủ|Đồng hồ phi công|Đồng hồ bạch kim|Đồng hồ vàng hồng|Đồng hồ kim cương|Đồng hồ thiên văn',
 'Nhẫn đồng|Trâm gỗ|Vòng vỏ sò|Hạt đá|Khuyên tai bạc|Mề đay|Dây chuyền thép|Lắc tay|Vòng hổ phách|Nhẫn mã não|Ngọc trai|Bông tai vàng|Dây chuyền ngọc|Nhẫn ruby|Vòng cẩm thạch|Trâm phượng|Mặt dây sapphire|Chuỗi ngọc lục bảo|Vương miện bạc|Kim cương xanh|Vương miện mặt trời',
 'Con quay|Gấu bông|Búp bê vải|Bộ bài cổ|Đồ chơi gỗ|Hộp nhạc nhỏ|Lính chì|Mô hình xe buýt|Tàu hỏa đồ chơi|Máy chơi game cầm tay|Robot cót|Bộ cờ ngà giả|Mô hình tên lửa|Album tem|Thẻ cầu thủ|Truyện bản đầu|Bộ tiền cổ|Tượng giới hạn|Máy pinball|Mô hình thành phố|Tem độc bản',
 'Chân máy|Hộp phim|Đèn chớp|Túi da máy ảnh|Kính lọc|Dây bấm mềm|Ống nhòm|Khung ảnh|Máy chụp lấy ngay|Máy chiếu phim|Máy ảnh hộp|Máy ảnh phim|Ống kính tele|Máy quay 8 mm|Máy ảnh song kính|Máy quay tài liệu|Ống kính thiên văn|Máy quay điện ảnh|Máy ảnh khổ lớn|Ảnh kính cổ|Máy ảnh mạ vàng',
 'Sáo trúc|Trống lắc|Kèn harmonica|Chuông tay|Máy đếm nhịp|Micro|Đĩa than|Đàn ukulele|Đàn guitar|Kèn đồng|Trống jazz|Đàn bầu|Đàn tranh|Kèn saxophone|Đàn cello|Máy hát loa kèn|Đàn accordion|Đàn hạc|Đại dương cầm|Vĩ cầm cổ|Đàn thủy tinh',
 'Quả bóng đá|Vợt gỗ|Găng thủ môn|Mũ bơi|Bóng rổ|Dây nhảy|Gậy bóng chày|Giày trượt|Ván lướt sóng|Cung thi đấu|Găng boxing|Gậy golf|Ván trượt tuyết|Áo đấu có chữ ký|Kiếm đấu thể thao|Bàn bi da|Xe đạp vô địch|Cúp pha lê|Huy chương vàng|Đuốc đại hội|Cúp thế kỷ',
 'Ghế đẩu|Kệ sách|Hộp bút gỗ|Khung gương|Móc áo|Đèn ngủ|Bàn trà|Ghế mây|Tủ đầu giường|Bàn viết|Ghế bập bênh|Rương gỗ sồi|Bình phong|Tủ kính|Ghế bành|Giường chạm khắc|Tranh khảm|Tủ gỗ mun|Bàn khảm trai|Ghế ngai|Tượng gỗ trầm',
 'Mái chèo|Đèn dầu|Phao tròn|Lưới đánh cá|Chuông tàu|Bánh lái|Mỏ neo|Ống kính tay|La bàn đồng|Hải đồ|Mô hình thuyền buồm|Đèn hải đăng mini|Kính lặn|Máy điện báo|Thước đo góc|Mũ lặn đồng|Thuyền gỗ cổ|Bản đồ kho báu|Tượng mũi tàu|Rương thuyền trưởng|Ngọc đại dương',
 'Chén sứ|Đĩa men|Bút lông|Quạt giấy|Bình đất|Đèn lồng|Gạch hoa|Chuông gió|Ấm tử sa|Tranh lụa|Mặt nạ lễ hội|Bình men lam|Tượng đồng|Lư hương|Tranh sơn dầu|Bản thảo cổ|Trống đồng|Ấn ngọc|Tượng cẩm thạch|Bình ngọc cổ|Bảo ấn hoàng gia'
]
export const catalog=groups.flatMap((list,group)=>list.split('|').map((name,i)=>{
 const tier=i<8?0:i<13?1:i<17?2:i<20?3:4
 return {name,group,tier,base:[115,330,730,1500,3800][tier]+i*8+group*5}
}))

