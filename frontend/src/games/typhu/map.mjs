// Bàn cờ, giá đất và bộ thẻ. Chữ thường là nhóm màu; G ga, U tiện ích, C cơ hội, K khí vận, T thuế.
// Bàn 40 ô giữ đúng thứ tự ô, giá và tiền thuê của bàn ngoài đời. Bàn lớn hơn kéo giãn từ bàn này.
const boards = {
  40: ['aKaTGbCbb','cUccGdKdd','eCeeGffUf','ggKgGChTh'],
  48: ['aKaTbGbcCcc','dUddGeKefCf','gCggGhUhiKi','jKjjGkCklTl'],
  64: ['aKabTbGbcCccUdd','eGeeKfUffTgCgGg','hGhChiUiiTjKjGj','kkClllGTmKmmUnn'],
  80: ['aKaGbTbbCccUcGdCdKd','eCeGfTffKggUgGhKhCh','iKiGjTjjCkkUkGlClKl','mCmmGnTnnKooUoGKpCp']
}
const places = 'Sa Pa|Bắc Hà|Lào Cai|Hà Giang|Đồng Văn|Cao Bằng|Ba Bể|Mộc Châu|Mai Châu|Hà Nội|Tây Hồ|Hạ Long|Cát Bà|Hải Phòng|Ninh Bình|Tam Cốc|Sầm Sơn|Vinh|Cửa Lò|Đồng Hới|Huế|Lăng Cô|Đà Nẵng|Hội An|Tam Kỳ|Lý Sơn|Quy Nhơn|Tuy Hòa|Nha Trang|Cam Ranh|Đà Lạt|Bảo Lộc|Buôn Ma Thuột|Pleiku|Kon Tum|Phan Rang|Mũi Né|Phan Thiết|Vũng Tàu|Biên Hòa|Sài Gòn|Thủ Đức|Cần Thơ|Mỹ Tho|Bến Tre|Sóc Trăng|Cà Mau|Phú Quốc'.split('|')
const stations = ['Hà Nội','Vinh','Đà Nẵng','Sài Gòn','Hải Phòng','Huế','Nha Trang','Biên Hòa']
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

export const sizeFor = n => n<=4 ? 40 : n<=6 ? 48 : n<=8 ? 64 : 80
// Bàn dài hơn thì lâu mới về Xuất phát, nên thưởng và vốn đầu tăng theo số ô.
export const salaryFor = size => size*5
export const startCashFor = size => ({40:1500,48:1700,64:2000,80:2200})[size] ?? 1500

const cache = {}
export function mapFor(n) { return cache[sizeFor(n)] ||= build(sizeFor(n)) }
function build(size) {
  const plots = boards[size].join('').match(/[a-p]/g).length
  const seen = { G:0, U:0, T:0 }, groups = {}
  let city = 0
  const spread = most => Math.round(city*most/(plots-1))
  return boards[size].flatMap((side,s) => {
    const corner = ['Xuất phát','Thăm tù','Bãi đỗ xe','Đi tù'][s]
    return [{ type:corner, name:corner, price:0 }, ...[...side].map(c => {
      if (c==='G') return { type:'Ga', name:'Ga '+stations[seen.G++], price:200 }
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
    ['Khao cả bàn: tặng mỗi người 50','each',-50],
    ['Đến ô tiện ích gần nhất, có chủ thì trả 10 lần xúc xắc','utility'],
    ['Đi tàu đến ga đầu tiên của bàn','first'],
    ['Dạo chơi đến lô đất ngay sau Thăm tù','side']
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
    ['Sinh nhật: mỗi người tặng bạn 10','each',10],
    ['Sửa đường: 40 mỗi nhà, 115 mỗi khách sạn','repair',[40,115]],
    ['Bảo hiểm đến hạn','cash',100],
    ['Tiền công tư vấn','cash',25],
    ['Giải nhì cuộc thi nấu ăn','cash',10]
  ]
}
