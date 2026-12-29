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
Phương tiện đi trên trời / 💻 máy|🕊️ bay
Hành tinh màu đỏ, hàng xóm của ta / ⭐ sao|🔥 hỏa
Dùng để chụp hình / 💻 máy|🖼️ ảnh
Món ăn sáng quen thuộc, vỏ giòn, kẹp thịt / 🍰 bánh|🍜 mì
Đeo vào để thưởng thức nhạc một mình / 👂 tai|🎧 nghe
Người cận thị luôn mang theo / 👁️ mắt|🪟 kính
Trang phục truyền thống của Việt Nam / 👕 áo|📏 dài
Loài hoa có gai, hay tặng người yêu / 🌸 hoa|🩷 hồng
Nở rộ dịp Tết ở miền Bắc / 🌸 hoa|🍑 đào
Bơm hơi vào, buông tay là mất / ⚽ bóng|🕊️ bay
Môn thể thao vua / ⚽ bóng|🪨 đá
Đổ xúc xắc được sáu thì xuất quân / 🚩 cờ|🐟 cá|🐴 ngựa
Nơi ở của Tổng thống Mỹ / 🏠 nhà|⚪ trắng
Đập suốt đời trong lồng ngực / 🍎 trái|❤️ tim
Món trang sức đeo ở cổ tay / ⭕ vòng|✋ tay
Món lên men, mát và tốt cho bụng / 🥛 sữa|🍋 chua
Phương tiện hai bánh, không cần xăng / 🚗 xe|🦶 đạp
Giữ cho đồ ăn tươi lâu / 🗄️ tủ|🥶 lạnh
Thức uống giải khát có vị chua / 💧 nước|🍋 chanh
Thú biển to, hay nằm phơi nắng trên đá / 🦁 sư tử|🌊 biển
Phòng để nấu ăn / 🏠 nhà|🍳 bếp
Tấm chắn trong suốt, nhìn xuyên ra ngoài được / 🚪 cửa|🪟 kính
Thức uống vỉa hè mát lạnh, rất rẻ / 🍵 trà|🪨 đá
Cả tổ chỉ có một con, chuyên đẻ trứng / 🐝 ong|👑 chúa
Ở Đà Nẵng, được đôi bàn tay khổng lồ nâng lên / 🌉 cầu|🥇 vàng
Mặc vào mùa đông, mềm và rất ấm / 👕 áo|🪶 lông
Mọc buổi sáng, lặn buổi chiều / 😀 mặt|🌤️ trời
Chở khách trong thành phố, chạy trên ray, không xả khói / 🚢 tàu|⚡ điện
Cắm sạc là chạy, không cần xăng / 🚗 xe|⚡ điện
Phương tiện phổ biến nhất trên đường phố Việt Nam / 🚗 xe|💻 máy
Lọ Lem ngồi trên đó để đi dự tiệc / 🚗 xe|🐴 ngựa
Thức uống có ga, nhiều đường / 💧 nước|🍬 ngọt
Bật bình lên rồi chờ một lúc mới có để tắm / 💧 nước|🥵 nóng
Hay đem luộc hoặc muối, to hơn của gà / 🥚 trứng|🦆 vịt
Món cắm nến trong tiệc sinh nhật / 🍰 bánh|🍦 kem
Đặc sản chiên giòn bên Hồ Tây / 🍰 bánh|🦐 tôm
Món loãng, nóng, hay nấu cho người ốm / 🥣 cháo|🐔 gà
Thời tiết xấu đến mức học sinh được nghỉ học / 🌧️ mưa|🌪️ bão
Nằm giữa lá cờ Việt Nam / ⭐ sao|🥇 vàng
Món ăn nhanh vỏ giòn rụm / 🐔 gà|🍳 rán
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
Loài chim không biết bay, sống ở Nam Cực / 🐦 chim|🪽 cánh|✂️ cụt
Thức ăn quý trong tổ, dùng để dưỡng da / 🥛 sữa|🐝 ong|👑 chúa
Loại quả đầy gai, người mê người sợ / 😢 sầu|🔐 riêng
Cỗ máy có hình dáng giống ta / 🧍 người|💻 máy
Diễn viên nổi tiếng / ⭐ ngôi sao|⚡ điện|🖼️ ảnh
Tối om hoặc đậm màu hết mức / ⚫ đen|≈ như|🦑 mực
Nói về làn da của nàng Bạch Tuyết / ⚪ trắng|≈ như|❄️ tuyết
Khen nhan sắc của một cô gái / 💃 đẹp|≈ như|🧚 tiên
Lời nói êm tai hoặc món ăn nhiều đường / 🍬 ngọt|≈ như|🍯 mật
Đánh một giấc say, gọi mãi không dậy / 😴 ngủ|≈ như|🐷 heo / ngủ như lợn
Người chen chúc khắp nơi / 👥 đông|≈ như|🐜 kiến
Rất hay sợ hãi / 😨 nhát|≈ như|🐰 thỏ|👑 đế
Hung hăng, ai cũng sợ / 😡 dữ|≈ như|🐯 cọp / dữ như hổ
Trời hè oi bức hoặc tính khí dễ bốc / 🥵 nóng|≈ như|🔥 lửa
Đồ chơi năm cánh dịp rằm tháng Tám / 💡 đèn|👴 ông|⭐ sao
Thức uống vỉa hè nổi tiếng của Sài Gòn / ☕ cà phê|🥛 sữa|🪨 đá
Doraemon là nhân vật như thế nào / 🐱 mèo|💻 máy
Cuộc thi nấu ăn trên truyền hình / 👑 vua|🗣️ đầu|🍳 bếp
Râu trắng, áo đỏ, chuyên tặng quà / 👴 ông già|🎄 noel
Ngày mọi người được phép nói dối cho vui / 🐟 cá|📅 tháng|4️⃣ tư
Mọc muộn nhất và hay gây đau / 🦷 răng|🎓 khôn
Xắn lên khi chuẩn bị rửa bát / ✋ tay|👕 áo
Vèo một cái đã tới nơi / 🏃 nhanh|≈ như|💨 gió
Làm việc nặng cả ngày không biết mệt / 💪 khỏe|≈ như|🐃 trâu
Thái độ hoặc bàn tay không chút hơi ấm / 🥶 lạnh|≈ như|🧊 băng
Khung cảnh tuyệt vời, tưởng không có thật / 💃 đẹp|≈ như|💭 mơ
Gõ vào thì đau cả tay / 💪 cứng|≈ như|🪨 đá
Chỉ nhấm nháp vài miếng đã no / 😋 ăn|≈ như|🐱 mèo
Khen người có tấm lòng nhân hậu / 🍎 trái|❤️ tim|🥇 vàng
Gấp từ trang vở rồi phóng đi / 💻 máy|🕊️ bay|📄 giấy
Giải thưởng cho cầu thủ hay nhất năm / 🍎 quả|⚽ bóng|🥇 vàng
Trẻ con gọi vật sáng nhất ban ngày như thế / 👴 ông|😀 mặt|🌤️ trời
Nơi trồng rau giữ ấm quanh năm, vách trong suốt / 🏠 nhà|🪟 kính
Nghề thiết kế các tòa nhà / 🐜 kiến|🎋 trúc
Cặp tượng hay canh trước cổng / 🦁 sư tử|🪨 đá
Thức uống pha ra có màu đỏ sẫm / 🩷 hồng|🍵 trà
Đặc sản ngọt, phải trèo cây tìm tổ mới có / 🍯 mật|🐝 ong|🌳 rừng
Đêm rằm ra sân là thấy / 🌙 trăng|⭕ tròn
Hải sản chỉ phơi đúng một ngày, nướng lên rất thơm / 🦑 mực|1️⃣ một|☀️ nắng
Thứ được chấm trong cuộc thi hoa hậu / 🎨 sắc|💃 đẹp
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
Không hài lòng với thứ mình đang có / 🧍 đứng|⛰️ núi|👇 này|👀 trông|🏔️ núi|👈 nọ
Hết giá trị lợi dụng thì vứt bỏ / ✊ vắt|🍋 chanh|🗑️ bỏ|🍌 vỏ
Mang thứ thừa đến nơi vốn có nhiều / 🚚 chở|🪵 củi|➡️ về|🌳 rừng
Vừa hao của vừa khổ thân / 💵 tiền|💸 mất|🤒 tật|🎒 mang
Lúc ở trên cao, lúc xuống rất thấp / ⬆️ lên|🐘 voi|⬇️ xuống|🐶 chó
Mở đầu rầm rộ, kết thúc chẳng ra gì / 🗣️ đầu|🐘 voi|🔚 đuôi|🐭 chuột
Vất vả ngoài đồng từ sáng tới khuya / 1️⃣ một|☀️ nắng|2️⃣ hai|🌫️ sương
Long đong, lận đận nhiều phen / 3️⃣ ba|⬇️ chìm|7️⃣ bảy|⬆️ nổi
Môi trường xung quanh ảnh hưởng đến ta / ➡️ gần|🦑 mực|= thì|⚫ đen|➡️ gần|💡 đèn|= thì|✨ rạng / gần mực thì đen gần đèn thì sáng
Quảng cáo một đằng, giao hàng một nẻo / 📌 treo|🗣️ đầu|🐐 dê|💰 bán|🥩 thịt|🐶 chó
Kém cỏi mà gặp may bất ngờ / 🐱 mèo|🙈 mù|✋ vớ|🐟 cá|🍳 rán
Đã nghèo khó còn gặp thêm rủi ro / 🐶 chó|🦷 cắn|👕 áo|✂️ rách
Rước kẻ xấu về hại người thân / 🎒 cõng|🐍 rắn|🦷 cắn|🐔 gà|🏠 nhà
Bày thêm chuyện thừa thãi / 🖌️ vẽ|🐍 rắn|➕ thêm|🦶 chân
Hỏng việc rồi mới nghĩ tới đề phòng / 💸 mất|🐄 bò|🆕 mới|😟 lo|🔨 làm|🛖 chuồng
Ganh tị với người sướng hơn mình / 🐃 trâu|🪢 buộc|😡 ghét|🐃 trâu|😋 ăn
Đồng loại hoạn nạn thì ai cũng xót xa / 1️⃣ một|🐴 con ngựa|🤕 đau|👥 cả|🚢 tàu|🗑️ bỏ|🌿 cỏ
Một người xấu làm hỏng cả tập thể / 🐛 con sâu|🔨 làm|😢 rầu|🍲 nồi canh
Hại người rồi làm như mình vô can / 🤾 ném|🪨 đá|🫣 giấu|✋ tay
Có cái tốt rồi còn muốn cái tốt hơn / 🎁 được|🐘 voi|🤲 đòi|🧚 tiên
Biết một phần mà tưởng hiểu toàn bộ / 🔮 thầy bói|👀 xem|🐘 voi
Vẻ đẹp tuyệt trần của người con gái / 🐦 chim|⬇️ sa|🐟 cá|🤿 lặn
Lời nịnh nọt dễ hại người nghe / 🍯 mật|🍬 ngọt|💀 chết|🪰 ruồi
Rơi vào thế nguy, không thể chống đỡ / 🐟 cá|🛌 nằm|⬆️ trên|🔪 thớt
Khen nét chữ đẹp và mềm mại / 🐉 rồng|🕊️ bay|🦚 phượng|💃 múa
Vô ơn với người từng giúp mình / 😋 ăn|🥣 cháo|⚽ đá|🍚 bát
Chúc người đi xa mạnh khỏe, vượt gian khó / 🦶 chân|💪 cứng|🪨 đá|🧸 mềm
Lớp trước lui về, lớp trẻ nối tiếp / 🎋 tre|👴 già|🎍 măng|🌱 mọc
Đã ký tên thì phải chịu trách nhiệm / 🖊️ bút|⬇️ sa|🐔 gà|💀 chết
Đã mạnh lại còn được tiếp sức / 🐯 hổ|🌱 mọc|➕ thêm|🪽 cánh
Phát biểu oang oang, không giữ ý / 😋 ăn|… to|💬 nói|… lớn
Bỗng dưng có được, chẳng tốn công / ⬆️ trên|🌤️ trời|… rơi|⬇️ xuống
Đoàn kết thì làm được việc lớn / 3️⃣ ba|🌳 cây|🤝 chụm|… lại|➡️ nên|… hòn|⛰️ núi|⬆️ cao
Chỉ bọn côn đồ hung ác / 🗣️ đầu|🐃 trâu|😀 mặt|🐴 ngựa
Trông còn rất non nớt, trẻ con / 😀 mặt|… búng|➡️ ra|🥛 sữa
Đến sau thì chỉ còn phần kém hơn / 🐃 trâu|🚶 chậm|… uống|💧 nước|… đục
Mua bán sòng phẳng, trả ngay tại chỗ / 💵 tiền|🤝 trao|🥣 cháo|… múc
Cứ đẻ rồi sẽ có cách nuôi / 🌤️ trời|👶 sinh|🐘 voi|👶 sinh|🌿 cỏ
Tình thế nguy cấp, phải làm thật gấp / 💧 nước|🥵 sôi|🔥 lửa|🤕 bỏng / dầu sôi lửa bỏng
Ra ngoài nhiều thì mở mang hiểu biết / 🚶 đi|1️⃣ một|☀️ ngày|… đàng|📚 học|1️⃣ một|🧺 sàng|🎓 khôn
Dạy phải ý tứ khi vào mâm cơm / 😋 ăn|👀 trông|🍲 nồi|🪑 ngồi|👀 trông|➡️ hướng
Được hưởng thành quả thì biết ơn lớp người đi trước / … uống|💧 nước|🤔 nhớ|🏞️ nguồn
Người đủ đầy giúp đỡ người khó khăn / 🌿 lá|💪 lành|🤲 đùm|🌿 lá|✂️ rách
Nhường nhịn, không chấp nhặt chuyện nhỏ / 9️⃣ chín|🗑️ bỏ|🔨 làm|🔟 mười
Buôn bán lãi rất to / 1️⃣ một|💵 vốn|4️⃣ bốn|💰 lời
Khởi nghiệp mà không có đồng nào / 2️⃣ hai|… bàn|✋ tay|⚪ trắng
Khó khăn mới biết ai bản lĩnh / 🔥 lửa|🔍 thử|🥇 vàng|😭 gian nan|🔍 thử|💪 sức
Phát biểu phải kèm bằng cớ rõ ràng / 💬 nói|🤲 có|📚 sách|🗣️ mách|🤲 có|📄 chứng
Theo đuổi điều hão huyền, chẳng bao giờ được / 🔍 mò|🌙 trăng|⬇️ đáy|💧 nước
`

// Cảnh vẽ thay cho hàng hình rời. Khung 320 × 180, mỗi hình: [ký hiệu, x, y, cỡ, xoay].
// Kẻ nền: nước, đất, bàn (y bắt đầu), giếng, tờ giấy.
const scenes = {
  'ếch ngồi đáy giếng': { ground: 60, well: true, items: [['☁️', 60, 32, 34], ['🌳', 45, 62, 40], ['🐸', 160, 146, 40], ['🌤️', 262, 30, 36]] },
  'nước đổ đầu vịt': { water: 140, items: [['🚿', 150, 34, 56], ['💧', 142, 72, 20], ['💧', 166, 84, 20], ['🦆', 160, 122, 66]] },
  'mò kim đáy bể': { water: 34, items: [['🚤', 70, 28, 34], ['🤿', 160, 86, 42], ['🐠', 260, 82, 28], ['🐙', 48, 118, 30], ['🪡', 226, 152, 38]] },
  'cá lớn nuốt cá bé': { water: 0, items: [['🐋', 220, 92, 120], ['🐟', 112, 96, 40], ['🐟', 46, 92, 18]] },
  'ba chìm bảy nổi': { water: 90, text: true, items: [['7', 160, 68, 60], ['3', 160, 146, 60], ['🌤️', 280, 30, 32]] },
  'đứng núi này trông núi nọ': { ground: 150, items: [['⛰️', 74, 110, 110], ['🏔️', 250, 106, 120], ['🧍', 74, 38, 40], ['👀', 108, 24, 24]] },
  'bắt cá hai tay': { water: 128, items: [['🧍', 160, 92, 110], ['🐟', 92, 88, 44], ['🐟', 228, 88, 44], ['✋', 122, 88, 26], ['✋', 198, 88, 26]] },
  'lấy trứng chọi đá': { ground: 146, items: [['🪨', 230, 116, 90], ['🥚', 120, 92, 40, -20], ['💥', 172, 94, 46], ['🤾', 48, 116, 60]] },
  'chuột sa chĩnh gạo': { ground: 150, items: [['🐀', 160, 34, 46, 90], ['⬇️', 204, 40, 24], ['🏺', 160, 122, 88], ['🍚', 160, 84, 34]] },
  'thả hổ về rừng': { ground: 130, items: [['👐', 38, 104, 44], ['🐅', 118, 116, 64], ['➡️', 186, 106, 30], ['🌳', 236, 92, 80], ['🌲', 286, 98, 76]] },
  'đàn gảy tai trâu': { ground: 130, items: [['🐃', 92, 104, 110], ['🧍', 268, 104, 86], ['🎸', 238, 104, 52], ['🎵', 196, 58, 26], ['🎶', 160, 36, 28], ['🌤️', 292, 26, 32]] },
  'cưỡi ngựa xem hoa': { ground: 120, items: [['🏇', 210, 92, 100], ['💨', 284, 112, 34], ['👀', 142, 52, 26], ['🌷', 34, 128, 40], ['🌻', 74, 144, 44], ['🌷', 112, 134, 36], ['🌸', 150, 160, 26]] },
  'rồng đến nhà tôm': { water: 128, items: [['🐉', 236, 74, 110], ['🏠', 80, 88, 84], ['🦐', 80, 146, 44], ['➡️', 158, 96, 28, 180]] },
  'đổ dầu vào lửa': { ground: 148, items: [['🔥', 124, 112, 92], ['🛢️', 208, 46, 60, -60], ['💧', 168, 60, 20], ['💧', 154, 80, 20]] },
  'một mũi tên trúng hai đích': { ground: 150, items: [['🎯', 170, 90, 74], ['🎯', 262, 90, 74], ['🏹', 42, 92, 60, 45], ['➡️', 108, 90, 34], ['💥', 216, 90, 30]] },
  'gà trống nuôi con': { ground: 122, items: [['🐓', 104, 92, 110], ['🐥', 186, 134, 40], ['🐥', 230, 144, 40], ['🐥', 272, 132, 40], ['🍼', 170, 92, 28], ['🌤️', 284, 28, 34]] },
  'trèo cao ngã đau': { ground: 152, items: [['🏔️', 92, 90, 150], ['🧗', 72, 44, 44], ['⬇️', 196, 72, 40], ['🤕', 232, 138, 50], ['💥', 270, 150, 28]] },
  'nằm mơ giữa ban ngày': { ground: 120, items: [['☀️', 48, 36, 54], ['🛌', 150, 126, 90], ['💭', 236, 58, 90], ['💰', 236, 52, 34], ['💤', 180, 74, 28]] },
  'trứng khôn hơn vịt': { ground: 130, items: [['🥚', 90, 104, 80], ['🎓', 90, 56, 60], ['🦆', 228, 106, 90], ['❓', 268, 44, 30], ['💡', 140, 46, 32]] },
  'chở củi về rừng': { ground: 130, items: [['🛻', 226, 114, 84], ['🪵', 246, 84, 38], ['⬅️', 156, 110, 30], ['🌳', 42, 88, 84], ['🌲', 96, 92, 78]] },
  'lên voi xuống chó': { ground: 146, items: [['🐘', 84, 100, 110], ['⬆️', 84, 24, 32], ['🐕', 240, 124, 60], ['⬇️', 240, 70, 32], ['🧍', 160, 118, 54]] },
  'cháy nhà ra mặt chuột': { ground: 140, items: [['🏠', 128, 96, 110], ['🔥', 90, 58, 56], ['🔥', 164, 50, 64], ['🐭', 232, 138, 48], ['💨', 272, 150, 24]] },
  'kiến tha lâu cũng đầy tổ': { ground: 116, items: [['🐜', 40, 136, 30], ['🌾', 40, 114, 22], ['🐜', 96, 142, 30], ['🌾', 96, 120, 22], ['🐜', 152, 136, 30], ['🌾', 152, 114, 22], ['➡️', 200, 134, 24], ['🕳️', 262, 146, 80], ['🌾', 250, 128, 34], ['🌾', 274, 126, 38]] },
  'mèo mù vớ cá rán': { ground: 134, items: [['🐱', 90, 92, 92], ['🕶️', 90, 88, 60], ['🍳', 216, 122, 96], ['🐟', 206, 114, 46], ['✋', 154, 118, 30]] },
  'chó cắn áo rách': { ground: 134, items: [['🐕', 222, 108, 96], ['👕', 118, 92, 80], ['✂️', 118, 48, 30], ['💢', 172, 52, 28]] },
  'cõng rắn cắn gà nhà': { ground: 134, items: [['🧍', 56, 92, 90], ['🐍', 86, 70, 50], ['➡️', 134, 90, 28], ['🐔', 186, 126, 48], ['🏠', 262, 88, 92]] },
  'vẽ rắn thêm chân': { paper: true, items: [['🐍', 142, 84, 110], ['🦶', 112, 148, 28], ['🦶', 150, 148, 28], ['🦶', 188, 148, 28], ['🖌️', 244, 98, 60]] },
  'mất bò mới lo làm chuồng': { ground: 134, items: [['🐄', 54, 104, 64], ['💨', 100, 112, 26], ['🛖', 246, 88, 104], ['🔨', 186, 74, 34], ['😟', 164, 118, 44]] },
  'trâu buộc ghét trâu ăn': { ground: 128, items: [['🪵', 34, 116, 50, 90], ['🪢', 66, 112, 30], ['🐃', 112, 106, 76], ['😡', 124, 48, 32], ['🐃', 250, 106, 76], ['🌿', 194, 138, 34], ['😋', 262, 48, 32]] },
  'con sâu làm rầu nồi canh': { table: 132, items: [['🍲', 150, 100, 124], ['🐛', 146, 66, 40], ['😢', 268, 72, 54]] },
  'được voi đòi tiên': { ground: 138, items: [['🐘', 82, 104, 100], ['🧍', 168, 112, 64], ['💭', 246, 62, 110], ['🧚', 246, 54, 48]] },
  'thầy bói xem voi': { ground: 140, items: [['🐘', 160, 92, 130], ['🧍', 52, 118, 70], ['🕶️', 52, 91, 20], ['🧍', 274, 118, 70], ['🕶️', 274, 91, 20], ['❓', 52, 52, 24], ['❓', 274, 52, 24]] },
  'chim sa cá lặn': { water: 92, items: [['🐦', 108, 38, 48], ['⬇️', 156, 44, 28], ['🐟', 196, 134, 48], ['⬇️', 246, 134, 28], ['👸', 284, 44, 48]] },
  'mật ngọt chết ruồi': { table: 136, items: [['🍯', 138, 92, 110], ['🪰', 206, 66, 30], ['🪰', 226, 146, 34, 180], ['🪰', 262, 142, 34, 170], ['💀', 266, 96, 32]] },
  'cá nằm trên thớt': { table: 116, items: [['🐟', 142, 112, 84], ['🔪', 232, 62, 84], ['😨', 92, 48, 34]] },
  'tre già măng mọc': { ground: 136, items: [['🎋', 74, 82, 120], ['👴', 126, 40, 40], ['🎍', 196, 132, 46], ['🎍', 246, 138, 40], ['🌱', 288, 146, 30], ['☀️', 284, 30, 38]] },
  'bút sa gà chết': { paper: true, items: [['🖊️', 104, 74, 80], ['⬇️', 154, 60, 28], ['🐔', 226, 104, 70, 90], ['💀', 266, 48, 34]] }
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

// Ký hiệu chữ, không phải hình.
export const isSign = icon => /^[…≈=≠>]$/.test(icon)
export const iconsUsed = () => [...new Set([...puzzles.flatMap(p => p.parts.map(x => x.icon)), ...Object.values(scenes).flatMap(s => s.items.map(x => x[0]))])]
  .filter(icon => !isSign(icon) && !/^\d$/.test(icon))
