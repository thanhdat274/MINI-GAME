// Ngân hàng câu đố tiếng Việt cho trò chơi Chiếc nón kỳ diệu.

export const CATEGORIES = [
  'Ẩm thực',
  'Địa danh',
  'Thành ngữ',
  'Nghề nghiệp',
  'Thiên nhiên',
  'Văn hóa',
]

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

// Chuẩn hóa một ký tự tiếng Việt (có dấu hoặc không dấu) về chữ cái gốc A-Z.
// Các ký tự không phải chữ cái (như khoảng trắng) trả về chính nó.
export function stripTone(ch) {
  if (!ch || typeof ch !== 'string') return ''
  const upper = ch.toLocaleUpperCase('vi-VN')
  if (upper === 'Đ') return 'D'
  const base = upper.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  return base === 'Đ' ? 'D' : base
}

// Chuẩn hóa cả cụm từ để so sánh đáp án giải ô chữ (không phân biệt dấu, hoa/thường, thừa khoảng trắng).
export function normalizePhrase(text) {
  if (!text || typeof text !== 'string') return ''
  return [...text.trim()]
    .map(ch => (/\s/.test(ch) ? ' ' : stripTone(ch)))
    .join('')
    .replace(/\s+/g, ' ')
    .trim()
}

export const PUZZLES = [
  // Ẩm thực (12)
  { category: 'Ẩm thực', answer: 'PHỞ BÒ HÀ NỘI', hint: 'Món nước trứ danh với bánh phở mềm, nước dùng xương hầm và thịt bò' },
  { category: 'Ẩm thực', answer: 'BÁNH MÌ SÀI GÒN', hint: 'Ổ bánh giòn rụm kẹp pate, thịt nguội, đồ chua và rau mùi' },
  { category: 'Ẩm thực', answer: 'BÚN CHẢ', hint: 'Đặc sản Hà Nội gồm thịt nướng thơm lừng ăn kèm nước mắm chua ngọt' },
  { category: 'Ẩm thực', answer: 'BÁNH CHƯNG', hint: 'Món bánh hình vuông gói lá dong không thể thiếu ngày Tết cổ truyền' },
  { category: 'Ẩm thực', answer: 'BÚN BÒ HUẾ', hint: 'Món bún cay nồng đậm vị sả và mắm ruốc của đất cố đô' },
  { category: 'Ẩm thực', answer: 'GỎI CUỐN', hint: 'Món khai vị thanh mát cuốn tôm, thịt, bún và rau sống trong bánh tráng' },
  { category: 'Ẩm thực', answer: 'CƠM TẤM', hint: 'Món ăn bình dân miền Nam với sườn nướng, bì, chả và mỡ hành' },
  { category: 'Ẩm thực', answer: 'BÁNH XÈO', hint: 'Chiếc bánh vàng giòn có tiếng kêu vui tai khi đổ bột vào chảo nóng' },
  { category: 'Ẩm thực', answer: 'CÀ PHÊ SỮA ĐÁ', hint: 'Thức uống pha phin đậm đà kết hợp sữa đặc ngọt béo và đá mát' },
  { category: 'Ẩm thực', answer: 'CAO LẦU', hint: 'Đặc sản sợi mì vàng dai đặc trưng của phố cổ Hội An' },
  { category: 'Ẩm thực', answer: 'BÁNH CUỐN', hint: 'Lớp bột gạo tráng mỏng mềm mịn cuộn nhân thịt băm và mộc nhĩ' },
  { category: 'Ẩm thực', answer: 'CHÈ HẠT SEN', hint: 'Món ngọt thanh mát nấu từ hạt sen bùi bở và đường phèn' },

  // Địa danh (12)
  { category: 'Địa danh', answer: 'VỊNH HẠ LONG', hint: 'Di sản thiên nhiên thế giới nổi tiếng với hàng nghìn đảo đá vôi' },
  { category: 'Địa danh', answer: 'PHỐ CỔ HỘI AN', hint: 'Đô thị cổ bên sông Hoài rực rỡ ánh đèn lồng mỗi tối' },
  { category: 'Địa danh', answer: 'HỒ HOÀN KIẾM', hint: 'Hồ nước giữa lòng thủ đô gắn với truyền thuyết trả gươm thần' },
  { category: 'Địa danh', answer: 'ĐẢO PHÚ QUỐC', hint: 'Hòn đảo ngọc lớn nhất Việt Nam nằm trong vịnh Thái Lan' },
  { category: 'Địa danh', answer: 'ĐỘNG PHONG NHA', hint: 'Hang động kỳ vĩ có dòng sông ngầm trong vườn quốc gia Phong Nha - Kẻ Bàng' },
  { category: 'Địa danh', answer: 'CHÙA MỘT CỘT', hint: 'Ngôi chùa kiến trúc hình đài sen đặt trên một trụ đá ở Hà Nội' },
  { category: 'Địa danh', answer: 'CỐ ĐÔ HUẾ', hint: 'Kinh đô xưa của triều Nguyễn nằm bên dòng sông Hương thơ mộng' },
  { category: 'Địa danh', answer: 'ĐỈNH FANSIPAN', hint: 'Ngọn núi cao nhất Việt Nam được mệnh danh là nóc nhà Đông Dương' },
  { category: 'Địa danh', answer: 'ĐÀ LẠT', hint: 'Thành phố ngàn hoa với khí hậu se lạnh trên cao nguyên Lâm Viên' },
  { category: 'Địa danh', answer: 'CẦU RỒNG', hint: 'Cây cầu nổi tiếng ở Đà Nẵng có thể phun lửa và phun nước cuối tuần' },
  { category: 'Địa danh', answer: 'ĐÈO HẢI VÂN', hint: 'Cung đường đèo hiểm trở nhưng tuyệt đẹp nối Huế và Đà Nẵng' },
  { category: 'Địa danh', answer: 'RUỘNG BẬC THANG', hint: 'Kỳ quan nông nghiệp uốn lượn trên sườn núi vùng Tây Bắc' },

  // Thành ngữ (11)
  { category: 'Thành ngữ', answer: 'UỐNG NƯỚC NHỚ NGUỒN', hint: 'Lời nhắc nhở lòng biết ơn đối với cội nguồn và người đi trước' },
  { category: 'Thành ngữ', answer: 'CÓ CÔNG MÀI SẮT', hint: 'Nửa đầu câu tục ngữ khuyên con người kiên trì ắt sẽ thành công' },
  { category: 'Thành ngữ', answer: 'LÁ LÀNH ĐÙM LÁ RÁCH', hint: 'Truyền thống tương thân tương ái, giúp đỡ người gặp khó khăn' },
  { category: 'Thành ngữ', answer: 'TỐT GỖ HƠN TỐT NƯỚC SƠN', hint: 'Đề cao phẩm chất bên trong hơn vẻ đẹp hào nhoáng bên ngoài' },
  { category: 'Thành ngữ', answer: 'GẦN MỰC THÌ ĐEN', hint: 'Nói về sự ảnh hưởng của môi trường và bạn bè xung quanh' },
  { category: 'Thành ngữ', answer: 'ĐI MỘT NGÀY ĐÀNG', hint: 'Khuyên người ta đi nhiều nơi để mở mang hiểu biết' },
  { category: 'Thành ngữ', answer: 'NƯỚC CHẢY ĐÁ MÒN', hint: 'Sức mạnh của sự bền bỉ theo thời gian có thể vượt mọi trở ngại' },
  { category: 'Thành ngữ', answer: 'HỌC THẦY KHÔNG TÀY HỌC BẠN', hint: 'Nhấn mạnh giá trị của việc trao đổi, học hỏi từ bạn bè' },
  { category: 'Thành ngữ', answer: 'ĐOÀN KẾT LÀ SỨC MẠNH', hint: 'Khi nhiều người đồng lòng hợp sức thì việc khó cũng thành' },
  { category: 'Thành ngữ', answer: 'MỘT CÂY LÀM CHẲNG NÊN NON', hint: 'Một cá nhân đơn lẻ khó làm nên việc lớn nếu thiếu tập thể' },
  { category: 'Thành ngữ', answer: 'THẮNG KHÔNG KIÊU', hint: 'Thái độ khiêm tốn khi đạt được thành công' },

  // Nghề nghiệp (11)
  { category: 'Nghề nghiệp', answer: 'GIÁO VIÊN', hint: 'Người đứng trên bục giảng truyền đạt tri thức cho học sinh' },
  { category: 'Nghề nghiệp', answer: 'BÁC SĨ', hint: 'Người khám chữa bệnh và chăm sóc sức khỏe cho mọi người' },
  { category: 'Nghề nghiệp', answer: 'KỸ SƯ PHẦN MỀM', hint: 'Người thiết kế, lập trình và xây dựng các ứng dụng máy tính' },
  { category: 'Nghề nghiệp', answer: 'KIẾN TRÚC SƯ', hint: 'Người vẽ bản thiết kế nhà cửa, cầu đường và công trình đẹp mắt' },
  { category: 'Nghề nghiệp', answer: 'PHI CÔNG', hint: 'Người điều khiển máy bay chở hành khách bay qua bầu trời' },
  { category: 'Nghề nghiệp', answer: 'ĐẦU BẾP', hint: 'Người sáng tạo và chế biến những món ăn ngon trong nhà hàng' },
  { category: 'Nghề nghiệp', answer: 'NHÀ BÁO', hint: 'Người săn tin, phỏng vấn và viết bài phản ánh đời sống xã hội' },
  { category: 'Nghề nghiệp', answer: 'LÍNH CỨU HỎA', hint: 'Người dũng cảm lao vào đám cháy để dập lửa và cứu người' },
  { category: 'Nghề nghiệp', answer: 'NGHỆ NHÂN GỐM', hint: 'Người thổi hồn vào đất sét tạo nên những sản phẩm gốm tinh xảo' },
  { category: 'Nghề nghiệp', answer: 'NHẠC SĨ', hint: 'Người sáng tác giai điệu và ca từ cho các bài hát' },
  { category: 'Nghề nghiệp', answer: 'NÔNG DÂN', hint: 'Người một nắng hai sương làm ra hạt gạo và nông sản' },

  // Thiên nhiên (11)
  { category: 'Thiên nhiên', answer: 'HOA SEN', hint: 'Loài hoa sống trong bùn nhưng tỏa hương thơm ngát, tượng trưng cho Việt Nam' },
  { category: 'Thiên nhiên', answer: 'RỪNG NGẬP MẶN', hint: 'Hệ sinh thái ven biển với cây đước, cây mắm chắn sóng hiệu quả' },
  { category: 'Thiên nhiên', answer: 'CẦU VỒNG', hint: 'Dải bảy sắc rực rỡ xuất hiện trên bầu trời sau cơn mưa rào' },
  { category: 'Thiên nhiên', answer: 'THÁC NƯỚC', hint: 'Dòng nước trắng xóa đổ từ vách đá cao xuống hồ bên dưới' },
  { category: 'Thiên nhiên', answer: 'MÙA THU HÀ NỘI', hint: 'Khoảng thời gian trời mát mẻ, thoảng hương hoa sữa và cốm mới' },
  { category: 'Thiên nhiên', answer: 'HOA PHƯỢNG ĐỎ', hint: 'Loài hoa nở rộ mỗi độ hè về gắn liền với tuổi học trò' },
  { category: 'Thiên nhiên', answer: 'BÌNH MINH', hint: 'Khoảnh khắc mặt trời vừa nhô lên rạng rỡ ở chân trời phía đông' },
  { category: 'Thiên nhiên', answer: 'SÔNG CỬU LONG', hint: 'Dòng sông lớn bồi đắp phù sa trù phú cho vùng đồng bằng Nam Bộ' },
  { category: 'Thiên nhiên', answer: 'CÂY TRE VIỆT NAM', hint: 'Loài cây dẻo dai, mọc thành lũy gắn bó với làng quê Việt' },
  { category: 'Thiên nhiên', answer: 'SAN HÔ', hint: 'Sinh vật biển nhiều màu sắc tạo nên những rạn đá đẹp dưới đại dương' },
  { category: 'Thiên nhiên', answer: 'SAO BĂNG', hint: 'Vệt sáng lướt nhanh trên bầu trời đêm mà nhiều người hay ước nguyện' },

  // Văn hóa (11)
  { category: 'Văn hóa', answer: 'ÁO DÀI', hint: 'Trang phục truyền thống thướt tha tôn lên vẻ duyên dáng Việt Nam' },
  { category: 'Văn hóa', answer: 'NÓN LÁ', hint: 'Chiếc nón hình chóp làm từ lá cọ giúp che nắng che mưa' },
  { category: 'Văn hóa', answer: 'MÚA RỐI NƯỚC', hint: 'Nghệ thuật sân khấu dân gian độc đáo biểu diễn trên mặt hồ' },
  { category: 'Văn hóa', answer: 'TẾT TRUNG THU', hint: 'Ngày hội rằm tháng tám với đèn ông sao, múa lân và bánh nướng' },
  { category: 'Văn hóa', answer: 'QUAN HỌ BẮC NINH', hint: 'Làn điệu dân ca giao duyên mượt mà của vùng Kinh Bắc' },
  { category: 'Văn hóa', answer: 'ĐÀN BẦU', hint: 'Nhạc cụ dân tộc độc đáo chỉ có một dây nhưng âm thanh sâu lắng' },
  { category: 'Văn hóa', answer: 'TRỐNG ĐỒNG', hint: 'Cổ vật tiêu biểu của nền văn minh Đông Sơn khắc hình chim Lạc' },
  { category: 'Văn hóa', answer: 'LỄ HỘI ĐỀN HÙNG', hint: 'Ngày giỗ Tổ mùng mười tháng ba âm lịch tại đất Phú Thọ' },
  { category: 'Văn hóa', answer: 'THƯ PHÁP', hint: 'Nghệ thuật viết chữ đẹp bằng bút lông và mực tàu trên giấy đỏ' },
  { category: 'Văn hóa', answer: 'CHỢ NỔI', hint: 'Nét sinh hoạt buôn bán tấp nập trên ghe thuyền miền sông nước' },
  { category: 'Văn hóa', answer: 'MÚA LÂN', hint: 'Màn trình diễn sôi động theo tiếng trống chiêng cầu chúc may mắn' },
]
