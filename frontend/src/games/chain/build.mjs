// Run from the project root after npm pack tratu-core@2.2.0 --ignore-scripts
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
const raw = execFileSync('tar',['-xOf','tratu-core-2.2.0.tgz','package/data/av.txt'],{encoding:'utf8',maxBuffer:32*1024*1024})
const dict = new Map()
for (const row of raw.normalize('NFC').split(/\r?\n/)) {
  const match = /^([a-z]{2,16})##[^#]*#(.+)$/.exec(row)
  if (!match) continue
  const [,word,entry]=match
  const meaning = entry.split('|').filter(s=>s.startsWith('- ')).map(s=>s.slice(2)
    .replace(/\([^)]*\)/g,'').replace(/<[^>]*>/g,'').split(/[;,=:]/)[0].replace(/\s+/g,' ').trim())
    .find(s=>s.length>1 && s.length<=54 && !/^(xem |như |viết tắt|vt |số nhiều|quá khứ|của |số ít)|[()\[\]<>#]/i.test(s))
  if (meaning && !dict.has(word)) dict.set(word,meaning)
}
const common = `now:bây giờ|women:phụ nữ|nebula:tinh vân|pieces:các mảnh|six:sáu|xerox:sao chụp|xenon:khí xenon|xylophone:đàn mộc cầm|xylem:mạch gỗ|xenophobia:tâm lý bài ngoại|xylitol:đường xylitol
apple:quả táo|ant:kiến|air:không khí|art:nghệ thuật|animal:động vật|arrow:mũi tên|ask:hỏi|am:là|an:một|and:và|at:tại|arm:cánh tay|angel:thiên thần
bird:chim|book:sách|blue:xanh dương|bee:ong|ball:quả bóng|banana:chuối|box:hộp|boy:cậu bé|black:màu đen|bear:gấu|be:là|bread:bánh mì|bus:xe buýt
cat:mèo|car:ô tô|cup:cốc|cake:bánh ngọt|cloud:đám mây|city:thành phố|cold:lạnh|cow:bò|chair:ghế|clock:đồng hồ|catfish:cá da trơn|cats:những con mèo
dog:chó|duck:vịt|day:ngày|door:cửa|dream:giấc mơ|dance:nhảy múa|dark:tối|do:làm|dragon:rồng|dogs:những con chó
egg:trứng|eat:ăn|eye:mắt|elephant:voi|end:kết thúc|earth:trái đất|easy:dễ|ear:tai|eagle:đại bàng|east:hướng đông|eight:tám|eyes:đôi mắt
fish:cá|fox:cáo|flower:hoa|fire:lửa|food:thức ăn|frog:ếch|five:năm|friend:bạn bè|fun:niềm vui|fly:bay
game:trò chơi|go:đi|good:tốt|green:xanh lá|girl:cô bé|gold:vàng|garden:khu vườn|goat:dê|grape:nho
hat:mũ|home:nhà|hope:hy vọng|house:ngôi nhà|hot:nóng|heart:trái tim|happy:vui vẻ|hello:xin chào|horse:ngựa|hand:bàn tay|hi:chào
ice:băng|is:là|in:trong|island:đảo|iron:sắt|idea:ý tưởng|ink:mực|it:nó|into:vào trong
jam:mứt|juice:nước ép|jump:nhảy|joy:niềm vui|job:công việc|jungle:rừng rậm
key:chìa khóa|king:vua|kite:diều|kid:đứa trẻ|koala:gấu túi|kick:đá|know:biết
lion:sư tử|love:tình yêu|life:cuộc sống|light:ánh sáng|lemon:chanh|lake:hồ|long:dài|leaf:lá cây|look:nhìn
moon:mặt trăng|map:bản đồ|mouse:chuột|milk:sữa|man:người đàn ông|men:những người đàn ông|music:âm nhạc|morning:buổi sáng|monkey:khỉ|my:của tôi
night:đêm|nose:mũi|name:tên|nine:chín|new:mới|net:lưới|no:không|note:ghi chú|north:hướng bắc
orange:quả cam|old:cũ|owl:cú mèo|one:một|open:mở|ocean:đại dương|oil:dầu|on:trên|of:của|ox:bò đực
pen:bút|pig:lợn|pink:màu hồng|play:chơi|panda:gấu trúc|paper:giấy|park:công viên|pear:quả lê|phone:điện thoại
queen:nữ hoàng|quick:nhanh|quiet:yên tĩnh|quiz:câu đố|question:câu hỏi
rain:mưa|river:sông|red:đỏ|rose:hoa hồng|run:chạy|rabbit:thỏ|rice:gạo|road:con đường|rainbow:cầu vồng
sun:mặt trời|sea:biển|star:ngôi sao|sky:bầu trời|school:trường học|snow:tuyết|song:bài hát|smile:nụ cười|snake:rắn|summer:mùa hè|seven:bảy
tree:cây|tea:trà|time:thời gian|tiger:hổ|ten:mười|toy:đồ chơi|train:tàu hỏa|two:hai|to:đến|top:đỉnh|turtle:rùa
up:lên|under:bên dưới|uncle:chú|umbrella:ô che mưa|use:sử dụng|us:chúng ta|unicorn:kỳ lân
van:xe tải nhỏ|very:rất|voice:giọng nói|video:đoạn phim|violin:đàn vĩ cầm|village:ngôi làng
water:nước|wind:gió|woman:người phụ nữ|world:thế giới|word:từ|white:trắng|win:chiến thắng|winter:mùa đông|we:chúng ta|watch:đồng hồ đeo tay
yes:vâng|yellow:vàng|you:bạn|year:năm|young:trẻ|yoga:yoga|yesterday:hôm qua|zoo:sở thú|zebra:ngựa vằn|zero:số không|zip:khóa kéo|zone:khu vực`
const curated = common.split(/[|\n]/).map(pair=>pair.split(':'))
for (const [word,meaning] of curated) dict.set(word,meaning)
writeFileSync(new URL('./common.json',import.meta.url),JSON.stringify(curated.map(([word])=>word)))
// Mỗi chữ cái một tệp để trình duyệt chỉ tải chữ đang cần.
const letters = Map.groupBy(dict,([word])=>word[0])
mkdirSync(new URL('./letters/',import.meta.url),{recursive:true})
for (const [letter,list] of letters)
  writeFileSync(new URL('./letters/dictionary-'+letter+'.txt',import.meta.url),list.map(([word,meaning])=>word+' '+meaning).join('\n'))
console.log(dict.size,'từ. Số này phải khớp WORD_COUNT trong game.mjs.')
