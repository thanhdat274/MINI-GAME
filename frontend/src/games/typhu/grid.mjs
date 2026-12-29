// Hình học của bàn cờ, dùng chung cho bản phẳng và bản nổi khối. Ô thường rộng 1, ô góc rộng 1,5.
export const track=(k,side)=>k===0?.75:k===side?side+1.25:k+1
export const spot=(i,side)=>[[side-i,side],[0,2*side-i],[i-2*side,0],[side,i-3*side]][Math.floor(i/side)]
// Khung chữ nhật của ô thứ i, gốc ở góc trên trái bàn.
export function cellRect(i,side){
  const [x,y]=spot(i,side),wide=k=>k===0||k===side?1.5:1
  return {x:track(x,side)-wide(x)/2,y:track(y,side)-wide(y)/2,w:wide(x),h:wide(y)}
}
// Điểm (x,y) trên bàn thuộc ô nào, −1 nếu ở giữa hoặc ngoài bàn.
export function cellAt(x,y,side){
  const size=side+2
  if(!(x>=0&&y>=0&&x<size&&y<size))return -1
  const at=v=>v<1.5?0:v>=size-1.5?side:Math.floor(v-.5),cx=at(x),cy=at(y)
  return cy===side?side-cx:cx===0?2*side-cy:cy===0?2*side+cx:cx===side?3*side+cy:-1
}
// Hướng từ tâm ô ra mép ngoài.
const out=[[0,1],[-1,0],[0,-1],[1,0]]
// Dải màu và nhà nằm ở mép trong: trả về tâm dải và chiều dọc theo cạnh.
export function bandOf(i,side){
  const r=cellRect(i,side),[ox,oy]=out[Math.floor(i/side)]
  return {x:r.x+r.w/2-ox*.58,y:r.y+r.h/2-oy*.58,along:ox?'y':'x'}
}
// Chỗ đứng của người thứ k trong m người cùng ô.
export function stand(i,side,k,m){
  const r=cellRect(i,side),[ox,oy]=out[Math.floor(i/side)],corner=i%side===0
  const cols=m<2?1:m<5?2:corner?4:3,rows=Math.ceil(m/cols),gap=corner?.36:cols===3?.29:.42,deep=corner?.4:.36
  const a=(k%cols-(Math.min(cols,m-Math.floor(k/cols)*cols)-1)/2)*gap,b=(Math.floor(k/cols)-(rows-1)/2)*deep+(corner?0:.16)
  return {x:r.x+r.w/2+ox*b+(ox?0:a),y:r.y+r.h/2+oy*b+(ox?a:0),scale:m<2?1:m<5?.8:.62}
}
