// 8 bộ ô chữ tiếng Việt thủ công, kiểm chứng khớp 100% tại mọi giao điểm.
// Mỗi ô dùng chữ cái cơ bản A-Z (không dấu); đáp án đầy đủ dấu hiển thị khi hoàn thành.

export const PUZZLES = [
  {
    id: 'am-thuc',
    title: 'Ẩm thực Việt',
    emoji: '🍜',
    size: 8,
    entries: [
      {
        num: 1,
        dir: 'across',
        row: 0,
        col: 0,
        answer: 'PHOBO',
        display: 'Phở bò',
        clue: 'Món nước trứ danh với bánh phở mềm, nước dùng xương và thịt bò',
      },
      {
        num: 2,
        dir: 'down',
        row: 0,
        col: 3,
        answer: 'BUNBO',
        display: 'Bún bò',
        clue: 'Món bún sợi to đậm vị sả ớt nổi tiếng xứ Huế',
      },
      {
        num: 3,
        dir: 'across',
        row: 2,
        col: 0,
        answer: 'MIEN',
        display: 'Miến',
        clue: 'Sợi trong làm từ tinh bột dong, hay nấu cùng gà hoặc lươn',
      },
      {
        num: 4,
        dir: 'down',
        row: 2,
        col: 6,
        answer: 'CHAGIO',
        display: 'Chả giò',
        clue: 'Món cuốn thịt, miến, mộc nhĩ chiên vàng giòn rụm',
      },
      {
        num: 5,
        dir: 'across',
        row: 4,
        col: 2,
        answer: 'COMGA',
        display: 'Cơm gà',
        clue: 'Cơm vàng óng ăn kèm thịt gà xé và đồ chua',
      },
      {
        num: 5,
        dir: 'down',
        row: 4,
        col: 2,
        answer: 'CHA',
        display: 'Chả',
        clue: 'Món giã nhuyễn từ thịt hoặc cá rồi chiên, hấp thơm ngon',
      },
      {
        num: 6,
        dir: 'across',
        row: 6,
        col: 1,
        answer: 'BANHMI',
        display: 'Bánh mì',
        clue: 'Ổ bánh vỏ giòn kẹp pate, thịt nguội và rau thơm nổi tiếng thế giới',
      },
    ],
  },
  {
    id: 'thien-nhien',
    title: 'Thiên nhiên',
    emoji: '🌿',
    size: 8,
    entries: [
      {
        num: 1,
        dir: 'across',
        row: 0,
        col: 1,
        answer: 'CAUVONG',
        display: 'Cầu vồng',
        clue: 'Vòng cung bảy sắc rực rỡ xuất hiện trên trời sau cơn mưa',
      },
      {
        num: 2,
        dir: 'down',
        row: 0,
        col: 6,
        answer: 'NUI',
        display: 'Núi',
        clue: 'Dạng địa hình nhô cao sừng sững trên mặt đất',
      },
      {
        num: 3,
        dir: 'across',
        row: 2,
        col: 0,
        answer: 'MATTROI',
        display: 'Mặt trời',
        clue: 'Ngôi sao tỏa ánh sáng và hơi ấm cho Trái Đất mỗi ngày',
      },
      {
        num: 3,
        dir: 'down',
        row: 2,
        col: 0,
        answer: 'MUA',
        display: 'Mưa',
        clue: 'Những hạt nước rơi từ mây xuống làm mát cây cối',
      },
      {
        num: 4,
        dir: 'down',
        row: 2,
        col: 2,
        answer: 'TRANG',
        display: 'Trăng',
        clue: 'Vầng sáng dịu êm trên bầu trời đêm, tròn nhất vào ngày rằm',
      },
      {
        num: 5,
        dir: 'down',
        row: 2,
        col: 4,
        answer: 'RUNG',
        display: 'Rừng',
        clue: 'Nơi bạt ngàn cây xanh, được ví như lá phổi của Trái Đất',
      },
      {
        num: 6,
        dir: 'down',
        row: 4,
        col: 6,
        answer: 'HOA',
        display: 'Hoa',
        clue: 'Bộ phận rực rỡ sắc hương của cây, thu hút ong bướm',
      },
      {
        num: 7,
        dir: 'across',
        row: 5,
        col: 4,
        answer: 'GIO',
        display: 'Gió',
        clue: 'Luồng không khí chuyển động làm lay động cành lá',
      },
    ],
  },
  {
    id: 'dia-danh',
    title: 'Địa danh',
    emoji: '🗺️',
    size: 9,
    entries: [
      {
        num: 1,
        dir: 'across',
        row: 0,
        col: 2,
        answer: 'HALONG',
        display: 'Hạ Long',
        clue: 'Vịnh biển kỳ quan thiên nhiên thế giới tại Quảng Ninh',
      },
      {
        num: 1,
        dir: 'down',
        row: 0,
        col: 2,
        answer: 'HANOI',
        display: 'Hà Nội',
        clue: 'Thủ đô nghìn năm văn hiến của Việt Nam',
      },
      {
        num: 2,
        dir: 'across',
        row: 2,
        col: 0,
        answer: 'VINH',
        display: 'Vinh',
        clue: 'Thành phố trung tâm của tỉnh Nghệ An',
      },
      {
        num: 3,
        dir: 'down',
        row: 2,
        col: 5,
        answer: 'DANANG',
        display: 'Đà Nẵng',
        clue: 'Thành phố biển miền Trung nổi tiếng với Cầu Rồng và Bà Nà',
      },
      {
        num: 4,
        dir: 'across',
        row: 4,
        col: 0,
        answer: 'SAIGON',
        display: 'Sài Gòn',
        clue: 'Tên gọi thân thương của Thành phố Hồ Chí Minh',
      },
      {
        num: 5,
        dir: 'across',
        row: 6,
        col: 1,
        answer: 'HOIAN',
        display: 'Hội An',
        clue: 'Phố cổ lung linh đèn lồng bên dòng sông Hoài',
      },
      {
        num: 5,
        dir: 'down',
        row: 6,
        col: 1,
        answer: 'HUE',
        display: 'Huế',
        clue: 'Cố đô mộng mơ bên dòng sông Hương và cầu Trường Tiền',
      },
    ],
  },
  {
    id: 'gia-dinh',
    title: 'Gia đình & Đời sống',
    emoji: '🏡',
    size: 9,
    entries: [
      {
        num: 1,
        dir: 'across',
        row: 0,
        col: 0,
        answer: 'GIADINH',
        display: 'Gia đình',
        clue: 'Tổ ấm yêu thương gắn kết các thành viên thân thiết nhất',
      },
      {
        num: 2,
        dir: 'down',
        row: 0,
        col: 2,
        answer: 'ANHEM',
        display: 'Anh em',
        clue: 'Những người con cùng chung cha mẹ, luôn đùm bọc lẫn nhau',
      },
      {
        num: 3,
        dir: 'down',
        row: 0,
        col: 5,
        answer: 'NHACUA',
        display: 'Nhà cửa',
        clue: 'Nơi che nắng che mưa và sinh hoạt hằng ngày của cả nhà',
      },
      {
        num: 4,
        dir: 'across',
        row: 2,
        col: 1,
        answer: 'CHA',
        display: 'Cha',
        clue: 'Người trụ cột vững chãi, cùng mẹ nuôi dưỡng con khôn lớn',
      },
      {
        num: 5,
        dir: 'down',
        row: 2,
        col: 7,
        answer: 'ONGBA',
        display: 'Ông bà',
        clue: 'Bậc sinh thành của bố mẹ, luôn hết lòng thương yêu cháu',
      },
      {
        num: 6,
        dir: 'across',
        row: 4,
        col: 0,
        answer: 'BOME',
        display: 'Bố mẹ',
        clue: 'Hai đấng sinh thành có công ơn trời biển với con cái',
      },
      {
        num: 6,
        dir: 'down',
        row: 4,
        col: 0,
        answer: 'BEP',
        display: 'Bếp',
        clue: 'Gian phòng giữ lửa và nấu những bữa cơm ấm cúng',
      },
      {
        num: 7,
        dir: 'across',
        row: 5,
        col: 4,
        answer: 'BANBE',
        display: 'Bạn bè',
        clue: 'Những người đồng hành, sẻ chia niềm vui trong cuộc sống',
      },
    ],
  },
  {
    id: 'dong-vat',
    title: 'Động vật',
    emoji: '🐾',
    size: 7,
    entries: [
      {
        num: 1,
        dir: 'across',
        row: 0,
        col: 0,
        answer: 'CAHEO',
        display: 'Cá heo',
        clue: 'Loài động vật biển thông minh, thân thiện và hay nhảy khỏi mặt nước',
      },
      {
        num: 1,
        dir: 'down',
        row: 0,
        col: 0,
        answer: 'CHIM',
        display: 'Chim',
        clue: 'Loài có cánh biết bay và hót líu lo trên cành cây',
      },
      {
        num: 2,
        dir: 'down',
        row: 0,
        col: 4,
        answer: 'ONG',
        display: 'Ong',
        clue: 'Loài côn trùng chăm chỉ hút mật hoa làm mật ngọt',
      },
      {
        num: 3,
        dir: 'down',
        row: 1,
        col: 6,
        answer: 'SUTU',
        display: 'Sư tử',
        clue: 'Loài thú uy nghi được mệnh danh là chúa tể thảo nguyên',
      },
      {
        num: 4,
        dir: 'across',
        row: 2,
        col: 4,
        answer: 'GAU',
        display: 'Gấu',
        clue: 'Loài thú to lớn có bộ lông dày, rất thích ăn mật ong',
      },
      {
        num: 5,
        dir: 'across',
        row: 3,
        col: 0,
        answer: 'MEO',
        display: 'Mèo',
        clue: 'Thú cưng kêu meo meo và rất giỏi bắt chuột',
      },
      {
        num: 6,
        dir: 'across',
        row: 4,
        col: 3,
        answer: 'TRAU',
        display: 'Trâu',
        clue: 'Người bạn quen thuộc của nhà nông trên đồng ruộng Việt Nam',
      },
      {
        num: 6,
        dir: 'down',
        row: 4,
        col: 3,
        answer: 'THO',
        display: 'Thỏ',
        clue: 'Con vật tai dài, chạy nhanh và thích ăn cà rốt',
      },
      {
        num: 7,
        dir: 'across',
        row: 6,
        col: 2,
        answer: 'VOI',
        display: 'Voi',
        clue: 'Loài thú trên cạn lớn nhất với chiếc vòi dài và đôi ngà trắng',
      },
    ],
  },
  {
    id: 'the-thao',
    title: 'Thể thao',
    emoji: '⚽',
    size: 9,
    entries: [
      {
        num: 1,
        dir: 'across',
        row: 0,
        col: 0,
        answer: 'CAULONG',
        display: 'Cầu lông',
        clue: 'Môn dùng vợt đánh quả cầu có lông qua lưới',
      },
      {
        num: 1,
        dir: 'down',
        row: 0,
        col: 0,
        answer: 'CHAYBO',
        display: 'Chạy bộ',
        clue: 'Môn rèn luyện sức bền đơn giản chỉ cần một đôi giày tốt',
      },
      {
        num: 2,
        dir: 'down',
        row: 0,
        col: 3,
        answer: 'LAN',
        display: 'Lặn',
        clue: 'Môn thể thao dưới nước khám phá lòng đại dương',
      },
      {
        num: 3,
        dir: 'down',
        row: 2,
        col: 7,
        answer: 'VOTHUAT',
        display: 'Võ thuật',
        clue: 'Môn rèn luyện thân thể và kỹ năng tự vệ như Vovinam, Taekwondo',
      },
      {
        num: 4,
        dir: 'across',
        row: 4,
        col: 0,
        answer: 'BONGDA',
        display: 'Bóng đá',
        clue: 'Môn thể thao vua với 11 cầu thủ mỗi đội trên sân cỏ',
      },
      {
        num: 5,
        dir: 'down',
        row: 4,
        col: 4,
        answer: 'DUAXE',
        display: 'Đua xe',
        clue: 'Môn thi đấu tốc độ đầy kịch tính trên đường đua',
      },
      {
        num: 6,
        dir: 'across',
        row: 6,
        col: 3,
        answer: 'DACAU',
        display: 'Đá cầu',
        clue: 'Môn dùng chân tâng và đá quả cầu qua lưới rất phổ biến ở sân trường',
      },
    ],
  },
  {
    id: 'hoc-duong',
    title: 'Học đường',
    emoji: '📚',
    size: 8,
    entries: [
      {
        num: 1,
        dir: 'across',
        row: 0,
        col: 0,
        answer: 'HOCSINH',
        display: 'Học sinh',
        clue: 'Những bạn nhỏ cắp sách tới trường mỗi ngày',
      },
      {
        num: 1,
        dir: 'down',
        row: 0,
        col: 0,
        answer: 'HOA',
        display: 'Hóa',
        clue: 'Môn khoa học tìm hiểu về các nguyên tố và phản ứng chất',
      },
      {
        num: 2,
        dir: 'down',
        row: 0,
        col: 3,
        answer: 'SACH',
        display: 'Sách',
        clue: 'Kho tàng tri thức gồm nhiều trang giấy in chữ và hình',
      },
      {
        num: 3,
        dir: 'across',
        row: 3,
        col: 2,
        answer: 'THUOC',
        display: 'Thước',
        clue: 'Dụng cụ học tập dùng để kẻ đường thẳng và đo độ dài',
      },
      {
        num: 3,
        dir: 'down',
        row: 3,
        col: 2,
        answer: 'TOAN',
        display: 'Toán',
        clue: 'Môn học với các con số, phép tính và hình học',
      },
      {
        num: 4,
        dir: 'down',
        row: 3,
        col: 6,
        answer: 'CAP',
        display: 'Cặp',
        clue: 'Đồ dùng đựng sách vở đeo trên vai khi đến lớp',
      },
      {
        num: 5,
        dir: 'across',
        row: 5,
        col: 1,
        answer: 'BAITAP',
        display: 'Bài tập',
        clue: 'Phần luyện tập thầy cô giao để ôn kiến thức sau giờ học',
      },
      {
        num: 6,
        dir: 'down',
        row: 5,
        col: 4,
        answer: 'THI',
        display: 'Thi',
        clue: 'Kỳ kiểm tra đánh giá kiến thức cuối kỳ hoặc cuối năm',
      },
      {
        num: 7,
        dir: 'across',
        row: 7,
        col: 3,
        answer: 'VIET',
        display: 'Viết',
        clue: 'Hành động ghi chép chữ lên trang vở bằng bút',
      },
    ],
  },
  {
    id: 'ngay-tet',
    title: 'Ngày Tết',
    emoji: '🧧',
    size: 9,
    entries: [
      {
        num: 1,
        dir: 'across',
        row: 0,
        col: 0,
        answer: 'BANHCHUNG',
        display: 'Bánh chưng',
        clue: 'Loại bánh vuông gói lá dong truyền thống ngày Tết miền Bắc',
      },
      {
        num: 1,
        dir: 'down',
        row: 0,
        col: 0,
        answer: 'BANHTET',
        display: 'Bánh tét',
        clue: 'Loại bánh hình trụ gói lá chuối quen thuộc dịp Tết miền Nam',
      },
      {
        num: 2,
        dir: 'down',
        row: 0,
        col: 3,
        answer: 'HOAMAI',
        display: 'Hoa mai',
        clue: 'Loài hoa năm cánh vàng rực báo hiệu mùa xuân phương Nam',
      },
      {
        num: 3,
        dir: 'down',
        row: 0,
        col: 8,
        answer: 'GIAOTHUA',
        display: 'Giao thừa',
        clue: 'Khoảnh khắc thiêng liêng chuyển giao giữa năm cũ và năm mới',
      },
      {
        num: 4,
        dir: 'across',
        row: 3,
        col: 5,
        answer: 'PHAO',
        display: 'Pháo',
        clue: 'Ánh sáng rực rỡ nở bung trên bầu trời đêm đón năm mới',
      },
      {
        num: 5,
        dir: 'down',
        row: 3,
        col: 6,
        answer: 'HOADAO',
        display: 'Hoa đào',
        clue: 'Loài hoa sắc hồng thắm không thể thiếu ngày Tết miền Bắc',
      },
      {
        num: 6,
        dir: 'across',
        row: 6,
        col: 0,
        answer: 'TET',
        display: 'Tết',
        clue: 'Dịp lễ lớn nhất trong năm để gia đình sum họp đón xuân',
      },
      {
        num: 7,
        dir: 'across',
        row: 8,
        col: 2,
        answer: 'CAUDOI',
        display: 'Câu đối',
        clue: 'Hai vế chữ viết trên giấy đỏ treo trang trí cầu may mắn đầu năm',
      },
    ],
  },
]

export function puzzleById(id) {
  return PUZZLES.find(p => p.id === id) || null
}

/**
 * Xây lưới từ bộ ô chữ và kiểm tra 0 xung đột chữ cái, đúng biên.
 */
export function buildGrid(puzzle) {
  const { size, entries } = puzzle
  const cells = Array.from({ length: size }, () => Array(size).fill(null))

  for (const entry of entries) {
    const word = String(entry.answer || '').toUpperCase()
    if (!/^[A-Z]+$/.test(word)) {
      throw new Error(`Invalid answer "${entry.answer}" in puzzle "${puzzle.id}"`)
    }
    const dr = entry.dir === 'down' ? 1 : 0
    const dc = entry.dir === 'across' ? 1 : 0
    if (dr === 0 && dc === 0) {
      throw new Error(`Invalid direction "${entry.dir}" in puzzle "${puzzle.id}"`)
    }

    for (let i = 0; i < word.length; i++) {
      const r = entry.row + dr * i
      const c = entry.col + dc * i
      if (r < 0 || r >= size || c < 0 || c >= size) {
        throw new Error(
          `Entry "${entry.answer}" out of bounds at (${r},${c}) in puzzle "${puzzle.id}"`
        )
      }
      const ch = word[i]
      const existing = cells[r][c]
      if (existing) {
        if (existing.letter !== ch) {
          throw new Error(
            `Letter conflict at (${r},${c}) in puzzle "${puzzle.id}": "${existing.letter}" vs "${ch}"`
          )
        }
        if (existing[entry.dir]) {
          throw new Error(
            `Overlapping ${entry.dir} entries at (${r},${c}) in puzzle "${puzzle.id}"`
          )
        }
        existing[entry.dir] = entry
      } else {
        cells[r][c] = {
          letter: ch,
          num: null,
          across: entry.dir === 'across' ? entry : null,
          down: entry.dir === 'down' ? entry : null,
        }
      }
    }

    const startCell = cells[entry.row][entry.col]
    if (startCell.num != null && startCell.num !== entry.num) {
      throw new Error(
        `Number mismatch at (${entry.row},${entry.col}) in puzzle "${puzzle.id}": ${startCell.num} vs ${entry.num}`
      )
    }
    startCell.num = entry.num
  }

  let letterCount = 0
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (cells[r][c]) letterCount++
    }
  }

  return { size, cells, entries, letterCount }
}
