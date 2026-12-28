import {draw} from './show.mjs'
import {mam} from './words.mjs'

const topics={
  'Tiếng lóng & meme':[
    ['flex','Khoe thành tích một cách đầy tự tin'],['chằm zn/chằm kẽm','Cách viết vui khi thấy buồn rầu, mệt mỏi'],['ét ô ét/sos','Tín hiệu cầu cứu thường được viết theo cách đọc từng chữ'],['xịn sò','Hai tiếng khen món đồ đẹp và chất lượng']],
  'Thành ngữ & tục ngữ':[
    ['ăn quả nhớ kẻ trồng cây','Hưởng thành quả thì nhớ người vun trồng'],['nước đến chân mới nhảy','Đợi sát hạn mới cuống cuồng làm'],['có công mài sắt có ngày nên kim','Kiên trì biến thanh kim loại thành dụng cụ khâu'],['đứng núi này trông núi nọ','Có rồi vẫn ngó sang chỗ khác']],
  'Món Việt':[
    ['bún chả','Bún ăn với thịt nướng và nước mắm pha kiểu Hà Nội'],['cao lầu','Mì sợi vàng ăn cùng xá xíu ở Hội An'],['bánh xèo','Đổ bột nghệ vào chảo nghe tiếng gọi tên món này'],['cơm tấm','Gạo vỡ hạt, sườn nướng, bì và chả']],
  'Địa danh Việt Nam':[
    ['đà lạt','Thành phố ngàn hoa trên cao nguyên Lâm Viên'],['hạ long','Vịnh có tên gợi hình ảnh rồng đáp xuống'],['huế','Cố đô bên dòng sông Hương'],['cần thơ','Thành phố có bến Ninh Kiều']],
  'Tuổi thơ 8x–2000':[
    ['nhảy dây','Hai bạn quay, một bạn bật chân ở giữa'],['ô ăn quan','Trò rải sỏi trên bàn có hai ô bán nguyệt'],['bắn bi','Búng viên thủy tinh tròn vào mục tiêu'],['rồng rắn lên mây','Đoàn trẻ nối đuôi nhau đi hỏi thăm thầy thuốc']],
  'Đồ vật quen mặt':[
    ['đót giày/cây đón gót','Miếng cong giúp trượt gót chân vào giày'],['bay','Dụng cụ cầm tay để trát vữa'],['cối','Bạn đồng hành của chày'],['phễu','Miệng rộng, đuôi hẹp để rót nước vào chai']],
  'Đố vui hack não':[
    ['tên','Của bạn nhưng người khác gọi thường xuyên hơn'],['lời hứa','Có thể bị phá vỡ dù không thể cầm nắm, thường đi cùng lời thề'],['tuổi','Mỗi sinh nhật lại tăng một đơn vị'],['ngày hôm qua/hôm qua','Ngày nào vừa qua đêm nay sẽ lùi thêm một ngày vào quá khứ?']],
  'Ba miền':[
    ['bắp','Ngô ở miền Nam còn gọi là gì?'],['mô','Trong câu “Đi đâu?”, người Huế có thể thay “đâu” bằng tiếng nào?'],['thơm/khóm','Quả dứa ở miền Nam còn gọi là gì?'],['bát','Người miền Bắc thường gọi chén ăn cơm là gì?']]
}
export const themes=Object.keys(topics)
export const extra={
  topic:Object.values(topics).flat(),
  puzzle:mam.filter(([,icon])=>/\p{Extended_Pictographic}/u.test(icon)),
  listen:[['còi xe/còi ô tô','horn'],['đồng hồ/tích tắc','clock'],['còi cứu thương/xe cứu thương','siren'],['chuông cửa','bell'],['giọt nước/nước nhỏ giọt','drop'],['mèo/tiếng mèo','cat'],['chim/tiếng chim','bird']],
  scramble:Object.values(topics).flat().filter(([w])=>w.length<=14&&w.length>3&&!w.includes('/'))
}
export function shuffleWord(word){
  const chars=[...word.replaceAll(' ','')]
  const mixed=draw(chars,chars.length)
  return (mixed.join('')===chars.join('')?chars.reverse():mixed).join(' · ').toUpperCase()
}
export function checkIn(p,date){
  const day=Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000
  if(day===p.day)return p
  const streak=p.day===day-1?p.streak%7+1:1
  return {...p,day,streak,coins:p.coins+streak*5}
}
export function recordWords(p,words,date,combo){
  const same=p.taskDay===date
  const solved=(same?p.solved:0)+words.length
  const chain=Math.max(same?p.chain:0,combo)
  const bonus=(solved>=10&&(!same||p.solved<10)?25:0)+(chain>=5&&(!same||p.chain<5)?20:0)
  return {...p,taskDay:date,solved,chain,coins:p.coins+bonus,book:[...new Set([...(p.book||[]),...words])]}
}
export {topics}
