// Đoàn khách do Quản lý sân bay đưa tới từng trò: số lượt ghé của một đoàn, số xu mỗi lượt, lúc được tiền.
export const visits={
 farm:[6,11,'mỗi lần bán nông sản'],factory:[6,11,'mỗi lần xếp mẻ'],freight:[7,10,'mỗi chuyến giao'],bistro:[14,5,'mỗi khách tính tiền'],
 market:[14,5,'mỗi hóa đơn'],port:[4,18,'mỗi tàu cập bến về'],tailor:[7,10,'mỗi món may xong'],recycle:[6,12,'mỗi chuyến rác'],
 energy:[6,12,'mỗi khu sáng đèn'],build:[5,15,'mỗi nhà bàn giao'],garage:[6,12,'mỗi xe trả khách'],furniture:[6,12,'mỗi món giao khách'],town:[7,10,'mỗi lần thu thuế']
}
export const visitMax=3
// Một lượt khách ghé: trả số xu được thêm rồi bớt đi một lượt.
export function greet(g,key){
 if(!(g.tour>0))return 0
 g.tour--
 return visits[key][1]
}
// Dòng nhắc ở từng trò khi đang có khách du lịch ghé.
export const visitNote=(g,key)=>g.tour>0?'✈️ Còn '+g.tour+' lượt khách du lịch · '+visits[key][2]+' thêm '+visits[key][1]+' xu':''
