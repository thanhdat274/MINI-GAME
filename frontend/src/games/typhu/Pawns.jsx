import React,{memo} from 'react'

// Tâm của cột hoặc hàng thứ k trên lưới: hai ô góc rộng 1,5 phần, ô thường 1 phần, cách nhau 2px.
const track=(k,side)=>k===0?.75:k===side?side+1.25:k+1
export const spot=(i,side)=>[[side-i,side],[0,2*side-i],[i-2*side,0],[side,i-3*side]][Math.floor(i/side)]
export function center(i,side,width){
  const f=(width-8-side*2)/(side+2)
  return spot(i,side).map(k=>4+track(k,side)*f+k*2)
}
// Chỗ đứng của người thứ k trong nhóm m người cùng ô, tính bằng phần của ô thường.
function place(i,side,k,m){
  const edge=Math.floor(i/side),corner=i%side===0,many=m>3
  const size=corner?many?.4:.56:many?.34:.46
  const cols=many?corner||m>6?4:3:3,gap=corner?many?.32:.4:many?m>6?.21:.26:.3
  const row=Math.floor(k/cols),inRow=Math.min(cols,m-row*cols)
  const [x,y]=spot(i,side),high=corner||edge%2===0?1.5:1
  const shift=corner?0:edge===1?-.15:edge===3?.15:0
  const lift=!corner&&edge===2?.36:.04
  return {size,x,y,dx:track(x,side)+shift+(k%cols-(inRow-1)/2)*gap,dy:track(y,side)+high/2-lift-size/2-row*(size-.06)}
}
// Quân cờ nằm trên lớp riêng, chỉ dời bằng transform nên các ô bên dưới không phải tính lại.
export default memo(function Pawns({at,side,colors,on,hop,step}){
  const cells=at.split(',').map(Number)
  return <div className="tc-pawns" aria-hidden="true" style={{'--step':step+'ms'}}>{cells.map((i,j)=>{
    if(i<0)return null
    const group=cells.flatMap((c,k)=>c===i?[k]:[])
    const {size,x,y,dx,dy}=place(i,side,group.indexOf(j),group.length)
    return <span key={j} className={(j===on?'on':'')+(hop===j?' hop':'')} style={{'--s':size,transform:`translate3d(calc(var(--f) * ${dx.toFixed(3)} + ${x*2}px - 50%),calc(var(--f) * ${dy.toFixed(3)} + ${y*2}px - 50%),0)`}}>
      <i style={{background:colors[j]}}>{j+1}</i></span>
  })}</div>
})
