// Kho từ vựng tiếng Việt cho trò chơi Mật danh (Codenames)
// Mỗi từ gồm nhãn hiển thị ngắn gọn và các thẻ ngữ nghĩa để AI Đội trưởng & người chơi liên kết.

export const TAG_CLUES = {
  bien: 'Đại dương',
  nuoc: 'Nước',
  bep: 'Nhà bếp',
  do_an: 'Ẩm thực',
  do_uong: 'Đồ uống',
  ngot: 'Vị ngọt',
  trai_cay: 'Hoa quả',
  truong: 'Học đường',
  tet: 'Ngày Tết',
  rung: 'Rừng xanh',
  vu_tru: 'Vũ trụ',
  bay: 'Bầu trời',
  the_thao: 'Thể thao',
  am_nhac: 'Âm nhạc',
  dong_vat: 'Động vật',
  thanh_pho: 'Đô thị',
  giao_thong: 'Di chuyển',
  thoi_tiet: 'Thời tiết',
  du_lich: 'Du lịch',
  lua: 'Lửa',
  dem: 'Ban đêm',
  sang: 'Ánh sáng',
  co_tich: 'Cổ tích',
  cong_nghe: 'Công nghệ',
  y_te: 'Sức khỏe',
  nghe_thuat: 'Nghệ thuật',
  trang_phuc: 'Thời trang',
  nha_cua: 'Gia đình',
  lich_su: 'Lịch sử',
  tro_choi: 'Giải trí',
  mau_do: 'Màu đỏ',
  vang: 'Màu vàng',
  xanh: 'Màu xanh',
  tron: 'Hình tròn',
  lanh: 'Lạnh giá',
  nong: 'Nóng bỏng',
  nhanh: 'Tốc độ',
}

export const WORDS = [
  // Biển & Nước
  { word: 'Bãi biển', tags: ['bien', 'du_lich', 'nuoc', 'nong'] },
  { word: 'San hô', tags: ['bien', 'nuoc', 'mau_do'] },
  { word: 'Hải đăng', tags: ['bien', 'sang', 'dem', 'du_lich'] },
  { word: 'Sóng thần', tags: ['bien', 'nuoc', 'thoi_tiet'] },
  { word: 'Tàu ngầm', tags: ['bien', 'nuoc', 'giao_thong', 'cong_nghe'] },
  { word: 'Thuyền buồm', tags: ['bien', 'nuoc', 'giao_thong', 'du_lich'] },
  { word: 'Cá heo', tags: ['bien', 'nuoc', 'dong_vat', 'nhanh'] },
  { word: 'Bạch tuộc', tags: ['bien', 'nuoc', 'dong_vat'] },
  { word: 'Ngọc trai', tags: ['bien', 'nuoc', 'tron', 'trang_phuc'] },
  { word: 'Thác nước', tags: ['nuoc', 'rung', 'du_lich'] },
  { word: 'Sông Hồng', tags: ['nuoc', 'thanh_pho', 'lich_su', 'mau_do'] },
  { word: 'Cầu vồng', tags: ['thoi_tiet', 'bay', 'sang', 'nuoc'] },

  // Nhà bếp & Ẩm thực
  { word: 'Phở bò', tags: ['do_an', 'bep', 'nong', 'thanh_pho'] },
  { word: 'Bánh mì', tags: ['do_an', 'bep', 'thanh_pho', 'vang'] },
  { word: 'Bánh chưng', tags: ['do_an', 'tet', 'xanh', 'bep'] },
  { word: 'Bánh trung thu', tags: ['do_an', 'ngot', 'tron', 'dem'] },
  { word: 'Cà phê', tags: ['do_uong', 'nong', 'thanh_pho', 'bep'] },
  { word: 'Trà sữa', tags: ['do_uong', 'ngot', 'lanh', 'thanh_pho'] },
  { word: 'Kem ốc quế', tags: ['do_an', 'ngot', 'lanh'] },
  { word: 'Nước mắm', tags: ['bep', 'do_an', 'bien'] },
  { word: 'Nồi cơm', tags: ['bep', 'nha_cua', 'nong', 'cong_nghe'] },
  { word: 'Đôi đũa', tags: ['bep', 'do_an', 'nha_cua'] },
  { word: 'Chảo rán', tags: ['bep', 'lua', 'nong', 'tron'] },
  { word: 'Bếp ga', tags: ['bep', 'lua', 'nong', 'nha_cua'] },
  { word: 'Mật ong', tags: ['ngot', 'vang', 'rung', 'do_an'] },
  { word: 'Kẹo bông', tags: ['ngot', 'tro_choi', 'do_an'] },
  { word: 'Lẩu thái', tags: ['do_an', 'nong', 'lua', 'bep'] },
  { word: 'Bún chả', tags: ['do_an', 'lua', 'thanh_pho'] },
  { word: 'Nước dừa', tags: ['do_uong', 'bien', 'trai_cay', 'lanh'] },
  { word: 'Sô cô la', tags: ['do_an', 'ngot', 'bep'] },

  // Hoa quả
  { word: 'Dưa hấu', tags: ['trai_cay', 'tet', 'mau_do', 'xanh', 'tron'] },
  { word: 'Sầu riêng', tags: ['trai_cay', 'do_an', 'vang', 'ngot'] },
  { word: 'Xoài chín', tags: ['trai_cay', 'vang', 'ngot'] },
  { word: 'Thanh long', tags: ['trai_cay', 'mau_do', 'ngot'] },
  { word: 'Quả cam', tags: ['trai_cay', 'tron', 'do_uong'] },
  { word: 'Dâu tây', tags: ['trai_cay', 'mau_do', 'ngot'] },

  // Học đường
  { word: 'Bảng đen', tags: ['truong', 'nha_cua'] },
  { word: 'Phấn trắng', tags: ['truong', 'nghe_thuat'] },
  { word: 'Bút mực', tags: ['truong', 'xanh', 'nghe_thuat'] },
  { word: 'Thư viện', tags: ['truong', 'thanh_pho', 'lich_su'] },
  { word: 'Cặp sách', tags: ['truong', 'trang_phuc', 'du_lich'] },
  { word: 'Trống trường', tags: ['truong', 'am_nhac', 'tron'] },
  { word: 'Compa', tags: ['truong', 'tron'] },
  { word: 'Kính lúp', tags: ['truong', 'sang', 'tron', 'cong_nghe'] },
  { word: 'Bằng khen', tags: ['truong', 'vang', 'the_thao'] },
  { word: 'Quả địa cầu', tags: ['truong', 'tron', 'vu_tru', 'du_lich'] },

  // Ngày Tết & Lễ hội
  { word: 'Bao lì xì', tags: ['tet', 'mau_do', 'vang'] },
  { word: 'Hoa mai', tags: ['tet', 'vang', 'rung'] },
  { word: 'Hoa đào', tags: ['tet', 'mau_do', 'rung'] },
  { word: 'Pháo hoa', tags: ['tet', 'dem', 'sang', 'lua', 'bay'] },
  { word: 'Múa lân', tags: ['tet', 'am_nhac', 'mau_do', 'nghe_thuat'] },
  { word: 'Câu đối', tags: ['tet', 'mau_do', 'lich_su', 'nghe_thuat'] },
  { word: 'Đèn lồng', tags: ['tet', 'dem', 'sang', 'mau_do', 'tron'] },
  { word: 'Cây nêu', tags: ['tet', 'lich_su', 'xanh'] },

  // Rừng xanh & Thiên nhiên
  { word: 'Cây tre', tags: ['rung', 'xanh', 'lich_su'] },
  { word: 'Hoa sen', tags: ['nuoc', 'mau_do', 'xanh', 'nghe_thuat'] },
  { word: 'Núi lửa', tags: ['rung', 'lua', 'nong', 'mau_do'] },
  { word: 'Hang động', tags: ['rung', 'dem', 'du_lich'] },
  { word: 'Lửa trại', tags: ['rung', 'lua', 'dem', 'du_lich'] },
  { word: 'Nấm độc', tags: ['rung', 'mau_do', 'co_tich'] },
  { word: 'Xương rồng', tags: ['rung', 'xanh', 'nong'] },
  { word: 'Cỏ bốn lá', tags: ['rung', 'xanh', 'co_tich'] },

  // Vũ trụ & Bầu trời
  { word: 'Mặt trăng', tags: ['vu_tru', 'dem', 'sang', 'tron', 'vang'] },
  { word: 'Mặt trời', tags: ['vu_tru', 'sang', 'nong', 'lua', 'tron'] },
  { word: 'Sao băng', tags: ['vu_tru', 'dem', 'sang', 'nhanh', 'bay'] },
  { word: 'Tên lửa', tags: ['vu_tru', 'bay', 'lua', 'nhanh', 'cong_nghe'] },
  { word: 'Phi hành gia', tags: ['vu_tru', 'bay', 'cong_nghe', 'du_lich'] },
  { word: 'Hố đen', tags: ['vu_tru', 'dem', 'tron'] },
  { word: 'Vệ tinh', tags: ['vu_tru', 'cong_nghe', 'bay'] },
  { word: 'Dải ngân hà', tags: ['vu_tru', 'dem', 'sang'] },

  // Thể thao & Giải trí
  { word: 'Bóng đá', tags: ['the_thao', 'tron', 'tro_choi'] },
  { word: 'Cầu lông', tags: ['the_thao', 'bay', 'tro_choi'] },
  { word: 'Bơi lội', tags: ['the_thao', 'nuoc', 'bien'] },
  { word: 'Xe đạp', tags: ['the_thao', 'giao_thong', 'tron', 'thanh_pho'] },
  { word: 'Cờ vua', tags: ['tro_choi', 'lich_su', 'truong'] },
  { word: 'Xúc xắc', tags: ['tro_choi', 'mau_do'] },
  { word: 'Diều giấy', tags: ['tro_choi', 'bay', 'thoi_tiet'] },
  { word: 'Võ cổ truyền', tags: ['the_thao', 'lich_su', 'nhanh'] },
  { word: 'Huy chương', tags: ['the_thao', 'vang', 'tron'] },
  { word: 'Sân vận động', tags: ['the_thao', 'thanh_pho', 'sang'] },
  { word: 'Trượt băng', tags: ['the_thao', 'lanh', 'nhanh'] },
  { word: 'Bắn cung', tags: ['the_thao', 'lich_su', 'nhanh'] },

  // Âm nhạc & Nghệ thuật
  { word: 'Đàn bầu', tags: ['am_nhac', 'lich_su', 'nghe_thuat'] },
  { word: 'Đàn ghi ta', tags: ['am_nhac', 'nghe_thuat', 'tro_choi'] },
  { word: 'Đàn piano', tags: ['am_nhac', 'nghe_thuat', 'nha_cua'] },
  { word: 'Sáo trúc', tags: ['am_nhac', 'rung', 'nghe_thuat'] },
  { word: 'Micro', tags: ['am_nhac', 'cong_nghe', 'tro_choi'] },
  { word: 'Rạp chiếu phim', tags: ['nghe_thuat', 'thanh_pho', 'dem', 'tro_choi'] },
  { word: 'Cọ vẽ', tags: ['nghe_thuat', 'truong'] },
  { word: 'Tượng đá', tags: ['nghe_thuat', 'lich_su', 'du_lich'] },
  { word: 'Sân khấu', tags: ['nghe_thuat', 'am_nhac', 'sang'] },

  // Động vật
  { word: 'Chim lạc', tags: ['dong_vat', 'bay', 'lich_su'] },
  { word: 'Đại bàng', tags: ['dong_vat', 'bay', 'rung', 'nhanh'] },
  { word: 'Hổ vằn', tags: ['dong_vat', 'rung', 'vang', 'nhanh'] },
  { word: 'Voi rừng', tags: ['dong_vat', 'rung', 'lich_su'] },
  { word: 'Cú mèo', tags: ['dong_vat', 'dem', 'bay', 'rung'] },
  { word: 'Chim cánh cụt', tags: ['dong_vat', 'lanh', 'bien'] },
  { word: 'Tắc kè', tags: ['dong_vat', 'rung', 'xanh'] },
  { word: 'Đom đóm', tags: ['dong_vat', 'dem', 'sang', 'bay'] },
  { word: 'Rùa vàng', tags: ['dong_vat', 'nuoc', 'lich_su', 'co_tich', 'vang'] },
  { word: 'Bướm đêm', tags: ['dong_vat', 'dem', 'bay'] },
  { word: 'Chó sói', tags: ['dong_vat', 'rung', 'dem', 'co_tich'] },
  { word: 'Mèo mun', tags: ['dong_vat', 'nha_cua', 'dem'] },
  { word: 'Ngựa vằn', tags: ['dong_vat', 'rung', 'nhanh'] },

  // Đô thị & Giao thông
  { word: 'Đèn giao thông', tags: ['thanh_pho', 'giao_thong', 'sang', 'mau_do', 'xanh', 'vang'] },
  { word: 'Tàu hỏa', tags: ['giao_thong', 'du_lich', 'nhanh'] },
  { word: 'Máy bay', tags: ['giao_thong', 'bay', 'du_lich', 'nhanh', 'cong_nghe'] },
  { word: 'Xích lô', tags: ['giao_thong', 'thanh_pho', 'du_lich', 'lich_su'] },
  { word: 'Cầu vượt', tags: ['thanh_pho', 'giao_thong'] },
  { word: 'Chợ nổi', tags: ['nuoc', 'du_lich', 'do_an', 'trai_cay'] },
  { word: 'Nhà chọc trời', tags: ['thanh_pho', 'nha_cua', 'cong_nghe'] },
  { word: 'Cáp treo', tags: ['giao_thong', 'bay', 'du_lich', 'rung'] },
  { word: 'Xe cứu hỏa', tags: ['giao_thong', 'lua', 'mau_do', 'thanh_pho', 'nhanh'] },
  { word: 'Xe cứu thương', tags: ['giao_thong', 'y_te', 'thanh_pho', 'nhanh'] },
  { word: 'Hộ chiếu', tags: ['du_lich', 'giao_thong'] },
  { word: 'La bàn', tags: ['du_lich', 'tron', 'bien', 'rung'] },

  // Thời tiết
  { word: 'Sấm sét', tags: ['thoi_tiet', 'sang', 'bay', 'nhanh'] },
  { word: 'Bão tuyết', tags: ['thoi_tiet', 'lanh'] },
  { word: 'Sương mù', tags: ['thoi_tiet', 'lanh', 'rung', 'dem'] },
  { word: 'Mưa rào', tags: ['thoi_tiet', 'nuoc'] },
  { word: 'Nắng gắt', tags: ['thoi_tiet', 'nong', 'sang'] },
  { word: 'Gió mùa', tags: ['thoi_tiet', 'lanh'] },

  // Cổ tích & Lịch sử
  { word: 'Rồng vàng', tags: ['co_tich', 'bay', 'vang', 'lich_su', 'lua'] },
  { word: 'Phượng hoàng', tags: ['co_tich', 'bay', 'lua', 'mau_do'] },
  { word: 'Tấm Cám', tags: ['co_tich', 'lich_su'] },
  { word: 'Thánh Gióng', tags: ['co_tich', 'lich_su', 'rung'] },
  { word: 'Cây đa', tags: ['co_tich', 'dem', 'rung', 'vu_tru'] },
  { word: 'Kho báu', tags: ['co_tich', 'vang', 'bien', 'du_lich'] },
  { word: 'Vương miện', tags: ['co_tich', 'vang', 'lich_su', 'trang_phuc'] },
  { word: 'Trống đồng', tags: ['lich_su', 'am_nhac', 'tron', 'vang'] },
  { word: 'Đũa thần', tags: ['co_tich', 'sang'] },
  { word: 'Thảm bay', tags: ['co_tich', 'bay', 'nha_cua'] },

  // Công nghệ & Sức khỏe
  { word: 'Rô bốt', tags: ['cong_nghe', 'tro_choi'] },
  { word: 'Điện thoại', tags: ['cong_nghe', 'thanh_pho', 'sang'] },
  { word: 'Máy ảnh', tags: ['cong_nghe', 'du_lich', 'nghe_thuat', 'sang'] },
  { word: 'Kính hiển vi', tags: ['cong_nghe', 'y_te', 'truong'] },
  { word: 'Ống nghe', tags: ['y_te', 'am_nhac'] },
  { word: 'Nhiệt kế', tags: ['y_te', 'nong', 'lanh'] },
  { word: 'Vắc xin', tags: ['y_te', 'cong_nghe'] },
  { word: 'Khẩu trang', tags: ['y_te', 'trang_phuc'] },
  { word: 'Băng cá nhân', tags: ['y_te', 'nha_cua'] },

  // Thời trang & Gia đình
  { word: 'Áo dài', tags: ['trang_phuc', 'tet', 'truong', 'lich_su'] },
  { word: 'Nón lá', tags: ['trang_phuc', 'du_lich', 'thoi_tiet', 'tron'] },
  { word: 'Khăn quàng', tags: ['trang_phuc', 'lanh', 'mau_do', 'truong'] },
  { word: 'Kính râm', tags: ['trang_phuc', 'bien', 'sang', 'du_lich'] },
  { word: 'Đồng hồ', tags: ['trang_phuc', 'tron', 'nha_cua', 'cong_nghe'] },
  { word: 'Gối ôm', tags: ['nha_cua', 'dem'] },
  { word: 'Đèn ngủ', tags: ['nha_cua', 'dem', 'sang'] },
  { word: 'Tủ lạnh', tags: ['nha_cua', 'bep', 'lanh', 'cong_nghe'] },
  { word: 'Quạt trần', tags: ['nha_cua', 'nong', 'tron'] },
  { word: 'Chìa khóa', tags: ['nha_cua', 'vang'] },
  { word: 'Cửa sổ', tags: ['nha_cua', 'sang'] },
  { word: 'Gương soi', tags: ['nha_cua', 'sang', 'trang_phuc'] },
]

// Chuẩn hóa tiếng Việt không dấu, chữ thường để so khớp gợi ý an toàn.
export function normalizeText(text) {
  return String(text || '')
    .trim()
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}
