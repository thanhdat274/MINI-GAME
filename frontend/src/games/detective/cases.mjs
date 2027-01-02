// Hồ sơ 8 vụ án. Mỗi vụ có hiện trường, dụng cụ đúng và cách suy luận riêng.
// Thứ tự manh mối cố định: màu áo, cỡ giày, ai có mặt, nhân chứng nữ, nhân chứng nam, động cơ.
const KINH=0,ANH=1,HOI=2,UV=3
const lower=s=>s.toLowerCase()
// Vật chứng thật: kẻ trộm đúng là có đặc điểm này.
const coatReal=coat=>coat+' để lại sợi vải trên ổ khóa.'
const shoeReal=shoe=>shoe+' trùng với dấu đế mới nhất.'
// Camera chỉ ra người có mặt.
const seen=(time,inside)=>time+' · Chỉ '+inside+' có mặt khi món đồ biến mất. Người còn lại đến sau.'

export const cases=[
 {name:'Biệt thự nửa đêm',story:'Bản thảo cuối cùng biến mất khỏi thư phòng',time:'23:40',motive:'Một nhà sưu tầm bí mật trả giá cao cho bản thảo.'},
 {name:'Bảo tàng ngọc',story:'Viên ngọc Lam Hải biến mất sau buổi triển lãm',time:'20:15',motive:'Một bức thư đòi lại viên ngọc cho gia tộc.'},
 {name:'Khách sạn 404',story:'Chiếc cúp vàng biến mất trước lễ trao giải',time:'19:30',motive:'Có người muốn ngăn lễ trao giải diễn ra.'},
 {name:'Chuyến tàu đêm',story:'Chiếc vali ngoại giao biến mất khỏi toa hạng nhất',time:'22:10',motive:'Một bức điện hẹn giao vali ở ga kế tiếp.',
  hint:'Nhật ký tàu ghi ai đã xuống ga. Người vắng mặt thì không thể thấy kẻ trộm.',
  sites:['Khóa vali','Vết giày','Nhật ký tàu','Cô Ngân','Chú Tư','Vé tàu'],needed:[KINH,ANH,UV,HOI,HOI,KINH],
  descriptions:['Một sợi chỉ kẹt trong khóa. Nhìn mắt thường không rõ màu.','Vết bùn còn ướt. Cần lưu lại trước khi tàu rung làm nhòe.','Dòng ghi giờ bằng mực bảo mật, chỉ hiện dưới tia cực tím.','Nhân viên phục vụ toa hạng nhất.','Hành khách ngồi sát cửa nối toa.','Mặt sau tấm vé có dòng chữ nhỏ li ti.'],
  camera:(time,inside,outside)=>time+' · '+outside+' đã xuống sân ga mua nước và chưa quay lại. '+inside+' vẫn ở trong toa.'},
 {name:'Du thuyền Hải Âu',story:'Chiếc la bàn cổ biến mất khỏi phòng thuyền trưởng',time:'21:25',motive:'Tấm hải đồ đánh dấu kho báu chỉ la bàn này mới dò ra.',
  hint:'Có vật chứng bị cài để đổ tội cho người khác. Đọc kỹ sợi vải.',
  sites:['Sợi vải','Vệt muối','Màn radar','Cô Hải','Chú Lâm','Hải đồ'],needed:[KINH,UV,ANH,HOI,HOI,UV],
  descriptions:['Một sợi vải nằm trên ổ khóa. Trông hơi lạ, cần phóng to.','Muối biển đọng theo dấu đế giày, phát sáng dưới tia cực tím.','Màn hình sắp tự xóa. Cần chụp lại ngay.','Đầu bếp của tàu.','Thợ máy trực ca đêm.','Nét vẽ ẩn trên hải đồ cần ánh sáng đặc biệt.'],
  fabric:(coat,other)=>'Ổ khóa ướt sũng nhưng sợi vải '+lower(other)+' khô cong, nó được cài vào sau. Kẻ trộm không mặc '+lower(other)+'.'},
 {name:'Nhà hát Ánh Trăng',story:'Chiếc mặt nạ vàng biến mất giữa giờ nghỉ',time:'20:50',motive:'Tờ giấy đòi vai chính bị từ chối, kèm lời thề sẽ phá buổi diễn.',
  hint:'Trong nhà hát có cả giày đạo cụ. Đọc kỹ dấu giày.',
  sites:['Rèm rách','Dấu phấn','Bảng đèn','Cô Yến','Chú Phúc','Kịch bản'],needed:[ANH,KINH,ANH,HOI,HOI,UV],
  descriptions:['Mảnh vải mắc trên rèm, ở quá cao. Chụp rồi phóng to là rõ nhất.','Dấu phấn sân khấu rất mịn. Cần nhìn thật gần.','Bảng đèn còn hiện lượt ra vào. Cần lưu lại.','Người phụ trách phục trang.','Người kéo màn sân khấu.','Lời nhắn viết bằng mực ẩn giữa hai dòng thoại.'],
  shoe:(shoe,other)=>'Dấu '+lower(other)+' là của đôi giày đạo cụ vẫn nằm trên kệ. Kẻ trộm cởi ra và để lộ cỡ thật: không phải '+lower(other)+'.'},
 {name:'Phòng thí nghiệm X',story:'Mẫu tinh thể năng lượng biến mất khỏi tủ lạnh',time:'02:35',motive:'Một công ty đối thủ đã chuyển tiền đặt cọc cho mẫu tinh thể.',
  hint:'Sợi vải có thể bị cài, còn thẻ từ cho biết ai đã ra về.',
  sites:['Tủ lạnh','Hóa chất','Thẻ từ','TS. Vy','TS. Quân','Ổ cứng'],needed:[UV,UV,KINH,HOI,HOI,ANH],
  descriptions:['Sợi vải dính hóa chất phát quang trên tay nắm.','Vết giày dẫm qua hóa chất, mắt thường không thấy.','Dòng chữ trên máy quẹt thẻ quá nhỏ.','Nhà nghiên cứu làm ca đêm.','Trưởng nhóm tinh thể.','Màn hình còn mở email. Cần lưu lại bằng chứng.'],
  fabric:(coat,other)=>'Sợi vải '+lower(other)+' không dính chút hóa chất nào, tức là bị cài vào để đánh lạc hướng. Kẻ trộm không mặc '+lower(other)+'.',
  camera:(time,inside,outside)=>time+' · '+outside+' đã quẹt thẻ ra về từ trước. '+inside+' chưa rời phòng.'},
 {name:'Phố cổ đèn lồng',story:'Chiếc đèn lồng ngọc biến mất trong đêm rằm',time:'19:45',motive:'Tờ giấy cầm đồ ghi sẵn giá của chiếc đèn từ hôm trước.',
  hint:'Kẻ trộm rất xảo quyệt: cả sợi vải lẫn dấu giày đều có thể là giả.',
  sites:['Móc đèn','Dấu bùn','Sổ khách','Cô Sen','Chú Bảy','Giấy cầm đồ'],needed:[KINH,ANH,KINH,HOI,HOI,UV],
  descriptions:['Sợi vải buộc trên móc đèn. Nút thắt trông rất gọn.','Dấu bùn sắp khô và bong ra. Cần lưu lại.','Nét chữ trong sổ rất nhỏ và mờ.','Người bán chè đầu ngõ.','Người chèo đò trên bến.','Con dấu chìm chỉ hiện dưới tia cực tím.'],
  fabric:(coat,other)=>'Sợi vải '+lower(other)+' được thắt nút cẩn thận, không phải bị vướng rách. Kẻ trộm không mặc '+lower(other)+'.',
  shoe:(shoe,other)=>'Dấu '+lower(other)+' chỉ có chân trái, do cầm giày ấn xuống bùn. Kẻ trộm không đi '+lower(other)+'.',
  camera:(time,inside,outside)=>time+' · '+outside+' ký sổ rời phố trước giờ mất đèn. '+inside+' còn ở lại tới khuya.'}
].map(c=>({sites:['Mảnh vải','Dấu chân','Camera','Cô Mai','Chú Sơn','Lá thư'],needed:[KINH,UV,ANH,HOI,HOI,UV],
 descriptions:['Một sợi chỉ vướng trên khóa. Cần phóng to.','Vết giày mờ, chỉ hiện dưới tia cực tím.','Lưu lại khung hình từ màn hình an ninh.','Nhân chứng đứng cạnh cửa sổ.','Nhân chứng đứng cạnh lối ra.','Mực ẩn trên giấy phản ứng với tia cực tím.'],
 fabric:coatReal,shoe:shoeReal,camera:seen,...c}))
