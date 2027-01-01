import {products} from '../farm/rules.mjs'

// Mỗi món: biểu tượng, tên, giá gốc, vải thường, vải len, cấp mở khóa.
export const clothes=[
 ['👕','Áo thun',24,1,0,1],['🧣','Khăn len',38,0,1,1],['👖','Quần yếm',36,2,0,2],['👗','Váy xòe',46,2,0,3],
 ['🎒','Ba lô',50,3,0,4],['🧸','Gấu bông',58,1,1,5],['🧥','Áo khoác',82,1,2,6],['👘','Áo dài',76,4,0,7]
]
// Mã quần áo nối tiếp mã hàng của trại, dùng chung cho kho may, cảng, xe tải và siêu thị.
export const firstWare=products.length
// Hàng xanh của Nhà máy tái chế: biểu tượng, tên, giá gốc.
export const greens=[['🌱','Phân hữu cơ',20],['📦','Hộp giấy',22],['🔩','Phụ tùng',34],['🏺','Lọ thủy tinh',32],['🧱','Gạch sinh thái',46],['🛍️','Túi vải tái chế',40]]
export const firstGreen=firstWare+clothes.length
export const wares=[...products,...clothes.map(v=>v.slice(0,3)),...greens]
export const isClothes=i=>Number.isInteger(i)&&i>=firstWare&&i<firstGreen
export const isGreen=i=>Number.isInteger(i)&&i>=firstGreen&&i<wares.length
// Nguyên liệu xưởng nhận: mã hàng → [loại, màu, số phần đổi được].
export const materials={0:['dye',1,4],1:['dye',2,8],2:['dye',3,20],3:['dye',4,50],11:['dye',5,12],13:['dye',6,16],21:['dye',7,55],9:['wool',null,20],16:['starch',null,4]}
export const usable=i=>Object.hasOwn(materials,i)
