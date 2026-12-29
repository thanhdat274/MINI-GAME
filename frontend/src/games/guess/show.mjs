import { la, choi } from './words.mjs'
import { judge } from './rules.mjs'

export const fold = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('đ','d').replace(/\s/g,'')
const syllables = s => s.toLowerCase().normalize('NFC').split(/[^\p{L}\p{N}]+/u).filter(Boolean)
// Câu có nhắc tới từ này không, so theo từng tiếng: "chó" không bị coi là có "hồ".
// Bỏ dấu để lách vẫn bị bắt: từ nhiều tiếng xét từng tiếng, từ một tiếng chỉ xét khi cả câu gõ không dấu.
export function mentions(text, word) {
  const said = syllables(text), want = syllables(word)
  const bare = said.every(t => t === fold(t))
  const same = (t, w) => t === w || (want.length > 1 || bare) && t === fold(w)
  return said.some((t, i) => same(t, want.join('')) || want.every((w, k) => said[i + k] !== undefined && same(said[i + k], w)))
}
const parse = s => s.trim().split('\n').map(line => line.split('|'))
export const packs = {
  emoji: parse(`
đầu voi đuôi chuột|🐘 ➜ 🐭|Khởi đầu hoành tráng, kết thúc bé tí
cá gặp nước|🐟 🤝 💧|Gặp đúng môi trường thuận lợi
nước mắt cá sấu|💧 👁️ 🐊|Vờ thương xót
tiền mất tật mang|💸 🤒|Tốn tiền mà vẫn gặp họa
mưa bóng mây|🌦️ ☁️|Mưa thoáng qua khi trời còn nắng
nhanh như chớp|🏃 💨 ⚡|Tốc độ cực nhanh
ếch ngồi đáy giếng|🐸 🪑 🕳️|Tầm nhìn hạn hẹp
cơm gà|🍚 🐔|Đặc sản Hội An
bánh mì|🥖 🌾|Ổ giòn thường kẹp thịt
mắt kính/kính mắt|👁️ 👓|Đeo để nhìn rõ hơn
cầu vồng|🌉 🌈|Bảy sắc sau mưa
ong bướm|🐝 🦋|Hai loài mê hoa
đồng hồ cát|🕰️ 🏖️|Đo thời gian bằng hạt nhỏ
xe đạp|🚲 🦶|Phương tiện chạy bằng sức chân
trứng vịt|🥚 🦆|Có thể đem ấp thành con
gà trống|🐓 🥁|Đồng hồ báo thức ở làng quê
`),
  trick: parse(`
hố/cái hố|Càng lấy đất ra, thứ gì càng lớn?|Nhìn xuống dưới chân.
quần đảo|Quần gì rộng đến mức tàu biển đi qua được?|Có nhiều đảo gần nhau.
chai/cái chai|Có cổ, có miệng, có thể đậy nắp mà chẳng có đầu?|Thường dùng đựng nước.
dốc/con dốc|Con gì đầu dê mình ốc?|Ghép chữ d với vần ốc.
khăn lau/giẻ lau|Cái gì càng lau bàn sạch thì bản thân càng bẩn?|Xong việc nhớ giặt nhé.
cái bóng/bóng|Trời nắng tôi theo bạn, tối đen tôi biến mất. Tôi là gì?|Tôi nằm trên mặt đất.
tem/con tem|Bé tí, nằm ở góc phong bì mà có thể đi khắp thế giới?|Bưu điện bán tôi.
ngày mai|Ngày nào luôn sắp đến nhưng cứ đến lại đổi tên?|Đến rồi thì gọi là hôm nay.
lược/cái lược|Có nhiều răng, đi qua tóc mà chẳng cắn ai?|Dùng trước gương.
bản đồ/tấm bản đồ|Có biển không nước, có phố không người, có rừng không cây?|Có thể gấp lại mang theo.
tuổi/số tuổi|Sinh nhật nào cũng tăng mà chẳng bao giờ giảm?|Đếm bằng năm.
bàn cờ|Bàn gì có quân mà chẳng có lính thật?|Có thể có cả vua lẫn hậu.
`),
  clues: parse(`
trà sữa|Tôi nổi tiếng từ Đài Loan|Có thể chọn mức đường|Thường được lắc trước khi uống|Ống hút của tôi khá to|Bạn hay thêm trân châu vào tôi
áo mưa|Tôi có thể nằm trong cốp xe|Đôi khi tôi dành cho hai người|Tôi có mũ nhưng không phải áo khoác mùa đông|Người đi xe máy thường mặc tôi|Tôi giữ bạn khô khi trời đổ nước
bánh chưng|Tôi cần khá nhiều thời gian để làm|Tôi khoác áo xanh|Bên trong có đậu và thịt|Tôi có hình vuông|Tôi đi cùng bánh giầy trong truyện Lang Liêu
đồng hồ|Tôi có thể chạy mà chẳng đi đâu|Tôi thường có mặt|Có loại đeo trên tay|Kim của tôi không dùng để khâu|Tôi cho biết mấy giờ
dưa hấu|Vỏ tôi thường có sọc|Tôi chứa rất nhiều nước|Tôi gắn với Mai An Tiêm|Hạt đen trên nền đỏ|Tôi thường được bổ thành miếng tam giác
thang máy|Tôi có cửa nhưng không phải căn phòng|Tôi có giới hạn tải trọng|Bạn gọi tôi bằng nút bấm|Tôi có nhiều nút đánh số|Tôi đưa bạn lên tầng cao
bàn phím|Tôi có thể phát tiếng lách cách|Tôi quen ngón tay của bạn|Tôi thường ở cạnh chuột|Tôi có phím cách|Bạn dùng tôi để gõ chữ
mặt trăng|Tôi không tự phát sáng|Tôi làm thay đổi thủy triều|Có lúc tròn lúc khuyết|Trung thu ai cũng ngắm tôi|Chú Cuội ngồi trên tôi
xe đạp|Tôi không cần xăng|Tôi có dây xích|Tôi có yên và tay lái|Thường có hai bánh|Bạn dùng chân đạp để tôi chạy
cây bút chì/bút chì|Tôi ngắn dần khi làm việc|Tôi thường mặc áo gỗ|Bạn có thể gọt tôi|Tôi để lại nét màu xám|Cục tẩy xóa được nét tôi viết
tủ lạnh|Tôi làm việc cả ngày đêm|Cửa tôi thường có đèn bên trong|Tôi ở trong bếp|Tôi giúp thức ăn lâu hỏng|Ngăn trên có thể làm đá
phở|Tôi thường được ăn buổi sáng|Nước dùng có thể có quế và hồi|Tôi nổi tiếng ở Hà Nội và Nam Định|Tôi có phiên bản bò hoặc gà|Sợi của tôi trắng và dẹt, làm từ gạo
`)
}
export function draw(list,n) {
  const pool = [...list]
  return Array.from({length: Math.min(pool.length,n)},()=>pool.splice(Math.floor(Math.random()*pool.length),1)[0])
}
export const pool = [...new Map([...choi,...la])]
export function feedback(answer,guess) {
  return judge(answer,guess).map(m=>({ok:'🟩',near:'🟨',tone:'🟪',no:'⬜'})[m]).join('')
}
export function reward(profile,points,date) {
  const count = (profile.date===date ? profile.count : 0)+1
  const bonus = count===3 ? 30 : 0
  return {...profile,date,count,xp:profile.xp+points,coins:profile.coins+5+bonus}
}

export const route = packs.emoji.flatMap((card,i)=>[
  ['emoji',card],...i<12?[['clues',packs.clues[i]],['trick',packs.trick[i]]]:[]
])
export const eventOf = day => ['emoji','trick','clues','wheel','bot','duo','survival'][day]
export function settle(p,mode,won,points,date,event,stage){
  if(!won) return {...p,combo:0}
  const combo=(p.combo||0)+1
  const next=reward(p,points+10*Math.min(combo-1,4),date)
  if(mode===event && p.eventDate!==date){
    next.eventDate=date
    next.coins+=20
  }
  const stars={...p.stars}
  if(mode==='map') stars[stage]=Math.max(stars[stage]||0,points/100)
  const best=Math.max(p.best||0,combo)
  const badges=new Set(p.badges)
  badges.add('🌱 Thắng đầu tay')
  if(best>=5) badges.add('🔥 Chuỗi 5')
  if(mode==='bot') badges.add('🐱 Vượt Mèo Máy')
  if(mode==='survival') badges.add('🛡️ Sống sót')
  if(stars[9]) badges.add('👑 Phá đảo')
  return {...next,stars,combo,best,badges:[...badges]}
}
