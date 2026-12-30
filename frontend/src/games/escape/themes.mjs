// Nội dung các căn phòng: tên, chỗ đứng của đồ vật và lời vui. Hình vẽ ở art.jsx, cùng mã đồ vật.
// `at` là ô trong khung 4 cột (0–3) × 4 hàng (A–D). Đồ có `tool` khóa lại được; tool: [biểu tượng, tên, chuyện gì đang vướng].
const spot = (id, at, name, joke, tool) => ({ id, at, name, joke, ...tool && { tool: { icon: tool[0], name: tool[1], problem: tool[2] } } })

export const themes = [
  {
    id: 'bep', icon: '🐱', name: 'Bếp của mèo Mướp', short: 'Bếp mèo Mướp', door: 2, host: 'D3',
    story: 'Mèo Mướp khóa cửa bếp rồi quên luôn mật mã. Mở được cửa trước khi Mướp đòi ăn bữa thứ sáu!',
    talk: ['Meo. Ta không quên mã, ta chỉ đang thử ngươi.', 'Tới giờ ăn chưa? Vừa ăn xong cũng tính.', 'Ai lấy cá khô của ta thì khai mau.'],
    symbols: ['🍎', '🧀', '🍋', '🥕', '🍇', '🌶️', '🥚', '🍩', '🍓', '🥦'], decor: ['🐟', '🐭', '🧶', '🍄', '🦴'],
    junk: ['🧦', 'Chiếc tất lẻ đôi'],
    spots: [
      spot('cupboard', 'A0', 'Tủ bát', 'Toàn bát in hình mèo Mướp cười nửa miệng.', ['🪜', 'Thang gấp', 'Tủ cao quá, với không tới. Cần thứ gì đó để leo lên.']),
      spot('photo', 'A1', 'Ảnh mèo Mướp', 'Tấm ảnh nhân viên của tháng. Tháng nào cũng là Mướp.'),
      spot('jar', 'A3', 'Hũ bánh quy', 'Chỉ còn vụn bánh và một lời xin lỗi viết bằng chân.', ['🧤', 'Găng tay nhám', 'Nắp hũ dính mật ong trơn tuột. Cần thứ gì đó để vặn cho chắc.']),
      spot('fridge', 'B0', 'Tủ lạnh', 'Có mười hai hộp pa-tê và nửa quả chanh.', ['💨', 'Máy sấy tóc', 'Cửa tủ đóng băng cứng ngắc. Cần hơi nóng.']),
      spot('safe', 'B1', 'Két cá khô', 'Két chống trộm loại xịn, chỉ để cất cá khô.', ['🔑', 'Chìa khóa hình cá', 'Ổ khóa có hình con cá. Cần chìa thật khớp.']),
      spot('bread', 'B3', 'Hộp bánh mì', 'Bánh mì cứng tới mức dùng làm búa được.', ['🔪', 'Dao cắt bánh', 'Hộp quấn kín bằng dây thừng. Cần thứ gì đó để cắt.']),
      spot('oven', 'C0', 'Lò nướng', 'Một chiếc bánh cháy đen có cắm nến sinh nhật.', ['🔧', 'Cờ lê', 'Tay nắm lò lỏng ốc, kéo không ra. Cần đồ siết ốc.']),
      spot('pot', 'C1', 'Nồi súp', 'Súp cà rốt. Củ cà rốt nhìn lại bạn.'),
      spot('rice', 'C3', 'Thùng gạo', 'Gạo, gạo và một chú gián đang tập yoga.', ['🧲', 'Nam châm to', 'Chốt sắt rơi tuột vào trong. Cần thứ gì đó hút nó ra.']),
      spot('plant', 'D0', 'Chậu hành', 'Hành xanh tốt. Bạn hơi cay mắt.'),
      spot('rug', 'D1', 'Tấm thảm', 'Dưới thảm là bụi, và một đồng xu từ năm ngoái.'),
      spot('trash', 'D2', 'Thùng rác', 'Vỏ chuối, vỏ chuối và thêm một vỏ chuối.')
    ]
  },
  {
    id: 'lab', icon: '🦆', name: 'Phòng thí nghiệm giáo sư Vịt', short: 'Giáo sư Vịt', door: 1, host: 'D0',
    story: 'Giáo sư Vịt vừa bấm nhầm nút tự khóa cửa. Hãy ra ngoài trước khi cả phòng ngập bong bóng xà phòng!',
    talk: ['Quạc! Theo tính toán thì bạn đứng nhầm chỗ rồi.', 'Tôi có ba bằng tiến sĩ, cả ba đều về bánh mì.', 'Đừng bấm nút đỏ. Mà nút nào cũng đỏ cả.'],
    symbols: ['🧪', '🧬', '🔬', '💊', '🧲', '🔋', '💡', '🌡️', '⚗️', '🧫'], decor: ['🐤', '🎈', '🍀', '🐌', '🍞'],
    junk: ['🩴', 'Dép tổ ong'],
    spots: [
      spot('board', 'A0', 'Bảng công thức', 'Vịt + bánh mì = vịt vui. Công thức đã được kiểm chứng.'),
      spot('tubes', 'A1', 'Kệ ống nghiệm', 'Ống xanh, ống đỏ và một ống trà sữa.'),
      spot('cabinet', 'A2', 'Tủ hóa chất', 'Lọ dán nhãn "Nguy hiểm: rất chua". Là giấm.', ['🥽', 'Kính bảo hộ', 'Trong tủ sáng chói cả mắt. Cần đồ che mắt.']),
      spot('bubble', 'A3', 'Máy tạo bong bóng', 'Máy thổi ra một bong bóng hình con vịt.', ['🧼', 'Bánh xà phòng', 'Máy kêu "hết xà phòng" và không chịu mở nắp.']),
      spot('computer', 'B0', 'Máy tính', 'Màn hình chờ là một con vịt bơi ngang.', ['🐁', 'Con chuột máy tính', 'Thiếu chuột nên không bấm được gì.']),
      spot('egg', 'B2', 'Lò ấp trứng', 'Quả trứng hé vỏ, nhìn bạn rồi đóng lại.', ['🔥', 'Túi sưởi', 'Lò báo "quá lạnh, không mở". Cần thứ gì ấm.']),
      spot('scope', 'B3', 'Hộp kính hiển vi', 'Vi khuẩn trên kính đang vẫy tay chào.', ['🪛', 'Tua vít', 'Hộp bắt bốn con vít. Cần đồ vặn.']),
      spot('locker', 'C0', 'Tủ áo blouse', 'Mười chiếc áo blouse cỡ con vịt.', ['🔑', 'Chìa khóa gắn lông vịt', 'Ổ khóa nhỏ xíu, có dính lông vịt.']),
      spot('robot', 'C2', 'Robot lau nhà', 'Robot nói: "Xin nhấc chân lên ạ."', ['🔋', 'Cục pin dự phòng', 'Robot hết pin, nằm im giữ khư khư cái hộp.']),
      spot('globe', 'C3', 'Quả địa cầu', 'Giáo sư đã đánh dấu mọi hồ nước trên thế giới.'),
      spot('tub', 'D1', 'Bồn tắm vịt', 'Nước còn ấm. Có mười con vịt cao su.'),
      spot('books', 'D3', 'Chồng sách', '"Lịch sử cái ao", tập 1 đến tập 47.')
    ]
  },
  {
    id: 'ma', icon: '👻', name: 'Lâu đài con ma nhút nhát', short: 'Lâu đài ma', door: 2, host: 'A3',
    story: 'Con ma sợ người lạ nên khóa hết cửa lại. Giải mã để đi ra thật nhẹ nhàng, kẻo nó giật mình!',
    talk: ['Hú... à nhầm, xin chào.', 'Bạn đừng hù tôi nhé, tôi yếu tim lắm.', 'Tôi chết rồi nhưng vẫn ngại nói chuyện.'],
    symbols: ['🦇', '🌙', '🕯️', '🗝️', '🍬', '🧹', '🎩', '💀', '🧣', '🔔'], decor: ['🕷️', '🍁', '🐸', '🦉', '🧅'],
    junk: ['🪥', 'Bàn chải của ma'],
    spots: [
      spot('portrait', 'A0', 'Chân dung cụ cố', 'Cụ cố đảo mắt theo bạn, rồi ngượng nhìn đi chỗ khác.'),
      spot('web', 'A1', 'Mạng nhện', 'Nhện để lại lời nhắn: "Đang nghỉ trưa".'),
      spot('candles', 'A2', 'Giá nến', 'Nến thơm mùi bạc hà. Ma cũng thích thư giãn.'),
      spot('wardrobe', 'B0', 'Tủ áo choàng', 'Ba mươi tấm khăn trải giường, tấm nào cũng khoét hai mắt.', ['✂️', 'Kéo tỉa lông', 'Lông áo choàng kẹt cứng cánh tủ. Cần đồ cắt bớt lông.']),
      spot('music', 'B1', 'Hộp nhạc', 'Hộp nhạc chơi bài "Chúc bé ngủ ngon".', ['🗝️', 'Chìa lên dây cót', 'Hộp nhạc hết cót nên không bật nắp.']),
      spot('armor', 'B3', 'Áo giáp', 'Bên trong áo giáp là một con mèo đang ngủ.', ['🛢️', 'Lọ dầu chống gỉ', 'Khớp giáp gỉ sét, kéo không nhúc nhích.']),
      spot('fire', 'C0', 'Lò sưởi', 'Ông già Noel từng kẹt ở đây hai tiếng.', ['🪣', 'Xô nước', 'Lửa đang cháy to, không thò tay vào được.']),
      spot('piano', 'C1', 'Đàn piano', 'Phím nào cũng kêu "hú".', ['🎼', 'Bản nhạc ru', 'Đàn chỉ mở nắp khi nghe đúng bài. Cần một bản nhạc.']),
      spot('coffin', 'C3', 'Quan tài êm ái', 'Có gối ôm, chăn bông và ổ cắm sạc.', ['🪶', 'Lông vũ cù lét', 'Nắp quan tài khép chặt, bên trong có tiếng cười khúc khích.']),
      spot('chest', 'D0', 'Rương cổ', 'Kho báu là bộ sưu tập nút áo.', ['🔨', 'Búa gỗ', 'Bản lề rương kẹt cứng, cần gõ nhẹ vài cái.']),
      spot('cauldron', 'D1', 'Vạc nước gội đầu', 'Sủi bọt hương bưởi. Ma không có tóc nhưng vẫn gội.'),
      spot('pumpkin', 'D3', 'Quả bí ngô', 'Bí ngô nháy mắt. Chắc do gió.')
    ]
  },
  {
    id: 'tau', icon: '🐔', name: 'Phi thuyền gà không gian', short: 'Phi thuyền gà', door: 1, host: 'D2',
    story: 'Thuyền trưởng Gà ngồi đè lên bảng điều khiển và khóa cửa khoang. Giải mã để kịp đáp xuống hành tinh Thóc!',
    talk: ['Cục tác! Độ cao: rất cao.', 'Tôi bay bằng niềm tin và ba hạt bắp.', 'Nhiệm vụ của ta: tìm con giun đầu tiên ngoài vũ trụ.'],
    symbols: ['🚀', '🪐', '🌟', '👽', '🛸', '☄️', '🌍', '📡', '🌽', '🛰️'], decor: ['🐣', '🐞', '🌻', '🥜', '🧊'],
    junk: ['🪀', 'Con quay không trọng lực'],
    spots: [
      spot('window', 'A0', 'Ô cửa sổ', 'Ngoài kia có một ngôi sao hình cái đùi gà.'),
      spot('console', 'A1', 'Bàn điều khiển', 'Có nút "Gáy khẩn cấp". Bạn cố không bấm.', ['🎧', 'Tai nghe phi công', 'Bảng nói bé quá, nghe không ra. Cần thứ để nghe.']),
      spot('poster', 'A2', 'Áp phích', '"Gà đầu tiên lên Mặt Trăng, chỉ vì lỡ chân."'),
      spot('eggs', 'A3', 'Tủ trứng vàng', 'Quả trứng dán nhãn "Đừng ấp".', ['🎫', 'Thẻ thuyền phó', 'Máy quét đòi thẻ của phi hành đoàn.']),
      spot('tea', 'B0', 'Máy pha trà sao', 'Trà vị thiên thạch, hơi sạn.', ['☕', 'Cốc không đổ', 'Máy không mở nếu chưa có cốc đặt vào.']),
      spot('pod', 'B2', 'Khoang ngủ', 'Gối có in hình bắp. Có người vừa ngáy.', ['⏰', 'Đồng hồ báo thức', 'Có con gà đang ngủ say, chắn hết cửa khoang.']),
      spot('suit', 'B3', 'Tủ đồ phi hành', 'Mũ bảo hiểm có chỗ chừa cho mào.', ['🧴', 'Dầu bôi khóa kéo', 'Khóa kéo kẹt cứng. Cần thứ gì trơn trơn.']),
      spot('reactor', 'C0', 'Lò phản ứng bắp', 'Lò chạy bằng bắp rang. Thơm cả tàu.', ['🌽', 'Bắp năng lượng', 'Lò hết nhiên liệu nên khóa nắp.']),
      spot('alien', 'C2', 'Cây ngoài hành tinh', 'Cây vẫy lá chào, rồi xin một ít nước.'),
      spot('cargo', 'C3', 'Thùng hàng', 'Hai tấn thóc và một lá thư tình.', ['🪓', 'Xà beng mini', 'Nắp thùng đóng đinh. Cần thứ gì đó để bẩy.']),
      spot('nest', 'D0', 'Ổ rơm lơ lửng', 'Ổ rơm bay lên bay xuống nhè nhẹ.'),
      spot('toolbox', 'D3', 'Hộp đồ nghề', 'Chỉ toàn băng keo. Phi thuyền cũng toàn băng keo.')
    ]
  }
]
const rows = { A: 85, B: 218, C: 367, D: 530 }, cols = [80, 227, 373, 520]
export const place = at => [cols[at[1]], rows[at[0]]]
export const doorX = theme => cols[themes[theme].door]
// Chỗ trống giữa các hàng đồ vật để dán hình nhỏ, chừa phần khung cửa.
export const anchors = theme => [152, 285, 450].flatMap(y => [40, 127, 213, 300, 387, 473, 560].map(x => [x, y]))
  .filter(([x, y]) => y === 152 || y === 450 || Math.abs(x - doorX(theme)) > 72)
