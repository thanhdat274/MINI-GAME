import { PUZZLES } from './puzzles.mjs'

// Từ thêm cho ô chữ mỗi ngày, gộp với từ của 8 chủ đề. Đáp án là chữ không dấu viết liền.
const extra = `
Sông Hồng|Con sông lớn chảy qua thủ đô Hà Nội
Cà Mau|Tỉnh có mũi đất ở cực Nam đất liền nước ta
Sa Pa|Thị trấn mù sương dưới chân Phan Xi Păng
Cần Thơ|Thành phố có chợ nổi Cái Răng
Nha Trang|Thành phố biển của tỉnh Khánh Hòa
Đà Lạt|Thành phố ngàn hoa trên cao nguyên Lâm Viên
Phú Quốc|Hòn đảo lớn nhất Việt Nam
Hồ Gươm|Hồ giữa Hà Nội gắn với chuyện trả gươm cho rùa thần
Con voi|Con vật to lớn có vòi dài và hai ngà
Con rùa|Con vật chậm chạp, mang mai trên lưng
Con ếch|Con vật nhảy trong đầm, kêu ộp ộp sau mưa
Hươu|Con vật có cặp sừng nhiều nhánh, chạy rất nhanh
Vịt|Con vật lông vàng lúc nhỏ, kêu cạp cạp
Cá mập|Loài cá dữ của biển, răng nhọn nhiều hàng
Bướm|Con vật có cánh sặc sỡ, lớn lên từ sâu
Kiến|Con vật nhỏ xíu, chăm chỉ tha mồi về tổ thành hàng
Đom đóm|Con vật nhỏ phát sáng trong đêm
Chó|Con vật giữ nhà, mừng chủ bằng cách vẫy đuôi
Cú mèo|Loài chim mắt tròn to, săn mồi ban đêm
Cua|Con vật tám cẳng hai càng, bò ngang cả ngày
Tôm|Con vật nước, nấu chín thì vỏ chuyển màu đỏ
Ốc|Con vật mang vỏ xoắn, người ta hay luộc với sả
Sen|Loài hoa gần bùn mà chẳng hôi tanh mùi bùn
Cúc|Loài hoa nhiều cánh, thường nở vào mùa thu
Phượng|Hoa đỏ nở rộ trên sân trường mùa hè
Tre|Cây nhiều đốt, Thánh Gióng nhổ lên đánh giặc
Lúa|Cây trồng ngoài ruộng cho ta hạt gạo
Dừa|Cây ven biển, quả có nước ngọt mát bên trong
Xoài|Quả chín vàng thơm, lúc xanh chấm muối ớt
Chuối|Quả cong, chín vàng, mọc thành nải thành buồng
Sầu riêng|Quả vỏ đầy gai, mùi rất nồng
Dưa hấu|Quả vỏ xanh ruột đỏ gắn với chuyện Mai An Tiêm
Cam|Quả cùng tên với một màu sắc
Khế|Quả cắt ngang thành hình ngôi sao, chim ăn rồi trả vàng
Nho|Quả mọc thành chùm, dùng làm rượu vang
Chanh|Quả nhỏ rất chua, vắt vào nước chấm
Ớt|Quả nhỏ mà cay
Gạo|Hạt trắng nấu thành cơm
Muối|Gia vị mặn làm từ nước biển
Đường|Gia vị ngọt làm từ mía
Trứng|Thứ gà mái đẻ ra, bác hay luộc đều ngon
Xôi|Món làm từ gạo nếp đồ chín
Nem|Món cuốn rán giòn mà người miền Nam gọi là chả giò
Bún chả|Món Hà Nội gồm bún ăn cùng thịt nướng than hoa
Cao lầu|Món mì đặc sản của Hội An
Trà đá|Thức uống mát lạnh, rẻ tiền ở quán vỉa hè
Cà phê|Thức uống từ hạt rang xay, có loại sữa đá
Áo dài|Trang phục truyền thống của phụ nữ Việt Nam
Nón lá|Vật đội đầu hình chóp che mưa nắng
Giày|Vật mang ở chân, thường có dây buộc
Mũ|Vật đội lên đầu che nắng
Quạt|Đồ vật tạo ra gió mát
Đèn|Đồ vật thắp sáng căn phòng
Chổi|Đồ vật dùng để quét nhà
Bàn|Đồ vật có mặt phẳng và bốn chân, đi cùng ghế
Ghế|Đồ vật dùng để ngồi
Giường|Đồ vật trong phòng ngủ để nằm
Gương|Đồ vật soi vào thì thấy chính mình
Đồng hồ|Đồ vật có kim chỉ giờ
Chìa khóa|Vật nhỏ dùng để mở cửa
Bút chì|Đồ dùng để viết, viết sai thì tẩy được
Bảng|Nơi thầy cô viết phấn trong lớp
Vở|Tập giấy học sinh dùng để chép bài
Lịch|Vật treo tường cho biết hôm nay là ngày mấy
Xe đạp|Xe hai bánh chạy bằng sức chân
Máy bay|Phương tiện bay trên trời chở hành khách
Tàu hỏa|Phương tiện chạy trên đường ray
Thuyền|Phương tiện đi trên sông bằng buồm hoặc mái chèo
Cờ vua|Trò chơi trí tuệ trên bàn 64 ô
Ô ăn quan|Trò dân gian rải sỏi trên các ô vẽ dưới đất
Kéo co|Trò hai đội nắm một sợi dây, đội nào khỏe thì thắng
Diều|Đồ chơi giấy bay cao nhờ gió và sợi dây
Trống|Nhạc cụ gõ báo giờ vào lớp
Đàn bầu|Nhạc cụ Việt Nam chỉ có một dây
Sáo|Nhạc cụ thổi làm từ ống trúc
Chèo|Nghệ thuật sân khấu dân gian miền Bắc có nhân vật Thị Mầu
Múa rối|Nghệ thuật điều khiển con rối, có loại diễn trên nước
Lân|Con vật múa cùng ông Địa đêm Trung thu
Bác sĩ|Người khám và chữa bệnh
Giáo viên|Người dạy học ở trường
Nông dân|Người cày cấy trên đồng ruộng
Thợ may|Người cắt vải và khâu quần áo
Ca sĩ|Người hát trên sân khấu
Đầu bếp|Người nấu ăn trong nhà hàng
Mắt|Bộ phận dùng để nhìn
Tai|Bộ phận dùng để nghe
Mũi|Bộ phận dùng để ngửi
Răng|Bộ phận màu trắng trong miệng dùng để nhai
Tóc|Thứ mọc trên đầu, dài thì phải cắt
Tim|Bộ phận đập suốt đời trong lồng ngực
Biển|Vùng nước mặn mênh mông
Mây|Thứ trôi trên trời, đen lại là sắp mưa
Bão|Gió xoáy rất mạnh kèm mưa lớn, mỗi cơn có tên riêng
Sao|Đốm sáng lấp lánh trên trời đêm
Tuyết|Thứ trắng xóa rơi từ trời xuống ở xứ lạnh
Thác|Nơi dòng nước đổ từ trên cao xuống
Hang|Khoảng rỗng ăn sâu vào núi, Sơn Đoòng lớn nhất thế giới
Cát|Hạt nhỏ li ti trên bãi biển
Lửa|Thứ nóng và sáng, gặp nước thì tắt
Băng|Nước đông cứng lại khi rất lạnh
Mùa xuân|Mùa đầu tiên trong năm
Mùa đông|Mùa lạnh nhất trong năm
Tấm Cám|Truyện cổ tích có cô gái đánh rơi chiếc hài
Thạch Sanh|Chàng trai cổ tích đốn củi, giết chằn tinh
Lì xì|Tiền mừng tuổi đầu năm trong bao đỏ
Mứt|Món ngọt bày trong khay đãi khách ngày Tết
Cây nêu|Cây cao dựng trước sân để đuổi quỷ ngày Tết
Đèn lồng|Vật phát sáng trẻ em rước đêm Trung thu
`
const plain = text => text.replace(/[đĐ]/g, 'D').normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase()
const known = new Map()
for (const { display, clue } of PUZZLES.flatMap(p => p.entries)) known.set(plain(display), { answer: plain(display), display, clue })
for (const line of extra.trim().split('\n')) {
  const [display, clue] = line.split('|')
  if (!known.has(plain(display))) known.set(plain(display), { answer: plain(display), display, clue })
}
export const WORDS = [...known.values()]

export const SIZE = 9
const MOST = 10, FEWEST = 8

// Đặt được khi có chữ giao nhau, hai đầu để trống, không nằm sát cạnh và không đè dọc theo từ khác.
function fits(cells, word, row, col, down) {
  const at = (r, c) => cells[r]?.[c]
  const dr = down ? 1 : 0, dc = down ? 0 : 1, n = word.length
  if (row < 0 || col < 0 || row + dr * (n - 1) >= SIZE || col + dc * (n - 1) >= SIZE) return 0
  if (at(row - dr, col - dc) || at(row + dr * n, col + dc * n)) return 0
  let crossed = 0
  for (let i = 0; i < n; i++) {
    const r = row + dr * i, c = col + dc * i, letter = at(r, c)
    if (letter) { if (letter !== word[i] || i && at(r - dr, c - dc)) return 0; crossed++ }
    else if (at(r + dc, c + dr) || at(r - dc, c - dr)) return 0
  }
  return crossed < n ? crossed : 0
}

function build(words) {
  const cells = Array.from({ length: SIZE }, () => Array(SIZE).fill('')), entries = []
  const put = (word, row, col, down) => {
    for (let i = 0; i < word.answer.length; i++) cells[row + (down ? i : 0)][col + (down ? 0 : i)] = word.answer[i]
    entries.push({ ...word, row, col, dir: down ? 'down' : 'across' })
  }
  const first = words.find(w => w.answer.length >= 5 && w.answer.length <= SIZE)
  put(first, SIZE >> 1, (SIZE - first.answer.length) >> 1, false)
  // Từ chưa đặt được có thể vừa ở vòng sau, khi đã có thêm chữ để giao.
  for (let round = 0; round < 2; round++) for (const word of words) {
    if (entries.length >= MOST) break
    if (entries.some(e => e.answer === word.answer)) continue
    let best = null
    for (let row = 0; row < SIZE; row++) for (let col = 0; col < SIZE; col++) for (const down of [true, false]) {
      const crossed = fits(cells, word.answer, row, col, down)
      if (crossed > (best?.crossed || 0)) best = { crossed, row, col, down }
    }
    if (best) put(word, best.row, best.col, best.down)
  }
  return entries
}

// Mỗi ngày lấy một phần khác của kho từ nên vài ngày liền không gặp lại từ cũ.
export function dailyCrossword(day, shuffle) {
  const days = 5, share = Math.floor(WORDS.length / days)
  const order = shuffle([...WORDS], 'words' + Math.floor(day / days))
  const today = order.slice(day % days * share, (day % days + 1) * share)
  // Thử nhiều cách xếp, giữ bảng đủ từ và kín chữ nhất.
  let entries = [], best = 0
  for (let i = 0; i < 30; i++) {
    const words = shuffle([...today], 'board' + day + ':' + i)
    const next = build([...words.filter(w => w.answer.length > 4), ...words.filter(w => w.answer.length < 5)])
    const score = Math.min(next.length, FEWEST) * 100 + next.reduce((sum, e) => sum + e.answer.length, 0)
    if (score > best) { best = score; entries = next }
  }
  entries.sort((a, b) => a.row - b.row || a.col - b.col || (a.dir < b.dir ? -1 : 1))
  let num = 0, last = -1
  for (const e of entries) {
    const at = e.row * SIZE + e.col
    if (at !== last) { num++; last = at }
    e.num = num
  }
  return { size: SIZE, entries }
}
export const enough = puzzle => puzzle.entries.length >= FEWEST

// Chữ của từng ô theo thứ tự trái sang phải, trên xuống dưới. Ô đen là dấu chấm.
export function lettersOf({ size, entries }) {
  const out = Array(size * size).fill('.')
  for (const e of entries) for (let i = 0; i < e.answer.length; i++) out[(e.row + (e.dir === 'down' ? i : 0)) * size + e.col + (e.dir === 'down' ? 0 : i)] = e.answer[i]
  return out.join('')
}
