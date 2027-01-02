// Chữ và số liệu của lễ hội mùa, chuỗi nhiệm vụ, hợp đồng lớn. Trình duyệt và máy chủ cùng dùng, cách tính nằm ở quests.mjs.
// Mỗi cơ sở một loại việc đếm được, kể cả khi nhân viên làm.
export const works={
 farm:'Thu hoạch nông sản',factory:'Chế biến thành phẩm',freight:'Hoàn thành chuyến xe',bistro:'Phục vụ khách ăn',
 market:'Tính tiền khách mua',port:'Cho tàu xuất bến',tailor:'May quần áo',recycle:'Phân loại chuyến rác',energy:'Nối điện cho khu phố',build:'Bàn giao công trình',garage:'Trả xe cho khách',airport:'Đón chuyến bay hạ cánh',furniture:'Giao đồ nội thất',town:'Nhận hàng giao tới'
}
// Lễ hội theo mùa của nông trại, đổi mỗi tuần: biểu tượng, tên, mã món chế biến tính gấp đôi, quà, mũ của cư dân.
export const events=[
 ['🌸','Hội hoa xuân',[18],'blossom','Vòng hoa'],
 ['☀️','Lễ hội mùa hè',[21],'parasol','Mũ rơm'],
 ['🏮','Hội trăng rằm',[16,17],'moonlamp','Khăn đỏ'],
 ['⛄','Lễ hội mùa đông',[19,20],'snowman','Mũ len']
]
// Thị trấn càng lớn thì mục tiêu và thưởng càng cao.
export const scale=[1,2,4,7]
export const goals={farm:12,factory:6,freight:3,bistro:12,market:8,port:2,tailor:4,recycle:2,energy:2,build:2,garage:2,airport:2,furniture:2}
export const feast=20,taskPay=60,eventPay=300,hours=24
// Mỗi chương làm lần lượt từng bước, xong bước này mới mở bước sau.
export const chapters=[
 ['🍲','Từ ruộng đến bàn ăn','Dân làng muốn một bữa tiệc nấu từ nông sản nhà mình.',[['farm',8],['factory',3],['freight',2],['bistro',8]]],
 ['👗','Tủ đồ mùa mới','Cả phố rủ nhau sắm quần áo mới.',[['farm',10],['tailor',3],['market',6],['town',5]]],
 ['⛵','Chuyến tàu ra khơi','Thuyền trưởng cần đồ ăn cho chuyến đi xa.',[['factory',6],['freight',3],['port',2],['bistro',10]]],
 ['🛍️','Ngày hội mua sắm','Siêu thị chuẩn bị đợt bán lớn nhất năm.',[['farm',15],['tailor',4],['freight',3],['market',12]]],
 ['🏘️','Phố nhỏ đông vui','Người mới dọn tới, ai cũng cần ăn ở và mua sắm.',[['town',10],['bistro',15],['market',10],['port',2]]],
 ['👑','Chuỗi kinh doanh vàng','Đưa cả mười bốn cơ sở lên hàng đầu.',[['farm',20],['factory',8],['tailor',5],['freight',4],['port',3],['market',12],['bistro',16],['recycle',3],['energy',3],['build',3],['garage',3],['airport',3],['furniture',3],['town',10]]]
]
export const chapterPay=n=>200+50*(n%chapters.length)
export const stepPay=40
export const buyers=[['🏨','Khách sạn Hoa Sen'],['🎪','Đoàn xiếc Cầu Vồng'],['🏫','Trường mẫu giáo Họa Mi'],['🛳️','Du thuyền Sao Biển'],['🎬','Đoàn phim Mây Hồng'],['💒','Tiệc cưới Trăng Mật'],['🏕️','Trại hè Đom Đóm'],['🏟️','Giải chạy Thỏ Con']]
