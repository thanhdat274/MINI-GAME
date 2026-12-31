// Bàn cờ, giá đất và bộ thẻ. Chữ thường là nhóm màu; G ga, U tiện ích, C cơ hội, K khí vận, T thuế.
// Bàn 40 ô giữ đúng thứ tự ô, giá và tiền thuê của bàn ngoài đời. Bàn lớn hơn kéo giãn từ bàn này.
const boards = {
  40: ['aKaTGbCbb','cUccGdKdd','eCeeGffUf','ggKgGChTh'],
  48: ['aKaTbGbcCcc','dUddGeKefCf','gCggGhUhiKi','jKjjGkCklTl'],
  52: ['aKaTbGbbcCcc','dCddGeUeeKff','gKggThGhhCii','jCjjGkUkkKll'],
  56: ['aKaGbTbbGccCc','dCddGeUeeTfKf','gKgGhThhGiiCi','jCjjGkUkkTlKl'],
  60: ['aKaGbTbbGccUCc','dCddGeUeeTfKff','gKgGhThhGiiUCi','jCjjGkUkkTlKll'],
  64: ['aKabTbGbcCccUdd','eGeeKfUffTgCgGg','hGhChiUiiTjKjGj','kkClllGTmKmmUnn'],
  72: ['aKaGbTbbCccUcGdKd','eCeGfTffKggUgGhCh','iKiGjTjjCkkUkGlKl','mCmGnTnnKooUoGpCp'],
  80: ['aKaGbTbbCccUcGdCdKd','eCeGfTffKggUgGhKhCh','iKiGjTjjCkkUkGlClKl','mCmmGnTnnKooUoGKpCp']
}
// Mỗi bản đồ có 48 địa danh xếp từ lô rẻ đến lô đắt và 8 điểm đỗ. Luật, giá và thứ tự ô giống hệt nhau.
// stop: tên điểm đỗ thay cho nhà ga, ride: phương tiện, đổi cả trong lời của thẻ.
export const themes = {
  viet:{ name:'Dọc miền Việt', stop:'ga', ride:'tàu', icon:'🚆',
    places:'Sa Pa|Bắc Hà|Lào Cai|Hà Giang|Đồng Văn|Cao Bằng|Ba Bể|Mộc Châu|Mai Châu|Hà Nội|Tây Hồ|Hạ Long|Cát Bà|Hải Phòng|Ninh Bình|Tam Cốc|Sầm Sơn|Vinh|Cửa Lò|Đồng Hới|Huế|Lăng Cô|Đà Nẵng|Hội An|Tam Kỳ|Lý Sơn|Quy Nhơn|Tuy Hòa|Nha Trang|Cam Ranh|Đà Lạt|Bảo Lộc|Buôn Ma Thuột|Pleiku|Kon Tum|Phan Rang|Mũi Né|Phan Thiết|Vũng Tàu|Biên Hòa|Sài Gòn|Thủ Đức|Cần Thơ|Mỹ Tho|Bến Tre|Sóc Trăng|Cà Mau|Phú Quốc'.split('|'),
    stations:['Hà Nội','Vinh','Đà Nẵng','Sài Gòn','Hải Phòng','Huế','Nha Trang','Biên Hòa'] },
  mientay:{ name:'Miền Tây sông nước', stop:'bến tàu', ride:'tàu', icon:'🛥️',
    places:'Đất Mũi|Năm Căn|Cà Mau|Đầm Dơi|U Minh|Sông Đốc|Gành Hào|Giá Rai|Bạc Liêu|Ngã Năm|Vĩnh Châu|Kế Sách|Sóc Trăng|Duyên Hải|Trà Cú|Tiểu Cần|Trà Vinh|Ba Tri|Mỏ Cày|Chợ Lách|Bến Tre|Gò Công|Cai Lậy|Cái Bè|Mỹ Tho|Đức Hòa|Tân An|Tràm Chim|Gáo Giồng|Cao Lãnh|Sa Đéc|Bình Minh|Vĩnh Long|Vị Thanh|Ngã Bảy|Tân Châu|Trà Sư|Núi Sam|Châu Đốc|Long Xuyên|Rạch Giá|Hà Tiên|Nam Du|Phong Điền|Cái Răng|Bình Thủy|Ninh Kiều|Phú Quốc'.split('|'),
    stations:['Cần Thơ','Mỹ Tho','Châu Đốc','Rạch Giá','Hà Tiên','Trần Đề','Sa Đéc','Năm Căn'] },
  taynguyen:{ name:'Tây Nguyên đại ngàn', stop:'bến xe', ride:'xe', icon:'🚌',
    places:"Đắk Glei|Tu Mơ Rông|Ngọc Linh|Ngọc Hồi|Bờ Y|Sa Thầy|Ia Ly|Kon Rẫy|Kon Plông|Măng Đen|Kon Tum|Kbang|Kon Ka Kinh|An Khê|Kông Chro|Ia Pa|Ayun Pa|Phú Thiện|Chư Sê|Chư Prông|Đức Cơ|Chư Păh|Biển Hồ|Pleiku|Ea Súp|Buôn Đôn|Cư M'gar|Ea Kar|M'Đrắk|Krông Pắc|Buôn Hồ|Hồ Lắk|Dray Nur|Cư Jút|Buôn Ma Thuột|Đắk Mil|Đắk Song|Tà Đùng|Gia Nghĩa|Di Linh|Bảo Lộc|Đức Trọng|Đơn Dương|Langbiang|Tuyền Lâm|Trại Mát|Cam Ly|Đà Lạt".split('|'),
    stations:['Kon Tum','Pleiku','Buôn Ma Thuột','Đà Lạt','An Khê','Gia Nghĩa','Bảo Lộc','Buôn Hồ'] },
  thegioi:{ name:'Vòng quanh thế giới', stop:'sân bay', ride:'máy bay', icon:'✈️',
    places:'Hà Nội|Viêng Chăn|Phnôm Pênh|Yangon|Dhaka|Kathmandu|Colombo|Manila|Jakarta|Kuala Lumpur|Băng Cốc|New Delhi|Mumbai|Cairo|Nairobi|Casablanca|Cape Town|Havana|Lima|Bogotá|Santiago|Buenos Aires|Rio|Mexico City|Athens|Istanbul|Lisbon|Budapest|Praha|Warszawa|Berlin|Vienna|Madrid|Barcelona|Rome|Venice|Amsterdam|Stockholm|Seoul|Bắc Kinh|Thượng Hải|Sydney|Dubai|Singapore|Tokyo|Paris|London|New York'.split('|'),
    stations:['Nội Bài','Changi','Haneda','Heathrow','Incheon','JFK','Orly','Doha'] }
}
export const themeOf = g => themes[g?.theme] || themes.viet
const title = s => s[0].toUpperCase()+s.slice(1)
// Lời thẻ viết theo tàu và ga, bản đồ khác thì đổi sang phương tiện và điểm đỗ của bản đồ đó.
export function cardText(text,g) {
  const {stop,ride} = themeOf(g)
  if (stop==='ga') return text
  const swap = (from,to) => { text = text.replace(new RegExp('(^|[ ,])('+from+')(?=[ ,]|$)','gi'),(m,a,b)=>a+(b[0]===b[0].toUpperCase()?title(to):to)) }
  swap('sân ga|ga',stop)
  if (ride!=='tàu') swap('tàu',ride)
  return text
}
const utilities = ['Điện lực','Cấp nước','Viễn thông','Điện gió']
// Giá mua rồi tiền thuê: đất trống, 1–4 nhà, khách sạn.
const deeds = [
  [60,2,10,30,90,160,250],[60,4,20,60,180,320,450],
  [100,6,30,90,270,400,550],[100,6,30,90,270,400,550],[120,8,40,100,300,450,600],
  [140,10,50,150,450,625,750],[140,10,50,150,450,625,750],[160,12,60,180,500,700,900],
  [180,14,70,200,550,750,950],[180,14,70,200,550,750,950],[200,16,80,220,600,800,1000],
  [220,18,90,250,700,875,1050],[220,18,90,250,700,875,1050],[240,20,100,300,750,925,1100],
  [260,22,110,330,800,975,1150],[260,22,110,330,800,975,1150],[280,24,120,360,850,1025,1200],
  [300,26,130,390,900,1100,1275],[300,26,130,390,900,1100,1275],[320,28,150,450,1000,1200,1400],
  [350,35,175,500,1100,1300,1500],[400,50,200,600,1400,1700,2000]
]
const houseCost = row => row<5 ? 50 : row<11 ? 100 : row<17 ? 150 : 200
export const names = { G:'Ga', U:'Tiện ích', C:'Cơ hội', K:'Khí vận', T:'Thuế' }

export const boardSizes = [40,52,56,60,64,72,80]
export const startCashes = [1500,2000,2500,3000,4000]
export const sizeFor = n => n<=4 ? 40 : [52,56,60,64,72,80][n-5] ?? 80
// Bàn dài hơn thì lâu mới về Xuất phát, nên vốn đầu tăng theo số ô.
export const startCashFor = size => ({40:2500,48:2700,52:2700,56:2800,60:2900,64:3000,72:3100,80:3200})[size] ?? 2500
export const salaryFor = () => 800

const cache = {}
// Ván cũ chưa lưu cỡ bàn, giữ nguyên vị trí các lô đã mua.
export function mapFor(input) {
  const n = typeof input==='number' ? input : input.players.length
  const size = typeof input==='number' ? sizeFor(n) : input.boardSize ?? (n<=4 ? 40 : n<=6 ? 48 : n<=8 ? 64 : 80)
  const theme = themes[input?.theme] ? input.theme : 'viet'
  return cache[theme+size] ||= build(size,themes[theme])
}
function build(size,{places,stations,stop}) {
  const plots = boards[size].join('').match(/[a-p]/g).length
  const seen = { G:0, U:0, T:0 }, groups = {}
  let city = 0
  const spread = most => Math.round(city*most/(plots-1))
  return boards[size].flatMap((side,s) => {
    const corner = ['Xuất phát','Thăm tù','Bãi đỗ xe','Đi tù'][s]
    return [{ type:corner, name:corner, price:0 }, ...[...side].map(c => {
      if (c==='G') return { type:'Ga', name:title(stop)+' '+stations[seen.G++], price:200 }
      if (c==='U') return { type:'Tiện ích', name:utilities[seen.U++], price:150 }
      if (c==='T') return seen.T++%2
        ? { type:'Thuế', name:'Thuế xa xỉ', price:0, tax:100 }
        : { type:'Thuế', name:'Thuế thu nhập', price:0, tax:200 }
      if (c==='C' || c==='K') return { type:names[c], name:names[c], price:0 }
      const row = spread(deeds.length-1), [price,...rents] = deeds[row]
      groups[c] ||= houseCost(row)
      return { type:'Đất', name:places[spread(places.length-1)], price, rents, house:groups[c], group:c.charCodeAt(0)-97, city:city++ }
    })]
  })
}

// [nội dung, việc cần làm, giá trị]. Ván đang lưu nhớ thẻ theo vị trí, nên thẻ mới chỉ thêm vào cuối.
export const cards = {
  'Cơ hội': [
    ['Tàu nhanh về Xuất phát','to',0],
    ['Trúng hội chợ','cash',150],
    ['Nhận cổ tức','cash',50],
    ['Chạy quá tốc độ','cash',-20],
    ['Sửa xe','cash',-50],
    ['Vào tù ngay, không nhận thưởng','jail'],
    ['Đi lùi 3 ô','back',3],
    ['Đến ga gần nhất, có chủ thì trả gấp đôi','station'],
    ['Đến ga gần nhất, có chủ thì trả gấp đôi','station'],
    ['Du lịch đến lô đất đắt nhất bàn','last'],
    ['Thẻ ra tù miễn phí, giữ lại để dùng','free'],
    ['Bảo trì: 25 mỗi nhà, 100 mỗi khách sạn','repair',[25,100]],
    ['Khao cả bàn: tặng mỗi người tối đa 50 xu','each',-50],
    ['Đến ô tiện ích gần nhất, có chủ thì trả 10 lần xúc xắc','utility'],
    ['Đi tàu đến ga đầu tiên của bàn','first'],
    ['Dạo chơi đến lô đất ngay sau Thăm tù','side'],
    // --- Thẻ Cơ hội mở rộng ---
    ['Bay thẳng tới lô đất trống gần nhất','vacant'],
    ['Săn đất giá hời: tới lô trống rẻ nhất bàn','cheap'],
    ['Ghé Bãi đỗ xe nghỉ chân một nhịp','park'],
    ['Thuận gió tiến thêm 2 ô','ahead',2],
    ['Bắt xe khách đi nhanh thêm 4 ô','ahead',4],
    ['Quên ví, quay lại 2 ô','back',2],
    ['Gặp may đầu ngõ: được gieo thêm 1 lượt','bonus'],
    ['Chuyến tàu tốc hành: thêm 1 lượt gieo nữa','bonus'],
    ['Kỹ sư tình nguyện: nâng cấp miễn phí 1 lô đất','upgrade'],
    ['Mùa lễ hội: thu thêm 25 xu cho mỗi lô đất bạn sở hữu','perlot',25],
    ['Phí chỉnh trang đô thị: nộp 20 xu cho mỗi lô đất bạn sở hữu','perlot',-20],
    ['Đầu tư cổ phiếu thắng lớn','cash',200],
    ['Bán đồ cổ được giá','cash',120],
    ['Trúng thưởng quay số siêu thị','cash',80],
    ['Quên đóng tiền điện nước đúng hạn','cash',-40],
    ['Bị phạt đậu xe sai quy định','cash',-60],
    ['Tài trợ giải chạy cộng đồng','cash',-80],
    ['Thuế đột xuất 10% tiền mặt, tối đa 180 xu','taxpct',-10],
    ['Người giàu nhất bàn mời hợp tác, tặng bạn 60 xu','peer',60],
    ['Đuổi kịp đối thủ: tiến tới vị trí người nhiều xu nhất','leader'],
    ['Theo đoàn diễu hành, tiến tới lô đất kế tiếp','next','Đất'],
    ['Vé tàu đêm, tới ga kế tiếp với giá thuê thường','next','Ga'],
    ['Tham quan nhà máy, tới tiện ích kế tiếp với giá thuê thường','next','Tiện ích'],
    ['Đi nhờ xe giao hàng, tiến 5 ô','ahead',5],
    ['Đua thuyền trên sông, tiến 6 ô','ahead',6],
    ['Mở đường hầm xuyên núi, tiến 8 ô','ahead',8],
    ['Lỡ chuyến phà, lùi 4 ô','back',4],
    ['Quay lại lấy hành lý, lùi 5 ô','back',5],
    ['Đường ngập, lùi 6 ô','back',6],
    ['Giao hàng thần tốc, nhận 15 xu mỗi chấm vừa gieo','pip',15],
    ['Taxi tính cước 8 xu mỗi chấm vừa gieo','pip',-8],
    ['Hội đua xe, tổng từ 8 nhận 120 xu, thấp hơn mất 40','high',[120,-40]],
    ['Vòng quay chẵn lẻ, tổng chẵn nhận 100 xu, lẻ mất 30','even',[100,-30]],
    ['Trúng vé đôi, gieo đôi nhận 220 xu, còn lại nhận 20','pair',[220,20]],
    ['Cho thuê biển quảng cáo, nhận 45 xu mỗi ga','asset',['Ga',45]],
    ['Đổi đầu máy, trả 25 xu mỗi ga','asset',['Ga',-25]],
    ['Bán điện mặt trời, nhận 60 xu mỗi tiện ích','asset',['Tiện ích',60]],
    ['Mở phố đi bộ, nhận 70 xu mỗi nhóm màu sở hữu đủ, chưa đủ nhóm nhận 30','sets',70],
    ['Bán bản đồ du lịch, nhận 20 xu mỗi màu đất bạn có','colors',20],
    ['Đoàn phim thuê phòng, nhận 80 xu mỗi khách sạn, chưa có nhận 30','hotels',80],
    ['Môi giới thành công, mỗi đối thủ trả bạn tối đa 15 xu','each',15],
    ['Công chiếu phim, mỗi đối thủ mua vé tối đa 20 xu','each',20],
    ['Người nhiều xu nhất trong các đối thủ mua tranh của bạn với giá 90 xu','peer',90],
    ['Nhà tài trợ trả nợ giúp, chuộc miễn phí 1 tài sản','redeem1']
  ],
  'Khí vận': [
    ['Lên đường về Xuất phát','to',0],
    ['Ngân hàng chuyển nhầm cho bạn','cash',200],
    ['Được mùa','cash',100],
    ['Thừa kế đất vườn','cash',100],
    ['Quà quê','cash',50],
    ['Hoàn thuế','cash',20],
    ['Khám bệnh','cash',-50],
    ['Đóng học phí','cash',-50],
    ['Bão lũ, sửa nhà','cash',-100],
    ['Vào tù ngay, không nhận thưởng','jail'],
    ['Thẻ ra tù miễn phí, giữ lại để dùng','free'],
    ['Sinh nhật: mỗi người tặng bạn tối đa 10 xu','each',10],
    ['Sửa đường: 40 mỗi nhà, 115 mỗi khách sạn','repair',[40,115]],
    ['Bảo hiểm đến hạn','cash',100],
    ['Tiền công tư vấn','cash',25],
    ['Giải nhì cuộc thi nấu ăn','cash',10],
    // --- Thẻ Khí vận mở rộng ---
    ['Lãi tiết kiệm ngân hàng (+10% tiền mặt, 30–300 xu)','taxpct',10],
    ['Cổ tức quỹ cộng đồng (+15% tiền mặt, 30–300 xu)','taxpct',15],
    ['Ân xá thế chấp: chuộc miễn phí 1 lô đang thế chấp','redeem1'],
    ['Chương trình nhà ở xanh: nâng miễn phí 1 cấp nhà','upgrade'],
    ['Tết sum vầy: mỗi người lì xì bạn tối đa 15 xu','each',15],
    ['Tổ chức tiệc xóm: tặng mỗi người tối đa 30 xu','each',-30],
    ['Quỹ tương trợ: gửi tặng người ít xu nhất 40 xu','peer',-40],
    ['Hỗ trợ doanh nghiệp nhỏ: nhận 30 xu cho mỗi lô đất bạn sở hữu','perlot',30],
    ['Phí bảo vệ môi trường: nộp 15 xu cho mỗi lô đất bạn sở hữu','perlot',-15],
    ['Trúng vé số kiến thiết','cash',250],
    ['Nhận thưởng nhân viên xuất sắc','cash',120],
    ['Bán đặc sản địa phương đắt khách','cash',75],
    ['Hoàn tiền mua sắm cuối năm','cash',40],
    ['Đóng quỹ khuyến học địa phương','cash',-35],
    ['Nộp phí bảo hiểm y tế gia đình','cash',-75],
    ['Đóng góp tu sửa đường làng','cash',-60],
    ['Sửa mái ngói mùa mưa: 20 mỗi nhà, 80 mỗi khách sạn','repair',[20,80]],
    ['Dạo mát ghé Bãi đỗ xe thư giãn','park'],
    ['Đi tàu thăm quê ở ga đầu tiên của bàn','first'],
    ['Kiểm tra lại sổ sách, lùi 1 ô','back',1],
    ['Quỹ an sinh, dưới 500 xu nhận 180 xu, còn lại nhận 30','relief',[180,30]],
    ['Học bổng vượt khó, dưới 500 xu nhận 150 xu, còn lại nhận 40','relief',[150,40]],
    ['Hỗ trợ lãi vay, nhận 40 xu mỗi tài sản thế chấp, không vay nhận 35','loans',40],
    ['Gia hạn hồ sơ vay, trả 15 xu mỗi tài sản thế chấp, không vay trả 10 xu lưu hồ sơ','loans',-15],
    ['Trợ cấp khu dân cư, nhận 55 xu mỗi nhóm màu sở hữu đủ, chưa đủ nhóm nhận 30','sets',55],
    ['Lắp đèn đường, trả 30 xu mỗi nhóm màu sở hữu đủ, chưa đủ nhóm trả 10','sets',-30],
    ['Ngày hội văn hóa, nhận 15 xu mỗi màu đất bạn có','colors',15],
    ['Đo đạc địa chính, trả 10 xu mỗi màu đất bạn có','colors',-10],
    ['Khách quốc tế đến đông, nhận 60 xu mỗi khách sạn, chưa có nhận 30','hotels',60],
    ['Thay thang máy, trả 45 xu mỗi khách sạn, chưa có trả 10 xu khảo sát','hotels',-45],
    ['Bù giá nước sạch, nhận 50 xu mỗi tiện ích','asset',['Tiện ích',50]],
    ['Kiểm định đồng hồ, trả 30 xu mỗi tiện ích','asset',['Tiện ích',-30]],
    ['Chợ Tết trước sân ga, nhận 35 xu mỗi ga','asset',['Ga',35]],
    ['Gặt lúa thuê, nhận 10 xu mỗi chấm vừa gieo','pip',10],
    ['Gửi quà về quê, trả 5 xu mỗi chấm vừa gieo','pip',-5],
    ['Bốc thăm đầu năm, tổng chẵn nhận 30 xu, lẻ nhận 90','even',[30,90]],
    ['Ngày hội song sinh, gieo đôi nhận 180 xu, còn lại nhận 30','pair',[180,30]],
    ['Mưa thuận gió hòa, tổng từ 8 nhận 100 xu, thấp hơn nhận 25','high',[100,25]],
    ['Mừng tân gia, mỗi đối thủ tặng bạn tối đa 20 xu','each',20],
    ['Chia bánh trung thu, tặng mỗi đối thủ tối đa 10 xu','each',-10],
    ['Tiếp sức đến trường, tặng đối thủ ít xu nhất 60 xu','peer',-60],
    ['Đi chợ phiên, tiến tới lô đất kế tiếp','next','Đất'],
    ['Được hàng xóm trông nhà, gieo thêm 1 lượt','bonus'],
    ['Chống dột trước mùa bão, trả 10 xu mỗi nhà và 50 mỗi khách sạn','repair',[10,50]]
  ]
}
