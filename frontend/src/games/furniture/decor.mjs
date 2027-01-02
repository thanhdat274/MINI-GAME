// Nội thất bày ở từng trò: số việc thật tính là một lượt khách khen, chữ của lượt đó.
export const praise={
 farm:[24,'24 kinh nghiệm'],factory:[4,'4 mẻ hàng'],freight:[3,'3 chuyến giao'],bistro:[6,'6 khách ăn'],market:[5,'5 hóa đơn'],port:[2,'2 tàu xuất bến'],
 tailor:[3,'3 món may'],recycle:[2,'2 chuyến rác'],energy:[2,'2 khu sáng đèn'],build:[2,'2 nhà bàn giao'],garage:[2,'2 xe trả khách'],airport:[2,'2 chuyến bay'],town:[15,'15 phút của thị trấn']
}
// Tiền thuê mỗi lượt theo số món đã bày.
export const rates=[0,4,9,15]
// Dòng nhắc ở từng trò khi đã bày nội thất.
export const decorNote=(g,key)=>g.decor>0?'🪑 Đã bày '+g.decor+'/3 món nội thất · cứ '+praise[key][1]+' thêm '+rates[g.decor]+' xu tiền thuê ở Xưởng nội thất':''
