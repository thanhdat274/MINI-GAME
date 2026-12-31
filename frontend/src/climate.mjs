// Thời tiết dùng chung cho các trò chơi ngoài trời. Phòng và ván cũ không có mục này thì tính là trời quang.
export const weathers=['Trời quang','Gió','Mưa','Tuyết']
export const cleanWeather=v=>[1,2,3].includes(v)?v:0
