// Mỗi dòng: gợi ý / các mảnh hình ngăn bởi dấu | / đáp án khác được chấp nhận (nếu có).
// Mỗi mảnh là "hình tiếng", ghép các tiếng lại ra đáp án. Hình "…" là tiếng người chơi tự suy ra.
// Thứ tự dòng cũng là số câu trên màn vượt ải: chỉ thêm vào cuối mỗi bậc để không lệch tiến trình đã lưu.
const easy = `
Phương tiện chạy trên đường ray / 🚗 xe|🔥 lửa
Loài vật thông minh ở biển, hay cứu người / 🐟 cá|🐷 heo
Sinh vật biển nhỏ xíu, con đực mang thai / 🐟 cá|🐴 ngựa
Loài vật to nhất đại dương / 🐟 cá|🐘 voi
Vệt sáng có đuôi dài trên bầu trời đêm / ⭐ sao|🧹 chổi
Con vật năm cánh nằm trên cát / ⭐ sao|🌊 biển
Những cục băng rơi xuống từ trời / 🌧️ mưa|🪨 đá
Ngọn núi biết phun trào / ⛰️ núi|🔥 lửa
Nơi bầu trời gặp mặt đất / 🦶 chân|🌤️ trời
Ô tô nào cũng có ít nhất bốn cái / 🍰 bánh|🚗 xe
Món đồ trang sức / 🌸 hoa|👂 tai
Chảy ra khi bạn khóc / 💧 nước|👁️ mắt
Mọc đầu tiên khi còn bé rồi sẽ rụng / 🦷 răng|🥛 sữa
Hai chiếc răng to ở giữa hàm / 🦷 răng|🚪 cửa
Trẻ em đắp vào mùa đông / 🧍 người|❄️ tuyết
Siêu anh hùng biết phóng tơ / 🧍 người|🕷️ nhện
Nàng tiên có đuôi trong truyện cổ tích / 🧍 người|🐟 cá
Nơi bán truyện và vở / 🏠 nhà|📚 sách
Thức uống hay có trân châu / 🍵 trà|🥛 sữa
Con vật cho ta sữa / 🐄 bò|🥛 sữa
Vật phát sáng treo trên trần nhà / ⚽ bóng|💡 đèn
Môn thể thao ném bóng vào lưới trên cao / ⚽ bóng|🧺 rổ
Chuyến đi của đôi vợ chồng mới cưới / 🌙 trăng|🍯 mật
Thứ ngọt lấy từ tổ / 🍯 mật|🐝 ong
Quả xanh, giòn, hay thái lát ăn sống / 🍉 dưa|🐭 chuột
Rau cuộn tròn nhiều lớp / 🌽 bắp|🥬 cải
Món ăn liền trong gói, chỉ cần nước sôi / 🍜 mì|🦐 tôm
Vật thể sáng nhất ban đêm / 😀 mặt|🌙 trăng
Phần sắc bén nhất của con dao / 👅 lưỡi|🔪 dao
Đốt rất đau, thân màu đỏ / 🐜 kiến|🔥 lửa
Môn chơi có vợt và quả cầu / 🌉 cầu|🪶 lông
Môn cờ 64 ô / 🚩 cờ|👑 vua
Con vật đen trắng, thích ăn tre / 🐻 gấu|🎋 trúc
Loài cá cảnh nuôi trong bể kính / 🐟 cá|🥇 vàng
Thấy nó thì phải dừng xe / 💡 đèn|🔴 đỏ
Mặc vào khi trời đổ mưa / 👕 áo|🌧️ mưa
Mở ra cho gió vào phòng / 🚪 cửa|📓 sổ
Đồ trang trí kêu leng keng trước hiên / 🔔 chuông|💨 gió
Xịt lên người cho thơm / 💧 nước|🌸 hoa
Bỏ vào cốc cho mát / 💧 nước|🪨 đá
`
const medium = `
Nhiều vệt sáng rơi cùng lúc trên trời đêm / 🌧️ mưa|⭐ sao|🧊 băng
Khớp xương nhô ra gần bàn chân / 👁️ mắt|🐟 cá|🦶 chân
Loài bánh dân dã cuộn tròn nhiều lớp / 🍰 bánh|👂 tai|🐷 heo
Loài cá tròn dẹt khổng lồ / 🐟 cá|😀 mặt|🌤️ trời
Dùng hai lần mỗi ngày trong phòng tắm / 🍦 kem|👊 đánh|🦷 răng
Loài rắn độc biết phình cổ / 🐍 rắn|🐯 hổ|🎒 mang
Thức uống nóng béo ngậy, đặc sản Hà Nội / ☕ cà phê|🥚 trứng
Vật để bàn báo giờ / 🪙 đồng|🏞️ hồ
Nơi gửi tiền / 🏠 nhà|🧊 băng
Nơi xem kịch và nghe opera / 🏠 nhà|🎤 hát
Loài hoa tím nở trên mặt ao / 🌸 hoa|🔫 súng
Hoa trắng muốt, hình như nhạc cụ / 🌸 hoa|… loa|🎺 kèn
Cánh mỏng, hay trồng thành giàn trước cổng / 🌸 hoa|📄 giấy
Hà Nội thơm nồng mùi hoa này mỗi mùa thu / 🌸 hoa|🥛 sữa
Mua rồi chờ chiều dò kết quả / 🎫 vé|🔢 số
Giấy tờ quý của chủ nhà đất / 📓 sổ|🔴 đỏ
Xuất hiện trong nhà hoang và truyện kinh dị / ⚽ bóng|👻 ma
Loài cá mõm dài và nhọn / 🐟 cá|🗡️ kiếm
Kẹo dẻo, người bán vừa rao vừa kéo / 🍬 kẹo|✂️ kéo
Rau xay thành nước uống mát / 🥬 rau|👩 má
Giữ dữ liệu của máy bay / 📦 hộp|⚫ đen
Nốt nhỏ hay mọc trên mặt tuổi dậy thì / 🥚 trứng|🐟 cá
Dụng cụ để bấm và di trên bàn làm việc / 🐭 chuột|💻 máy tính
Phần thịt phía sau cẳng chân / 🌽 bắp|🦶 chân
Dụng cụ răng cưa để xẻ gỗ / 👅 lưỡi|🪚 cưa
Rất khỏe / 💪 khỏe|≈ như|🐘 voi
Rất nhanh / 🏃 nhanh|≈ như|⚡ chớp
Rất chậm / 🚶 chậm|≈ như|🐢 rùa
Khóc rất nhiều / 😭 khóc|≈ như|🌧️ mưa
Mặt mày hớn hở / 😄 vui|≈ như|🧧 tết
Thái độ rất hờ hững / 🥶 lạnh|≈ như|💵 tiền
Không hé nửa lời / 🤐 câm|≈ như|🦪 hến
Lặp lại lời người khác mà không hiểu / 💬 nói|≈ như|🦜 vẹt / như vẹt
Hai bên suốt ngày cãi nhau / ≈ như|🐶 chó|🤼 với|🐱 mèo
Được ở đúng môi trường của mình / ≈ như|🐟 cá|🤝 gặp|💧 nước
Đừng lãng phí từng phút / ⏰ thời gian|= là|🥇 vàng
Có lúc không nên nói gì cả / 🤫 im lặng|= là|🥇 vàng
Khóc mà không thật lòng / 💧 nước|👁️ mắt|🐊 cá sấu
Nhiều màu vắt ngang trời sau cơn mưa / 7️⃣ bảy|🎨 sắc|🌈 cầu vồng
Trò chơi dân gian nối đuôi nhau / 🐉 rồng|🐍 rắn|⬆️ lên|☁️ mây
`
const hard = `
Hiểu biết hạn hẹp mà tưởng mình tài giỏi / 🐸 ếch|🪑 ngồi|⬇️ đáy|🕳️ giếng
Nói điều hay cho người không hiểu / 🎸 đàn|🎶 gảy|👂 tai|🐃 trâu
Làm lướt qua, không kỹ càng / 🐎 cưỡi ngựa|👀 xem|🌸 hoa
Dạy bảo bao nhiêu cũng không ngấm / 💧 nước|🚿 đổ|🗣️ đầu|🦆 vịt
Gặp may rơi đúng chỗ sung sướng / 🐭 chuột|⬇️ sa|🏺 chĩnh|🍚 gạo
Người cao quý ghé thăm nhà bình dân / 🐉 rồng|➡️ đến|🏠 nhà|🦐 tôm
Thả kẻ nguy hiểm về nơi nó mạnh nhất / 👐 thả|🐯 hổ|➡️ về|🌳 rừng / thả hổ về rừng xanh
Khoe tài trước người giỏi hơn / 💃 múa|🪓 rìu|➡️ qua|👁️ mắt|👷 thợ
Làm chuyện đang căng thẳng thêm tệ / 💦 đổ|🛢️ dầu|➡️ vào|🔥 lửa
Che chở kẻ sau này hại mình / 🍼 nuôi|🐝 ong|✋ tay|👕 áo
Làm một việc được hai cái lợi / 1️⃣ một|🏹 mũi tên|💥 trúng|2️⃣ hai|🎯 đích
Tìm một thứ gần như không thể thấy / 🔍 mò|🪡 kim|⬇️ đáy|🌊 bể / mò kim đáy biển
Kiên trì thì việc khó cũng xong / 💧 nước|🏃 chảy|🪨 đá|📉 mòn
Người cha một mình chăm con / 🐓 gà trống|🍼 nuôi|🐥 con
Lời chúc cho ca sinh nở bình an / 👩 mẹ|⭕ tròn|👶 con|🟦 vuông
Sự thật quá rõ ràng / 2️⃣ hai|5️⃣ năm|… rõ|🔟 mười
Đông người thì khó thống nhất / 9️⃣ chín|🧍 người|🔟 mười|💡 ý
Mạnh mẽ và xoay xở được nhiều việc / 3️⃣ ba|🗣️ đầu|6️⃣ sáu|✋ tay
Mọi người gặp nhau nói cho rõ / 3️⃣ ba|😀 mặt|1️⃣ một|💬 lời
Tận mắt chứng kiến mới chắc chắn / 💯 trăm|👂 nghe|≠ không bằng|1️⃣ một|👁️ thấy / trăm nghe không bằng mắt thấy
Kẻ mạnh chèn ép kẻ yếu / 🐋 cá lớn|😋 nuốt|🐟 cá bé
Gặp biến cố mới lộ kẻ giấu mặt / 🔥 cháy|🏠 nhà|➡️ ra|😀 mặt|🐭 chuột
Làm điều ác sẽ nhận hậu quả nặng hơn / 🌱 gieo|💨 gió|🌾 gặt|🌪️ bão
Biết ơn người làm ra thứ mình hưởng / 😋 ăn|🍎 quả|🤔 nhớ|🧍 kẻ|🌱 trồng|🌳 cây
Tích ít thành nhiều / 🐜 kiến|🎒 tha|⏳ lâu|➕ cũng|💯 đầy|… tổ / kiến tha lâu ngày đầy tổ / kiến tha lâu ngày cũng đầy tổ
Nhiều cái nhỏ gộp lại thành sức mạnh / 🤲 góp|💨 gió|➡️ thành|🌪️ bão
Tham vọng cao thì thất bại càng đau / 🧗 trèo|⬆️ cao|⬇️ ngã|🤕 đau
Mơ tưởng chuyện viển vông / 😴 nằm|💭 mơ|➡️ giữa|☀️ ban ngày
Trẻ con mà đòi dạy người lớn / 🥚 trứng|🎓 khôn|> hơn|🦆 vịt
Yếu mà chống lại kẻ quá mạnh / ✋ lấy|🥚 trứng|💥 chọi|🪨 đá / trứng chọi đá
Tham lam muốn được cả hai bên / 🎣 bắt|🐟 cá|2️⃣ hai|✋ tay
Không hài lòng với thứ mình đang có / 🧍 đứng|⛰️ núi|👇 này|👀 trông|🏔️ núi|👉 nọ
Hết giá trị lợi dụng thì vứt bỏ / ✊ vắt|🍋 chanh|🗑️ bỏ|🍌 vỏ
Mang thứ thừa đến nơi vốn có nhiều / 🚚 chở|🪵 củi|➡️ về|🌳 rừng
Vừa hao của vừa khổ thân / 💵 tiền|💸 mất|🤒 tật|🎒 mang
Lúc ở trên cao, lúc xuống rất thấp / ⬆️ lên|🐘 voi|⬇️ xuống|🐶 chó
Mở đầu rầm rộ, kết thúc chẳng ra gì / 🗣️ đầu|🐘 voi|🔚 đuôi|🐭 chuột
Vất vả ngoài đồng từ sáng tới khuya / 1️⃣ một|☀️ nắng|2️⃣ hai|🌫️ sương
Long đong, lận đận nhiều phen / 3️⃣ ba|⬇️ chìm|7️⃣ bảy|⬆️ nổi
Môi trường xung quanh ảnh hưởng đến ta / ➡️ gần|🦑 mực|= thì|⚫ đen|➡️ gần|💡 đèn|= thì|✨ rạng / gần mực thì đen gần đèn thì sáng
`

// Cảnh vẽ thay cho hàng hình rời. Khung 320 × 180, mỗi hình: [ký hiệu, x, y, cỡ, xoay].
// Kẻ nền: nước (y bắt đầu), đất, giếng, dây.
const scenes = {
  'ếch ngồi đáy giếng': { ground: 60, well: true, items: [['☁️', 60, 32, 34], ['🌳', 45, 62, 40], ['🐸', 160, 146, 40], ['🌤️', 262, 30, 36]] },
  'nước đổ đầu vịt': { water: 140, items: [['🚿', 150, 34, 56], ['💧', 142, 72, 20], ['💧', 166, 84, 20], ['🦆', 160, 122, 66]] },
  'mò kim đáy bể': { water: 34, items: [['🚤', 70, 28, 34], ['🤿', 160, 86, 42], ['🐠', 260, 82, 28], ['🐙', 48, 118, 30], ['🪡', 232, 158, 22]] },
  'cá lớn nuốt cá bé': { water: 0, items: [['🐋', 220, 92, 120], ['🐟', 112, 96, 40], ['🐟', 46, 92, 18]] },
  'ba chìm bảy nổi': { water: 90, text: true, items: [['7', 160, 68, 60], ['3', 160, 146, 60], ['🌤️', 280, 30, 32]] },
  'đứng núi này trông núi nọ': { ground: 150, items: [['⛰️', 74, 110, 110], ['🏔️', 250, 106, 120], ['🧍', 74, 38, 40], ['👀', 108, 24, 24]] },
  'bắt cá hai tay': { water: 128, items: [['🧍', 160, 92, 110], ['🐟', 92, 88, 44], ['🐟', 228, 88, 44], ['✋', 122, 88, 26], ['✋', 198, 88, 26]] },
  'lấy trứng chọi đá': { ground: 146, items: [['🪨', 230, 116, 90], ['🥚', 120, 92, 40, -20], ['💥', 172, 94, 46], ['🤾', 48, 116, 60]] },
  'chuột sa chĩnh gạo': { ground: 150, items: [['🐀', 160, 34, 46, 90], ['⬇️', 204, 40, 24], ['🏺', 160, 122, 88], ['🍚', 160, 84, 34]] },
  'thả hổ về rừng': { ground: 130, items: [['👐', 38, 104, 44], ['🐅', 118, 116, 64], ['➡️', 186, 106, 30], ['🌳', 236, 92, 80], ['🌲', 286, 98, 76]] }
}

// Máy chủ gửi cảnh bằng số, không gửi tên vì tên chính là đáp án.
export const sceneNames = Object.keys(scenes)
export const sceneOf = n => scenes[sceneNames[n - 1]]
const packs = [['de', 'Dễ', easy], ['vua', 'Vừa', medium], ['kho', 'Khó', hard]]
export const levels = packs.map(([id, name]) => ({ id, name }))
export const puzzles = packs.flatMap(([level, , text]) => text.trim().split('\n').map((line, i) => {
  const [hint, art, ...also] = line.split(' / ')
  const parts = art.split('|').map(part => {
    const at = part.indexOf(' ')
    return { icon: part.slice(0, at), word: part.slice(at + 1) }
  })
  const answer = parts.map(p => p.word).join(' ')
  return { id: level + '-' + (i + 1), level, hint, parts, answer, also, scene: scenes[answer] ? sceneNames.indexOf(answer) + 1 : null }
}))
export const byId = new Map(puzzles.map(p => [p.id, p]))
