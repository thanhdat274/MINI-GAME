import { readFileSync,writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { normalize } from './rules.mjs'

const file = createRequire(import.meta.url).resolve('@vntk/dictionary/data/Viet74K.txt')
const source = readFileSync(file,'utf8').split(/\r?\n/)
const extra = [
  'trời xanh','xanh lá','xanh dương','bánh kem','trà sữa',
  'điện thoại','thông minh','máy tính','cờ vua','nối từ','từ điển',
  'bóng đá','đá bóng','con mèo','con chó','con cá','quả táo','quả cam','hoa hồng',
  'mặt trời','mặt trăng','ánh trăng','ngôi sao','sao biển','biển xanh','cơn mưa',
  'nhật ký','kỷ niệm','sinh nhật','nhật báo','báo chí','trò chơi','chơi đùa',
  'trường học','lớp học','học sinh','học tập','tập thể','thể thao','mùa hè',
  'gia đình','bạn bè','tình bạn','bánh mì','gấu trúc','thỏ trắng','mèo con',
  'bầu trời','cá vàng','vàng óng','chim sẻ','bông hoa','cây xanh','mưa rào',
  // Missing familiar & common everyday compounds
  'phố cổ','cực kỳ','kỳ nghỉ','sông biển','xuân về',
  // Food & drinks
  'trà đào','trà chanh','trà đá','cà phê','nước mía','nước dừa','nước lọc','nước ép',
  'phở bò','phở gà','bún bò','bún chả','bún riêu','bún đậu','cơm tấm','cơm chiên',
  'gỏi cuốn','chả giò','bánh tráng','bánh xèo','bánh cuốn','bánh chưng','bánh bao','bánh ngọt',
  'chè thái','kem tươi','sữa chua','sữa tươi','trứng vịt','thịt nướng','cá kho','canh chua',
  // Daily life, clothing & personal care
  'rửa tay','rửa mặt','đánh răng','chống nắng','dưỡng ẩm','khẩu trang','kính mắt','kính râm',
  'áo khoác','áo phông','áo dài','nón lá','giày dép','túi xách','ba lô','đồng hồ',
  'dọn nhà','nấu ăn','đi chợ','mua sắm','ngủ trưa','thức khuya','dậy sớm','nghỉ trưa',
  // Sports & leisure
  'chạy bộ','đi bộ','đạp xe','bơi lội','cầu lông','bóng rổ','bóng bàn','bóng chuyền',
  'leo núi','cắm trại','du lịch','dã ngoại','xem phim','rạp phim','nghe nhạc','đọc sách',
  'chụp ảnh','vẽ tranh','chơi đàn','cờ tướng','trượt băng','trượt tuyết','tập tạ','tập thể',
  // Tech & modern life
  'tai nghe','bàn phím','màn hình','máy ảnh','máy chiếu','máy in','ổ cứng','sạc pin',
  'tủ lạnh','máy giặt','điều hòa','quạt máy','bếp từ','lò nướng','nồi cơm','máy sấy',
  'ứng dụng','phần mềm','phần cứng','lập trình','dữ liệu','bảo mật','tài khoản','mật khẩu',
  'tin nhắn','gọi điện','trực tuyến','ngoại tuyến','mạng lưới','trí tuệ','tự động','kết nối',
  // Places & transport
  'sân bay','bến xe','nhà ga','cảng biển','cầu vượt','đường hầm','vỉa hè','ngã tư',
  'siêu thị','cửa hàng','nhà sách','quán ăn','quán nước','tiệm bánh','hiệu thuốc','phòng khám',
  'công viên','vườn thú','bảo tàng','thư viện','sân khấu','bãi biển','hòn đảo','rừng thông',
  'xe máy','xe đạp','xe buýt','xe tải','tàu hỏa','tàu ngầm','máy bay','thuyền buồm',
  // Nature, seasons & holidays
  'mùa xuân','mùa thu','mùa đông','hoàng hôn','bình minh','cầu vồng','sấm chớp','gió mùa',
  'giao thừa','trung thu','lì xì','pháo hoa','múa lân','đèn lồng','hoa đào','hoa mai',
  // People, feelings & school
  'cô giáo','thầy giáo','bạn thân','đồng nghiệp','hàng xóm','khách hàng','người thân','trẻ em',
  'bài tập','bài giảng','giáo án','học bổng','tốt nghiệp','khai giảng','bế giảng','ngoại khóa',
  'dễ thương','xinh đẹp','thân thiện','nhiệt tình','tử tế','kiên nhẫn','tự tin','biết ơn',
  // Modern street food, tech/work & fun everyday Vietnamese pack
  'nem nướng','nem chua','nem rán','xôi xéo','xôi gấc','mì cay','mì quảng','hủ tiếu',
  'gà rán','gà nướng','bò né','bò kho','cá viên','ốc luộc','ốc hương','bánh khọt',
  'bánh giò','bánh tiêu','bánh tét','bánh ướt','bánh đúc','bánh hỏi','bánh lọt','bánh bèo',
  'trà tắc','trà gừng','chè bưởi','chè đậu','chè khúc','sữa đậu','sữa đặc','nước sâm',
  'cục sạc','ốp lưng','dây sạc','bộ nhớ','băng thông','tải về','đăng nhập','đăng xuất',
  'đăng ký','bình luận','chia sẻ','theo dõi','yêu thích','lưu trữ','sao lưu','cập nhật',
  'tăng ca','họp nhóm','xả hơi','nghỉ phép','đi làm','về quê','ra trường','lên lớp',
  'chốt đơn','cà khịa','cháy phố','đi bão','phá đảo','trùm cuối','đồng đội','xu hướng',
  'tâm sự','hẹn hò','tỏ tình','chia tay','cưới hỏi','tụ tập','quẩy lên','vui tính',
  'khó tính','hài hước','lầy lội','duyên dáng','cá tính','năng động','sáng suốt','tỉnh táo'
]
const everyday = readFileSync(new URL('./everyday.txt',import.meta.url),'utf8').split(/\r?\n/)
  .filter(row=>!row.startsWith('#')).flatMap(row=>row.split(',')).map(word=>word.trim()).filter(Boolean)
const words = new Set([...source,...extra,...everyday].filter(w=>/^[a-zà-ỹđ]+ [a-zà-ỹđ]+$/u.test(w) && w===w.toLowerCase()).map(normalize))
function validSyllable(value) {
  const plain = value.normalize('NFD').replace(/\p{M}/gu,'')
  return /^(?:ngh|ng|nh|ph|kh|th|tr|ch|gh|gi|qu|[bcdđghklmnpqrstvx])?[aeiouy]{1,3}(?:ng|nh|ch|[cmnpt])?$/.test(plain) && !/iy|yi/.test(plain)
}
// Hand-picked everyday words may contain loanwords such as “game” or “web”.
const trusted = new Set(everyday.map(normalize))
const list = [...words].filter(word=>trusted.has(word) || word.split(' ').every(validSyllable))
const rows = new Map()
for (const word of list.sort()) {
  const [first,last] = word.split(' ')
  if (!rows.has(first)) rows.set(first,[first])
  rows.get(first).push(last)
}
writeFileSync(new URL('./words.txt',import.meta.url),[...rows.values()].map(row=>row.join(' ')).join('\n'))
console.log(list.length,'words')

