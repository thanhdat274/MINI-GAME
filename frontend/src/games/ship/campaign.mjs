// The ten campaign stages. The player always sits in seat 0, `level` is how well the enemy shoots.
import { defaults } from './rules.mjs'

export const stages = [
  {name:'Ra khơi',foe:'Hải tặc Tập Sự',level:'easy',text:'Bàn nhỏ, đối thủ còn vụng. Hạ hết tàu địch.',rules:{size:8}},
  {name:'Vịnh hẹp',foe:'Hải tặc Một Mắt',level:'easy',text:'Tàu có thể nằm sát nhau.',rules:{size:8,touch:true}},
  {name:'Kho đạn cạn',foe:'Lái buôn Lươn Lẹo',level:'easy',text:'Bạn chỉ có 55 viên đạn.',rules:{ammo:55}},
  {name:'Sương mù',foe:'Bóng Ma Xám',level:'easy',text:'Không ai báo cho bạn biết tàu nào đã chìm.',rules:{fog:true}},
  {name:'Tiếp tế',foe:'Thuyền trưởng Râu Đỏ',level:'normal',text:'Có kỹ năng, thùng tiếp tế và thủy lôi trên biển.',rules:{mode:'skill',events:true}},
  {name:'Nước rút',foe:'Tia Chớp',level:'normal',text:'Mỗi lượt chỉ có 10 giây.',rules:{limit:10}},
  {name:'Từng phát một',foe:'Xạ Thủ Lạnh Lùng',level:'normal',text:'Bắn trúng không được bắn tiếp.',rules:{again:false}},
  {name:'Mắt bão',foe:'Phù Thủy Biển',level:'normal',text:'Có kỹ năng, bão ập đến ba lần.',rules:{mode:'skill',events:true,storms:3}},
  {name:'Đêm đen',foe:'Đô đốc Bóng Đêm',level:'hard',text:'Sương mù dày và bạn chỉ có 60 viên đạn.',rules:{fog:true,ammo:60}},
  {name:'Soái hạm',foe:'Vua Hải Tặc',level:'hard',text:'Biển 12×12, có soái hạm 6 ô. Đối thủ bật sẵn khiên.',energy:4,shield:true,rules:{size:12,mode:'skill',events:true}}
]
export const stageRules = number => ({...defaults,limit:0,events:false,...stages[number-1].rules})
export const stageStars = remaining => Math.max(1,Math.min(3,remaining))
